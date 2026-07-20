import { Link, useParams } from 'react-router-dom';
import { ErrorState } from '@/components/common/ErrorState';
import { Spinner } from '@/components/ui/Spinner';
import { GENERIC_ERROR_MESSAGE } from '@/config/constants';
import { ApiError } from '@/types/api';
import { useResume } from '../hooks/use-resume';
import { ResumeProfileForm } from './ResumeProfileForm';

/**
 * Review/edit screen for an uploaded resume's extracted profile. Always
 * fetches via useResume(id) so it renders correctly on a direct load or a
 * refresh (served from an already-warm cache right after upload, or a real
 * fetch otherwise) — not only right after the upload step.
 */
export function ResumeReviewPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const { data: resume, isPending, isError, error, refetch } = useResume(id);

  if (!id) {
    return <ErrorState message="No resume was specified." />;
  }

  if (isPending) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex flex-1 items-center justify-center gap-2 py-16 text-sm text-slate-500"
      >
        <Spinner className="h-4 w-4" />
        Loading your resume…
      </div>
    );
  }

  if (isError) {
    return <ErrorState message={resolveErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  if (!resume) {
    return <ErrorState message="We couldn't find that resume." />;
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Review your profile</h1>
        <p className="mt-1 text-sm text-slate-500">
          We pulled this from {resume.originalFilename}. Edit anything before you save it.
        </p>
      </div>
      <ResumeProfileForm resume={resume} />
      <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-medium text-slate-700">Ready to practice?</h2>
        <p className="text-sm text-slate-500">
          Start a personalised mock interview based on this profile — pick a role and seniority
          next.
        </p>
        <Link
          to={`/interview/new?resumeId=${resume.id}`}
          className="mt-2 inline-flex w-fit items-center justify-center rounded-full bg-primary-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-700"
        >
          Start interview
        </Link>
      </div>
    </div>
  );
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return "Can't reach the server — check your connection and retry.";
    }
    if (error.status === 404) {
      return "We couldn't find that resume. It may not exist, or it isn't yours.";
    }
    return error.message;
  }
  return GENERIC_ERROR_MESSAGE;
}
