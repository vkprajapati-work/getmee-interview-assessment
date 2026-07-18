import { assessmentSchema, generatedQuestionsSchema, resumeProfileSchema } from './ai.schemas.js';
import { MockAiProvider } from './mock-ai-provider.js';

describe('MockAiProvider', () => {
  const provider = new MockAiProvider();

  it('extracts a schema-valid resume profile', async () => {
    const profile = await provider.extractResumeProfile({
      resumeText: 'Jane Doe\n- Built React and Node.js services\n2019-2023 Senior Engineer',
      targetRole: 'Frontend Engineer',
    });

    expect(() => resumeProfileSchema.parse(profile)).not.toThrow();
    expect(profile.skills).toEqual(expect.arrayContaining(['react', 'node.js']));
  });

  it('falls back to generic skills when nothing recognisable is found', async () => {
    const profile = await provider.extractResumeProfile({
      resumeText: 'A short bio with no tech terms.',
    });

    expect(profile.skills.length).toBeGreaterThan(0);
  });

  it('generates exactly five schema-valid questions', async () => {
    const profile = await provider.extractResumeProfile({
      resumeText: 'React and TypeScript developer.',
    });

    const questions = await provider.generateQuestions({
      profile,
      targetRole: 'Frontend Engineer',
      seniority: 'senior',
    });

    expect(() => generatedQuestionsSchema.parse(questions)).not.toThrow();
    expect(questions).toHaveLength(5);
  });

  it('generates a schema-valid assessment from question/answer pairs', async () => {
    const assessment = await provider.generateAssessment({
      targetRole: 'Frontend Engineer',
      seniority: 'senior',
      qaPairs: [
        {
          question: 'Tell me about a project.',
          answer: 'I built a dashboard used by 500 users daily.',
        },
        { question: 'How do you debug issues?', answer: 'I read logs.' },
      ],
    });

    expect(() => assessmentSchema.parse(assessment)).not.toThrow();
    expect(assessment.improvedAnswerExample.question).toBe('How do you debug issues?');
  });

  it('produces a safe fallback assessment when there are no answers', async () => {
    const assessment = await provider.generateAssessment({
      targetRole: 'Frontend Engineer',
      seniority: 'senior',
      qaPairs: [],
    });

    expect(() => assessmentSchema.parse(assessment)).not.toThrow();
    expect(assessment.overallScore).toBeGreaterThanOrEqual(0);
  });
});
