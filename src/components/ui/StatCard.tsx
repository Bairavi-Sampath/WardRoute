import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type StatTone = 'pine' | 'mint' | 'amber' | 'clay' | 'sand';

const toneStyles: Record<
  StatTone,
  { tile: string; value: string; accent: string }
> = {
  pine: {
    tile: 'bg-brand-pine text-brand-on-primary',
    value: 'text-brand-ink',
    accent: 'bg-brand-pine/10',
  },
  mint: {
    tile: 'bg-brand-teal-light text-brand-pine',
    value: 'text-brand-ink',
    accent: 'bg-brand-mint/25',
  },
  amber: {
    tile: 'bg-status-warning-bg text-status-warning',
    value: 'text-status-warning',
    accent: 'bg-status-warning/10',
  },
  clay: {
    tile: 'bg-status-danger-bg text-status-danger',
    value: 'text-status-danger',
    accent: 'bg-status-danger/10',
  },
  sand: {
    tile: 'bg-brand-sand text-slate-700',
    value: 'text-brand-ink',
    accent: 'bg-slate-900/5',
  },
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'mint',
  className,
  isLoading = false,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon: LucideIcon;
  tone?: StatTone;
  className?: string;
  isLoading?: boolean;
}) {
  const styles = toneStyles[tone];
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-slate-200/80 bg-surface-card p-5 shadow-soft',
        className,
      )}
    >
      <div className={cn('absolute inset-x-0 top-0 h-1', styles.accent)} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
            {label}
          </p>
          {isLoading ? (
            <div className="mt-2 h-9 w-16 animate-pulse rounded-lg bg-slate-200/70" />
          ) : (
            <p
              className={cn(
                'mt-1.5 font-display text-3xl font-extrabold tracking-[-0.04em]',
                styles.value,
              )}
            >
              {value}
            </p>
          )}
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            styles.tile,
          )}
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}
