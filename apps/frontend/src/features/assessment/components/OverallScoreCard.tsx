interface OverallScoreCardProps {
  score: number;
}

/** The big headline number — the first thing a candidate should see. */
export function OverallScoreCard({ score }: OverallScoreCardProps): JSX.Element {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6">
      <div
        role="img"
        aria-label={`Overall score: ${score} out of 100`}
        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-primary-600 text-2xl font-semibold text-white"
      >
        {score}
      </div>
      <div>
        <p className="text-sm font-medium text-slate-700">Overall score</p>
        <p className="text-xs text-slate-400">out of 100</p>
      </div>
    </div>
  );
}
