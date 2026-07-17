import { createBrowserRouter } from 'react-router-dom';
import { HomePlaceholderPage } from './HomePlaceholderPage';
import { RootLayout } from './layout/RootLayout';
import { NotFoundPage } from './NotFoundPage';
import { RouteErrorBoundary } from './RouteErrorBoundary';

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorBoundary />,
    element: <RootLayout />,
    children: [
      { path: '/', element: <HomePlaceholderPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
