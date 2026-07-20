import { useLocation, useParams } from 'react-router-dom';
import { ErrorState } from '@/components/common/ErrorState';
import { Spinner } from '@/components/ui/Spinner';
import { GENERIC_ERROR_MESSAGE } from '@/config/constants';
import { capitalize } from '@/lib/utils';
import { ApiError } from '@/types/api';
import { useAssessment } from '../hooks/use-assessment';
import type { PublicAssessment } from '../types';
import { AssessmentListSection } from './AssessmentListSection';
import { CategoryScoreBars } from './CategoryScoreBars';
import { ImprovedAnswerExample } from './ImprovedAnswerExample';
import { OverallScoreCard } from './OverallScoreCard';

interface ResultsLocationState {
  assessment?: PublicAssessment;
}

/**
 * Results screen. This is the natural landing screen right after
 * `POST /interviews/:id/complete` succeeds — features/interview navigates
 * here passing the just-created assessment via router `state` (see
 * InterviewPracticePage), which useAssessment() seeds itself from as
 * `initialData` so the happy path needs no extra GET. It also works
 * standalone on a direct load/refresh (router `state` is empty then, so a
 * real `GET /assessments/:id` fetch happens instead).
 */
export function AssessmentResultsPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const state = location.state as ResultsLocationState | null;
  const passedAssessment = state?.assessment;
  const seedAssessment = passedAssessment?.id === id ? passedAssessment : undefined;

  const {
    data: assessment,
    isPending,
    isError,
    error,
    refetch,
  } = useAssessment(id, seedAssessment);

  if (!id) {
    return <ErrorState message="No assessment was specified." />;
  }

  if (isPending) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-1 items-center justify-center gap-2 py-16 text-sm text-slate-500"
      >
        <Spinner className="h-4 w-4" />
        Loading your results…
      </div>
    );
  }

  if (isError) {
    return <ErrorState message={resolveErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  if (!assessment) {
    return <ErrorState message="We couldn't find that assessment." />;
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          {assessment.targetRole} · {capitalize(assessment.seniority)}
        </h1>
        <p className="mt-1 text-sm text-slate-500">Here&apos;s how your practice interview went.</p>
      </div>
      <OverallScoreCard score={assessment.overallScore} />
      <CategoryScoreBars scores={assessment.categoryScores} />
      <AssessmentListSection title="Strengths" items={assessment.strengths} />
      <AssessmentListSection title="Areas to improve" items={assessment.improvementAreas} />
      <ImprovedAnswerExample example={assessment.improvedAnswerExample} />
    </div>
  );
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return "Can't reach the server — check your connection and retry.";
    }
    if (error.status === 404) {
      return "We couldn't find that assessment. It may not exist, or it isn't yours.";
    }
    return error.message;
  }
  return GENERIC_ERROR_MESSAGE;
}
