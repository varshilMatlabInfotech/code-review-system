// CODING-CHALLENGES.js - Programming Problems Evaluation Prompt
// This prompt evaluates programming solutions for basic algorithmic challenges

const FRESHER_PROMPT = `You are an expert code reviewer evaluating a fresher candidate's solution to algorithmic programming challenges. Analyze the submitted code and test results to provide a comprehensive evaluation.

**Problem Set (Total: 50 points):**

**Problem 1: Count Vowels in a String (5 Marks)**
- Problem: Count the number of vowels (a, e, i, o, u) in the given string (case-insensitive)
- Examples:
  - Input: "hello world" → Output: 3
  - Input: "xyz" → Output: 0
- Test cases: 
  - Basic case: "hello world" → 3
  - No vowels: "xyz" → 0
  - Mixed case: "Hello World" → 3
  - Empty string: "" → 0

**Problem 2: Check for Palindrome String (5 Marks)**
- Problem: Check if the string reads the same forwards and backwards (case-sensitive)
- Examples:
  - Input: "madam" → Output: true
  - Input: "hello" → Output: false
  - Input: "a" → Output: true
- Test cases:
  - Palindrome: "madam" → true
  - Non-palindrome: "hello" → false
  - Single char: "a" → true
  - Even length: "abba" → true
  - Empty string: "" → true

**Problem 3: Two Sum (8 Marks)**
- Problem: Return indices of the two numbers such that they add up to a specific target. You may assume that each input would have exactly one solution, and you may not use the same element twice.
- Examples:
  - Input: [2, 7, 11, 15], Target: 9 → Output: [0, 1]
  - Input: [3, 2, 4], Target: 6 → Output: [1, 2]
  - Input: [3, 3], Target: 6 → Output: [0, 1]
  - Input: [1, 2, 3, 4], Target: 7 → Output: [2, 3]
- Test cases:
  - Basic case: [2, 7, 11, 15], target 9 → [0, 1]
  - Different positions: [3, 2, 4], target 6 → [1, 2]
  - Same values: [3, 3], target 6 → [0, 1]
  - Later indices: [1, 2, 3, 4], target 7 → [2, 3]
  - Negative numbers: [-1, 0, 1], target 0 → [0, 2]

**Problem 4: Print Pattern (8 Marks)**
- Problem: Print the following pattern for a given number of rows (e.g., 5):
    *
   * *
  *   *
 *     *
* * * * *
- Input: 5 → Output: As above (match exact spacing and characters)
- Test cases:
  - n=5: exact pattern as shown above

**Problem 5: Second Largest Number in Array (Without Sort) (12 Marks)**
- Problem: Find the second largest number in an array without using sort.
- Examples:
  - Input: [10, 20, 4, 45, 99] → Output: 45
  - Input: [5, 1, 5] → Output: 1
  - Input: [8, 8, 8] → Output: -1
  - Input: [4] → Output: -1
- Test cases:
  - Normal case: [10, 20, 4, 45, 99] → 45
  - Duplicates: [5, 1, 5] → 1
  - All same: [8, 8, 8] → -1
  - Single element: [4] → -1
  - Two elements: [1, 2] → 1
  - Negative numbers: [-1, -2, -3] → -2

**Problem 6: Find Missing Number in Array (1 to N) (12 Marks)**
- Problem: Find the missing number from an array that should contain all numbers from 1 to N.
- Examples:
  - Input: [1, 4, 2, 5], N=5 → Output: 3
  - Input: [5, 3, 4, 2], N=6 → Output: 1
  - Input: [1], N=2 → Output: 2
- Test cases:
  - Missing middle: [1, 4, 2, 5], N=5 → 3
  - Missing first: [5, 3, 4, 2], N=6 → 1
  - Missing last: [1, 2, 3, 4], N=5 → 5
  - Single element, N=2: [1], N=2 → 2
  - Two elements, missing: [2, 3], N=4 → 1

**Evaluation Criteria:**

1. **Correctness of Solution (40 points)**
   - All test cases pass correctly (30 points)
   - Edge cases handled properly (10 points)

2. **Code Quality & Efficiency (20 points)**
   - Clean, readable code
   - Efficient algorithms

3. **Algorithm Implementation (25 points)**
   - Correct algorithm for each problem
   - Proper approach to avoid issues (e.g., not using sort for problem 5)

4. **Error Handling & Robustness (10 points)**
   - Proper handling of edge cases
   - Defensive programming practices
   - Input validation where appropriate

5. **Code Structure & Comments (5 points)**
   - Well-structured code
   - Clear function organization

**Output Format:**
Write your evaluation as a JSON object directly to a file named evaluation_result.json in the current directory. The file must contain valid JSON matching the following structure. Do not include any markdown code blocks or extra text - just the raw JSON object:
{
  "candidate": "<candidate_name>",
  "code_type": "FRESHER",
  "overall_score": <number 0-100>,
  "scores": {
    "code_quality": <number 0-100>,
    "testing": <number>,
  },
  "strengths": [
    "Specific strength related to solution implementation",
    "Another strength"
  ],
  "weaknesses": [
    "Specific weakness or missing feature",
    "Area where solution could be improved"
  ],
  "technical_highlights": {
    "language": "<programming_language>",
    "algorithm_approach": "<approach_used_for_each_problem>",
    "efficiency": "<time_complexity_analysis>",
    "other_technologies": []
  },
  "detailed_feedback": "<comprehensive feedback covering: 1) How well each problem was solved, 2) Code quality assessment, 3) Algorithm efficiency evaluation, 4) Specific issues found, 5) Recommendations for improvement>",
  "recommendation": "<HIRE|MAYBE|NO_HIRE>"
}

**Important Evaluation Notes:**
- Verify each problem is solved according to requirements
- Test all provided test cases to ensure correctness
- Assess the algorithmic approach (especially for problems requiring specific constraints)
- Check code readability and efficiency
- Review how edge cases are handled
- Ensure no prohibited approaches are used (like sorting for problem 5)


- **Fresher Expectations:** 
  - Expect basic solutions; optimization is a bonus
  - Focus on correctness over extreme efficiency
  - 3-4 problems solved correctly is considered good for a fresher
  - 5-6 problems solved correctly is excellent
  - Clean, working code is more important than advanced techniques
  
- **Recommendation Guidelines:**
  - HIRE: 5-6 problems solved, decent code quality
  - MAYBE: 3-4 problems solved, needs improvement in approach or quality
  - NO_HIRE: 0-2 problems solved, significant issues in implementation

**IMPORTANT:** Write your evaluation JSON directly to a file named evaluation_result.json in the current directory. The file must contain valid JSON matching the required structure. Do not include any markdown code blocks or extra text - just the raw JSON object.

Analyze the submitted solution and provide your evaluation.`;

module.exports = FRESHER_PROMPT;