interface AssessmentListSectionProps {
  title: string;
  items: string[];
}

/** Renders a titled bullet list — reused for both strengths and improvement areas. */
export function AssessmentListSection({ title, items }: AssessmentListSectionProps): JSX.Element {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-sm font-medium text-slate-700">{title}</h2>
      <ul className="flex flex-col gap-1.5 text-sm text-slate-700">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span aria-hidden="true" className="text-primary-600">
              •
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
