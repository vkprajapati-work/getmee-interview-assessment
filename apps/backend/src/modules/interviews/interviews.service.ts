import { generatedQuestionsSchema, getAiProvider, type AiProvider } from '../ai/index.js';
import { AssessmentsService, type PublicAssessment } from '../assessments/index.js';
import { ConflictError, NotFoundError } from '../../shared/errors.js';
import { ResumesService } from '../resumes/index.js';
import { IdempotencyCache } from '../../utils/idempotency-cache.js';
import { InterviewsRepository, type InterviewRecord } from './interviews.repository.js';
import type { PublicAnswer, PublicInterview, PublicQuestion } from './interviews.types.js';
import type { CreateInterviewInput } from './interviews.validation.js';

const toPublicInterview = (record: InterviewRecord): PublicInterview => {
  const questions: PublicQuestion[] = record.questions.map((q) => ({
    id: q._id.toString(),
    text: q.text,
  }));
  const answers: PublicAnswer[] = record.answers.map((a) => ({
    questionId: a.questionId.toString(),
    text: a.text,
    answeredAt: a.answeredAt,
  }));

  return {
    id: record._id.toString(),
    userId: record.userId.toString(),
    resumeId: record.resumeId.toString(),
    targetRole: record.targetRole,
    seniority: record.seniority,
    ...(record.jobDescription !== undefined ? { jobDescription: record.jobDescription } : {}),
    questions,
    answers,
    status: record.status,
    ...(record.assessmentId !== undefined ? { assessmentId: record.assessmentId.toString() } : {}),
    ...(record.completedAt !== undefined ? { completedAt: record.completedAt } : {}),
    createdAt: record.createdAt,
  };
};

export class InterviewsService {
  public constructor(
    private readonly repo = new InterviewsRepository(),
    private readonly resumesService = new ResumesService(),
    private readonly assessmentsService = new AssessmentsService(),
    private readonly aiProvider: AiProvider = getAiProvider(),
    private readonly idempotencyCache = new IdempotencyCache<PublicInterview>(),
  ) {}

  public async createInterview(
    userId: string,
    input: CreateInterviewInput,
    idempotencyKey?: string,
  ): Promise<PublicInterview> {
    if (idempotencyKey) {
      const cached = this.idempotencyCache.get(userId, idempotencyKey);
      if (cached) {
        return cached;
      }
    }

    // Throws NotFoundError if this resume doesn't exist or isn't this candidate's own.
    const resume = await this.resumesService.getById(input.resumeId, userId);

    const rawQuestions = await this.aiProvider.generateQuestions({
      profile: resume.profile,
      targetRole: input.targetRole,
      seniority: input.seniority,
      ...(input.jobDescription !== undefined ? { jobDescription: input.jobDescription } : {}),
    });
    const questions = generatedQuestionsSchema.parse(rawQuestions);

    const created = await this.repo.create({
      userId,
      resumeId: input.resumeId,
      targetRole: input.targetRole,
      seniority: input.seniority,
      ...(input.jobDescription !== undefined ? { jobDescription: input.jobDescription } : {}),
      questions: questions.map((text) => ({ text })),
    });

    const publicInterview = toPublicInterview(created);
    if (idempotencyKey) {
      this.idempotencyCache.set(userId, idempotencyKey, publicInterview);
    }
    return publicInterview;
  }

  public async getById(id: string, userId: string): Promise<PublicInterview> {
    const record = await this.repo.findByIdForUser(id, userId);
    if (!record) {
      throw new NotFoundError('Interview not found');
    }
    return toPublicInterview(record);
  }

  public async saveAnswer(
    id: string,
    userId: string,
    questionId: string,
    text: string,
  ): Promise<PublicInterview> {
    const interview = await this.repo.findByIdForUser(id, userId);
    if (!interview) {
      throw new NotFoundError('Interview not found');
    }
    if (interview.status === 'completed') {
      throw new ConflictError('This interview has already been completed');
    }
    if (!interview.questions.some((q) => q._id.toString() === questionId)) {
      throw new NotFoundError('That question does not belong to this interview');
    }

    const now = new Date();
    const existingIndex = interview.answers.findIndex(
      (a) => a.questionId.toString() === questionId,
    );
    const answers = [...interview.answers];
    if (existingIndex >= 0) {
      answers[existingIndex] = {
        questionId: answers[existingIndex]!.questionId,
        text,
        answeredAt: now,
      };
    } else {
      const question = interview.questions.find((q) => q._id.toString() === questionId)!;
      answers.push({ questionId: question._id, text, answeredAt: now });
    }

    const updated = await this.repo.replaceAnswers(id, userId, answers);
    if (!updated) {
      throw new NotFoundError('Interview not found');
    }
    return toPublicInterview(updated);
  }

  /**
   * Atomically claims the interview for completion (guards against a double-submit racing
   * itself — see InterviewsRepository.claimForCompletion), generates the assessment, and links
   * it back. If assessment generation fails after the claim succeeds, the claim is rolled back
   * so the interview isn't left `completed` with no assessment attached.
   */
  public async complete(id: string, userId: string): Promise<PublicAssessment> {
    const claimed = await this.repo.claimForCompletion(id, userId);
    if (!claimed) {
      const existing = await this.repo.findByIdForUser(id, userId);
      if (!existing) {
        throw new NotFoundError('Interview not found');
      }
      throw new ConflictError('This interview has already been completed');
    }

    try {
      const qaPairs = claimed.questions.map((question) => ({
        question: question.text,
        answer:
          claimed.answers.find((answer) => answer.questionId.toString() === question._id.toString())
            ?.text ?? '',
      }));

      const assessment = await this.assessmentsService.createForInterview({
        userId,
        interviewId: id,
        targetRole: claimed.targetRole,
        seniority: claimed.seniority,
        qaPairs,
      });

      await this.repo.setAssessmentId(id, userId, assessment.id);
      return assessment;
    } catch (error) {
      await this.repo.revertToInProgress(id, userId);
      throw error;
    }
  }
}
