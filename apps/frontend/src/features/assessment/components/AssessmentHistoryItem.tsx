import { Link } from 'react-router-dom';
import { capitalize } from '@/lib/utils';
import type { PublicAssessment } from '../types';

interface AssessmentHistoryItemProps {
  assessment: PublicAssessment;
}

export function AssessmentHistoryItem({ assessment }: AssessmentHistoryItemProps): JSX.Element {
  return (
    <Link
      to={`/assessment/${assessment.id}`}
      className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 transition-colors hover:border-primary-300 hover:bg-primary-50"
    >
      <div>
        <p className="text-sm font-medium text-slate-900">
          {assessment.targetRole} · {capitalize(assessment.seniority)}
        </p>
        <p className="text-xs text-slate-500">
          {new Date(assessment.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
        </p>
      </div>
      <span className="text-lg font-semibold text-primary-700">{assessment.overallScore}</span>
    </Link>
  );
}
