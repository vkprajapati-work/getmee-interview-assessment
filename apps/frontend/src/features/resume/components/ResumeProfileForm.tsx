import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { FormField } from '@/components/common/FormField';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { GENERIC_ERROR_MESSAGE } from '@/config/constants';
import { ApiError } from '@/types/api';
import { useUpdateResumeProfile } from '../hooks/use-update-resume-profile';
import { resumeFormSchema, type ResumeFormValues } from '../schemas/resume-form-schema';
import type { PublicResume } from '../types';
import { ExperienceEditor } from './ExperienceEditor';
import { SkillsEditor } from './SkillsEditor';

interface ResumeProfileFormProps {
  resume: PublicResume;
}

/**
 * Edits and saves the extracted profile (summary/skills/experience) for one
 * resume. Always initializes from the resume passed in by ResumeReviewPage,
 * which itself always comes from useResume(id) — so this form works
 * identically right after upload and after a page refresh.
 */
export function ResumeProfileForm({ resume }: ResumeProfileFormProps): JSX.Element {
  const updateProfile = useUpdateResumeProfile(resume.id);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResumeFormValues>({
    resolver: zodResolver(resumeFormSchema),
    defaultValues: {
      summary: resume.profile.summary,
      skills: resume.profile.skills.map((value) => ({ value })),
      experience: resume.profile.experience.map((value) => ({ value })),
    },
  });

  const skillsFieldArray = useFieldArray({ control, name: 'skills' });
  const experienceFieldArray = useFieldArray({ control, name: 'experience' });

  async function onSubmit(values: ResumeFormValues): Promise<void> {
    try {
      await updateProfile.mutateAsync({
        summary: values.summary,
        skills: values.skills.map((skill) => skill.value),
        experience: values.experience.map((entry) => entry.value),
      });
      setSavedAt(Date.now());
    } catch (error) {
      const message = error instanceof ApiError ? error.message : GENERIC_ERROR_MESSAGE;
      setError('root', { message });
    }
  }

  const isPending = isSubmitting || updateProfile.isPending;

  return (
    <form
      onSubmit={(event) => {
        setSavedAt(null);
        void handleSubmit(onSubmit)(event);
      }}
      noValidate
      className="flex flex-col gap-8"
    >
      <FormField label="Summary" error={errors.summary?.message}>
        <Textarea rows={4} {...register('summary')} />
      </FormField>

      <SkillsEditor
        fields={skillsFieldArray.fields}
        register={register}
        errors={errors}
        onAppend={() => skillsFieldArray.append({ value: '' })}
        onRemove={skillsFieldArray.remove}
      />

      <ExperienceEditor
        fields={experienceFieldArray.fields}
        register={register}
        errors={errors}
        onAppend={() => experienceFieldArray.append({ value: '' })}
        onRemove={experienceFieldArray.remove}
      />

      {errors.root?.message ? (
        <p role="alert" className="text-sm text-red-600">
          {errors.root.message}
        </p>
      ) : null}
      {savedAt ? (
        <p role="status" aria-live="polite" className="text-sm text-primary-700">
          Saved.
        </p>
      ) : null}

      <Button type="submit" isLoading={isPending} className="w-full rounded-full sm:w-auto">
        Save changes
      </Button>
    </form>
  );
}
