import { ResumeUploadForm } from './ResumeUploadForm';

export function ResumeUploadPage(): JSX.Element {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Upload your resume</h1>
        <p className="mt-1 text-sm text-slate-500">
          Upload a PDF or DOCX and we&apos;ll pull out a short summary, your skills, and your
          experience for you to review before you save.
        </p>
      </div>
      <ResumeUploadForm />
    </div>
  );
}
