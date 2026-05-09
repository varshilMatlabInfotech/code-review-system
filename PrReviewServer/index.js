const express = require('express');
const { Octokit } = require('@octokit/rest');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { getEnhancedReviewPrompt } = require('./reviewPrompt');
require('dotenv').config();

const app = express();
app.use(express.json());

function parseGitHubUrls(repoUrl, prLink) {
    const repoMatch = repoUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/);
    const prMatch = prLink.match(/pull\/(\d+)/);

    if (!repoMatch || !prMatch) {
        throw new Error('Invalid GitHub URLs');
    }

    return {
        owner: repoMatch[1],
        repo: repoMatch[2].replace('.git', ''),
        prNumber: parseInt(prMatch[1])
    };
}

function buildPRContext(prData, files) {
    return `
PR #${prData.number}: ${prData.title}
Description: ${prData.body || 'No description provided'}
Author: ${prData.user.login}
Base Branch: ${prData.base.ref}
Head Branch: ${prData.head.ref}
Files Changed: ${files.length}

=== CHANGES ===
${files.map(f => `
File: ${f.filename}
Status: ${f.status}
Additions: +${f.additions} | Deletions: -${f.deletions}

${f.patch || 'Binary file or no diff available'}
`).join('\n---\n')}
`;
}

async function runGeminiReview(prContext, prReviewPrompt) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error('GEMINI_API_KEY not set in environment');
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const baseReviewPrompt = getEnhancedReviewPrompt(prContext);
    const fullPrompt = prReviewPrompt
        ? `${prReviewPrompt}\n\n${baseReviewPrompt}`
        : baseReviewPrompt;

    const TIMEOUT_MS = 5 * 60 * 1000;
    let timeoutId;
    const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('Gemini API timed out after 5 minutes')), TIMEOUT_MS);
    });

    try {
        const result = await Promise.race([model.generateContent(fullPrompt), timeoutPromise]);
        return result.response.text();
    } finally {
        clearTimeout(timeoutId);
    }
}

function formatReviewForGitHub(reviewOutput, developerName) {
    return `## 🤖 AI Code Review by Gemini

**Developer:** ${developerName}
**Reviewed at:** ${new Date().toISOString()}

---

${reviewOutput}

---

*This review was generated automatically by Gemini AI. Please verify all suggestions before applying.*`;
}

app.post('/api/review-pr', async (req, res) => {
    try {
        const { repoUrl, prLink, githubToken, developerName, prReviewPrompt } = req.body;

        if (!repoUrl || !prLink || !githubToken || !developerName) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['repoUrl', 'prLink', 'githubToken', 'developerName']
            });
        }

        console.log('Starting PR review process...');

        const { owner, repo, prNumber } = parseGitHubUrls(repoUrl, prLink);
        console.log(`Parsed: ${owner}/${repo} PR #${prNumber}`);

        const octokit = new Octokit({ auth: githubToken });

        console.log('Fetching PR data from GitHub...');
        const { data: prData } = await octokit.pulls.get({
            owner,
            repo,
            pull_number: prNumber
        });

        const { data: files } = await octokit.pulls.listFiles({
            owner,
            repo,
            pull_number: prNumber
        });

        console.log(`Fetched PR with ${files.length} changed files`);

        const prContext = buildPRContext(prData, files);

        console.log('Running Gemini review...');
        const reviewOutput = await runGeminiReview(prContext, prReviewPrompt);
        console.log('Gemini review completed');

        const reviewPreview = formatReviewForGitHub(reviewOutput, developerName);

        console.log('Posting review to GitHub...');
        await octokit.pulls.createReview({
            owner,
            repo,
            pull_number: prNumber,
            body: reviewPreview,
            event: 'COMMENT'
        });
        console.log('Review posted successfully!');

        res.json({
            success: true,
            message: 'PR review completed and posted to GitHub',
            data: {
                owner,
                repo,
                prNumber,
                filesReviewed: files.length,
                reviewPreview
            }
        });

    } catch (error) {
        console.error('Error during PR review:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        geminiConfigured: !!process.env.GEMINI_API_KEY
    });
});

if (require.main === module) {
    const PORT = process.env.PORT || 3006;
    app.listen(PORT, () => {
        console.log(`PR Review API running on port ${PORT}`);
        console.log(`POST /api/review-pr to submit a PR for review`);
        console.log(`GET /health for health check`);
    });
}

module.exports = { app, parseGitHubUrls, buildPRContext };
