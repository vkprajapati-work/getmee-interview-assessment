import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ApiError } from '@/types/api';
import { interviewApi } from '../api/interview-api';
import { InterviewSetupForm } from './InterviewSetupForm';

jest.mock('../api/interview-api', () => ({
  interviewApi: { create: jest.fn() },
}));

const mockedCreate = interviewApi.create as jest.Mock;

function renderSetupForm(): void {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const withProviders = (children: ReactNode) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  render(
    withProviders(
      <MemoryRouter initialEntries={['/interview/new?resumeId=resume-1']}>
        <Routes>
          <Route path="/interview/new" element={<InterviewSetupForm resumeId="resume-1" />} />
          <Route path="/interview/:id" element={<div>Practice page</div>} />
        </Routes>
      </MemoryRouter>,
    ),
  );
}

function buildInterview(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'interview-1',
    userId: 'user-1',
    resumeId: 'resume-1',
    targetRole: 'Frontend Engineer',
    seniority: 'senior',
    questions: [
      { id: 'q1', text: 'Tell me about yourself.' },
      { id: 'q2', text: 'Describe a challenge.' },
      { id: 'q3', text: 'Why this role?' },
      { id: 'q4', text: 'Strengths?' },
      { id: 'q5', text: 'Questions for us?' },
    ],
    answers: [],
    status: 'in_progress',
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.type(screen.getByLabelText('Target role'), 'Frontend Engineer');
  await user.selectOptions(screen.getByLabelText('Seniority'), 'senior');
  await user.click(screen.getByRole('button', { name: 'Generate my questions' }));
}

describe('InterviewSetupForm', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows validation errors when required fields are missing', async () => {
    const user = userEvent.setup();
    renderSetupForm();

    await user.click(screen.getByRole('button', { name: 'Generate my questions' }));

    expect(await screen.findByText('Target role is required')).toBeInTheDocument();
    expect(screen.getByText('Choose a seniority level')).toBeInTheDocument();
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('submits with the carried-forward resumeId and navigates to the practice screen on success', async () => {
    mockedCreate.mockResolvedValue(buildInterview());
    const user = userEvent.setup();
    renderSetupForm();

    await fillAndSubmit(user);

    await waitFor(() => expect(mockedCreate).toHaveBeenCalledTimes(1));
    expect(mockedCreate.mock.calls[0][0]).toEqual({
      resumeId: 'resume-1',
      targetRole: 'Frontend Engineer',
      seniority: 'senior',
      jobDescription: undefined,
    });
    expect(await screen.findByText('Practice page')).toBeInTheDocument();
  });

  it('renders the server error message on failure', async () => {
    mockedCreate.mockRejectedValue(
      new ApiError(404, { code: 'NOT_FOUND', message: 'Resume not found' }),
    );
    const user = userEvent.setup();
    renderSetupForm();

    await fillAndSubmit(user);

    expect(await screen.findByText('Resume not found')).toBeInTheDocument();
  });

  it('reuses the same Idempotency-Key when retrying after a failure', async () => {
    mockedCreate.mockRejectedValueOnce(
      new ApiError(0, { code: 'NETWORK_ERROR', message: 'timeout' }),
    );
    mockedCreate.mockResolvedValueOnce(buildInterview());
    const user = userEvent.setup();
    renderSetupForm();

    await fillAndSubmit(user);
    await waitFor(() => expect(mockedCreate).toHaveBeenCalledTimes(1));

    // Retry without changing any field.
    await user.click(screen.getByRole('button', { name: 'Generate my questions' }));
    await waitFor(() => expect(mockedCreate).toHaveBeenCalledTimes(2));

    const firstKey = mockedCreate.mock.calls[0][1];
    const secondKey = mockedCreate.mock.calls[1][1];
    expect(firstKey).toBe(secondKey);
    expect(typeof firstKey).toBe('string');
  });

  it('disables the submit button while the request is pending', async () => {
    let resolveCreate: (value: unknown) => void = () => {};
    mockedCreate.mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = resolve;
      }),
    );
    const user = userEvent.setup();
    renderSetupForm();

    await fillAndSubmit(user);

    expect(await screen.findByRole('button', { name: 'Generate my questions' })).toBeDisabled();

    resolveCreate(buildInterview());
    expect(await screen.findByText('Practice page')).toBeInTheDocument();
  });
});
