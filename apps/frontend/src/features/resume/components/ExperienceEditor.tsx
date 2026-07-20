import { useId } from 'react';
import type {
  FieldArrayWithId,
  FieldErrors,
  UseFieldArrayRemove,
  UseFormRegister,
} from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { cn } from '@/lib/utils';
import type { ResumeFormValues } from '../schemas/resume-form-schema';
import { TrashIcon } from './TrashIcon';

interface ExperienceEditorProps {
  fields: FieldArrayWithId<ResumeFormValues, 'experience'>[];
  register: UseFormRegister<ResumeFormValues>;
  errors: FieldErrors<ResumeFormValues>;
  onAppend: () => void;
  onRemove: UseFieldArrayRemove;
}

/**
 * Editable experience list: add/remove/edit each bullet. See SkillsEditor's
 * doc comment for why this isn't merged into one generic component.
 */
export function ExperienceEditor({
  fields,
  register,
  errors,
  onAppend,
  onRemove,
}: ExperienceEditorProps): JSX.Element {
  const legendId = useId();
  const rootError = errors.experience?.root?.message;

  return (
    <fieldset className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <legend id={legendId} className="text-xs font-medium text-slate-500">
          Experience
        </legend>
        <Button type="button" variant="secondary" size="sm" onClick={onAppend}>
          Add experience
        </Button>
      </div>
      {fields.length === 0 ? (
        <p className="text-sm text-slate-400">No experience entries yet — add one above.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {fields.map((field, index) => {
            const itemError = errors.experience?.[index]?.value?.message;
            const itemId = `${legendId}-${index}`;
            const errorId = `${itemId}-error`;
            return (
              <li key={field.id} className="flex items-start gap-2">
                <div className="flex-1">
                  <label htmlFor={itemId} className="sr-only">
                    Experience entry {index + 1}
                  </label>
                  <Textarea
                    id={itemId}
                    rows={2}
                    aria-invalid={itemError ? true : undefined}
                    aria-describedby={itemError ? errorId : undefined}
                    {...register(`experience.${index}.value`)}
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
                  aria-label={`Remove experience entry ${index + 1}`}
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
