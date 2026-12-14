import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, FilePlus2 } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { issueService } from '@/features/issues/issueService';
import { formatDateTime } from '@/lib/utils';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  IssueStatusBadge,
  PageHeader,
  SeverityBadge,
  Skeleton,
} from '@/components/ui';

export function MyReportsPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const basePath = user?.role === 'DOCTOR' ? '/doctor' : '/staff';

  const { data, isLoading, isError } = useQuery({
    queryKey: ['issues', 'mine', user?.id, page],
    queryFn: () => issueService.getMyIssues(user!, page, 10),
    enabled: Boolean(user),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My reports"
        title="Submitted reports"
        description="Follow each report from verification through maintenance assignment to pathway restoration."
        actions={
          <Link to={`${basePath}/report`}>
            <Button>
              <FilePlus2 className="h-4 w-4" />
              Report issue
            </Button>
          </Link>
        }
      />

      {isError && (
        <AlertBanner variant="danger" title="Unable to load reports">
          Failed to fetch your submitted reports. Please refresh.
        </AlertBanner>
      )}

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No reports submitted yet"
          description="When you report a facility hazard or blocked corridor, it will appear here with its live status."
          action={
            <Link to={`${basePath}/report`}>
              <Button variant="primary">Submit your first report</Button>
            </Link>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          {/* Mobile cards */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {data.items.map((issue) => (
              <li key={issue.id}>
                <Link
                  to={`${basePath}/reports/${issue.id}`}
                  className="block p-4 transition-colors hover:bg-brand-teal-light/15"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        {issue.id}
                      </p>
                      <p className="mt-0.5 text-sm font-bold leading-snug text-brand-ink">
                        {issue.title}
                      </p>
                    </div>
                    <SeverityBadge severity={issue.severity} />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <IssueStatusBadge status={issue.status} />
                    <Badge variant="neutral">Floor {issue.floor}</Badge>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {issue.nodeName} · {formatDateTime(issue.createdAt)}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-brand-teal" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-surface-muted/60 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                <tr>
                  <th className="px-5 py-3">ID & title</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Severity</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Submitted</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((issue) => (
                  <tr
                    key={issue.id}
                    className="transition-colors hover:bg-brand-teal-light/20"
                  >
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        {issue.id}
                      </span>
                      <p className="mt-0.5 font-semibold text-brand-ink">
                        {issue.title}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-slate-700">{issue.nodeName}</p>
                      <Badge variant="neutral" className="mt-1">
                        Floor {issue.floor}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <SeverityBadge severity={issue.severity} />
                    </td>
                    <td className="px-5 py-3.5">
                      <IssueStatusBadge status={issue.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatDateTime(issue.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link to={`${basePath}/reports/${issue.id}`}>
                        <Button variant="outline" size="sm">
                          Details
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
              <span>
                Page {data.page} of {data.totalPages} · {data.total} total
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
