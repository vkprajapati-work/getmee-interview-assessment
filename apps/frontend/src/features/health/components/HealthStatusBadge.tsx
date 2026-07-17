import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useHealthStatus } from '../hooks/use-health';

function formatUptime(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

interface BadgeToneProps {
  tone: 'neutral' | 'success' | 'warning' | 'danger';
  dotClassName: string;
  children: ReactNode;
}

const TONE_CLASSES: Record<BadgeToneProps['tone'], string> = {
  neutral: 'bg-slate-100 text-slate-500',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
};

function Badge({ tone, dotClassName, children }: BadgeToneProps) {
  return (
    <span
      role="status"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
        TONE_CLASSES[tone],
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', dotClassName)} aria-hidden="true" />
      {children}
    </span>
  );
}

export function HealthStatusBadge() {
  const { data, isPending, isError } = useHealthStatus();

  if (isPending) {
    return (
      <Badge tone="neutral" dotClassName="bg-slate-400">
        Checking API…
      </Badge>
    );
  }

  if (isError || !data) {
    return (
      <Badge tone="danger" dotClassName="bg-red-500">
        API unreachable
      </Badge>
    );
  }

  if (!data.mongoConnected) {
    return (
      <Badge tone="warning" dotClassName="bg-amber-500">
        API ok · DB disconnected
      </Badge>
    );
  }

  return (
    <Badge tone="success" dotClassName="bg-emerald-500">
      API ok · uptime {formatUptime(data.uptimeSeconds)}
    </Badge>
  );
}
