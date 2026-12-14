import { useDeferredValue, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, Filter, Search, X } from 'lucide-react';
import { adminService } from '@/features/admin/adminService';
import { formatDateTime } from '@/lib/utils';
import type { IssueSeverity, IssueStatus } from '@/types/issue';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  IssueStatusBadge,
  PageHeader,
  Select,
  SeverityBadge,
  Skeleton,
} from '@/components/ui';

export function AdminIssuesPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<IssueStatus | 'ALL'>('ALL');
  const [severity, setSeverity] = useState<IssueSeverity | 'ALL'>('ALL');
  const [floor, setFloor] = useState<number | 'ALL'>('ALL');
  const [q, setQ] = useState('');
  const deferredQ = useDeferredValue(q);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'issues', page, status, severity, floor, deferredQ],
    queryFn: () =>
      adminService.getIssues({
        page,
        pageSize: 10,
        status,
        severity,
        floor,
        q: deferredQ,
      }),
  });

  const filtersActive =
    status !== 'ALL' || severity !== 'ALL' || floor !== 'ALL' || q !== '';

  const resetFilters = () => {
    setStatus('ALL');
    setSeverity('ALL');
    setFloor('ALL');
    setQ('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Facility issue management"
        title="Issue queue"
        description="Filter, inspect, verify, or reject reports from doctors and hospital staff. Verification is the moment a closure reaches public navigation."
        actions={
          data ? (
            <Badge variant="neutral">
              {data.total} report{data.total === 1 ? '' : 's'}
            </Badge>
          ) : undefined
        }
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
            <Filter className="h-3.5 w-3.5 text-brand-teal" />
            Refine the queue
          </p>
          {filtersActive && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 transition-colors hover:text-brand-pine"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              aria-label="Search issues"
              placeholder="Search ID, title, or room…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className="pl-10"
            />
          </div>

          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as IssueStatus | 'ALL');
              setPage(1);
            }}
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending review</option>
            <option value="VERIFIED">Verified</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REJECTED">Rejected</option>
          </Select>

          <Select
            aria-label="Filter by severity"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value as IssueSeverity | 'ALL');
              setPage(1);
            }}
          >
            <option value="ALL">All severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </Select>

          <Select
            aria-label="Filter by floor"
            value={String(floor)}
            onChange={(e) => {
              const v = e.target.value;
              setFloor(v === 'ALL' ? 'ALL' : Number(v));
              setPage(1);
            }}
          >
            <option value="ALL">All floors</option>
            <option value="1">Floor 1</option>
            <option value="2">Floor 2</option>
            <option value="3">Floor 3</option>
          </Select>
        </div>
      </Card>

      {isError && (
        <AlertBanner variant="danger" title="Error loading issues">
          The issue queue could not be fetched. Check your connection and try
          again.
        </AlertBanner>
      )}

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Filter className="h-6 w-6" />}
          title="No matching issues"
          description="Adjust or clear the filters to see other facility reports."
          action={
            filtersActive ? (
              <Button variant="outline" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Card className="overflow-hidden">
          {/* Mobile cards */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {data.items.map((issue) => (
              <li key={issue.id} className="p-4">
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
                <p className="mt-2 text-xs text-slate-500">
                  {issue.nodeName} · {issue.reportedBy.name} ·{' '}
                  {formatDateTime(issue.createdAt)}
                </p>
                <Link
                  to={`/admin/issues/${issue.id}/verify`}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand-pine"
                >
                  Inspect report
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            ))}
          </ul>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-surface-muted/60 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                <tr>
                  <th className="px-5 py-3">Issue</th>
                  <th className="px-5 py-3">Reporter</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Severity</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Reported</th>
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
                      <p className="text-slate-700">{issue.reportedBy.name}</p>
                      <Badge variant="neutral" className="mt-1">
                        {issue.reportedBy.role}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-slate-700">{issue.nodeName}</p>
                      <span className="text-xs text-slate-500">
                        Floor {issue.floor}
                        {issue.affectedEdgeId
                          ? ` · ${issue.affectedEdgeId}`
                          : ''}
                      </span>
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
                      <Link to={`/admin/issues/${issue.id}/verify`}>
                        <Button variant="outline" size="sm">
                          Inspect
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
