import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { useAnswerAutosave } from '../hooks/use-answer-autosave';
import type { PublicQuestion } from '../types';
import { AutosaveIndicator } from './AutosaveIndicator';

interface QuestionPanelProps {
  interviewId: string;
  question: PublicQuestion;
  questionNumber: number;
  totalQuestions: number;
  initialText: string;
  answeredCount: number;
  isCompleting: boolean;
  completeError: string | null;
  onNavigate: (questionNumber: number) => void;
  onComplete: () => void | Promise<void>;
}

/**
 * One question's answer editor + prev/next/complete controls. Rendered by
 * InterviewPracticePage with `key={question.id}` so switching questions
 * remounts this component (and its autosave hook) with a fresh initial
 * value, instead of needing to manually resync state to a changed prop.
 *
 * Design decision (documented, not left ambiguous): "Complete" is always
 * enabled, even with unanswered questions — the backend already permits
 * completing early and scores an unanswered question as blank. A small
 * hint below the button communicates partial completion without blocking
 * it.
 */
export function QuestionPanel({
  interviewId,
  question,
  questionNumber,
  totalQuestions,
  initialText,
  answeredCount,
  isCompleting,
  completeError,
  onNavigate,
  onComplete,
}: QuestionPanelProps): JSX.Element {
  const { text, setText, status, flush } = useAnswerAutosave(interviewId, question.id, initialText);
  const isFirst = questionNumber === 1;
  const isLast = questionNumber === totalQuestions;
  const textareaId = `answer-${question.id}`;

  async function handlePrev(): Promise<void> {
    await flush();
    onNavigate(questionNumber - 1);
  }

  async function handleNext(): Promise<void> {
    await flush();
    onNavigate(questionNumber + 1);
  }

  async function handleComplete(): Promise<void> {
    await flush();
    await onComplete();
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6">
      <div>
        <p className="text-xs font-medium text-slate-500">Question {questionNumber}</p>
        <p className="mt-1 text-base font-medium text-slate-900">{question.text}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={textareaId} className="text-xs font-medium text-slate-500">
          Your answer
        </label>
        <Textarea
          id={textareaId}
          rows={8}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type your answer…"
        />
        <AutosaveIndicator status={status} />
      </div>
      {completeError ? (
        <p role="alert" className="text-sm text-red-600">
          {completeError}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => void handlePrev()}
            disabled={isFirst}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => void handleNext()}
            disabled={isLast}
          >
            Next
          </Button>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Button type="button" isLoading={isCompleting} onClick={() => void handleComplete()}>
            Complete interview
          </Button>
          {answeredCount < totalQuestions ? (
            <p className="text-xs text-slate-400">
              {answeredCount} of {totalQuestions} answered — you can still complete now.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
