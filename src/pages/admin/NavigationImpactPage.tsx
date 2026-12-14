import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Route,
  ShieldAlert,
  Waypoints,
} from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { adminService } from '@/features/admin/adminService';
import { FloorSwitcher } from '@/features/navigation/FloorSwitcher';
import { InteractiveFloorMap } from '@/features/navigation/InteractiveFloorMap';
import { navigationService } from '@/features/navigation/navigationService';
import type { FloorNumber, ImportantRoute } from '@/types/graph';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  PageHeader,
  Select,
  Skeleton,
} from '@/components/ui';

const routeStatusBadge: Record<
  ImportantRoute['status'],
  { label: string; variant: 'success' | 'warning' | 'danger' }
> = {
  CLEAR: { label: 'Clear', variant: 'success' },
  REROUTED: { label: 'Rerouted', variant: 'warning' },
  BLOCKED_NO_ROUTE: { label: 'Blocked — no route', variant: 'danger' },
};

const statusAccent: Record<ImportantRoute['status'], string> = {
  CLEAR: 'bg-status-success',
  REROUTED: 'bg-status-warning',
  BLOCKED_NO_ROUTE: 'bg-status-danger',
};

export function NavigationImpactPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [floor, setFloor] = useState<FloorNumber>(3);
  const [overrideEdgeId, setOverrideEdgeId] = useState('');
  const [overrideBlocked, setOverrideBlocked] = useState<'block' | 'unblock'>(
    'block',
  );
  const [overrideReason, setOverrideReason] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data: impact, isLoading, isError } = useQuery({
    queryKey: ['admin', 'navigation-impact'],
    queryFn: () => adminService.getNavigationImpact(),
  });

  const { data: floorMap } = useQuery({
    queryKey: ['navigation', 'floor-map', floor, impact?.graphVersion ?? 0],
    queryFn: () => navigationService.getFloorMap(floor),
  });

  const overrideMutation = useMutation({
    mutationFn: () =>
      adminService.overrideEdge(
        overrideEdgeId,
        overrideBlocked === 'block',
        overrideReason,
        user!,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void queryClient.invalidateQueries({ queryKey: ['navigation'] });
      setConfirmOpen(false);
      setOverrideReason('');
    },
  });

  const clearOverrideMutation = useMutation({
    mutationFn: (edgeId: string) =>
      adminService.clearEdgeOverride(edgeId, user!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void queryClient.invalidateQueries({ queryKey: ['navigation'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Navigation impact"
        title="Critical routes & pathway overrides"
        description="Watch how closures affect the journeys that matter most, and apply auditable manual overrides when an edge must be forced open or closed."
        actions={
          impact ? (
            <Badge variant="neutral" className="font-mono">
              Graph v{impact.graphVersion}
            </Badge>
          ) : undefined
        }
      />

      {isError && (
        <AlertBanner variant="danger" title="Impact data unavailable">
          We couldn’t load live route impact. Please refresh the page.
        </AlertBanner>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Route className="h-4 w-4 text-brand-teal" />
            Important hospital routes
          </CardTitle>
          <CardDescription>
            Live evaluation using step-free accessible Dijkstra routing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading || !impact ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <div className="space-y-2">
              {impact.importantRoutes.map((r) => {
                const cfg = routeStatusBadge[r.status];
                return (
                  <div
                    key={r.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-surface-muted/40 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-1 h-8 w-1 shrink-0 rounded-full ${statusAccent[r.status]}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-brand-ink">
                          {r.name}
                        </p>
                        {r.affectedEdgeIds.length > 0 && (
                          <p className="mt-1 text-xs text-slate-500">
                            Blocked edge(s):{' '}
                            <span className="font-mono text-status-danger">
                              {r.affectedEdgeIds.join(', ')}
                            </span>
                          </p>
                        )}
                        {r.status === 'REROUTED' && r.alternativeRoute && (
                          <p className="mt-1 text-xs text-status-warning">
                            Alternative: {r.alternativeRoute.totalDistanceMeters}
                            m (~{r.alternativeRoute.estimatedMinutes} min)
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant={cfg.variant} dot>
                      {cfg.label}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <FloorSwitcher activeFloor={floor} onChange={setFloor} />
          {floorMap ? (
            <InteractiveFloorMap
              floor={floor}
              nodes={floorMap.nodes}
              edges={floorMap.edges}
            />
          ) : (
            <Skeleton className="h-[380px] w-full" />
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldAlert className="h-4 w-4 text-status-warning" />
                Manual pathway override
              </CardTitle>
              <CardDescription>
                Temporarily block or force-open an edge with an audit reason.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                label="Target graph edge"
                value={overrideEdgeId}
                onChange={(e) => setOverrideEdgeId(e.target.value)}
              >
                <option value="">Select edge…</option>
                {impact?.allEdges.map((edge) => (
                  <option key={edge.id} value={edge.id}>
                    {edge.id} {edge.isBlocked ? '[blocked]' : '[open]'}
                  </option>
                ))}
              </Select>

              <Select
                label="Override action"
                value={overrideBlocked}
                onChange={(e) =>
                  setOverrideBlocked(e.target.value as 'block' | 'unblock')
                }
              >
                <option value="block">Force block pathway</option>
                <option value="unblock">Force unblock pathway</option>
              </Select>

              <Input
                label="Audit reason"
                placeholder="e.g., Emergency sanitisation in progress"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
              />

              <Button
                variant="secondary"
                className="w-full"
                disabled={!overrideEdgeId || overrideReason.trim().length < 5}
                onClick={() => setConfirmOpen(true)}
              >
                <Waypoints className="h-4 w-4" />
                Apply manual override
              </Button>
            </CardContent>
          </Card>

          {impact && impact.blockedEdges.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <AlertTriangle className="h-4 w-4 text-status-danger" />
                  Blocked edges ({impact.blockedEdges.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {impact.blockedEdges.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-status-danger/20 bg-status-danger-bg/60 p-2.5"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-bold text-status-danger">
                        {e.id}
                      </span>
                      <p className="mt-0.5 truncate text-[11px] text-slate-600">
                        {e.manualOverride?.isOverridden
                          ? `Manual: ${e.manualOverride.reason}`
                          : `Active issues: ${e.activeIssueIds.join(', ')}`}
                      </p>
                    </div>
                    {e.manualOverride?.isOverridden && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => clearOverrideMutation.mutate(e.id)}
                      >
                        Clear
                      </Button>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : (
            <AlertBanner variant="success" title="All pathways clear">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                No edges are currently blocked.
              </span>
            </AlertBanner>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm manual pathway override"
        description={`Apply manual ${overrideBlocked.toUpperCase()} on edge "${overrideEdgeId}"? Reason: "${overrideReason}". This action is recorded in the audit log.`}
        variant={overrideBlocked === 'block' ? 'danger' : 'primary'}
        confirmLabel="Apply override"
        isLoading={overrideMutation.isPending}
        onConfirm={() => overrideMutation.mutate()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
