import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { Check, Clock, MapPin, Wrench, X } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { issueService } from '@/features/issues/issueService';
import { cn, formatDateTime } from '@/lib/utils';
import type { IssueStatus } from '@/types/issue';
import {
  AlertBanner,
  Badge,
  Card,
  CardContent,
  IssueStatusBadge,
  PageHeader,
  SeverityBadge,
  Skeleton,
} from '@/components/ui';

const workflow: Array<{ status: IssueStatus; label: string }> = [
  { status: 'PENDING', label: 'Reported' },
  { status: 'VERIFIED', label: 'Verified' },
  { status: 'ASSIGNED', label: 'Assigned' },
  { status: 'IN_PROGRESS', label: 'In progress' },
  { status: 'RESOLVED', label: 'Resolved' },
];

export function ReportDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const basePath = user?.role === 'DOCTOR' ? '/doctor' : '/staff';

  const { data: issue, isLoading, isError } = useQuery({
    queryKey: ['issues', 'detail', id],
    queryFn: () => issueService.getIssueById(id!),
    enabled: Boolean(id),
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;

  if (isError || !issue) {
    return (
      <AlertBanner variant="danger" title="Report not found">
        Unable to load the requested facility issue report.
      </AlertBanner>
    );
  }

  const currentIndex = workflow.findIndex((step) => step.status === issue.status);
  const rejected = issue.status === 'REJECTED';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Report details"
        title={issue.title}
        description={`${issue.id} · submitted ${formatDateTime(issue.createdAt)}`}
        backTo={`${basePath}/reports`}
        backLabel="Back to my reports"
        actions={
          <div className="flex flex-wrap gap-2">
            <SeverityBadge severity={issue.severity} />
            <IssueStatusBadge status={issue.status} />
          </div>
        }
      />

      <Card>
        <CardContent className="space-y-6">
          {rejected ? (
            <div className="flex items-start gap-3 rounded-2xl border border-status-danger/20 bg-status-danger-bg/70 p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/70 text-status-danger">
                <X className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold text-brand-ink">
                  This report was rejected
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {issue.rejectionReason ||
                    'An administrator reviewed this report and did not verify it.'}
                </p>
              </div>
            </div>
          ) : (
            <ol className="grid gap-2 sm:grid-cols-5 sm:gap-0">
              {workflow.map((step, index) => {
                const done = index <= currentIndex;
                const current = index === currentIndex;
                return (
                  <li key={step.status} className="relative flex gap-3 sm:flex-col sm:gap-0">
                    <div className="flex flex-col items-center sm:w-full sm:flex-row">
                      <span
                        className={cn(
                          'z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ring-4 ring-surface-card transition-colors',
                          done
                            ? 'bg-brand-pine text-brand-on-primary'
                            : 'border border-slate-300 bg-white text-slate-500',
                        )}
                      >
                        {done ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      {index < workflow.length - 1 && (
                        <span
                          className={cn(
                            'h-full w-px sm:ml-7 sm:mt-3 sm:h-px sm:w-full',
                            index < currentIndex
                              ? 'bg-brand-teal'
                              : 'bg-slate-200',
                          )}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="pb-3 sm:pb-0 sm:pr-2 sm:pt-2">
                      <p
                        className={cn(
                          'text-xs font-semibold sm:mt-0',
                          current
                            ? 'text-brand-pine'
                            : done
                              ? 'text-brand-ink'
                              : 'text-slate-500',
                        )}
                      >
                        {step.label}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="grid gap-3 rounded-2xl bg-surface-muted/60 p-4 text-sm sm:grid-cols-3">
            <div>
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                <MapPin className="h-3 w-3" />
                Location
              </span>
              <p className="mt-1 font-semibold text-brand-ink">
                {issue.nodeName}
              </p>
              <p className="text-xs text-slate-500">Floor {issue.floor}</p>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                Pathway impact
              </span>
              <p className="mt-1 font-semibold text-brand-ink">
                {issue.blocksPathway
                  ? `Blocks ${issue.affectedEdgeId || 'pathway'}`
                  : 'Non-blocking'}
              </p>
            </div>
            <div>
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                <Clock className="h-3 w-3" />
                Submitted
              </span>
              <p className="mt-1 font-semibold text-brand-ink">
                {formatDateTime(issue.createdAt)}
              </p>
            </div>
          </div>

          <div>
            <h2 className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
              Description
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {issue.description}
            </p>
          </div>

          {issue.resolutionNotes && (
            <AlertBanner variant="success" title="Resolution notes">
              {issue.resolutionNotes}
            </AlertBanner>
          )}

          {issue.assignedTo && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <Wrench className="h-4 w-4 text-brand-teal" aria-hidden="true" />
              <span>Assigned maintenance:</span>
              <Badge variant="info">{issue.assignedTo.name}</Badge>
            </div>
          )}

          {issue.reporterEvidence.length > 0 && (
            <div>
              <h2 className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                Submitted photographs
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {issue.reporterEvidence.map((ev) => (
                  <a
                    key={ev.id}
                    href={ev.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group overflow-hidden rounded-xl border border-slate-200"
                  >
                    <img
                      src={ev.url}
                      alt="Issue evidence"
                      className="h-32 w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          <p className="border-t border-slate-100 pt-4 text-xs text-slate-500">
            Need to add context? Reply to the verification email or speak to the
            operations desk quoting{' '}
            <span className="font-mono text-slate-500">{issue.id}</span>.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
