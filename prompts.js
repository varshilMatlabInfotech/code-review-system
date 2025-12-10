// Import prompts from prompts/index.js
const { NODE_PROMPT, REACT_PROMPT, FULLSTACK_PROMPT, FRESHER_PROMPT } = require('./codeReviewPrompts');

function getPrompt(codeType, candidateName, customPrompt = null) {
  const jsonFileNote = '\n\n**IMPORTANT:** Write your evaluation JSON directly to a file named `evaluation_result.json` in the current directory. The file must contain valid JSON matching the required structure. Do not include any markdown code blocks or extra text - just the raw JSON object.';

  if (customPrompt) {
    return `${customPrompt}

**Output Format:**
Write your evaluation as a JSON object to evaluation_result.json with the following structure:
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

  // Replace candidate name placeholder if present and append JSON file note
  return basePrompt.replace(/<candidate_name>/g, candidateName) + jsonFileNote;
}

module.exports = {
  getPrompt,
  NODE_PROMPT,
  REACT_PROMPT,
  FULLSTACK_PROMPT
};
