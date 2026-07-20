import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { FormField } from '@/components/common/FormField';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { GENERIC_ERROR_MESSAGE } from '@/config/constants';
import { capitalize } from '@/lib/utils';
import { ApiError } from '@/types/api';
import { useCreateInterview } from '../hooks/use-create-interview';
import {
  interviewSetupSchema,
  SENIORITY_OPTIONS,
  type InterviewSetupFormValues,
} from '../schemas/interview-setup-schema';

interface InterviewSetupFormProps {
  resumeId: string;
}

/**
 * Interview setup form: target role (free text — roles vary too widely for
 * a fixed list), seniority (fixed <select>), optional job description.
 * Submits with the carried-forward resumeId and an Idempotency-Key that's
 * generated once per submit attempt and reused across retries of that
 * attempt (see useCreateInterview). On success, navigates straight into the
 * practice screen using the response's id — no extra GET needed.
 */
export function InterviewSetupForm({ resumeId }: InterviewSetupFormProps): JSX.Element {
  const createInterview = useCreateInterview();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InterviewSetupFormValues>({
    resolver: zodResolver(interviewSetupSchema),
    defaultValues: { targetRole: '', jobDescription: '' },
  });

  async function onSubmit(values: InterviewSetupFormValues): Promise<void> {
    try {
      const interview = await createInterview.mutateAsync({
        resumeId,
        targetRole: values.targetRole,
        seniority: values.seniority,
        jobDescription: values.jobDescription ? values.jobDescription : undefined,
      });
      navigate(`/interview/${interview.id}`, { replace: true });
    } catch (error) {
      const message = error instanceof ApiError ? error.message : GENERIC_ERROR_MESSAGE;
      setError('root', { message });
    }
  }

  const isPending = isSubmitting || createInterview.isPending;

  return (
    <form
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      noValidate
      className="flex flex-col gap-6"
    >
      <FormField label="Target role" error={errors.targetRole?.message}>
        <Input
          type="text"
          placeholder="e.g. Senior Frontend Engineer"
          {...register('targetRole')}
        />
      </FormField>
      <FormField label="Seniority" error={errors.seniority?.message}>
        <Select defaultValue="" {...register('seniority')}>
          <option value="" disabled>
            Choose a level…
          </option>
          {SENIORITY_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {capitalize(option)}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField label="Job description (optional)" error={errors.jobDescription?.message}>
        <Textarea
          rows={5}
          placeholder="Paste the job description for more targeted questions…"
          {...register('jobDescription')}
        />
      </FormField>
      {errors.root?.message ? (
        <p role="alert" className="text-sm text-red-600">
          {errors.root.message}
        </p>
      ) : null}
      <Button type="submit" isLoading={isPending} className="w-full rounded-full sm:w-auto">
        Generate my questions
      </Button>
    </form>
  );
}
