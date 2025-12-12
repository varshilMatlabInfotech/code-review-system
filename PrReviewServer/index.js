const express = require('express');
const { Octokit } = require('@octokit/rest');
const { spawn } = require('child_process');
const { getEnhancedReviewPrompt } = require('./reviewPrompt');
require('dotenv').config();

const app = express();
app.use(express.json());

// Helper function to parse GitHub URLs
function parseGitHubUrls(repoUrl, prLink) {
    // Extract owner and repo from: https://github.com/owner/repo
    const repoMatch = repoUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/);
    // Extract PR number from: https://github.com/owner/repo/pull/123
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

// Helper function to build PR context for Qwen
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

// Main function to run Qwen Code CLI review
async function runQwenReview(prContext, prReviewPrompt) {
    return new Promise((resolve, reject) => {
        // Use authenticated Qwen CLI (no API key needed)
        const qwen = spawn('qwen', [], {
            env: process.env // Uses your existing Qwen CLI authentication
        });

        // Get the enhanced review prompt based on coding standards
        const baseReviewPrompt = getEnhancedReviewPrompt(prContext);

        // Combine prompts: prepend prReviewPrompt if provided
        const reviewPrompt = prReviewPrompt
            ? `${prReviewPrompt}\n\n${baseReviewPrompt}`
            : baseReviewPrompt;

        qwen.stdin.write(reviewPrompt);
        qwen.stdin.end();

        let output = '';
        let errorOutput = '';

        qwen.stdout.on('data', (data) => {
            output += data.toString();
        });

        qwen.stderr.on('data', (data) => {
            errorOutput += data.toString();
        });

        qwen.on('close', (code) => {
            if (code === 0) {
                resolve(output);
            } else {
                reject(new Error(`Qwen exited with code ${code}: ${errorOutput}`));
            }
        });

        // Timeout after 5 minutes
        setTimeout(() => {
            qwen.kill();
            reject(new Error('Qwen review timed out after 5 minutes'));
        }, 300000);
    });
}

// Helper to format review for GitHub
function formatReviewForGitHub(qwenOutput, developerName) {
    return `## 🤖 AI Code Review by Qwen

**Developer:** ${developerName}
**Reviewed at:** ${new Date().toISOString()}

---

${qwenOutput}

---

*This review was generated automatically by Qwen Code AI. Please verify all suggestions before applying.*`;
}

// POST API endpoint for PR review
app.post('/api/review-pr', async (req, res) => {
    try {
        const { repoUrl, prLink, githubToken, developerName, prReviewPrompt } = req.body;

        // Validate required fields
        if (!repoUrl || !prLink || !githubToken || !developerName) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['repoUrl', 'prLink', 'githubToken', 'developerName']
            });
        }

        console.log('Starting PR review process...');

        // Step 1: Parse GitHub URLs
        const { owner, repo, prNumber } = parseGitHubUrls(repoUrl, prLink);
        console.log(`Parsed: ${owner}/${repo} PR #${prNumber}`);

        // Step 2: Initialize Octokit
        const octokit = new Octokit({ auth: githubToken });

        // Step 3: Fetch PR data
        console.log('Fetching PR data from GitHub...');
        const { data: prData } = await octokit.pulls.get({
            owner,
            repo,
            pull_number: prNumber
        });
        console.log('PR data:', prData);
        // console.log('Fetching PR files...');
        const { data: files } = await octokit.pulls.listFiles({
            owner,
            repo,
            pull_number: prNumber
        });

        // console.log('Files:', files);

        console.log(`Fetched PR with ${files.length} changed files`);

        // Step 4: Build context for Qwen
        const prContext = buildPRContext(prData, files);

        // Step 5: Run Qwen Code CLI review
        console.log('Running Qwen Code CLI review...');
        const reviewOutput = await runQwenReview(prContext, prReviewPrompt);
        console.log('Qwen review completed');

        // Step 6: Post review to GitHub
        console.log('Posting review to GitHub...');
        const reviewPreview = formatReviewForGitHub(reviewOutput, developerName);

        // await octokit.pulls.createReview({
        //   owner,
        //   repo,
        //   pull_number: prNumber,
        //   body: formattedReview,
        //   event: 'COMMENT' // Options: 'APPROVE', 'REQUEST_CHANGES', 'COMMENT'
        // });

        console.log('Review posted successfully!');

        // Return success response
        res.json({
            success: true,
            message: 'PR review completed and posted to GitHub',
            data: {
                owner,
                repo,
                prNumber,
                filesReviewed: files.length,
                reviewPreview: reviewPreview
                // reviewPreview: reviewOutput.substring(0, 500) + '...'
            }
        });

    } catch (error) {
        console.error('Error during PR review:', error);

        res.status(500).json({
            success: false,
            error: error.message,
            details: error.stack
        });
    }
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        qwenConfigured: !!process.env.QWEN_API_KEY
    });
});

// Start server
const PORT = process.env.PORT || 3006;
app.listen(PORT, () => {
    console.log(`🚀 PR Review API running on port ${PORT}`);
    console.log(`📝 POST /api/review-pr to submit a PR for review`);
    console.log(`💚 GET /health for health check`);
});

module.exports = app;