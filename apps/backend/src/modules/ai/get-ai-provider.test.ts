import type { AiProvider } from './ai-provider.js';
import { createFallbackProvider } from './get-ai-provider.js';

const failingProvider: AiProvider = {
  extractResumeProfile: () => Promise.reject(new Error('provider down')),
  generateQuestions: () => Promise.reject(new Error('provider down')),
  generateAssessment: () => Promise.reject(new Error('provider down')),
};

describe('createFallbackProvider', () => {
  it('falls back to the deterministic mock output when the real provider rejects', async () => {
    const provider = createFallbackProvider(failingProvider, 'test-provider');

    const profile = await provider.extractResumeProfile({
      resumeText: 'React and Node.js developer.',
    });

    expect(profile.skills.length).toBeGreaterThan(0);
  });

  it('still returns 5 questions and a valid assessment via fallback', async () => {
    const provider = createFallbackProvider(failingProvider, 'test-provider');

    const questions = await provider.generateQuestions({
      profile: { summary: 'summary', skills: ['react'], experience: ['built things'] },
      targetRole: 'Frontend Engineer',
      seniority: 'senior',
    });
    const assessment = await provider.generateAssessment({
      targetRole: 'Frontend Engineer',
      seniority: 'senior',
      qaPairs: [{ question: 'Q1', answer: 'A1' }],
    });

    expect(questions).toHaveLength(5);
    expect(assessment.overallScore).toBeGreaterThanOrEqual(0);
  });

  it('does not fall back when the real provider succeeds', async () => {
    const succeedingProvider: AiProvider = {
      extractResumeProfile: () =>
        Promise.resolve({ summary: 'real', skills: ['real-skill'], experience: ['real-exp'] }),
      generateQuestions: () => Promise.reject(new Error('unused')),
      generateAssessment: () => Promise.reject(new Error('unused')),
    };
    const provider = createFallbackProvider(succeedingProvider, 'test-provider');

    const profile = await provider.extractResumeProfile({ resumeText: 'irrelevant' });

    expect(profile.skills).toEqual(['real-skill']);
  });
});
