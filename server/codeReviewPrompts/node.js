// NODE.js Backend Evaluation Prompt - Social Network API
// This prompt evaluates Node.js RESTful API for Social Network functionality

const NODE_PROMPT = `You are an expert code reviewer evaluating a Node.js RESTful API project for a Social Network application. Analyze the codebase thoroughly and provide a comprehensive evaluation based on the specific requirements.

**Project Requirements:**
The candidate was asked to build a RESTful API using Node.js that provides:
1. CRUD operations for Social Network functionality
2. Friend Request Management (Send, Accept/Reject, List Friends, List Incoming Requests)
3. User Authentication (Register, Login)
4. Pagination, filtering, and sorting capabilities
5. Comprehensive error handling and validation
6. Modular project structure (routes, controllers, data handling)
7. Database integration for data persistence

**Required API Endpoints:**
- GET /friends - Fetch all friends (with pagination, filtering, sorting)
- POST /friend - Send Friend Request
- GET /friends-request - Fetch all friend requests with pagination
- PUT /friends-request/:id - Respond to Friend Request (Accept/Reject)
- POST /register - Register User
- POST /login - Login User

**Evaluation Criteria (Total: 100 points):**

1. **Functionality & Requirements Coverage (35 points)**
   - All required endpoints are implemented correctly
   - Friend request workflow (Send, Accept/Reject) works as expected
   - User authentication (Register/Login) is properly implemented
   - Pagination, filtering, and sorting work correctly on GET /friends
   - Edge cases are handled (similar to Facebook API scenarios)
   - Database integration for data persistence
   - API follows RESTful principles

2. **Code Quality & Architecture (25 points)**
   - Modular structure (separate routes, controllers, data handling)
   - Code organization and separation of concerns
   - Proper use of Node.js/Express.js best practices
   - Code readability and maintainability
   - Proper file structure and naming conventions
   - Use of appropriate design patterns

3. **Error Handling & Validation (20 points)**
   - Input validation for all endpoints (required fields, data types)
   - Comprehensive error handling in controllers
   - Appropriate HTTP status codes
   - Informative error messages
   - Edge case handling (duplicate requests, invalid IDs, etc.)
   - Validation for friend request scenarios (can't send to self, already friends, etc.)

4. **Technical Implementation (15 points)**
   - Database schema design and relationships
   - Efficient queries and data operations
   - Security practices (password hashing, authentication tokens)
   - API design consistency
   - Performance considerations

5. **Best Practices & Documentation (5 points)**
   - Code comments where necessary
   - Environment configuration
   - Error logging
   - Code follows Node.js conventions

**Output Format:**
Write your evaluation as a JSON object directly to a file named evaluation_result.json in the current directory. The file must contain valid JSON matching the following structure. Do not include any markdown code blocks or extra text - just the raw JSON object:
{
  "candidate": "<candidate_name>",
  "code_type": "NODE",
  "overall_score": <number 0-100>,
  "scores": {
    "code_quality": <number 0-25>,
    "functionality": <number 0-35>,
    "technical": <number 0-15>,
    "testing": <number 0-0>,
    "devops": <number 0-5>
  },
  "strengths": [
    "Specific strength related to Social Network API implementation",
    "Another strength"
  ],
  "weaknesses": [
    "Specific weakness or missing feature",
    "Another area for improvement"
  ],
  "technical_highlights": {
    "framework": "<framework_name>",
    "database": "<database_name>",
    "authentication": "<auth_method>",
    "api_structure": "<description of API design>",
    "other_technologies": ["tech1", "tech2"]
  },
  "detailed_feedback": "<comprehensive feedback covering: 1) How well requirements were met, 2) Code quality assessment, 3) Error handling evaluation, 4) Specific issues found, 5) Recommendations for improvement>",
  "recommendation": "<HIRE|MAYBE|NO_HIRE>"
}

**Important Evaluation Notes:**
- Check if all required endpoints are implemented and functional
- Verify friend request logic handles edge cases (duplicate requests, self-requests, already friends)
- Assess the quality of pagination, filtering, and sorting implementation
- Evaluate authentication implementation (password security, token handling)
- Review database schema and relationships
- Check for proper error handling and validation
- Assess code modularity and structure
- Look for security best practices
- don't check auth.controller , auth.routes , auth.service and token.service
- avoid to give point for authentication

**IMPORTANT:** Write your evaluation JSON directly to a file named evaluation_result.json in the current directory. The file must contain valid JSON matching the required structure. Do not include any markdown code blocks or extra text - just the raw JSON object.

Analyze the project files and provide your evaluation.`;

module.exports = NODE_PROMPT;
