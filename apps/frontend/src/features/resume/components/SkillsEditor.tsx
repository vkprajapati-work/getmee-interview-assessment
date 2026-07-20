import { useId } from 'react';
import type {
  FieldArrayWithId,
  FieldErrors,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';
import type { ResumeFormValues } from '../schemas/resume-form-schema';
import { TrashIcon } from './TrashIcon';

interface SkillsEditorProps {
  fields: FieldArrayWithId<ResumeFormValues, 'skills'>[];
  register: UseFormRegister<ResumeFormValues>;
  errors: FieldErrors<ResumeFormValues>;
  onAppend: () => void;
  onRemove: UseFieldArrayRemove;
}

/**
 * Editable skills list: add/remove/edit each skill. A near-twin of
 * ExperienceEditor (single-line input vs textarea, different copy) — kept as
 * two small components rather than one generic one so each stays simply and
 * safely typed against its own literal field-array path. See
 * CODING_STANDARDS.md §9 (duplicate up to two occurrences before extracting).
 */
export function SkillsEditor({
  fields,
  register,
  errors,
  onAppend,
  onRemove,
}: SkillsEditorProps): JSX.Element {
  const legendId = useId();
  const rootError = errors.skills?.root?.message;

  return (
    <fieldset className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <legend id={legendId} className="text-xs font-medium text-slate-500">
          Skills
        </legend>
        <Button type="button" variant="secondary" size="sm" onClick={onAppend}>
          Add skill
        </Button>
      </div>
      {fields.length === 0 ? (
        <p className="text-sm text-slate-400">No skills yet — add one above.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {fields.map((field, index) => {
            const itemError = errors.skills?.[index]?.value?.message;
            const itemId = `${legendId}-${index}`;
            const errorId = `${itemId}-error`;
            return (
              <li key={field.id} className="flex items-start gap-2">
                <div className="flex-1">
                  <label htmlFor={itemId} className="sr-only">
                    Skill {index + 1}
                  </label>
                  <Input
                    id={itemId}
                    aria-invalid={itemError ? true : undefined}
                    aria-describedby={itemError ? errorId : undefined}
                    {...register(`skills.${index}.value`)}
                  />
                  {itemError ? (
                    <p id={errorId} role="alert" className="mt-1 text-xs text-red-600">
                      {itemError}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(index)}
                  aria-label={`Remove skill ${index + 1}`}
                  className={cn(
                    'mt-1 shrink-0 rounded-md p-2 text-slate-400 transition-colors',
                    'hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                  )}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {rootError ? (
        <p role="alert" className="text-sm text-red-600">
          {rootError}
        </p>
      ) : null}
    </fieldset>
  );
}
