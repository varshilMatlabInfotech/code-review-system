const { getEnhancedReviewPrompt } = require('./reviewPrompt');

describe('getEnhancedReviewPrompt', () => {
    test('should return a prompt containing the PR context', () => {
        const prContext = 'FILE CHANGES: test.js changed';
        const prompt = getEnhancedReviewPrompt(prContext);
        
        expect(prompt).toContain('You are an expert code reviewer');
        expect(prompt).toContain(prContext);
        expect(prompt).toContain('Naming Conventions:');
        expect(prompt).toContain('Database-Related Code:');
        expect(prompt).toContain('General Coding Standards:');
    });
});
