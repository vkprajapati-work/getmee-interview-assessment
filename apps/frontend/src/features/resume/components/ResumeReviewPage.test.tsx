import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ApiError } from '@/types/api';
import { useResume } from '../hooks/use-resume';
import type { PublicResume } from '../types';
import { ResumeReviewPage } from './ResumeReviewPage';

jest.mock('../hooks/use-resume', () => ({
  useResume: jest.fn(),
}));

// ResumeProfileForm renders a full RHF form wired to useUpdateResumeProfile;
// this page's own job is just the loading/error/found routing around it, so
// it's stubbed out here (covered separately in ResumeProfileForm.test.tsx).
jest.mock('./ResumeProfileForm', () => ({
  ResumeProfileForm: ({ resume }: { resume: PublicResume }) => (
    <div>Profile form for {resume.originalFilename}</div>
  ),
}));

const mockedUseResume = useResume as jest.Mock;

function renderPage(): void {
  render(
    <MemoryRouter initialEntries={['/resume/resume-1/review']}>
      <Routes>
        <Route path="/resume/:id/review" element={<ResumeReviewPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ResumeReviewPage', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('shows a perceivable loading state while the resume is loading', () => {
    mockedUseResume.mockReturnValue({ isPending: true, isError: false, data: undefined });

    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent('Loading your resume…');
  });

  it('shows a not-found message for a 404', () => {
    mockedUseResume.mockReturnValue({
      isPending: false,
      isError: true,
      error: new ApiError(404, { code: 'NOT_FOUND', message: 'Resume not found' }),
      data: undefined,
      refetch: jest.fn(),
    });

    renderPage();

    expect(
      screen.getByText("We couldn't find that resume. It may not exist, or it isn't yours."),
    ).toBeInTheDocument();
  });

  it('shows a retryable network error distinct from a not-found', async () => {
    const refetch = jest.fn();
    mockedUseResume.mockReturnValue({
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

  it('renders the profile form once the resume loads', () => {
    mockedUseResume.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        id: 'resume-1',
        userId: 'user-1',
        originalFilename: 'resume.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 1234,
        profile: { summary: 'Summary', skills: ['React'], experience: ['Did things.'] },
        createdAt: new Date().toISOString(),
      },
    });

    renderPage();

    expect(screen.getByText('Profile form for resume.pdf')).toBeInTheDocument();
  });
});
