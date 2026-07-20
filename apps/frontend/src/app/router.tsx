import { createBrowserRouter } from 'react-router-dom';
import { AssessmentHistoryPage, AssessmentResultsPage } from '@/features/assessment';
import { LoginPage, ProtectedRoute, RegisterPage } from '@/features/auth';
import { InterviewPracticePage, InterviewSetupPage } from '@/features/interview';
import { ResumeReviewPage, ResumeUploadPage } from '@/features/resume';
import { HomePlaceholderPage } from './HomePlaceholderPage';
import { AuthLayout } from './layout/AuthLayout';
import { RootLayout } from './layout/RootLayout';
import { NotFoundPage } from './NotFoundPage';
import { RouteErrorBoundary } from './RouteErrorBoundary';

export const router = createBrowserRouter([
  {
    // Chrome-free auth screens: no app header/health badge/auth status —
    // just the centered split card. See app/layout/AuthLayout.
    errorElement: <RouteErrorBoundary />,
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    errorElement: <RouteErrorBoundary />,
    element: <RootLayout />,
    children: [
      {
        // Every authenticated area of the app mounts here. Role restriction
        // isn't set at the route level for these routes — the backend
        // already gates them to `candidate` via a 403, which each page
        // surfaces as a real error state rather than a silent redirect.
        element: <ProtectedRoute />,
        children: [
          { index: true, element: <HomePlaceholderPage /> },
          { path: 'resume/upload', element: <ResumeUploadPage /> },
          { path: 'resume/:id/review', element: <ResumeReviewPage /> },
          { path: 'interview/new', element: <InterviewSetupPage /> },
          { path: 'interview/:id', element: <InterviewPracticePage /> },
          { path: 'assessment/history', element: <AssessmentHistoryPage /> },
          { path: 'assessment/:id', element: <AssessmentResultsPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
