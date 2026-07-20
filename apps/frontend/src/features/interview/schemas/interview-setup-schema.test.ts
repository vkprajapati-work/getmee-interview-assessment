import { interviewSetupSchema } from './interview-setup-schema';

describe('interviewSetupSchema', () => {
  const validInput = {
    targetRole: 'Senior Frontend Engineer',
    seniority: 'senior',
    jobDescription: 'Build delightful UIs.',
  };

  it('accepts a fully valid submission', () => {
    expect(interviewSetupSchema.safeParse(validInput).success).toBe(true);
  });

  it('accepts an omitted job description', () => {
    expect(
      interviewSetupSchema.safeParse({
        targetRole: validInput.targetRole,
        seniority: validInput.seniority,
      }).success,
    ).toBe(true);
  });

  it('accepts an empty-string job description', () => {
    expect(interviewSetupSchema.safeParse({ ...validInput, jobDescription: '' }).success).toBe(
      true,
    );
  });

  it('rejects a blank target role', () => {
    expect(interviewSetupSchema.safeParse({ ...validInput, targetRole: '   ' }).success).toBe(
      false,
    );
  });

  it('rejects a target role over 100 characters', () => {
    const result = interviewSetupSchema.safeParse({
      ...validInput,
      targetRole: 'a'.repeat(101),
    });
    expect(result.success).toBe(false);
  });

  it('rejects a seniority value outside the fixed option set', () => {
    const result = interviewSetupSchema.safeParse({ ...validInput, seniority: 'principal' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Choose a seniority level');
    }
  });

  it('rejects a job description over 5000 characters', () => {
    const result = interviewSetupSchema.safeParse({
      ...validInput,
      jobDescription: 'a'.repeat(5001),
    });
    expect(result.success).toBe(false);
  });

  it('trims whitespace from the target role on success', () => {
    const result = interviewSetupSchema.safeParse({ ...validInput, targetRole: '  Engineer  ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.targetRole).toBe('Engineer');
    }
  });
});
