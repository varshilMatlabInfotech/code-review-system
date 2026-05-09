jest.mock('@octokit/rest', () => ({
    Octokit: jest.fn().mockImplementation(() => ({
        pulls: {
            get: jest.fn(),
            listFiles: jest.fn(),
            createReview: jest.fn()
        }
    }))
}));

jest.mock('@google/generative-ai', () => ({
    GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
        getGenerativeModel: jest.fn().mockReturnValue({
            generateContent: jest.fn()
        })
    }))
}));

const request = require('supertest');
const { app, parseGitHubUrls, buildPRContext } = require('./index');

describe('Utility Functions', () => {
    test('parseGitHubUrls should correctly parse valid URLs', () => {
        const repoUrl = 'https://github.com/owner/repo.git';
        const prLink = 'https://github.com/owner/repo/pull/123';
        const result = parseGitHubUrls(repoUrl, prLink);
        expect(result).toEqual({
            owner: 'owner',
            repo: 'repo',
            prNumber: 123
        });
    });

    test('parseGitHubUrls should throw error for invalid URLs', () => {
        expect(() => parseGitHubUrls('invalid', 'invalid')).toThrow('Invalid GitHub URLs');
    });

    test('buildPRContext should format PR data correctly', () => {
        const prData = {
            number: 1,
            title: 'Test PR',
            body: 'Test description',
            user: { login: 'tester' },
            base: { ref: 'main' },
            head: { ref: 'feature' }
        };
        const files = [
            {
                filename: 'test.js',
                status: 'modified',
                additions: 10,
                deletions: 5,
                patch: '@@ -1,1 +1,1 @@'
            }
        ];
        const context = buildPRContext(prData, files);
        expect(context).toContain('PR #1: Test PR');
        expect(context).toContain('Author: tester');
        expect(context).toContain('File: test.js');
        expect(context).toContain('Status: modified');
    });
});

describe('API Endpoints', () => {
    test('GET /health should return 200 and status ok', async () => {
        const response = await request(app).get('/health');
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty('status', 'ok');
        expect(response.body).toHaveProperty('geminiConfigured');
    });

    test('POST /api/review-pr should return 400 if missing fields', async () => {
        const response = await request(app)
            .post('/api/review-pr')
            .send({});
        expect(response.statusCode).toBe(400);
        expect(response.body.error).toBe('Missing required fields');
    });
});
