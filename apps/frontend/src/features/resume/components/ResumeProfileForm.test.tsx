import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { ApiError } from '@/types/api';
import { resumeApi } from '../api/resume-api';
import type { PublicResume } from '../types';
import { ResumeProfileForm } from './ResumeProfileForm';

jest.mock('../api/resume-api', () => ({
  resumeApi: { updateProfile: jest.fn() },
}));

const mockedUpdateProfile = resumeApi.updateProfile as jest.Mock;

const baseResume: PublicResume = {
  id: 'resume-1',
  userId: 'user-1',
  originalFilename: 'resume.pdf',
  mimeType: 'application/pdf',
  fileSizeBytes: 1234,
  profile: {
    summary: 'Experienced engineer.',
    skills: ['TypeScript', 'React'],
    experience: ['Built a design system.'],
  },
  createdAt: new Date().toISOString(),
};

function renderForm(resume: PublicResume = baseResume): void {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const withProviders = (children: ReactNode) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  render(withProviders(<ResumeProfileForm resume={resume} />));
}

describe('ResumeProfileForm', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders the existing summary, skills, and experience', () => {
    renderForm();

    expect(screen.getByLabelText('Summary')).toHaveValue('Experienced engineer.');
    expect(screen.getByLabelText('Skill 1')).toHaveValue('TypeScript');
    expect(screen.getByLabelText('Skill 2')).toHaveValue('React');
    expect(screen.getByLabelText('Experience entry 1')).toHaveValue('Built a design system.');
  });

  it('adds, edits, and removes a skill', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Add skill' }));
    const newSkillInput = screen.getByLabelText('Skill 3');
    await user.type(newSkillInput, 'GraphQL');
    expect(newSkillInput).toHaveValue('GraphQL');

    await user.click(screen.getByRole('button', { name: 'Remove skill 1' }));
    expect(screen.queryByDisplayValue('TypeScript')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Skill 1')).toHaveValue('React');
    expect(screen.getByLabelText('Skill 2')).toHaveValue('GraphQL');
  });

  it('adds, edits, and removes an experience entry', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Add experience' }));
    const newEntry = screen.getByLabelText('Experience entry 2');
    await user.type(newEntry, 'Led a migration project.');
    expect(newEntry).toHaveValue('Led a migration project.');

    await user.click(screen.getByRole('button', { name: 'Remove experience entry 1' }));
    expect(screen.queryByDisplayValue('Built a design system.')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Experience entry 1')).toHaveValue('Led a migration project.');
  });

  it('shows a validation error and does not submit when every skill is removed', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Remove skill 2' }));
    await user.click(screen.getByRole('button', { name: 'Remove skill 1' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Add at least one skill')).toBeInTheDocument();
    expect(mockedUpdateProfile).not.toHaveBeenCalled();
  });

  it('saves the edited profile and shows a confirmation', async () => {
    mockedUpdateProfile.mockResolvedValue({
      ...baseResume,
      profile: { summary: 'Updated summary.', skills: ['TypeScript'], experience: ['Did things.'] },
    });
    const user = userEvent.setup();
    renderForm();

    const summary = screen.getByLabelText('Summary');
    await user.clear(summary);
    await user.type(summary, 'Updated summary.');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(mockedUpdateProfile).toHaveBeenCalledWith('resume-1', {
        summary: 'Updated summary.',
        skills: ['TypeScript', 'React'],
        experience: ['Built a design system.'],
      }),
    );
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
  });

  it('renders a root-level error when the save request fails', async () => {
    mockedUpdateProfile.mockRejectedValue(
      new ApiError(403, { code: 'FORBIDDEN', message: 'Only candidates can edit resumes' }),
    );
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Only candidates can edit resumes')).toBeInTheDocument();
  });
});
