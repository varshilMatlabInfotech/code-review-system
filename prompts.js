const fs = require('fs');
const path = require('path');

// Load prompts from separate files
function loadPromptFile(filename) {
  try {
    const filePath = path.join(__dirname, 'prompts', filename);
    return fs.readFileSync(filePath, 'utf-8');
  } catch (error) {
    console.error(`Warning: Could not load prompt file ${filename}:`, error.message);
    return null;
  }
}

// Load prompts from files
const NODE_PROMPT = loadPromptFile('node.js') || `You are an expert code reviewer evaluating a Node.js backend project. Analyze the codebase and provide evaluation as JSON.`;
const REACT_PROMPT = loadPromptFile('react.js') || `You are an expert code reviewer evaluating a React frontend project. Analyze the codebase and provide evaluation as JSON.`;
const FULLSTACK_PROMPT = loadPromptFile('fullstack.js') || `You are an expert code reviewer evaluating a full-stack application. Analyze the codebase and provide evaluation as JSON.`;
const FRESHER_PROMPT = loadPromptFile('fresher.js') || `You are an expert code reviewer evaluating a fresher developer. Analyze the codebase and provide evaluation as JSON.`;

function getPrompt(codeType, candidateName, customPrompt = null) {
  if (customPrompt) {
    return `${customPrompt}

**Output Format:**
Provide your evaluation as a JSON object with the following structure:
{
  "candidate": "${candidateName}",
  "code_type": "${codeType}",
  "overall_score": <number 0-100>,
  "scores": {
    "code_quality": <number>,
    "functionality": <number>,
    "technical": <number>,
    "testing": <number>,
    "devops": <number>
  },
  "strengths": ["strength1", "strength2", ...],
  "weaknesses": ["weakness1", "weakness2", ...],
  "technical_highlights": {
    "framework": "<framework_name>",
    "database": "<database_name>",
    "authentication": "<auth_method>"
  },
  "detailed_feedback": "<comprehensive feedback text>",
  "recommendation": "<HIRE|MAYBE|NO_HIRE>"
}`;
  }

  const basePrompt = codeType === 'NODE' ? NODE_PROMPT :
                     codeType === 'REACT' ? REACT_PROMPT :
                     codeType === 'FULLSTACK' ? FULLSTACK_PROMPT :
                     codeType === 'FRESHER' ? FRESHER_PROMPT: null;

  if (!basePrompt) {
    throw new Error(`Invalid codeType: ${codeType}. Must be NODE, REACT, FULLSTACK or FRESHER`);
  }

  // Replace candidate name placeholder if present
  return basePrompt.replace(/<candidate_name>/g, candidateName);
}

module.exports = {
  getPrompt,
  NODE_PROMPT,
  REACT_PROMPT,
  FULLSTACK_PROMPT
};
