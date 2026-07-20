import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ApiError } from '@/types/api';
import { resumeApi } from '../api/resume-api';
import { ResumeUploadForm } from './ResumeUploadForm';

jest.mock('../api/resume-api', () => ({
  resumeApi: { upload: jest.fn() },
}));

const mockedUpload = resumeApi.upload as jest.Mock;

function renderUploadForm(): void {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const withProviders = (children: ReactNode) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  render(
    withProviders(
      <MemoryRouter initialEntries={['/resume/upload']}>
        <Routes>
          <Route path="/resume/upload" element={<ResumeUploadForm />} />
          <Route path="/resume/:id/review" element={<div>Review page</div>} />
        </Routes>
      </MemoryRouter>,
    ),
  );
}

function buildFile(name = 'resume.pdf'): File {
  return new File(['%PDF-1.4 fake resume bytes'], name, { type: 'application/pdf' });
}

describe('ResumeUploadForm', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('disables the submit button until a file is chosen', () => {
    renderUploadForm();

    expect(screen.getByRole('button', { name: 'Upload resume' })).toBeDisabled();
    expect(mockedUpload).not.toHaveBeenCalled();
  });

  it('uploads the selected file and navigates to the review screen on success', async () => {
    mockedUpload.mockResolvedValue({
      id: 'resume-1',
      userId: 'user-1',
      originalFilename: 'resume.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 1234,
      profile: { summary: 'Summary', skills: ['React'], experience: ['Did things.'] },
      createdAt: new Date().toISOString(),
    });
    const user = userEvent.setup();
    renderUploadForm();

    const input = screen.getByLabelText('Resume file');
    await user.upload(input, buildFile());
    await user.click(screen.getByRole('button', { name: 'Upload resume' }));

    await waitFor(() => expect(mockedUpload).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Review page')).toBeInTheDocument();
  });

  it('renders the server error message on a 400 (invalid file content)', async () => {
    mockedUpload.mockRejectedValue(
      new ApiError(400, {
        code: 'BAD_REQUEST',
        message: "This doesn't look like a valid resume file",
      }),
    );
    const user = userEvent.setup();
    renderUploadForm();

    await user.upload(screen.getByLabelText('Resume file'), buildFile());
    await user.click(screen.getByRole('button', { name: 'Upload resume' }));

    expect(
      await screen.findByText("This doesn't look like a valid resume file"),
    ).toBeInTheDocument();
  });

  it('renders a distinct message for a network failure', async () => {
    mockedUpload.mockRejectedValue(new ApiError(0, { code: 'NETWORK_ERROR', message: 'timeout' }));
    const user = userEvent.setup();
    renderUploadForm();

    await user.upload(screen.getByLabelText('Resume file'), buildFile());
    await user.click(screen.getByRole('button', { name: 'Upload resume' }));

    expect(
      await screen.findByText("Can't reach the server — check your connection and retry."),
    ).toBeInTheDocument();
  });

  it('reuses the same Idempotency-Key when retrying the same file after a failure', async () => {
    mockedUpload.mockRejectedValueOnce(
      new ApiError(0, { code: 'NETWORK_ERROR', message: 'timeout' }),
    );
    mockedUpload.mockResolvedValueOnce({
      id: 'resume-2',
      userId: 'user-1',
      originalFilename: 'resume.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 1234,
      profile: { summary: 'Summary', skills: ['React'], experience: ['Did things.'] },
      createdAt: new Date().toISOString(),
    });
    const user = userEvent.setup();
    renderUploadForm();

    await user.upload(screen.getByLabelText('Resume file'), buildFile());
    await user.click(screen.getByRole('button', { name: 'Upload resume' }));
    await waitFor(() => expect(mockedUpload).toHaveBeenCalledTimes(1));

    // Retry without re-selecting a file — same File reference should mean
    // the same Idempotency-Key gets reused.
    await user.click(screen.getByRole('button', { name: 'Upload resume' }));
    await waitFor(() => expect(mockedUpload).toHaveBeenCalledTimes(2));

    const firstKey = mockedUpload.mock.calls[0][1];
    const secondKey = mockedUpload.mock.calls[1][1];
    expect(firstKey).toBe(secondKey);
    expect(typeof firstKey).toBe('string');
  });

  it('disables the submit button while the upload is pending', async () => {
    let resolveUpload: (value: unknown) => void = () => {};
    mockedUpload.mockReturnValue(
      new Promise((resolve) => {
        resolveUpload = resolve;
      }),
    );
    const user = userEvent.setup();
    renderUploadForm();

    await user.upload(screen.getByLabelText('Resume file'), buildFile());
    await user.click(screen.getByRole('button', { name: 'Upload resume' }));

    expect(await screen.findByRole('button', { name: 'Uploading…' })).toBeDisabled();

    resolveUpload({
      id: 'resume-3',
      userId: 'user-1',
      originalFilename: 'resume.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 1234,
      profile: { summary: 'Summary', skills: ['React'], experience: ['Did things.'] },
      createdAt: new Date().toISOString(),
    });
    expect(await screen.findByText('Review page')).toBeInTheDocument();
  });
});
