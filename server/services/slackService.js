const axios = require('axios');

function formatScores(scores) {
  return Object.entries(scores)
    .map(([key, value]) => `• ${key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}: ${value}`)
    .join('\n');
}

function formatTechnicalHighlights(highlights) {
  return Object.entries(highlights)
    .map(([key, value]) => {
      if (Array.isArray(value)) {
        return `• ${key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}: ${value.join(', ')}`;
      }
      return `• ${key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}: ${value}`;
    })
    .join('\n');
}

function formatEvaluationMessage(evaluation, candidateName, codeType) {
  let message = `📊 Code Evaluation Result: ${candidateName}\n\n`;
  message += `*Candidate:* ${candidateName}\n`;
  message += `*Code Type:* ${codeType}\n`;
  message += `*Overall Score:* ${evaluation.overall_score}/100\n`;
  message += `*Recommendation:* ${evaluation.recommendation}\n\n`;
  message += `*Scores Breakdown:*\n${formatScores(evaluation.scores)}\n\n`;
  message += `*Strengths:*\n${evaluation.strengths.map(s => `✅ ${s}`).join('\n') || 'None listed'}\n\n`;
  message += `*Weaknesses:*\n${evaluation.weaknesses.map(w => `⚠️ ${w}`).join('\n') || 'None listed'}\n\n`;
  
  if (evaluation.detailed_feedback) {
    message += `*Detailed Feedback:*\n${evaluation.detailed_feedback}\n\n`;
  }
  
  if (evaluation.technical_highlights && Object.keys(evaluation.technical_highlights).length > 0) {
    message += `*Technical Highlights:*\n${formatTechnicalHighlights(evaluation.technical_highlights)}\n\n`;
  }
  
  // message += `*Full JSON Response:*\n\`\`\`${JSON.stringify(evaluation, null, 2)}\`\`\``;
  
  return message;
}

async function sendToSlack(webhookUrl, payload) {
  try {
    const response = await axios.post(webhookUrl, payload, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (response.status === 200) {
      return { success: true, message: 'Sent to Slack successfully' };
    } else {
      throw new Error(`Slack API error: ${response.status} - ${response.data}`);
    }
  } catch (error) {
    if (error.response) {
      throw new Error(`Slack API error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
    } else if (error.request) {
      throw new Error(`Failed to send to Slack: No response received - ${error.message}`);
    } else {
      throw new Error(`Failed to send to Slack: ${error.message}`);
    }
  }
}

async function sendEvaluationResult(evaluation, candidateName, codeType, webhookUrl, channel = null) {
  if (!webhookUrl) {
    throw new Error('Slack webhook URL is not configured');
  }

  // Format the evaluation result for Slack
  const message = formatEvaluationMessage(evaluation, candidateName, codeType);
  
  // Build Slack payload with simple text format
  const payload = {
    text: message
  };
  
  // Add channel if specified
  if (channel) {
    payload.channel = channel;
  }

  return sendToSlack(webhookUrl, payload);
}

async function sendErrorNotification(errorDetails, webhookUrl, channel = null) {
  if (!webhookUrl) {
    throw new Error('Slack webhook URL is not configured');
  }

  const {
    errorType,
    candidateName,
    codeType,
    errorMessage,
    evaluationDir,
    timestamp = new Date().toISOString()
  } = errorDetails;

  // Determine error emoji and color based on error type
  let errorEmoji = '⚠️';
  let errorColor = '#FFA500'; // Orange for warnings
  
  if (errorType === 'TIMEOUT') {
    errorEmoji = '⏱️';
    errorColor = '#FF6B6B'; // Red for timeouts
  } else if (errorType === 'PROCESS_ERROR') {
    errorEmoji = '❌';
    errorColor = '#FF6B6B'; // Red for process errors
  } else if (errorType === 'FILE_ERROR') {
    errorEmoji = '📁';
    errorColor = '#FFA500'; // Orange for file errors
  } else if (errorType === 'PARSE_ERROR') {
    errorEmoji = '🔍';
    errorColor = '#FFA500'; // Orange for parse errors
  }

  // Build Slack payload for error notification
  const payload = {
    text: `${errorEmoji} Code Evaluation Error: ${candidateName}`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: `${errorEmoji} Evaluation Error: ${candidateName}`,
          emoji: true
        }
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Error Type:*\n${errorType}`
          },
          {
            type: 'mrkdwn',
            text: `*Candidate:*\n${candidateName || 'Unknown'}`
          },
          {
            type: 'mrkdwn',
            text: `*Code Type:*\n${codeType || 'Unknown'}`
          },
          {
            type: 'mrkdwn',
            text: `*Timestamp:*\n${new Date(timestamp).toLocaleString()}`
          }
        ]
      },
      {
        type: 'divider'
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Error Message:*\n\`\`\`${errorMessage || 'No error message provided'}\`\`\``
        }
      }
    ]
  };

  // Add evaluation directory if available
  if (evaluationDir) {
    payload.blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Evaluation Directory:*\n\`${evaluationDir}\``
      }
    });
  }

  // Add retry suggestion for timeout errors
  if (errorType === 'TIMEOUT') {
    payload.blocks.push({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: '*💡 Suggestion:*\nConsider increasing the `AI_TIMEOUT` value or checking the AI CLI tool performance.'
      }
    });
  }

  // Add channel if specified
  if (channel) {
    payload.channel = channel;
  }

  return sendToSlack(webhookUrl, payload);
}

module.exports = {
  sendEvaluationResult,
  sendErrorNotification,
  formatScores,
  formatTechnicalHighlights,
  formatEvaluationMessage,
  sendToSlack
};
