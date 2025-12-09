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
        const evaluation = parseAIResponse(stdout, candidateName, codeType);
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

function parseAIResponse(output, candidateName, codeType) {
  // Try to extract JSON from the output
  // Look for JSON object in the response
  const jsonMatch = output.match(/\{[\s\S]*\}/);
  
  if (!jsonMatch) {
    const parseError = new Error('No JSON found in AI response');
    parseError.errorType = 'PARSE_ERROR';
    parseError.candidateName = candidateName;
    parseError.codeType = codeType;
    throw parseError;
  }
  
  try {
    const evaluation = JSON.parse(jsonMatch[0]);
    
    // Validate and normalize the response
    return normalizeEvaluation(evaluation, candidateName, codeType);
  } catch (error) {
    const parseError = new Error(`Failed to parse AI response as JSON: ${error.message}`);
    parseError.errorType = 'PARSE_ERROR';
    parseError.candidateName = candidateName;
    parseError.codeType = codeType;
    parseError.originalError = error.message;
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
    recommendation: evaluation.recommendation || 'MAYBE'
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

