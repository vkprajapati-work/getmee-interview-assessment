import { isRouteErrorResponse, useRouteError } from 'react-router-dom';

export function RouteErrorBoundary() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? error.statusText
    : 'Something went wrong loading this page.';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 text-center">
      <h1 className="text-2xl font-semibold text-slate-900">Unexpected error</h1>
      <p className="max-w-md text-sm text-slate-500">{message}</p>
    </div>
  );
}
