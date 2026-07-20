import { profileEditSchema } from './profile-edit-schema';

describe('profileEditSchema', () => {
  const validInput = {
    summary: 'Experienced frontend engineer.',
    skills: ['TypeScript', 'React'],
    experience: ['Built a design system used by 10 teams.'],
  };

  it('accepts a fully valid profile', () => {
    expect(profileEditSchema.safeParse(validInput).success).toBe(true);
  });

  it('rejects a blank summary', () => {
    expect(profileEditSchema.safeParse({ ...validInput, summary: '   ' }).success).toBe(false);
  });

  it('rejects a summary over 2000 characters', () => {
    const result = profileEditSchema.safeParse({ ...validInput, summary: 'a'.repeat(2001) });
    expect(result.success).toBe(false);
  });

  it('rejects an empty skills list', () => {
    expect(profileEditSchema.safeParse({ ...validInput, skills: [] }).success).toBe(false);
  });

  it('rejects a blank skill entry', () => {
    expect(profileEditSchema.safeParse({ ...validInput, skills: ['React', '  '] }).success).toBe(
      false,
    );
  });

  it('rejects a skill over 100 characters', () => {
    const result = profileEditSchema.safeParse({ ...validInput, skills: ['a'.repeat(101)] });
    expect(result.success).toBe(false);
  });

  it('rejects an empty experience list', () => {
    expect(profileEditSchema.safeParse({ ...validInput, experience: [] }).success).toBe(false);
  });

  it('rejects an experience entry over 500 characters', () => {
    const result = profileEditSchema.safeParse({ ...validInput, experience: ['a'.repeat(501)] });
    expect(result.success).toBe(false);
  });

  it('trims whitespace from every field on success', () => {
    const result = profileEditSchema.safeParse({
      summary: '  Trim me  ',
      skills: ['  TypeScript  '],
      experience: ['  Did things.  '],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.summary).toBe('Trim me');
      expect(result.data.skills[0]).toBe('TypeScript');
      expect(result.data.experience[0]).toBe('Did things.');
    }
  });
});
