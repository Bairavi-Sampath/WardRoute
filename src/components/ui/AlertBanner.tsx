import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

const alertStyles: Record<AlertVariant, string> = {
  info: 'border-status-info/20 bg-status-info-bg/80 text-status-info',
  success: 'border-status-success/20 bg-status-success-bg/80 text-status-success',
  warning: 'border-status-warning/20 bg-status-warning-bg/80 text-status-warning',
  danger: 'border-status-danger/20 bg-status-danger-bg/80 text-status-danger',
};

const iconTileStyles: Record<AlertVariant, string> = {
  info: 'bg-surface-card/70 text-status-info',
  success: 'bg-surface-card/70 text-status-success',
  warning: 'bg-surface-card/70 text-status-warning',
  danger: 'bg-surface-card/70 text-status-danger',
};

const alertIcons: Record<AlertVariant, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
};

export function AlertBanner({
  variant = 'info',
  title,
  children,
  className,
}: {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const Icon = alertIcons[variant];
  return (
    <div
      role={variant === 'danger' || variant === 'warning' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3.5 rounded-2xl border p-4 text-sm',
        alertStyles[variant],
        className,
      )}
    >
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
          iconTileStyles[variant],
        )}
      >
        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
      </span>
      <div className="min-w-0 space-y-1 text-brand-ink">
        {title && <p className="font-bold">{title}</p>}
        <div className="text-sm leading-relaxed text-slate-600 [&_strong]:font-semibold [&_strong]:text-brand-ink">
          {children}
        </div>
      </div>
    </div>
  );
}
