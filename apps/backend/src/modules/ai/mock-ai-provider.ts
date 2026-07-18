import type {
  AiProvider,
  AssessmentInput,
  QuestionAnswerPair,
  QuestionGenerationInput,
  ResumeProfileInput,
} from './ai-provider.js';
import type {
  Assessment,
  CategoryScores,
  GeneratedQuestions,
  ResumeProfile,
} from './ai.schemas.js';

const KNOWN_SKILLS = [
  'javascript',
  'typescript',
  'react',
  'node.js',
  'express',
  'mongodb',
  'sql',
  'python',
  'java',
  'aws',
  'docker',
  'kubernetes',
  'graphql',
  'html',
  'css',
  'redux',
  'next.js',
  'vue',
  'angular',
  'git',
  'testing',
  'jest',
];

const buildSummary = (resumeText: string, targetRole?: string): string => {
  const firstLine = resumeText
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  const roleFragment = targetRole ? ` for a ${targetRole} role` : '';
  return firstLine
    ? `${firstLine} — candidate profile summarised from the uploaded resume${roleFragment}.`
    : `Candidate profile summarised from the uploaded resume${roleFragment}.`;
};

const extractSkills = (resumeText: string): string[] => {
  const lower = resumeText.toLowerCase();
  const found = KNOWN_SKILLS.filter((skill) => lower.includes(skill));
  return found.length > 0 ? found.slice(0, 10) : ['communication', 'problem solving', 'teamwork'];
};

const extractExperience = (resumeText: string): string[] => {
  const bulletLines = resumeText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /^[-•*]/.test(line) || /\d{4}/.test(line))
    .slice(0, 5);
  return bulletLines.length > 0
    ? bulletLines
    : ['Experience details were not clearly extractable from the uploaded resume.'];
};

const buildQuestions = ({
  profile,
  targetRole,
  seniority,
  jobDescription,
}: QuestionGenerationInput): GeneratedQuestions => {
  const topSkill = profile.skills[0] ?? 'your core skill set';
  return [
    `Walk me through a recent project where you used ${topSkill} as a ${seniority} ${targetRole}.`,
    "What's the most challenging technical problem you've solved, and how did you approach it?",
    'How do you decide between different technical approaches when there is no clear right answer?',
    'Describe a time you had to explain a technical decision to a non-technical stakeholder.',
    jobDescription
      ? 'Based on this role description, what part of the position excites you most and why?'
      : `Why are you interested in this ${targetRole} role, and what would you bring to the team?`,
  ];
};

const scoreFromAnswerLength = (averageLength: number): number => {
  if (averageLength === 0) return 40;
  return Math.min(95, 55 + Math.round(averageLength / 20));
};

const buildCategoryScores = (qaPairs: QuestionAnswerPair[]): CategoryScores => {
  const averageLength =
    qaPairs.length > 0
      ? qaPairs.reduce((sum, qa) => sum + qa.answer.trim().length, 0) / qaPairs.length
      : 0;
  const baseScore = scoreFromAnswerLength(averageLength);

  return {
    relevance: baseScore,
    clarity: Math.max(0, baseScore - 5),
    structure: Math.max(0, baseScore - 10),
    communication: Math.min(100, baseScore + 5),
  };
};

const buildAssessment = ({ targetRole, seniority, qaPairs }: AssessmentInput): Assessment => {
  const categoryScores = buildCategoryScores(qaPairs);
  const overallScore = Math.round(
    (categoryScores.relevance +
      categoryScores.clarity +
      categoryScores.structure +
      categoryScores.communication) /
      4,
  );
  const weakestPair = [...qaPairs].sort((a, b) => a.answer.length - b.answer.length)[0];

  return {
    overallScore,
    categoryScores,
    strengths: [
      `Answers show relevant context for a ${seniority} ${targetRole} role.`,
      'Responses stayed on-topic across the session.',
    ],
    improvementAreas: [
      'Add more concrete, quantified examples to back up claims.',
      'Structure answers with a clear situation → action → result flow.',
    ],
    improvedAnswerExample: weakestPair
      ? {
          question: weakestPair.question,
          original: weakestPair.answer,
          improved: `${weakestPair.answer} For example, I achieved [specific measurable outcome] by [specific action], which resulted in [concrete result].`,
        }
      : {
          question: 'N/A',
          original: 'No answers were provided.',
          improved:
            'Provide a specific example using the situation, action, and result you achieved.',
        },
  };
};

/** Deterministic, zero-dependency stand-in for a real AI provider — see docs/PROJECT_CONTEXT.md §8b. */
export class MockAiProvider implements AiProvider {
  public extractResumeProfile(input: ResumeProfileInput): Promise<ResumeProfile> {
    return Promise.resolve({
      summary: buildSummary(input.resumeText, input.targetRole),
      skills: extractSkills(input.resumeText),
      experience: extractExperience(input.resumeText),
    });
  }

  public generateQuestions(input: QuestionGenerationInput): Promise<GeneratedQuestions> {
    return Promise.resolve(buildQuestions(input));
  }

  public generateAssessment(input: AssessmentInput): Promise<Assessment> {
    return Promise.resolve(buildAssessment(input));
  }
}
