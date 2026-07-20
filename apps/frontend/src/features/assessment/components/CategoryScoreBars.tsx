import type { CategoryScores } from '../types';

interface CategoryScoreBarsProps {
  scores: CategoryScores;
}

const CATEGORY_LABELS: Record<keyof CategoryScores, string> = {
  relevance: 'Relevance',
  clarity: 'Clarity',
  structure: 'Structure',
  communication: 'Communication',
};

const CATEGORY_ORDER: (keyof CategoryScores)[] = [
  'relevance',
  'clarity',
  'structure',
  'communication',
];

/**
 * The four category scores, legibly broken out as labelled bars — no
 * charting library needed for four simple 0-100 values (see
 * docs/TECH_STACK.md guardrail on not adding one).
 */
export function CategoryScoreBars({ scores }: CategoryScoreBarsProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-sm font-medium text-slate-700">Category scores</h2>
      <div className="flex flex-col gap-3">
        {CATEGORY_ORDER.map((category) => (
          <div key={category} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-sm text-slate-700">
              <span>{CATEGORY_LABELS[category]}</span>
              <span className="text-slate-500">{scores[category]}/100</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={scores[category]}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${CATEGORY_LABELS[category]} score`}
              className="h-2 w-full overflow-hidden rounded-full bg-slate-200"
            >
              <div
                className="h-full rounded-full bg-primary-600"
                style={{ width: `${scores[category]}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
