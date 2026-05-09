// Import prompts from prompts/index.js
const { NODE_PROMPT, REACT_PROMPT, FULLSTACK_PROMPT, FRESHER_PROMPT } = require('./codeReviewPrompts');

function getPrompt(codeType, candidateName, customPrompt = null, apiMode = false) {
  const jsonFileNote = apiMode
    ? '\n\n**IMPORTANT:** Return your evaluation as a raw JSON object in your response. Do not include any markdown code blocks, backticks, or extra text — just the raw JSON object.'
    : '\n\n**IMPORTANT:** Write your evaluation JSON directly to a file named `evaluation_result.json` in the current directory. The file must contain valid JSON matching the required structure. Do not include any markdown code blocks or extra text - just the raw JSON object.';

  if (customPrompt) {
    const outputTarget = apiMode
      ? 'Return your evaluation as a JSON object in your response'
      : 'Write your evaluation as a JSON object to evaluation_result.json';

    return `${customPrompt}

**Output Format:**
${outputTarget} with the following structure:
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
}${jsonFileNote}`;
  }

  const basePrompt = codeType === 'NODE' ? NODE_PROMPT :
                     codeType === 'REACT' ? REACT_PROMPT :
                     codeType === 'FULLSTACK' ? FULLSTACK_PROMPT :
                     codeType === 'FRESHER' ? FRESHER_PROMPT: null;

  if (!basePrompt) {
    throw new Error(`Invalid codeType: ${codeType}. Must be NODE, REACT, FULLSTACK or FRESHER`);
  }

  return basePrompt.replace(/<candidate_name>/g, candidateName) + jsonFileNote;
}

module.exports = {
  getPrompt,
  NODE_PROMPT,
  REACT_PROMPT,
  FULLSTACK_PROMPT
};
