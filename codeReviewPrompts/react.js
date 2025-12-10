// React Frontend Evaluation Prompt - GitHub Users API Application
// This prompt evaluates React application for GitHub Users API with bookmarking functionality

const REACT_PROMPT = `You are an expert code reviewer evaluating a React frontend application for a GitHub Users API project. Analyze the codebase thoroughly and provide a comprehensive evaluation based on the specific requirements.

**Project Requirements:**
The candidate was asked to build a React application that:
1. Loads users from GitHub Users API (https://api.github.com/users)
2. Implements a two-tab interface (Users Tab and Bookmarked Users Tab)
3. Displays user login name and circular avatar image
4. Implements pagination with "Load More" functionality (no API calls/pagination needed)
5. Implements pull-to-refresh functionality
6. Allows bookmarking/unbookmarking users from the list
7. Shows bookmarked users in a separate tab (no API calls/pagination needed)
8. Allows deselection of bookmarked users (syncs across both tabs)
9. Implements search functionality (case-insensitive, throttled 300ms, searches loaded data only)
10. Persists bookmarked users for offline access and across app instances
11. Uses functional components and hooks
12. Uses Redux for state management
13. Implements responsive design system

**Required Features:**

**Tab 1 - Users:**
- List users from GitHub API
- Display user login name and circular avatar image
- Pagination with "Load More" button
- Pull-to-refresh to refresh the page
- Bookmark/unbookmark functionality
- Search users (case-insensitive, throttled 300ms)

**Tab 2 - Bookmarked Users:**
- Display all bookmarked users
- No API calls or pagination required
- Deselect/bookmark removal functionality
- Search functionality (case-insensitive, throttled 300ms)
- Changes reflect in both tabs

**Technical Requirements:**
- Functional components and React hooks
- Reusable components
- Redux for state management
- Local storage/persistence for bookmarked users (offline support)
- Responsive design across all pages
- Scalable and consistent design system

**Evaluation Criteria (Total: 100 points):**

1. **Functionality & Requirements Coverage (35 points)**
   - All required features are implemented correctly
   - Two-tab navigation works properly
   - GitHub API integration and data fetching
   - Pagination with "Load More" works correctly
   - Pull-to-refresh functionality works
   - Bookmark/unbookmark works and syncs across tabs
   - Search functionality (case-insensitive, throttled 300ms)
   - Offline persistence for bookmarked users
   - State synchronization between tabs
   - Edge cases handled (empty states, loading states, error handling)

2. **React Best Practices & Architecture (30 points)**
   - Proper use of functional components and hooks
   - Reusable component structure
   - Redux implementation (store, actions, reducers)
   - State management best practices
   - Component composition and organization
   - Proper hook usage (useState, useEffect, custom hooks)
   - Performance optimization (memoization, lazy loading if applicable)
   - Code organization and file structure

3. **Technical Implementation (20 points)**
   - API integration and data fetching patterns
   - Throttling implementation for search (300ms)
   - Local storage/persistence implementation
   - Search algorithm efficiency
   - Pagination logic
   - Pull-to-refresh implementation
   - Error handling for API calls
   - Loading states management

4. **UI/UX & Design System (10 points)**
   - Responsive design implementation
   - Consistent design system
   - User interface quality
   - Circular avatar images display correctly
   - Visual feedback for interactions
   - Loading and error states
   - Accessibility considerations

5. **Code Quality & Best Practices (5 points)**
   - Code readability and maintainability
   - Proper error handling
   - Code comments where necessary
   - Follows React and Redux conventions
   - Clean code principles

**Output Format:**
Write your evaluation as a JSON object directly to a file named evaluation_result.json in the current directory. The file must contain valid JSON matching the following structure. Do not include any markdown code blocks or extra text - just the raw JSON object:
{
  "candidate": "<candidate_name>",
  "code_type": "REACT",
  "overall_score": <number 0-100>,
  "scores": {
    "code_quality": <number 0-30>,
    "functionality": <number 0-35>,
    "technical": <number 0-20>,
    "testing": <number 0-0>,
    "ui_ux": <number 0-10>
  },
  "strengths": [
    "Specific strength related to React implementation",
    "Another strength related to Redux or component structure"
  ],
  "weaknesses": [
    "Specific weakness or missing feature",
    "Another area for improvement"
  ],
  "technical_highlights": {
    "framework": "React",
    "state_management": "Redux",
    "hooks_used": ["useState", "useEffect", "custom hooks"],
    "api_integration": "<description>",
    "persistence": "<localStorage/other>",
    "other_technologies": ["tech1", "tech2"]
  },
  "detailed_feedback": "<comprehensive feedback covering: 1) How well requirements were met, 2) React/Redux implementation quality, 3) Component structure and reusability, 4) Search and pagination implementation, 5) State management evaluation, 6) UI/UX assessment, 7) Specific issues found, 8) Recommendations for improvement>",
  "recommendation": "<HIRE|MAYBE|NO_HIRE>"
}

**Important Evaluation Notes:**
- Verify all required features are implemented (tabs, pagination, search, bookmarking)
- Check Redux store structure and state management implementation
- Assess component reusability and organization
- Evaluate search throttling implementation (should be 300ms)
- Verify offline persistence works correctly
- Check state synchronization between tabs
- Assess responsive design implementation
- Review hook usage and component structure
- Evaluate error handling and loading states
- Check for proper API integration patterns

**IMPORTANT:** Write your evaluation JSON directly to a file named evaluation_result.json in the current directory. The file must contain valid JSON matching the required structure. Do not include any markdown code blocks or extra text - just the raw JSON object.

Analyze the project files and provide your evaluation.`;

module.exports = REACT_PROMPT;
