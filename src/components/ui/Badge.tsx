import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { IssueSeverity, IssueStatus } from '@/types/issue';

type BadgeVariant =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'teal';

const variantStyles: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-100 text-slate-700',
  info: 'bg-status-info-bg text-status-info',
  success: 'bg-status-success-bg text-status-success',
  warning: 'bg-status-warning-bg text-status-warning',
  danger: 'bg-status-danger-bg text-status-danger',
  teal: 'bg-brand-teal-light text-brand-pine',
};

const dotStyles: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-400',
  info: 'bg-status-info',
  success: 'bg-status-success',
  warning: 'bg-status-warning',
  danger: 'bg-status-danger',
  teal: 'bg-brand-teal',
};

export function Badge({
  variant = 'neutral',
  className,
  children,
  dot = false,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none tracking-[-0.005em]',
        variantStyles[variant],
        className,
      )}
    >
      {dot && (
        <span
          className={cn('h-1.5 w-1.5 rounded-full', dotStyles[variant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}

const issueStatusConfig: Record<
  IssueStatus,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: 'Pending review', variant: 'warning' },
  VERIFIED: { label: 'Verified', variant: 'info' },
  REJECTED: { label: 'Rejected', variant: 'neutral' },
  ASSIGNED: { label: 'Assigned', variant: 'info' },
  IN_PROGRESS: { label: 'In progress', variant: 'warning' },
  RESOLVED: { label: 'Resolved', variant: 'success' },
};

export function IssueStatusBadge({ status }: { status: IssueStatus }) {
  const cfg = issueStatusConfig[status];
  return (
    <Badge variant={cfg.variant} dot>
      {cfg.label}
    </Badge>
  );
}

const severityConfig: Record<
  IssueSeverity,
  { label: string; variant: BadgeVariant }
> = {
  LOW: { label: 'Low', variant: 'neutral' },
  MEDIUM: { label: 'Medium', variant: 'info' },
  HIGH: { label: 'High', variant: 'warning' },
  CRITICAL: { label: 'Critical', variant: 'danger' },
};

export function SeverityBadge({ severity }: { severity: IssueSeverity }) {
  const cfg = severityConfig[severity];
  return (
    <Badge variant={cfg.variant} dot>
      {cfg.label}
    </Badge>
  );
}
