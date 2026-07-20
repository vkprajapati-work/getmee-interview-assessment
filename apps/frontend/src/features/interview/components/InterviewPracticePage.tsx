import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ErrorState } from '@/components/common/ErrorState';
import { Spinner } from '@/components/ui/Spinner';
import { GENERIC_ERROR_MESSAGE } from '@/config/constants';
import { ApiError } from '@/types/api';
import { useCompleteInterview } from '../hooks/use-complete-interview';
import { useInterview } from '../hooks/use-interview';
import type { PublicInterview } from '../types';
import { ProgressIndicator } from './ProgressIndicator';
import { QuestionPanel } from './QuestionPanel';

const QUESTION_PARAM = 'question';

/**
 * One-question-at-a-time practice session (FR-6). The current question
 * position lives in the `question` URL search param, not component state
 * (docs/CODING_STANDARDS.md §4) — a refresh re-fetches the interview and
 * lands back on the same question, with any previously-saved answer
 * restored from the server (FR-7).
 *
 * If the `question` param is missing/out of range, this redirects to the
 * first unanswered question (or the last one, if every question already has
 * an answer) rather than silently defaulting to 1 — see
 * docs/COMPONENT_GUIDELINES.md §15. An already-completed interview (frozen
 * server-side — POST .../answers would 409) redirects straight to its
 * assessment instead of rendering a dead practice screen.
 */
export function InterviewPracticePage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: interview, isPending, isError, error, refetch } = useInterview(id);
  const completeInterview = useCompleteInterview(id ?? '');

  if (!id) {
    return <ErrorState message="No interview was specified." />;
  }

  if (isPending) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-1 items-center justify-center gap-2 py-16 text-sm text-slate-500"
      >
        <Spinner className="h-4 w-4" />
        Loading your interview…
      </div>
    );
  }

  if (isError) {
    return <ErrorState message={resolveErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  if (!interview) {
    return <ErrorState message="We couldn't find that interview." />;
  }

  if (interview.status === 'completed') {
    if (!interview.assessmentId) {
      return (
        <ErrorState message="This interview is already complete, but its assessment couldn't be found." />
      );
    }
    return <Navigate to={`/assessment/${interview.assessmentId}`} replace />;
  }

  const totalQuestions = interview.questions.length;
  const questionNumber = resolveQuestionNumber(searchParams.get(QUESTION_PARAM), totalQuestions);

  if (questionNumber === null) {
    const defaultQuestionNumber = firstUnansweredQuestionNumber(interview);
    return <Navigate to={`?${QUESTION_PARAM}=${defaultQuestionNumber}`} replace />;
  }

  const currentQuestion = interview.questions[questionNumber - 1];
  if (!currentQuestion) {
    // Guarded by resolveQuestionNumber's bounds check above — shouldn't
    // happen, but noUncheckedIndexedAccess can't prove that statically.
    return <ErrorState message="We couldn't find that question." />;
  }
  const existingAnswerText =
    interview.answers.find((answer) => answer.questionId === currentQuestion.id)?.text ?? '';

  async function handleComplete(): Promise<void> {
    try {
      const assessment = await completeInterview.mutateAsync();
      navigate(`/assessment/${assessment.id}`, { replace: true, state: { assessment } });
    } catch {
      // Surfaced via completeInterview.isError, rendered by QuestionPanel
      // below — no auto-retry (docs/PROJECT_CONTEXT.md §8b).
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{interview.targetRole} interview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Answer at your own pace — each answer saves automatically as you type.
        </p>
      </div>
      <ProgressIndicator
        current={questionNumber}
        total={totalQuestions}
        answeredCount={interview.answers.length}
      />
      <QuestionPanel
        key={currentQuestion.id}
        interviewId={interview.id}
        question={currentQuestion}
        questionNumber={questionNumber}
        totalQuestions={totalQuestions}
        initialText={existingAnswerText}
        answeredCount={interview.answers.length}
        isCompleting={completeInterview.isPending}
        completeError={
          completeInterview.isError ? resolveErrorMessage(completeInterview.error) : null
        }
        onNavigate={(nextQuestionNumber) =>
          setSearchParams({ [QUESTION_PARAM]: String(nextQuestionNumber) })
        }
        onComplete={handleComplete}
      />
    </div>
  );
}

function resolveQuestionNumber(raw: string | null, totalQuestions: number): number | null {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= totalQuestions ? parsed : null;
}

function firstUnansweredQuestionNumber(interview: PublicInterview): number {
  const answeredIds = new Set(interview.answers.map((answer) => answer.questionId));
  const index = interview.questions.findIndex((question) => !answeredIds.has(question.id));
  // All answered already (e.g. refreshed right before completing) — land on
  // the last question, the position the candidate was most likely just at.
  return index === -1 ? interview.questions.length : index + 1;
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return "Can't reach the server — check your connection and retry.";
    }
    if (error.status === 404) {
      return "We couldn't find that interview. It may not exist, or it isn't yours.";
    }
    if (error.status === 409) {
      return 'This interview was already completed.';
    }
    return error.message;
  }
  return GENERIC_ERROR_MESSAGE;
}
