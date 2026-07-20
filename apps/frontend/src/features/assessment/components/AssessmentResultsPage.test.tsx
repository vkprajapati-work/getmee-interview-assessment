import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ApiError } from '@/types/api';
import { useAssessment } from '../hooks/use-assessment';
import type { PublicAssessment } from '../types';
import { AssessmentResultsPage } from './AssessmentResultsPage';

jest.mock('../hooks/use-assessment', () => ({
  useAssessment: jest.fn(),
}));

const mockedUseAssessment = useAssessment as jest.Mock;

const baseAssessment: PublicAssessment = {
  id: 'assessment-1',
  userId: 'user-1',
  interviewId: 'interview-1',
  targetRole: 'Frontend Engineer',
  seniority: 'senior',
  overallScore: 82,
  categoryScores: { relevance: 90, clarity: 80, structure: 75, communication: 85 },
  strengths: ['Clear communication', 'Strong technical depth'],
  improvementAreas: ['Could give more concrete examples'],
  improvedAnswerExample: {
    question: 'Tell me about yourself.',
    original: 'I write code.',
    improved: 'I am a frontend engineer with 5 years building accessible React apps.',
  },
  createdAt: new Date().toISOString(),
};

function renderPage(): void {
  render(
    <MemoryRouter initialEntries={['/assessment/assessment-1']}>
      <Routes>
        <Route path="/assessment/:id" element={<AssessmentResultsPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('AssessmentResultsPage', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows a perceivable loading state', () => {
    mockedUseAssessment.mockReturnValue({ isPending: true, isError: false, data: undefined });

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Loading your results…');
  });

  it('shows a not-found message for a 404', () => {
    mockedUseAssessment.mockReturnValue({
      isPending: false,
      isError: true,
      error: new ApiError(404, { code: 'NOT_FOUND', message: 'Assessment not found' }),
      data: undefined,
      refetch: jest.fn(),
    });

    renderPage();

    expect(
      screen.getByText("We couldn't find that assessment. It may not exist, or it isn't yours."),
    ).toBeInTheDocument();
  });

  it('shows a retryable error for a network failure', async () => {
    const refetch = jest.fn();
    mockedUseAssessment.mockReturnValue({
      isPending: false,
      isError: true,
      error: new ApiError(0, { code: 'NETWORK_ERROR', message: 'timeout' }),
      data: undefined,
      refetch,
    });
    const user = userEvent.setup();

    renderPage();

    expect(
      screen.getByText("Can't reach the server — check your connection and retry."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('renders every field of a successfully loaded assessment', () => {
    mockedUseAssessment.mockReturnValue({
      isPending: false,
      isError: false,
      data: baseAssessment,
    });

    renderPage();

    expect(screen.getByText('Frontend Engineer · Senior')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Overall score: 82 out of 100' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Relevance score' })).toHaveAttribute(
      'aria-valuenow',
      '90',
    );
    expect(screen.getByRole('progressbar', { name: 'Clarity score' })).toHaveAttribute(
      'aria-valuenow',
      '80',
    );
    expect(screen.getByRole('progressbar', { name: 'Structure score' })).toHaveAttribute(
      'aria-valuenow',
      '75',
    );
    expect(screen.getByRole('progressbar', { name: 'Communication score' })).toHaveAttribute(
      'aria-valuenow',
      '85',
    );
    expect(screen.getByText('Clear communication')).toBeInTheDocument();
    expect(screen.getByText('Strong technical depth')).toBeInTheDocument();
    expect(screen.getByText('Could give more concrete examples')).toBeInTheDocument();
    expect(screen.getByText('I write code.')).toBeInTheDocument();
    expect(
      screen.getByText('I am a frontend engineer with 5 years building accessible React apps.'),
    ).toBeInTheDocument();
  });

  it("passes router state's assessment through to useAssessment as a seed", async () => {
    mockedUseAssessment.mockReturnValue({
      isPending: false,
      isError: false,
      data: baseAssessment,
    });

    render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/assessment/assessment-1', state: { assessment: baseAssessment } },
        ]}
      >
        <Routes>
          <Route path="/assessment/:id" element={<AssessmentResultsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(mockedUseAssessment).toHaveBeenCalledWith('assessment-1', baseAssessment),
    );
  });
});
