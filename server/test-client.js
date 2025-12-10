const http = require('http');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

const API_BASE_URL = 'http://localhost:3000';

function makeRequest(method, endpoint, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, API_BASE_URL);
    const options = {
      method: method,
      headers: {}
    };

    let request;
    
    if (data instanceof FormData) {
      options.headers = data.getHeaders();
      request = http.request(url, options, (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            resolve({ status: res.statusCode, data: parsed });
          } catch (e) {
            resolve({ status: res.statusCode, data: body });
          }
        });
      });
      
      data.pipe(request);
    } else {
      if (data) {
        const jsonData = JSON.stringify(data);
        options.headers['Content-Type'] = 'application/json';
        options.headers['Content-Length'] = Buffer.byteLength(jsonData);
      }
      
      request = http.request(url, options, (res) => {
        let body = '';
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            resolve({ status: res.statusCode, data: parsed });
          } catch (e) {
            resolve({ status: res.statusCode, data: body });
          }
        });
      });
      
      if (data) {
        request.write(JSON.stringify(data));
      }
    }
    
    request.on('error', reject);
    request.end();
  });
}

async function checkStatus() {
  try {
    const response = await makeRequest('GET', '/health');
    if (response.status === 200) {
      console.log('✓ API is running');
      console.log('Status:', response.data.status);
      console.log('Timestamp:', response.data.timestamp);
    } else {
      console.error('✗ API returned error:', response.data);
    }
  } catch (error) {
    console.error('✗ Failed to connect to API:', error.message);
    console.error('Make sure the server is running: npm start');
  }
}

async function getConfig() {
  try {
    const response = await makeRequest('GET', '/api/config');
    if (response.status === 200) {
      console.log('\nCurrent Configuration:');
      console.log('AI Provider:', response.data.ai_provider_name);
      console.log('AI Timeout:', response.data.ai_timeout, 'ms');
      console.log('MCP Enabled:', response.data.mcp_enabled);
    } else {
      console.error('✗ Failed to get config:', response.data);
    }
  } catch (error) {
    console.error('✗ Error:', error.message);
  }
}

async function evaluateProject(zipFile, name, codeType, mcpServer = null) {
  if (!fs.existsSync(zipFile)) {
    console.error(`✗ File not found: ${zipFile}`);
    return;
  }

  const validCodeTypes = ['NODE', 'REACT', 'FULLSTACK'];
  if (!validCodeTypes.includes(codeType.toUpperCase())) {
    console.error(`✗ Invalid codeType: ${codeType}. Must be one of: ${validCodeTypes.join(', ')}`);
    return;
  }

  console.log(`\nEvaluating project: ${zipFile}`);
  console.log(`Candidate: ${name}`);
  console.log(`Code Type: ${codeType.toUpperCase()}`);
  if (mcpServer) {
    console.log(`MCP Server: ${mcpServer}`);
  }
  console.log('Please wait...\n');

  try {
    const form = new FormData();
    form.append('project', fs.createReadStream(zipFile));
    form.append('name', name);
    form.append('codeType', codeType.toUpperCase());
    if (mcpServer) {
      form.append('mcpServer', mcpServer);
    }

    const response = await makeRequest('POST', '/api/evaluate', form);
    
    if (response.status === 200 && response.data.success) {
      console.log('✓ Evaluation completed successfully!\n');
      console.log('='.repeat(60));
      console.log('EVALUATION RESULTS');
      console.log('='.repeat(60));
      console.log(`Candidate: ${response.data.candidate}`);
      console.log(`Code Type: ${response.data.code_type}`);
      console.log(`AI Provider: ${response.data.ai_provider}`);
      console.log(`Overall Score: ${response.data.evaluation.overall_score}/100\n`);
      
      console.log('Scores:');
      Object.entries(response.data.evaluation.scores).forEach(([key, value]) => {
        console.log(`  ${key}: ${value}`);
      });
      
      console.log('\nStrengths:');
      response.data.evaluation.strengths.forEach((strength, i) => {
        console.log(`  ${i + 1}. ${strength}`);
      });
      
      console.log('\nWeaknesses:');
      response.data.evaluation.weaknesses.forEach((weakness, i) => {
        console.log(`  ${i + 1}. ${weakness}`);
      });
      
      if (response.data.evaluation.technical_highlights) {
        console.log('\nTechnical Highlights:');
        Object.entries(response.data.evaluation.technical_highlights).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            console.log(`  ${key}: ${value.join(', ')}`);
          } else {
            console.log(`  ${key}: ${value}`);
          }
        });
      }
      
      console.log(`\nRecommendation: ${response.data.evaluation.recommendation}`);
      
      if (response.data.evaluation.detailed_feedback) {
        console.log('\nDetailed Feedback:');
        console.log(response.data.evaluation.detailed_feedback);
      }
      
      console.log('\n' + '='.repeat(60));
    } else {
      console.error('✗ Evaluation failed:', response.data.error || response.data);
    }
  } catch (error) {
    console.error('✗ Error during evaluation:', error.message);
  }
}

async function listEvaluations() {
  try {
    const response = await makeRequest('GET', '/api/evaluations');
    if (response.status === 200) {
      console.log(`\nTotal Evaluations: ${response.data.count}\n`);
      if (response.data.evaluations.length === 0) {
        console.log('No evaluations found.');
      } else {
        response.data.evaluations.forEach((eval, i) => {
          console.log(`${i + 1}. ${eval.candidate} (${eval.code_type}) - ${eval.timestamp}`);
          console.log(`   Identifier: ${eval.identifier}\n`);
        });
      }
    } else {
      console.error('✗ Failed to list evaluations:', response.data);
    }
  } catch (error) {
    console.error('✗ Error:', error.message);
  }
}

async function getEvaluation(identifier) {
  try {
    const response = await makeRequest('GET', `/api/evaluation/${identifier}`);
    if (response.status === 200) {
      console.log('\n' + '='.repeat(60));
      console.log('EVALUATION DETAILS');
      console.log('='.repeat(60));
      console.log(`Candidate: ${response.data.candidate}`);
      console.log(`Code Type: ${response.data.code_type}`);
      console.log(`Timestamp: ${response.data.timestamp}`);
      console.log(`Overall Score: ${response.data.evaluation.overall_score}/100\n`);
      console.log(JSON.stringify(response.data.evaluation, null, 2));
      console.log('\n' + '='.repeat(60));
    } else {
      console.error('✗ Failed to get evaluation:', response.data);
    }
  } catch (error) {
    console.error('✗ Error:', error.message);
  }
}

// Main CLI handler
const command = process.argv[2];

switch (command) {
  case 'status':
    checkStatus();
    break;
    
  case 'config':
    getConfig();
    break;
    
  case 'evaluate':
    const zipFile = process.argv[3];
    const name = process.argv[4];
    const codeType = process.argv[5];
    const mcpServer = process.argv[6] || null;
    
    if (!zipFile || !name || !codeType) {
      console.error('Usage: node test-client.js evaluate <zipfile> "<name>" <codeType> [mcpServer]');
      console.error('Example: node test-client.js evaluate project.zip "John Doe" NODE');
      console.error('Example: node test-client.js evaluate frontend.zip "Jane Smith" REACT slack');
      process.exit(1);
    }
    
    evaluateProject(zipFile, name, codeType, mcpServer);
    break;
    
  case 'list':
    listEvaluations();
    break;
    
  case 'get':
    const identifier = process.argv[3];
    if (!identifier) {
      console.error('Usage: node test-client.js get <identifier>');
      process.exit(1);
    }
    getEvaluation(identifier);
    break;
    
  default:
    console.log('Interview Evaluation API - Test Client');
    console.log('\nUsage:');
    console.log('  node test-client.js status                    - Check API health');
    console.log('  node test-client.js config                    - Get API configuration');
    console.log('  node test-client.js evaluate <zip> "<name>" <type> [mcp]  - Evaluate project');
    console.log('    <type> must be: NODE, REACT, or FULLSTACK');
    console.log('  node test-client.js list                      - List all evaluations');
    console.log('  node test-client.js get <identifier>          - Get specific evaluation');
    console.log('\nExamples:');
    console.log('  node test-client.js evaluate project.zip "John Doe" NODE');
    console.log('  node test-client.js evaluate frontend.zip "Jane Smith" REACT slack');
    console.log('  node test-client.js evaluate fullstack.zip "Bob Wilson" FULLSTACK');
    break;
}

