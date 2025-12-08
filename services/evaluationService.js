const path = require('path');
const fs = require('fs').promises;
const { extractZip, cleanupFile } = require('../fileProcessor');
const { executeAIEvaluation } = require('../aiExecutor');
const { createEvaluationDir } = require('../utils/helpers');
const AppError = require('../errors/AppError');

// In-memory store (in production, use a database)
const evaluations = {};

class EvaluationService {
  async createEvaluation(file, candidateName, codeType, mcpServer, customPrompt) {
    // Create evaluation directory
    const evalDirName = createEvaluationDir(candidateName);
    const evalDirPath = path.join('evaluations', evalDirName);
    
    try {
      await fs.mkdir(evalDirPath, { recursive: true });
      
      // Extract ZIP file
      const zipPath = file.path;
      await extractZip(zipPath, evalDirPath);
      
      // Clean up uploaded ZIP
      await cleanupFile(zipPath);
      
      // Run AI evaluation
      let evaluation;
      try {
        evaluation = await executeAIEvaluation(
          evalDirPath,
          codeType,
          candidateName,
          customPrompt,
          mcpServer
        );
      } catch (error) {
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
      
      return {
        evaluation,
        evalDirName
      };
    } catch (error) {
      // Clean up on any error
      try {
        await fs.rm(evalDirPath, { recursive: true, force: true });
      } catch (cleanupError) {
        console.error('Failed to cleanup evaluation directory:', cleanupError);
      }
      throw error;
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

