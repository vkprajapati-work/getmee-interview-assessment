import type { ImprovedAnswerExample as ImprovedAnswerExampleType } from '../types';

interface ImprovedAnswerExampleProps {
  example: ImprovedAnswerExampleType;
}

/** One question, the candidate's original answer, and the AI-improved version — clearly distinguished. */
export function ImprovedAnswerExample({ example }: ImprovedAnswerExampleProps): JSX.Element {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-sm font-medium text-slate-700">Example improved answer</h2>
      <p className="text-sm font-medium text-slate-900">{example.question}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1 rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Your answer</p>
          <p className="text-sm text-slate-600">{example.original}</p>
        </div>
        <div className="flex flex-col gap-1 rounded-xl bg-primary-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-primary-700">Improved</p>
          <p className="text-sm text-slate-700">{example.improved}</p>
        </div>
      </div>
    </div>
  );
}
