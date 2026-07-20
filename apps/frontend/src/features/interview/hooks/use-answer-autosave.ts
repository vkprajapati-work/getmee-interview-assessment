import { useRef, useState } from 'react';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { useSaveAnswer } from './use-save-answer';

export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const AUTOSAVE_DEBOUNCE_MS = 800;

export interface UseAnswerAutosaveResult {
  text: string;
  setText: (value: string) => void;
  status: AutosaveStatus;
  /** Saves immediately (bypassing the debounce) if there's an unsaved change. */
  flush: () => Promise<void>;
}

/**
 * Owns one question's answer text plus its autosave lifecycle: saves on a
 * debounced pause in typing, and exposes `flush()` so a caller can force an
 * immediate save right before navigating away (docs/COMPONENT_GUIDELINES.md
 * §14 — "no explicit Save button").
 *
 * Meant to be used from a component instance keyed by `question.id` (see
 * QuestionPanel) so switching questions remounts this hook with a fresh
 * `initialText` instead of needing an effect to resync internal state to a
 * changed prop — React's own recommended pattern for "reset state when a
 * prop changes".
 *
 * The backend's answer text is required (min length 1) — an empty/blank
 * value is never sent; clearing a textarea just leaves that question
 * unanswered rather than 400ing on autosave.
 */
export function useAnswerAutosave(
  interviewId: string,
  questionId: string,
  initialText: string,
): UseAnswerAutosaveResult {
  const [text, setTextState] = useState(initialText);
  const savedTextRef = useRef(initialText);
  const saveMutation = useSaveAnswer(interviewId);

  const debouncedSave = useDebouncedCallback((value: string) => {
    saveIfChanged(value);
  }, AUTOSAVE_DEBOUNCE_MS);

  function saveIfChanged(value: string): void {
    const trimmed = value.trim();
    if (trimmed.length === 0 || value === savedTextRef.current) {
      return;
    }
    savedTextRef.current = value;
    saveMutation.mutate({ questionId, text: value });
  }

  function setText(value: string): void {
    setTextState(value);
    debouncedSave(value);
  }

  async function flush(): Promise<void> {
    debouncedSave.cancel();
    const trimmed = text.trim();
    if (trimmed.length === 0 || text === savedTextRef.current) {
      return;
    }
    savedTextRef.current = text;
    await saveMutation.mutateAsync({ questionId, text });
  }

  const status: AutosaveStatus = saveMutation.isPending
    ? 'saving'
    : saveMutation.isError
      ? 'error'
      : saveMutation.isSuccess
        ? 'saved'
        : 'idle';

  return { text, setText, status, flush };
}
