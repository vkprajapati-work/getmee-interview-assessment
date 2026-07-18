import { createBrowserRouter } from 'react-router-dom';
import { LoginPage, ProtectedRoute, RegisterPage } from '@/features/auth';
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
        // Every authenticated area of the app mounts here. Resume/interview/
        // assessment routes will be added as siblings of the index route once
        // those features exist — for now the home page itself is the one
        // thing an authenticated candidate can reach.
        element: <ProtectedRoute />,
        children: [{ index: true, element: <HomePlaceholderPage /> }],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
