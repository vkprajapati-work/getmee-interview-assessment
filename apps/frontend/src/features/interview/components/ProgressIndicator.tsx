interface ProgressIndicatorProps {
  current: number;
  total: number;
  answeredCount: number;
}

/** "Question X of N" plus a visual + accessible progress bar (FR-6). */
export function ProgressIndicator({
  current,
  total,
  answeredCount,
}: ProgressIndicatorProps): JSX.Element {
  const percent = Math.round((current / total) * 100);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>
          Question {current} of {total}
        </span>
        <span>
          {answeredCount} of {total} answered
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={current}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-label={`Question ${current} of ${total}`}
        className="h-2 w-full overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full rounded-full bg-primary-600 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
