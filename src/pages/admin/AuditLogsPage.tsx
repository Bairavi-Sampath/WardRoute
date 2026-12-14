import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { adminService } from '@/features/admin/adminService';
import { formatDateTime } from '@/lib/utils';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Skeleton,
} from '@/components/ui';

export function AuditLogsPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin', 'audit-logs', page],
    queryFn: () => adminService.getAuditLogs(page, 15),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Audit history"
        title="System activity log"
        description="An immutable record of issue verifications, pathway blocks, manual overrides, and resolutions — newest first."
        actions={
          data ? (
            <Badge variant="neutral">{data.total} entries</Badge>
          ) : undefined
        }
      />

      {isError && (
        <div className="rounded-2xl border border-status-danger/20 bg-status-danger-bg px-4 py-3 text-sm text-status-danger">
          The audit log could not be loaded. Please refresh.
        </div>
      )}

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="No audit entries yet"
          description="Verification, override, and restoration activity will appear here as teams use the system."
        />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {data.items.map((log) => (
              <li
                key={log.id}
                className="flex flex-col gap-2 p-4 transition-colors hover:bg-brand-teal-light/15 sm:flex-row sm:items-start sm:gap-4 sm:px-5"
              >
                <div className="flex shrink-0 items-center gap-2 sm:w-44 sm:flex-col sm:items-start sm:gap-1">
                  <span className="text-xs font-semibold text-brand-ink">
                    {formatDateTime(log.createdAt)}
                  </span>
                  <Badge variant="neutral" className="font-mono">
                    {log.action}
                  </Badge>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-relaxed text-slate-700">
                    {log.summary}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    <span className="font-semibold text-brand-ink">
                      {log.actorName}
                    </span>{' '}
                    · {log.actorRole}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
              <span>
                Page {data.page} of {data.totalPages}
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
