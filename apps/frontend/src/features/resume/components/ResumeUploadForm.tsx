import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { GENERIC_ERROR_MESSAGE } from '@/config/constants';
import { cn } from '@/lib/utils';
import { ApiError } from '@/types/api';
import { useUploadResume } from '../hooks/use-upload-resume';

const FILE_INPUT_ID = 'resume-file';
const HINT_ID = `${FILE_INPUT_ID}-hint`;
const ERROR_ID = `${FILE_INPUT_ID}-error`;

/**
 * Resume file picker + submit. `accept=".pdf,.docx"` is a UI hint only —
 * the backend validates the real file content, not the filename or the
 * browser-guessed Content-Type, so no client-side type/size check is
 * attempted here beyond "a file was chosen".
 */
export function ResumeUploadForm(): JSX.Element {
  const [file, setFile] = useState<File | null>(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const upload = useUploadResume();
  const navigate = useNavigate();

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    setSelectionError(null);
    upload.reset();
    setFile(event.target.files?.[0] ?? null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!file) {
      setSelectionError('Choose a resume file first.');
      return;
    }
    try {
      const resume = await upload.mutateAsync(file);
      navigate(`/resume/${resume.id}/review`, { replace: true });
    } catch {
      // Surfaced below via upload.isError / upload.error — nothing further
      // to do here (and no auto-retry: see docs/PROJECT_CONTEXT.md §8b).
    }
  }

  const errorMessage =
    selectionError ?? (upload.isError ? resolveErrorMessage(upload.error) : null);
  const isPending = upload.isPending;

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={FILE_INPUT_ID} className="text-xs font-medium text-slate-500">
          Resume file
        </label>
        <input
          id={FILE_INPUT_ID}
          type="file"
          accept=".pdf,.docx"
          onChange={handleFileChange}
          disabled={isPending}
          aria-invalid={errorMessage ? true : undefined}
          aria-describedby={errorMessage ? `${HINT_ID} ${ERROR_ID}` : HINT_ID}
          className={cn(
            'block w-full cursor-pointer rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-sm text-slate-600 transition-colors',
            'file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-primary-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-primary-700',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
            errorMessage && 'border-red-400 bg-red-50',
          )}
        />
        <p id={HINT_ID} className="text-xs text-slate-400">
          PDF or DOCX. This is a hint only — the server checks the file&apos;s actual content, not
          its name.
        </p>
        {errorMessage ? (
          <p id={ERROR_ID} role="alert" className="text-sm text-red-600">
            {errorMessage}
          </p>
        ) : null}
        {file && !errorMessage ? (
          <p className="text-xs text-slate-500">Selected: {file.name}</p>
        ) : null}
      </div>
      <Button
        type="submit"
        isLoading={isPending}
        disabled={!file}
        className="w-full rounded-full sm:w-auto"
      >
        {isPending ? 'Uploading…' : 'Upload resume'}
      </Button>
    </form>
  );
}

function resolveErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.status === 0
      ? "Can't reach the server — check your connection and retry."
      : error.message;
  }
  return GENERIC_ERROR_MESSAGE;
}
