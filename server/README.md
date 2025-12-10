# Interview Evaluation API

Automated interview project evaluation with specialized prompts for Node.js and React code reviews.

## 🚀 Quick Start

\`\`\`bash
# 1. Install dependencies
npm install

# 2. Install AI CLI (choose one)
# For Gemini:
npm install -g @google/generative-ai-cli
gemini config

# For Qwen:
npm install -g @qwen-code/qwen-code
export QWEN_API_KEY="your_api_key_here"

# For Claude:
npm install -g @anthropic-ai/claude-cli
claude auth

# 3. Configure environment (optional)
cp .env.example .env  # Edit .env with your settings

# 4. Start server
npm start

# 5. Test
node test-client.js status
node test-client.js evaluate project.zip "John Doe" NODE
\`\`\`

**Development Mode:**
\`\`\`bash
npm run dev  # Uses nodemon for auto-reload
\`\`\`

## 📋 API Parameters

### POST /api/evaluate

**Required Fields:**
- \`project\` (file): ZIP file of the project
- \`name\` (string): Candidate name
- \`codeType\` (string): Type of code - **NODE**, **REACT**, or **FULLSTACK**

**Optional Fields:**
- \`mcpServer\` (string): MCP server name to send results
- \`prompt\` (string): Custom evaluation prompt (overrides default)

## 🎯 Code Types

### 1. NODE (Backend)
Evaluates Node.js backend projects focusing on:
- Express.js/framework usage
- API design (REST/GraphQL)
- Database implementation
- Authentication/authorization
- Middleware and error handling
- Security practices
- Testing (Jest, Mocha)

### 2. REACT (Frontend)
Evaluates React frontend projects focusing on:
- Component architecture
- Hooks usage (useState, useEffect, custom hooks)
- State management (Context API, Redux, Zustand)
- Performance optimization
- Routing (React Router)
- Testing (React Testing Library)
- UI/UX quality

### 3. FULLSTACK (Full-Stack)
Evaluates full-stack applications combining both frontend and backend:
- Integration between frontend and backend
- API design and consumption
- Data flow and state management
- Authentication/authorization across stack
- Error handling on both layers
- Testing strategies for both layers
- Deployment and DevOps considerations

## 📡 API Endpoints

### 1. Health Check

Check if the API server is running.

\`\`\`bash
curl http://localhost:3000/health
\`\`\`

**Response:**
\`\`\`json
{
  "status": "ok",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
\`\`\`

---

### 2. Get Configuration

Get current API configuration including AI provider settings.

\`\`\`bash
curl http://localhost:3000/api/config
\`\`\`

**Response:**
\`\`\`json
{
  "ai_provider": "GEMINI",
  "ai_provider_name": "Gemini",
  "ai_timeout": 600000,
  "mcp_enabled": true,
  "port": 3000
}
\`\`\`

---

### 3. Evaluate Project

Submit a project ZIP file for AI evaluation.

**Basic Node.js Evaluation:**
\`\`\`bash
curl -X POST http://localhost:3000/api/evaluate \\
  -F "project=@backend-project.zip" \\
  -F "name=John Doe" \\
  -F "codeType=NODE"
\`\`\`

**React Evaluation:**
\`\`\`bash
curl -X POST http://localhost:3000/api/evaluate \\
  -F "project=@react-app.zip" \\
  -F "name=Jane Smith" \\
  -F "codeType=REACT"
\`\`\`

**Full-Stack Evaluation:**
\`\`\`bash
curl -X POST http://localhost:3000/api/evaluate \\
  -F "project=@fullstack-app.zip" \\
  -F "name=Bob Wilson" \\
  -F "codeType=FULLSTACK"
\`\`\`

**With MCP Server:**
\`\`\`bash
curl -X POST http://localhost:3000/api/evaluate \\
  -F "project=@react-app.zip" \\
  -F "name=Jane Smith" \\
  -F "codeType=REACT" \\
  -F "mcpServer=slack"
\`\`\`

**With Custom Prompt:**
\`\`\`bash
curl -X POST http://localhost:3000/api/evaluate \\
  -F "project=@project.zip" \\
  -F "name=Alice Johnson" \\
  -F "codeType=NODE" \\
  -F "prompt=Focus on GraphQL implementation and database optimization..."
\`\`\`

**Parameters:**
- \`project\` (file, required): ZIP file of the project
- \`name\` (string, required): Candidate name
- \`codeType\` (string, required): Type of code - **NODE**, **REACT**, or **FULLSTACK**
- \`mcpServer\` (string, optional): MCP server name to send results
- \`prompt\` (string, optional): Custom evaluation prompt (overrides default)

**Response:** See [Response Format](#-response-format) section below.

---

### 4. List All Evaluations

Get a list of all evaluations.

\`\`\`bash
curl http://localhost:3000/api/evaluations
\`\`\`

**Response:**
\`\`\`json
{
  "count": 2,
  "evaluations": [
    {
      "candidate": "John Doe",
      "code_type": "NODE",
      "timestamp": "2024-01-01T12:00:00.000Z",
      "identifier": "John_Doe_1704110400000"
    },
    {
      "candidate": "Jane Smith",
      "code_type": "REACT",
      "timestamp": "2024-01-01T13:00:00.000Z",
      "identifier": "Jane_Smith_1704113600000"
    }
  ]
}
\`\`\`

---

### 5. Get Specific Evaluation

Get detailed evaluation results by identifier.

\`\`\`bash
curl http://localhost:3000/api/evaluation/John_Doe_1704110400000
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "candidate": "John Doe",
  "code_type": "NODE",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "evaluation": {
    "candidate": "John Doe",
    "code_type": "NODE",
    "overall_score": 85,
    "scores": {
      "code_quality": 25,
      "functionality": 28,
      "technical": 18,
      "testing": 7,
      "devops": 7
    },
    "strengths": [
      "Well-structured Express.js application",
      "Proper error handling middleware"
    ],
    "weaknesses": [
      "Missing input validation on some routes",
      "Limited test coverage"
    ],
    "technical_highlights": {
      "framework": "Express.js",
      "database": "MongoDB",
      "authentication": "JWT"
    },
    "detailed_feedback": "...",
    "recommendation": "HIRE"
  }
}
\`\`\`

---

### 6. Manual Cleanup

Manually trigger cleanup of old evaluations and uploads. The cleanup removes files older than the specified retention period.

\`\`\`bash
curl -X POST http://localhost:3000/api/cleanup \
  -H "Content-Type: application/json" \
  -d '{"retentionDays": 1}'
\`\`\`

**Parameters:**
- \`retentionDays\` (number, optional): Number of days to retain files. Defaults to configured value.

**Response:**
\`\`\`json
{
  "success": true,
  "message": "Cleanup completed: 5 items deleted, 0 errors",
  "deletedCount": 5,
  "errorCount": 0,
  "timestamp": "2024-01-01T12:00:00.000Z"
}
\`\`\`

**Note:** Cleanup runs automatically via cron job (default: daily at 2 AM UTC). This endpoint allows manual triggering.

## 🧪 Testing with Test Client

\`\`\`bash
# Check API status
node test-client.js status

# Evaluate Node.js project
node test-client.js evaluate backend.zip "John Doe" NODE

# Evaluate React project with MCP
node test-client.js evaluate frontend.zip "Jane Smith" REACT slack

# Evaluate Full-Stack project
node test-client.js evaluate fullstack.zip "Bob Wilson" FULLSTACK
\`\`\`

## 📊 Response Format

\`\`\`json
{
  "success": true,
  "candidate": "John Doe",
  "code_type": "NODE",
  "ai_provider": "Gemini",
  "evaluation": {
    "candidate": "John Doe",
    "code_type": "NODE",
    "overall_score": 85,
    "scores": {
      "code_quality": 25,
      "functionality": 28,
      "technical": 18,
      "testing": 7,
      "devops": 7
    },
    "strengths": [
      "Well-structured Express.js application",
      "Proper error handling middleware"
    ],
    "weaknesses": [
      "Missing input validation on some routes",
      "Limited test coverage"
    ],
    "technical_highlights": {
      "framework": "Express.js",
      "database": "MongoDB",
      "authentication": "JWT"
    },
    "detailed_feedback": "...",
    "recommendation": "HIRE"
  }
}
\`\`\`

## 🔧 Configuration

Edit \`.env\` file:

\`\`\`bash
# AI Provider
AI_PROVIDER=GEMINI      # GEMINI, CLAUDE, QWEN, or CUSTOM

# Timeout (milliseconds)
AI_TIMEOUT=600000       # 10 minutes

# MCP
MCP_ENABLED=true
SLACK_WEBHOOK_URL=      # Optional: Slack webhook URL for notifications
ERROR_NOTIFICATIONS_ENABLED=true  # Enable/disable error notifications

# Server
PORT=3000               # Server port

# Cleanup Configuration
CLEANUP_ENABLED=true    # Enable automatic cleanup (default: true)
CLEANUP_SCHEDULE=0 2 * * *  # Cron schedule (default: daily at 2 AM UTC)
CLEANUP_RETENTION_DAYS=1    # Days to retain files before cleanup (default: 1)

# Custom AI Provider (if AI_PROVIDER=CUSTOM)
CUSTOM_AI_COMMAND=      # Command to run custom AI CLI
CUSTOM_AI_ARGS=         # Comma-separated arguments for custom AI CLI
\`\`\`

## 📁 Project Structure

\`\`\`
├── index.js                     # Main API server entry point
├── config.js                    # AI provider configuration
├── prompts.js                   # Prompt loader (loads from prompts/ directory)
├── prompts/                     # Code-type specific prompt files
│   ├── node.js                  # Node.js evaluation prompt (edit this)
│   ├── react.js                 # React evaluation prompt (edit this)
│   └── fullstack.js             # Full-stack evaluation prompt
├── aiExecutor.js                # AI CLI execution module
├── fileProcessor.js             # ZIP extraction and file processing
├── package.json                 # Dependencies
├── .env                         # Environment variables
├── controllers/                 # Route handlers
│   ├── cleanupController.js     # Cleanup operations controller
│   ├── configController.js
│   ├── evaluationController.js
│   └── healthController.js
├── services/                    # Business logic layer
│   ├── cleanupService.js        # Cleanup service for old evaluations
│   ├── configService.js
│   ├── evaluationService.js
│   └── slackService.js          # Slack/MCP integration service
├── middleware/                  # Express middleware
│   ├── errorHandler.js          # Centralized error handling
│   ├── notFound.js              # 404 handler
│   ├── upload.js                # Multer file upload config
│   └── validator.js             # Joi validation schemas
├── routes/                      # Route definitions
│   ├── index.js                 # Central route aggregator
│   ├── cleanupRoutes.js         # Cleanup endpoint routes
│   ├── configRoutes.js
│   ├── evaluationRoutes.js
│   ├── evaluationDetailRoutes.js
│   └── healthRoutes.js
├── errors/                      # Custom error classes
│   └── AppError.js
├── utils/                       # Helper functions
│   ├── cronJobs.js              # Scheduled cleanup jobs
│   └── helpers.js
├── uploads/                     # Temporary uploads
├── evaluations/                 # Evaluation results
│   └── username_timestamp/
│       ├── project files...
│       └── evaluation_result.json
├── samples/                     # Sample projects for testing
│   ├── node-sample.zip
│   └── react-sample.zip
└── test-client.js               # Test client
\`\`\`

## 🎯 Evaluation Criteria by Type

### NODE.js Projects
1. Code Quality & Architecture (30 pts)
2. Backend Functionality (30 pts)
3. Technical Implementation (20 pts)
4. Testing & QA (10 pts)
5. DevOps & Best Practices (10 pts)

### React Projects
1. Code Quality & Architecture (30 pts)
2. React Best Practices (30 pts)
3. Technical Implementation (20 pts)
4. Testing (10 pts)
5. UI/UX & Polish (10 pts)

### Full-Stack Projects
1. Code Quality & Architecture (30 pts)
2. Full-Stack Functionality (30 pts)
3. Technical Implementation (20 pts)
4. Testing (10 pts)
5. DevOps & Best Practices (10 pts)


## 🔄 Workflow

1. **Upload** → API receives ZIP + name + codeType
2. **Validation** → Joi middleware validates request data
3. **Unzip** → Extracts project to evaluations directory
4. **AI Evaluation** → Uses code-type-specific prompt
5. **Analysis** → AI analyzes and saves evaluation_result.json
6. **MCP** → (Optional) Sends to MCP server
7. **Response** → Returns detailed evaluation
8. **Cleanup** → Automatic cleanup removes old files based on retention policy

## 🏗️ Architecture

The application follows a layered architecture pattern:

- **Routes**: Define API endpoints and apply middleware
- **Controllers**: Handle HTTP requests/responses, call services
- **Services**: Contain business logic and data operations
- **Middleware**: Request validation (Joi), error handling, file uploads
- **Errors**: Custom error classes for consistent error handling
- **Utils**: Reusable helper functions (cron jobs, helpers)

### Request Flow

\`\`\`
Request → Routes → Middleware (Validation) → Controller → Service → Response
                                                              ↓
                                                         Error Handler
\`\`\`

### Background Jobs

- **Cleanup Job**: Scheduled cron job that automatically removes old evaluation files and uploads based on retention policy
  - Default schedule: Daily at 2 AM UTC
  - Configurable via \`CLEANUP_SCHEDULE\` environment variable
  - Can be manually triggered via \`POST /api/cleanup\` endpoint

## ⚙️ Switching AI Providers

Just update \`.env\`:
\`\`\`bash
AI_PROVIDER=GEMINI  # Use Gemini (default)
AI_PROVIDER=CLAUDE  # Switch to Claude
AI_PROVIDER=QWEN    # Switch to Qwen
AI_PROVIDER=CUSTOM  # Use custom AI provider
\`\`\`

### Installing AI CLI Tools

**Gemini:**
\`\`\`bash
npm install -g @google/generative-ai-cli
gemini config
\`\`\`

**Claude:**
\`\`\`bash
npm install -g @anthropic-ai/claude-cli
claude auth
\`\`\`

**Qwen:**
\`\`\`bash
npm install -g @qwen-code/qwen-code
export QWEN_API_KEY="your_api_key_here"
qwen --version
\`\`\`