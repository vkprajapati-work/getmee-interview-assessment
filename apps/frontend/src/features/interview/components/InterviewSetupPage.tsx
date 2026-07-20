import { useSearchParams } from 'react-router-dom';
import { ErrorState } from '@/components/common/ErrorState';
import { InterviewSetupForm } from './InterviewSetupForm';

/**
 * Entry point into the interview flow, reached from ResumeReviewPage's
 * "Start interview" action carrying the resume's id forward as a URL query
 * param (refresh-safe, unlike passing it only via router state).
 */
export function InterviewSetupPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const resumeId = searchParams.get('resumeId');

  if (!resumeId) {
    return <ErrorState message="Start from your resume review page to set up an interview." />;
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Set up your interview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Tell us the role and seniority you&apos;re practising for — we&apos;ll personalise five
          questions from your resume.
        </p>
      </div>
      <InterviewSetupForm resumeId={resumeId} />
    </div>
  );
}
