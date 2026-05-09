const path = require('path');
const fs = require('fs').promises;
const EventEmitter = require('events');
const { extractZip, cleanupFile } = require('../fileProcessor');
const { executeAIEvaluation } = require('../aiExecutor');
const { createEvaluationDir } = require('../utils/helpers');
const slackService = require('./slackService');
const { getConfig } = require('../config');
const AppError = require('../errors/AppError');

// In-memory store (in production, use a database)
const evaluations = {};

class EvaluationService {
  constructor() {
    this.emitter = new EventEmitter();
  }

  async createEvaluation(file, candidateName, codeType, slackChannel, customPrompt, evalId) {
    const config = getConfig();
    // Create evaluation directory
    const evalDirName = createEvaluationDir(candidateName);
    const evalDirPath = path.join('evaluations', evalDirName);
    
    try {
      await fs.mkdir(evalDirPath, { recursive: true });
      
      // Extract ZIP file
      let zipPath;
      try {
        zipPath = file.path;
        await extractZip(zipPath, evalDirPath);
        
        // Clean up uploaded ZIP
        await cleanupFile(zipPath);
      } catch (error) {
        // Send error notification for file processing errors
        await this.sendErrorNotificationToSlack(error, candidateName, codeType, evalDirName, config);
        throw new AppError(`File processing failed: ${error.message}`, 500);
      }
      
      // Run AI evaluation
      let evaluation;
      try {
        evaluation = await executeAIEvaluation(
          evalDirPath,
          codeType,
          candidateName,
          customPrompt
        );
      } catch (error) {
        // Send error notification to Slack
        await this.sendErrorNotificationToSlack(error, candidateName, codeType, evalDirName, config);
        
        // Clean up evaluation directory on error
        try {
          await fs.rm(evalDirPath, { recursive: true, force: true });
        } catch (cleanupError) {
          console.error('Failed to cleanup evaluation directory:', cleanupError);
        }
        throw new AppError(`AI evaluation failed: ${error.message}`, 500);
      }
      
      // Save evaluation result
      const resultPath = path.join(evalDirPath, 'evaluation_result.json');
      await fs.writeFile(resultPath, JSON.stringify(evaluation, null, 2));
      
      // Store evaluation reference
      evaluations[evalDirName] = {
        candidate: candidateName,
        codeType: codeType,
        timestamp: new Date().toISOString(),
        directory: evalDirName
      };
      
      // Send to Slack if configured
      if (config.slackWebhookUrl) {
        try {
          await slackService.sendEvaluationResult(
            evaluation,
            candidateName,
            codeType,
            config.slackWebhookUrl,
            slackChannel || null
          );
          console.log(`Evaluation result sent to Slack for ${candidateName}`);
          this.emitter.emit('slack:result', { evalId, candidateName, success: true });
        } catch (slackError) {
          console.error('Failed to send to Slack:', slackError.message);
          this.emitter.emit('slack:result', { evalId, candidateName, success: false, error: slackError.message });
        }
      }
      
      return {
        evaluation,
        evalDirName
      };
    } catch (error) {
      // Send error notification to Slack for any error during evaluation
      const config = getConfig();
      await this.sendErrorNotificationToSlack(error, candidateName, codeType, evalDirName, config);
      
      // Clean up on any error
      try {
        await fs.rm(evalDirPath, { recursive: true, force: true });
      } catch (cleanupError) {
        console.error('Failed to cleanup evaluation directory:', cleanupError);
      }
      throw error;
    }
  }

  async sendErrorNotificationToSlack(error, candidateName, codeType, evaluationDir, config) {
    // Check if error notifications are enabled and webhook is configured
    if (!config.errorNotificationsEnabled || !config.slackWebhookUrl) {
      return;
    }

    try {
      // Determine error type from error object
      let errorType = error.errorType || 'GENERAL_ERROR';
      let errorMessage = error.message || 'Unknown error occurred';

      // Handle file processing errors
      if (error.message && (error.message.includes('ZIP') || error.message.includes('extract') || error.message.includes('file'))) {
        errorType = 'FILE_ERROR';
      }

      // Prepare error details
      const errorDetails = {
        errorType,
        candidateName,
        codeType,
        errorMessage,
        evaluationDir,
        timestamp: new Date().toISOString()
      };

      await slackService.sendErrorNotification(errorDetails, config.slackWebhookUrl);
      console.log(`Error notification sent to Slack for ${candidateName}: ${errorType}`);
    } catch (slackError) {
      // Log error but don't fail the evaluation
      console.error('Failed to send error notification to Slack:', slackError.message);
    }
  }

  getAllEvaluations() {
    const evalList = Object.values(evaluations).map(item => ({
      candidate: item.candidate,
      code_type: item.codeType,
      timestamp: item.timestamp,
      identifier: item.directory
    }));
    
    return {
      count: evalList.length,
      evaluations: evalList
    };
  }

  async getEvaluationById(identifier) {
    const evalInfo = evaluations[identifier];
    
    if (!evalInfo) {
      throw new AppError('Evaluation not found', 404);
    }
    
    try {
      const resultPath = path.join('evaluations', identifier, 'evaluation_result.json');
      const resultContent = await fs.readFile(resultPath, 'utf-8');
      const evaluation = JSON.parse(resultContent);
      
      return {
        candidate: evalInfo.candidate,
        code_type: evalInfo.codeType,
        timestamp: evalInfo.timestamp,
        evaluation: evaluation
      };
    } catch (error) {
      throw new AppError(`Failed to read evaluation: ${error.message}`, 500);
    }
  }
}

module.exports = new EvaluationService();

