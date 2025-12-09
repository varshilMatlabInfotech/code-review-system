const { spawn } = require('child_process');
const { getAIProvider, getConfig } = require('./config');
const { getPrompt } = require('./prompts');
const { buildProjectContext } = require('./fileProcessor');

async function executeAIEvaluation(projectPath, codeType, candidateName, customPrompt = null) {
  const config = getConfig();
  const provider = config.provider;
  const timeout = config.aiTimeout;
  
  // Build the evaluation prompt
  let evaluationPrompt = getPrompt(codeType, candidateName, customPrompt);
  
  // Add project context
  const projectContext = await buildProjectContext(projectPath);
  const finalPrompt = `${evaluationPrompt}\n\n${projectContext}\n\nPlease provide your evaluation as JSON.`;
  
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
      
      // Try to extract JSON from the output
      try {
        // console.log('stdout', JSON.parse(stdout));
        const evaluation = parseAIResponse(stdout, candidateName, codeType, config.aiProvider);
        resolve(evaluation);
      } catch (parseError) {
        parseError.errorType = 'PARSE_ERROR';
        parseError.candidateName = candidateName;
        parseError.codeType = codeType;
        parseError.stdout = stdout.substring(0, 500); // Include first 500 chars for debugging
        reject(parseError);
      }
    });
    
    // Handle process errors
    aiProcess.on('error', (error) => {
      clearTimeout(timeoutId);
      const processError = new Error(`Failed to start AI process: ${error.message}. Make sure ${provider.command} is installed and in PATH.`);
      processError.errorType = 'PROCESS_ERROR';
      processError.candidateName = candidateName;
      processError.codeType = codeType;
      processError.originalError = error.message;
      reject(processError);
    });
    
    // Send prompt via stdin if supported (for Gemini with empty args, or Claude with args)
    if (useStdin && !usePositionalArg) {
      aiProcess.stdin.write(finalPrompt);
      aiProcess.stdin.end();
    }
  });
}

function parseAIResponse(output, candidateName, codeType, provider = 'GEMINI') {
  const trimmedOutput = output.trim();
  
  try {
    const jsonOutput = JSON.parse(trimmedOutput);
    
    // Strategy 1: Handle Gemini format (object with response field)
    if (jsonOutput.response && typeof jsonOutput.response === 'string') {
      let responseText = jsonOutput.response;
      
      // Clean markdown code blocks
      responseText = responseText
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();
      
      // Extract JSON object boundaries
      const start = responseText.indexOf('{');
      const end = responseText.lastIndexOf('}');
      
      if (start !== -1 && end !== -1 && start < end) {
        const jsonMatch = responseText.slice(start, end + 1);
        try {
          const evaluation = JSON.parse(jsonMatch);
          
          // Extract token usage from Gemini stats
          if (jsonOutput.stats && jsonOutput.stats.models) {
            // Try to extract token usage from stats.models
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
              evaluation.token_usage = {
                input_tokens: totalInputTokens,
                output_tokens: totalOutputTokens,
                total_tokens: totalInputTokens + totalOutputTokens
              };
            }
          }
          
          return normalizeEvaluation(evaluation, candidateName, codeType);
        } catch (error) {
          // Continue to other strategies
        }
      }
    }
    
    // Strategy 2: Handle Qwen/Claude array format (array with type: "result" objects)
    if (Array.isArray(jsonOutput)) {
      const resultItem = jsonOutput.find(item => item && item.type === 'result');
      
      if (resultItem && resultItem.result) {
        let resultString = resultItem.result;
        
        // Clean markdown code blocks if present
        resultString = resultString
          .replace(/```json/gi, '')
          .replace(/```/g, '')
          .trim();
        
        // Extract JSON object boundaries
        const start = resultString.indexOf('{');
        const end = resultString.lastIndexOf('}');
        
        if (start !== -1 && end !== -1 && start < end) {
          const jsonMatch = resultString.slice(start, end + 1);
          try {
            const evaluation = JSON.parse(jsonMatch);
            
            // Extract token usage from result item (Qwen/Claude format)
            if (resultItem.usage) {
              evaluation.token_usage = resultItem.usage;
            } else if (resultItem.token_usage) {
              evaluation.token_usage = resultItem.token_usage;
            }
            
            return normalizeEvaluation(evaluation, candidateName, codeType);
          } catch (error) {
            // Continue to other strategies
          }
        }
      }
      
      // Also check message.content for JSON (alternative Qwen format)
      for (const item of jsonOutput) {
        if (item && item.message && item.message.content && Array.isArray(item.message.content)) {
          for (const content of item.message.content) {
            if (content.type === 'text' && typeof content.text === 'string') {
              try {
                const innerJson = JSON.parse(content.text);
                if (innerJson.candidate || innerJson.code_type || innerJson.overall_score !== undefined) {
                  return normalizeEvaluation(innerJson, candidateName, codeType);
                }
              } catch (e) {
                // Continue
              }
            }
          }
        }
      }
    }
    
    // Strategy 3: Handle single object with type: "result" (Claude format)
    if (jsonOutput.type === 'result' && jsonOutput.result) {
      // Check for error cases (Claude format)
      if (jsonOutput.is_error === true) {
        const errorMsg = jsonOutput.result || 'Unknown error from Claude CLI';
        const parseError = new Error(`Claude CLI error: ${errorMsg}`);
        parseError.errorType = 'CLAUDE_ERROR';
        parseError.candidateName = candidateName;
        parseError.codeType = codeType;
        parseError.originalError = errorMsg;
        throw parseError;
      }
      
      let resultString = jsonOutput.result;
      
      // Clean markdown code blocks if present
      resultString = resultString
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();
      
      // Extract JSON object boundaries
      const start = resultString.indexOf('{');
      const end = resultString.lastIndexOf('}');
      
      if (start !== -1 && end !== -1 && start < end) {
        const jsonMatch = resultString.slice(start, end + 1);
        try {
          const evaluation = JSON.parse(jsonMatch);
          
          // Validate it's actually evaluation JSON
          if (evaluation.candidate || evaluation.code_type || evaluation.overall_score !== undefined) {
            // Extract token usage from Claude format
            if (jsonOutput.usage) {
              evaluation.token_usage = {
                input_tokens: jsonOutput.usage.input_tokens || jsonOutput.usage.cache_read_input_tokens || 0,
                output_tokens: jsonOutput.usage.output_tokens || 0,
                total_tokens: (jsonOutput.usage.input_tokens || 0) + (jsonOutput.usage.output_tokens || 0),
                cache_read_input_tokens: jsonOutput.usage.cache_read_input_tokens || 0
              };
            } else if (jsonOutput.token_usage) {
              evaluation.token_usage = jsonOutput.token_usage;
            }
            
            return normalizeEvaluation(evaluation, candidateName, codeType);
          }
        } catch (error) {
          // If result is not JSON, it might be an error message or plain text
          // Check if it looks like an error message
          if (resultString.toLowerCase().includes('error') || 
              resultString.toLowerCase().includes('limit') ||
              resultString.toLowerCase().includes('failed')) {
            const parseError = new Error(`Claude CLI returned error: ${resultString}`);
            parseError.errorType = 'CLAUDE_ERROR';
            parseError.candidateName = candidateName;
            parseError.codeType = codeType;
            parseError.originalError = resultString;
            throw parseError;
          }
          // Continue to other strategies
        }
      } else {
        // No JSON found in result - might be error message
        if (resultString.toLowerCase().includes('error') || 
            resultString.toLowerCase().includes('limit') ||
            resultString.toLowerCase().includes('failed')) {
          const parseError = new Error(`Claude CLI returned error: ${resultString}`);
          parseError.errorType = 'CLAUDE_ERROR';
          parseError.candidateName = candidateName;
          parseError.codeType = codeType;
          parseError.originalError = resultString;
          throw parseError;
        }
      }
    }
    
    // Strategy 4: Direct evaluation format (already in correct structure)
    if (jsonOutput.candidate || jsonOutput.code_type || jsonOutput.overall_score !== undefined) {
      return normalizeEvaluation(jsonOutput, candidateName, codeType);
    }
    
    // Strategy 5: Fallback - try to extract JSON using bracket matching
    const start = trimmedOutput.indexOf('{');
    const end = trimmedOutput.lastIndexOf('}');
    
    if (start !== -1 && end !== -1 && start < end) {
      try {
        const jsonMatch = trimmedOutput.slice(start, end + 1);
        const evaluation = JSON.parse(jsonMatch);
        
        if (evaluation.candidate || evaluation.code_type || evaluation.overall_score !== undefined) {
          return normalizeEvaluation(evaluation, candidateName, codeType);
        }
      } catch (error) {
        // Continue to error
      }
    }
    
    // All strategies failed
    throw new Error('Could not extract evaluation JSON from response');
    
  } catch (error) {
    // If initial JSON parse fails or all strategies fail
    const parseError = new Error(`Failed to parse AI response: ${error.message}`);
    parseError.errorType = 'PARSE_ERROR';
    parseError.candidateName = candidateName;
    parseError.codeType = codeType;
    parseError.originalError = error.message;
    parseError.stdout = trimmedOutput.substring(0, 2000);
    throw parseError;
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
      testing: normalized.scores.testing || 0,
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

