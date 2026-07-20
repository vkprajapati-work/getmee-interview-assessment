import { Link } from 'react-router-dom';

export function HomePlaceholderPage(): JSX.Element {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Interview practice starts here</h1>
        <p className="mt-2 max-w-md text-sm text-slate-500">
          Upload your resume to get a profile you can review and edit — the interview and assessment
          steps aren&apos;t built yet.
        </p>
      </div>
      <Link
        to="/resume/upload"
        className="rounded-full bg-primary-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-700"
      >
        Upload your resume
      </Link>
    </div>
  );
}
