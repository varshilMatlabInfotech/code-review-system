const { spawn } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { getAIProvider, getConfig } = require('./config');
const { getPrompt } = require('./prompts');
const { buildProjectContext } = require('./fileProcessor');
const { retryWithBackoff, isRetryableProcessError } = require('./utils/retry');

/**
 * Execute AI process (internal function that can be retried)
 * @param {Object} provider - AI provider configuration
 * @param {string} finalPrompt - The complete prompt to send
 * @param {string} projectPath - Path to the project directory
 * @param {string} candidateName - Name of the candidate
 * @param {string} codeType - Type of code being evaluated
 * @param {number} timeout - Timeout in milliseconds
 * @param {Object} config - Configuration object
 * @returns {Promise} Resolves with normalized evaluation result
 */
function executeAIProcess(provider, finalPrompt, projectPath, candidateName, codeType, timeout, config) {
  return new Promise((resolve, reject) => {
    const args = [...provider.args];
    
    // Determine how to pass the prompt:
    // - If useStdin is true and args are empty, use stdin (Gemini CLI case)
    // - If args are provided, use those args and stdin if useStdin is true (Claude case)
    // - Otherwise, pass prompt as positional argument
    const useStdin = provider.useStdin !== false;
    const usePositionalArg = !useStdin && args.length === 0;
    
    if (usePositionalArg) {
      // Pass prompt as positional argument (fallback for CLIs that don't support stdin)
      args.push(finalPrompt);
    }
    
    const aiProcess = spawn(provider.command, args, {
      cwd: projectPath,
      stdio: ['pipe', 'pipe', 'pipe']
    });
    
    let stdout = '';
    let stderr = '';
    let timeoutId;
    
    // Set timeout
    timeoutId = setTimeout(() => {
      aiProcess.kill();
      const timeoutError = new Error(`AI evaluation timed out after ${timeout}ms`);
      timeoutError.errorType = 'TIMEOUT';
      timeoutError.candidateName = candidateName;
      timeoutError.codeType = codeType;
      reject(timeoutError);
    }, timeout);
    
    // Collect stdout
    aiProcess.stdout.on('data', (data) => {
      stdout += data.toString();
    });
    
    // Collect stderr
    aiProcess.stderr.on('data', (data) => {
      stderr += data.toString();
    });
    
    // Handle process completion
    aiProcess.on('close', (code) => {
      clearTimeout(timeoutId);
      
      if (code !== 0) {
        const processError = new Error(`AI process exited with code ${code}. Stderr: ${stderr || 'No error output'}`);
        processError.errorType = 'PROCESS_ERROR';
        processError.candidateName = candidateName;
        processError.codeType = codeType;
        processError.exitCode = code;
        processError.stderr = stderr;
        reject(processError);
        return;
      }
      
      // Read evaluation JSON from file
      (async () => {
        try {
          const resultPath = path.join(projectPath, 'evaluation_result.json');
          
          // Wait briefly for file to be written (retry logic)
          let retries = 5;
          while (retries > 0) {
            try {
              await fs.access(resultPath);
              break;
            } catch (e) {
              retries--;
              if (retries === 0) {
                throw new Error(`evaluation_result.json not found after waiting. The AI CLI may not have written the file.`);
              }
              await new Promise(resolve => setTimeout(resolve, 200));
            }
          }
          
          // Read and parse evaluation JSON from file
          const fileContent = await fs.readFile(resultPath, 'utf-8');
          const evaluation = JSON.parse(fileContent.trim());
          
          // Normalize evaluation
          const normalized = normalizeEvaluation(evaluation, candidateName, codeType);
          
          // Optionally extract token usage from stdout if available
          if (stdout) {
            try {
              const tokenUsage = extractTokenUsage(stdout, config.aiProvider);
              if (tokenUsage) {
                normalized.token_usage = tokenUsage;
                
                // Update the evaluation_result.json file with token usage
                try {
                  evaluation.token_usage = tokenUsage;
                  await fs.writeFile(resultPath, JSON.stringify(evaluation, null, 2), 'utf-8');
                } catch (fileUpdateError) {
                  // Log error but don't fail the evaluation - token usage update is optional
                  console.warn(`Failed to update evaluation_result.json with token usage: ${fileUpdateError.message}`);
                }
              }
            } catch (e) {
              // Ignore token extraction errors - it's optional
            }
          }
          
          resolve(normalized);
        } catch (fileError) {
          const error = new Error(`Failed to read evaluation file: ${fileError.message}`);
          error.errorType = 'FILE_ERROR';
          error.candidateName = candidateName;
          error.codeType = codeType;
          error.originalError = fileError.message;
          reject(error);
        }
      })();
    });
    
    // Handle process errors
    aiProcess.on('error', (error) => {
      clearTimeout(timeoutId);
      const processError = new Error(`Failed to start AI process: ${error.message}. Make sure ${provider.command} is installed and in PATH.`);
      processError.errorType = 'PROCESS_ERROR';
      processError.candidateName = candidateName;
      processError.codeType = codeType;
      processError.originalError = error.message;
      processError.code = error.code; // Preserve error code (ENOENT, EACCES, etc.)
      reject(processError);
    });
    
    // Send prompt via stdin if supported (for Gemini with empty args, or Claude with args)
    if (useStdin && !usePositionalArg) {
      aiProcess.stdin.write(finalPrompt);
      aiProcess.stdin.end();
    }
  });
}

async function executeGeminiAPIEvaluation(finalPrompt, candidateName, codeType, timeout, config) {
  if (!config.geminiApiKey) {
    const err = new Error('GEMINI_API_KEY not set in environment. Add it to .env file.');
    err.errorType = 'PROCESS_ERROR';
    throw err;
  }

  const genAI = new GoogleGenerativeAI(config.geminiApiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      const err = new Error(`AI evaluation timed out after ${timeout}ms`);
      err.errorType = 'TIMEOUT';
      err.candidateName = candidateName;
      err.codeType = codeType;
      reject(err);
    }, timeout);
  });

  try {
    const result = await Promise.race([model.generateContent(finalPrompt), timeoutPromise]);
    const responseText = result.response.text();

    const evaluation = extractJSONFromText(responseText, candidateName, codeType);

    const usage = result.response.usageMetadata;
    if (usage) {
      evaluation.token_usage = {
        input_tokens: usage.promptTokenCount || 0,
        output_tokens: usage.candidatesTokenCount || 0,
        total_tokens: usage.totalTokenCount || 0
      };
    }

    return normalizeEvaluation(evaluation, candidateName, codeType);
  } finally {
    clearTimeout(timeoutId);
  }
}

function extractJSONFromText(text, candidateName, codeType) {
  try {
    // Strip markdown code fences if present
    let cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1) {
      throw new Error('No JSON object found in Gemini response');
    }
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch (e) {
    const err = new Error(`Failed to parse Gemini response as JSON: ${e.message}`);
    err.errorType = 'PARSE_ERROR';
    err.candidateName = candidateName;
    err.codeType = codeType;
    throw err;
  }
}

async function executeAIEvaluation(projectPath, codeType, candidateName, customPrompt = null) {
  const config = getConfig();
  const timeout = config.aiTimeout;
  const isGeminiAPI = config.aiProvider.toUpperCase() === 'GEMINI';

  // Build the evaluation prompt (API mode skips file-write instruction)
  const evaluationPrompt = getPrompt(codeType, candidateName, customPrompt, isGeminiAPI);
  const projectContext = await buildProjectContext(projectPath);
  const finalPrompt = `${evaluationPrompt}\n\n${projectContext}\n\nPlease provide your evaluation as JSON.`;

  if (isGeminiAPI) {
    return retryWithBackoff(
      () => executeGeminiAPIEvaluation(finalPrompt, candidateName, codeType, timeout, config),
      {
        maxRetries: config.aiRetryMaxAttempts,
        initialDelay: config.aiRetryInitialDelay,
        maxDelay: config.aiRetryMaxDelay,
        multiplier: config.aiRetryMultiplier,
        isRetryable: (err) => err.errorType !== 'TIMEOUT' && err.errorType !== 'PARSE_ERROR',
        context: `Gemini API evaluation (${codeType})`
      }
    );
  }

  const provider = config.provider;
  return retryWithBackoff(
    () => executeAIProcess(provider, finalPrompt, projectPath, candidateName, codeType, timeout, config),
    {
      maxRetries: config.aiRetryMaxAttempts,
      initialDelay: config.aiRetryInitialDelay,
      maxDelay: config.aiRetryMaxDelay,
      multiplier: config.aiRetryMultiplier,
      isRetryable: isRetryableProcessError,
      context: `AI evaluation (${codeType})`
    }
  );
}

function extractTokenUsage(stdout, provider) {
  // Optionally extract token usage from stdout for metadata
  // Returns null if not available or if extraction fails
  try {
    const trimmedOutput = stdout.trim();
    if (!trimmedOutput) return null;
    
    const jsonOutput = JSON.parse(trimmedOutput);

    
    // Handle Gemini format
    if (jsonOutput.stats && jsonOutput.stats.models) {
      const models = jsonOutput.stats.models;
      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      
      for (const modelName in models) {
        if (models[modelName] && models[modelName].tokens) {
          totalInputTokens += models[modelName].tokens.prompt || 0;
          totalOutputTokens += models[modelName].tokens.candidates || 0;
        }
      }
      
      if (totalInputTokens > 0 || totalOutputTokens > 0) {
        return {
          input_tokens: totalInputTokens,
          output_tokens: totalOutputTokens,
          total_tokens: totalInputTokens + totalOutputTokens
        };
      }
    }
    
    // Handle Claude format
    if (jsonOutput.usage) {
      return {
        input_tokens: jsonOutput.usage.input_tokens || jsonOutput.usage.cache_read_input_tokens || 0,
        output_tokens: jsonOutput.usage.output_tokens || 0,
        total_tokens: (jsonOutput.usage.input_tokens || 0) + (jsonOutput.usage.output_tokens || 0),
        cache_read_input_tokens: jsonOutput.usage.cache_read_input_tokens || 0
      };
    }
    
    // Handle Qwen/Claude array format
    if (Array.isArray(jsonOutput)) {
      const resultItem = jsonOutput.find(item => item && item.type === 'result');
      if (resultItem && (resultItem.usage || resultItem.token_usage)) {
        return resultItem.usage || resultItem.token_usage;
      }
    }
    
    // Handle direct token_usage field
    if (jsonOutput.token_usage) {
      return jsonOutput.token_usage;
    }
    
    return null;
  } catch (e) {
    // Return null if extraction fails - it's optional
    return null;
  }
}


function normalizeEvaluation(evaluation, candidateName, codeType) {
  // Ensure required fields exist
  const normalized = {
    candidate: evaluation.candidate || candidateName,
    code_type: evaluation.code_type || codeType,
    overall_score: evaluation.overall_score || 0,
    scores: evaluation.scores || {},
    strengths: evaluation.strengths || [],
    weaknesses: evaluation.weaknesses || [],
    technical_highlights: evaluation.technical_highlights || {},
    detailed_feedback: evaluation.detailed_feedback || '',
    recommendation: evaluation.recommendation || 'MAYBE',
    token_usage: evaluation.token_usage || null // Preserve token usage if present
  };
  
  // Ensure scores match codeType
  if (codeType === 'NODE') {
    normalized.scores = {
      code_quality: normalized.scores.code_quality || 0,
      functionality: normalized.scores.functionality || 0,
      technical: normalized.scores.technical || 0,
      testing: normalized.scores.testing || 0,
      devops: normalized.scores.devops || 0
    };
  } else if (codeType === 'REACT') {
    normalized.scores = {
      code_quality: normalized.scores.code_quality || 0,
      functionality: normalized.scores.functionality || 0,
      technical: normalized.scores.technical || 0,
      ui_ux: normalized.scores.ui_ux || 0
    };
  } else if (codeType === 'FULLSTACK') {
    normalized.scores = {
      code_quality: normalized.scores.code_quality || 0,
      functionality: normalized.scores.functionality || 0,
      technical: normalized.scores.technical || 0,
      testing: normalized.scores.testing || 0,
      integration: normalized.scores.integration || 0
    };
  }
  
  return normalized;
}

module.exports = {
  executeAIEvaluation
};

