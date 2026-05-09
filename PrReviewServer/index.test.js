const mockGenerateContent = jest.fn();
const mockCreateReview = jest.fn();
const mockGet = jest.fn();
const mockListFiles = jest.fn();

jest.mock('@octokit/rest', () => ({
    Octokit: jest.fn().mockImplementation(() => ({
        pulls: {
            get: mockGet,
            listFiles: mockListFiles,
            createReview: mockCreateReview
        }
    }))
}));

jest.mock('@google/generative-ai', () => ({
    GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
        getGenerativeModel: jest.fn().mockReturnValue({
            generateContent: mockGenerateContent
        })
    }))
}));

process.env.GEMINI_API_KEY = 'test-api-key';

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

    test('POST /api/review-pr should return 200 on successful review', async () => {
        mockGet.mockResolvedValue({
            data: {
                number: 42,
                title: 'Test PR',
                body: 'Description',
                user: { login: 'dev' },
                base: { ref: 'main' },
                head: { ref: 'feature' }
            }
        });
        mockListFiles.mockResolvedValue({
            data: [
                { filename: 'app.js', status: 'modified', additions: 5, deletions: 2, patch: '@@...' }
            ]
        });
        mockGenerateContent.mockResolvedValue({
            response: { text: () => 'This is the AI review.' }
        });
        mockCreateReview.mockResolvedValue({});

        const response = await request(app)
            .post('/api/review-pr')
            .send({
                repoUrl: 'https://github.com/owner/repo',
                prLink: 'https://github.com/owner/repo/pull/42',
                githubToken: 'ghp_test',
                developerName: 'Dev Name'
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.prNumber).toBe(42);
        expect(response.body.data.filesReviewed).toBe(1);
        expect(mockCreateReview).toHaveBeenCalledWith(
            expect.objectContaining({ pull_number: 42, event: 'COMMENT' })
        );
    });

    test('POST /api/review-pr should return 500 on Gemini failure', async () => {
        mockGet.mockResolvedValue({
            data: {
                number: 1,
                title: 'PR',
                body: '',
                user: { login: 'dev' },
                base: { ref: 'main' },
                head: { ref: 'feat' }
            }
        });
        mockListFiles.mockResolvedValue({ data: [] });
        mockGenerateContent.mockRejectedValue(new Error('Gemini API error'));

        const response = await request(app)
            .post('/api/review-pr')
            .send({
                repoUrl: 'https://github.com/owner/repo',
                prLink: 'https://github.com/owner/repo/pull/1',
                githubToken: 'ghp_test',
                developerName: 'Dev'
            });

        expect(response.statusCode).toBe(500);
        expect(response.body.success).toBe(false);
        expect(response.body.error).toBe('Gemini API error');
    });
});
