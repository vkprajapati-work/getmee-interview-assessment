import { cn } from '@/lib/utils';

interface AuthIllustrationPanelProps {
  className?: string;
}

/**
 * Purely decorative side panel for the auth split-card (see AuthCard):
 * a dark forest-green field with 2-3 layered organic blob shapes in
 * lighter shades, evoking a paper-cut botanical illustration. Built with
 * layered `border-radius`-clipped divs — no image assets, no SVG library.
 * `AuthCard`'s own `overflow-hidden rounded-2xl` clips the blobs that bleed
 * past this panel's edges, so this component stays a plain rectangle.
 */
export function AuthIllustrationPanel({ className }: AuthIllustrationPanelProps) {
  return (
    <div aria-hidden="true" className={cn('relative overflow-hidden bg-primary-900', className)}>
      <div className="absolute -left-12 -top-16 h-56 w-56 rotate-12 rounded-[60%_40%_35%_65%/55%_35%_65%_45%] bg-primary-700/80" />
      <div className="absolute -right-16 top-1/3 h-64 w-64 -rotate-6 rounded-[45%_55%_65%_35%/40%_60%_40%_60%] bg-primary-600/80" />
      <div className="absolute -bottom-24 left-1/4 h-72 w-72 rotate-45 rounded-[35%_65%_45%_55%/65%_35%_55%_45%] bg-primary-400/70" />
    </div>
  );
}
