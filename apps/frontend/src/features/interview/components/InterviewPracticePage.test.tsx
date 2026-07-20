import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { interviewApi } from '../api/interview-api';
import type { PublicInterview } from '../types';
import { InterviewPracticePage } from './InterviewPracticePage';

jest.mock('../api/interview-api', () => ({
  interviewApi: { getById: jest.fn(), saveAnswer: jest.fn(), complete: jest.fn() },
}));

const mockedGetById = interviewApi.getById as jest.Mock;
const mockedSaveAnswer = interviewApi.saveAnswer as jest.Mock;
const mockedComplete = interviewApi.complete as jest.Mock;

const QUESTIONS = [
  { id: 'q1', text: 'Tell me about yourself.' },
  { id: 'q2', text: 'Describe a challenge you overcame.' },
  { id: 'q3', text: 'Why this role?' },
  { id: 'q4', text: 'What are your strengths?' },
  { id: 'q5', text: 'Any questions for us?' },
];

function buildInterview(overrides: Partial<PublicInterview> = {}): PublicInterview {
  return {
    id: 'interview-1',
    userId: 'user-1',
    resumeId: 'resume-1',
    targetRole: 'Frontend Engineer',
    seniority: 'senior',
    questions: QUESTIONS,
    answers: [],
    status: 'in_progress',
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

function renderPracticePage(initialEntry: string): void {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const withProviders = (children: ReactNode) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  render(
    withProviders(
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/interview/:id" element={<InterviewPracticePage />} />
          <Route path="/assessment/:id" element={<div>Assessment results page</div>} />
        </Routes>
      </MemoryRouter>,
    ),
  );
}

describe('InterviewPracticePage', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders the question indicated by the `question` URL param', async () => {
    mockedGetById.mockResolvedValue(buildInterview());
    renderPracticePage('/interview/interview-1?question=3');

    expect(await screen.findByText('Question 3 of 5')).toBeInTheDocument();
    expect(screen.getByText('Why this role?')).toBeInTheDocument();
  });

  it('redirects to the first unanswered question when no `question` param is present', async () => {
    mockedGetById.mockResolvedValue(
      buildInterview({
        answers: [
          { questionId: 'q1', text: 'Answer one', answeredAt: new Date().toISOString() },
          { questionId: 'q2', text: 'Answer two', answeredAt: new Date().toISOString() },
        ],
      }),
    );
    renderPracticePage('/interview/interview-1');

    expect(await screen.findByText('Question 3 of 5')).toBeInTheDocument();
    expect(screen.getByText('Why this role?')).toBeInTheDocument();
  });

  it('restores a previously-saved answer for the current question from the GET response', async () => {
    mockedGetById.mockResolvedValue(
      buildInterview({
        answers: [
          { questionId: 'q1', text: 'My saved answer', answeredAt: new Date().toISOString() },
        ],
      }),
    );
    renderPracticePage('/interview/interview-1?question=1');

    expect(await screen.findByLabelText('Your answer')).toHaveValue('My saved answer');
  });

  it('autosaves after a pause in typing', async () => {
    jest.useFakeTimers();
    mockedGetById.mockResolvedValue(buildInterview());
    mockedSaveAnswer.mockResolvedValue(buildInterview());
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderPracticePage('/interview/interview-1?question=1');

    const textarea = await screen.findByLabelText('Your answer');
    await user.type(textarea, 'My answer');

    expect(mockedSaveAnswer).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1000);
    await waitFor(() => expect(mockedSaveAnswer).toHaveBeenCalled());
    expect(mockedSaveAnswer).toHaveBeenCalledWith('interview-1', {
      questionId: 'q1',
      text: 'My answer',
    });

    jest.useRealTimers();
  });

  it('navigates between questions with Previous/Next, flushing the current answer first', async () => {
    jest.useFakeTimers();
    mockedGetById.mockResolvedValue(buildInterview());
    mockedSaveAnswer.mockResolvedValue(buildInterview());
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    renderPracticePage('/interview/interview-1?question=1');

    const textarea = await screen.findByLabelText('Your answer');
    await user.type(textarea, 'First answer');
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByText('Question 2 of 5')).toBeInTheDocument();
    await waitFor(() =>
      expect(mockedSaveAnswer).toHaveBeenCalledWith('interview-1', {
        questionId: 'q1',
        text: 'First answer',
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Previous' }));
    expect(await screen.findByText('Question 1 of 5')).toBeInTheDocument();

    jest.useRealTimers();
  });

  it('redirects an already-completed interview straight to its assessment', async () => {
    mockedGetById.mockResolvedValue(
      buildInterview({ status: 'completed', assessmentId: 'assessment-1' }),
    );
    renderPracticePage('/interview/interview-1');

    expect(await screen.findByText('Assessment results page')).toBeInTheDocument();
    expect(mockedComplete).not.toHaveBeenCalled();
  });
});
