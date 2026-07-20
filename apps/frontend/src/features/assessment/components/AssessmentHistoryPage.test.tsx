import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ApiError } from '@/types/api';
import { useAssessmentHistory } from '../hooks/use-assessment-history';
import type { PublicAssessment } from '../types';
import { AssessmentHistoryPage } from './AssessmentHistoryPage';

jest.mock('../hooks/use-assessment-history', () => ({
  useAssessmentHistory: jest.fn(),
}));

const mockedUseAssessmentHistory = useAssessmentHistory as jest.Mock;

function buildAssessment(overrides: Partial<PublicAssessment> = {}): PublicAssessment {
  return {
    id: 'assessment-1',
    userId: 'user-1',
    interviewId: 'interview-1',
    targetRole: 'Frontend Engineer',
    seniority: 'senior',
    overallScore: 82,
    categoryScores: { relevance: 90, clarity: 80, structure: 75, communication: 85 },
    strengths: ['Clear communication'],
    improvementAreas: ['More examples'],
    improvedAnswerExample: { question: 'Q', original: 'O', improved: 'I' },
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

function renderPage(initialEntry = '/assessment/history'): void {
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/assessment/history" element={<AssessmentHistoryPage />} />
        <Route path="/assessment/:id" element={<div>Results page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('AssessmentHistoryPage', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows a perceivable loading state', () => {
    mockedUseAssessmentHistory.mockReturnValue({
      isPending: true,
      isError: false,
      data: undefined,
    });

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Loading your assessments…');
  });

  it('shows a retryable error state', async () => {
    const refetch = jest.fn();
    mockedUseAssessmentHistory.mockReturnValue({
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

  it('shows a distinct empty state for a candidate with no completed interviews', () => {
    mockedUseAssessmentHistory.mockReturnValue({
      isPending: false,
      isError: false,
      data: { items: [], meta: { page: 1, limit: 10, total: 0, totalPages: 0 } },
      isPlaceholderData: false,
    });

    renderPage();

    expect(screen.getByText('No completed interviews yet.')).toBeInTheDocument();
  });

  it('renders a page of assessments, each linking to its results screen', () => {
    mockedUseAssessmentHistory.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        items: [buildAssessment({ id: 'assessment-1' }), buildAssessment({ id: 'assessment-2' })],
        meta: { page: 1, limit: 10, total: 2, totalPages: 1 },
      },
      isPlaceholderData: false,
    });

    renderPage();

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute('href', '/assessment/assessment-1');
    expect(links[1]).toHaveAttribute('href', '/assessment/assessment-2');
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument();
  });

  it('paginates via Previous/Next, disabling at the bounds', async () => {
    mockedUseAssessmentHistory.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        items: [buildAssessment()],
        meta: { page: 1, limit: 10, total: 15, totalPages: 2 },
      },
      isPlaceholderData: false,
    });
    const user = userEvent.setup();

    renderPage();

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    const nextButton = screen.getByRole('button', { name: 'Next' });
    expect(nextButton).not.toBeDisabled();

    await user.click(nextButton);
    // usePaginationParams is real (not mocked) — clicking Next updates the
    // `page` URL param for real, which re-renders and calls the (mocked)
    // data hook with the new page number.
    expect(mockedUseAssessmentHistory).toHaveBeenCalledWith(2, 10);
  });
});
