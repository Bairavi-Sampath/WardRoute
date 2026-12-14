import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, MapPin, UserRound, XCircle } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { adminService } from '@/features/admin/adminService';
import { issueService } from '@/features/issues/issueService';
import { navigationService } from '@/features/navigation/navigationService';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  Input,
  IssueStatusBadge,
  PageHeader,
  Select,
  SeverityBadge,
  Skeleton,
} from '@/components/ui';

export function IssueVerificationPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedEdgeId, setSelectedEdgeId] = useState<string>('');
  const [rejectReason, setRejectReason] = useState('');
  const [confirmAction, setConfirmAction] = useState<'VERIFY' | 'REJECT' | null>(
    null,
  );

  const { data: issue, isLoading } = useQuery({
    queryKey: ['issues', 'detail', id],
    queryFn: () => issueService.getIssueById(id!),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (issue?.affectedEdgeId) {
      setSelectedEdgeId(issue.affectedEdgeId);
    }
  }, [issue?.affectedEdgeId]);

  const { data: floorMap } = useQuery({
    queryKey: ['navigation', 'floor-map', issue?.floor ?? 1],
    queryFn: () => navigationService.getFloorMap(issue!.floor),
    enabled: Boolean(issue),
  });

  const { data: duplicates } = useQuery({
    queryKey: ['issues', 'duplicates', issue?.nodeId, issue?.affectedEdgeId],
    queryFn: () =>
      issueService.checkDuplicates(issue!.nodeId, issue!.affectedEdgeId),
    enabled: Boolean(issue),
  });

  const otherDuplicates = duplicates?.filter((d) => d.id !== issue?.id) ?? [];

  const verifyMutation = useMutation({
    mutationFn: () =>
      adminService.verifyIssue(
        issue!.id,
        selectedEdgeId ? [selectedEdgeId] : [],
        user!,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void queryClient.invalidateQueries({ queryKey: ['navigation'] });
      void queryClient.invalidateQueries({ queryKey: ['issues'] });
      setConfirmAction(null);
      navigate('/admin/navigation-impact');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => adminService.rejectIssue(issue!.id, rejectReason, user!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      void queryClient.invalidateQueries({ queryKey: ['issues'] });
      setConfirmAction(null);
      navigate('/admin/issues');
    },
  });

  if (isLoading) return <Skeleton className="h-72 w-full" />;

  if (!issue) {
    return (
      <AlertBanner variant="danger" title="Issue not found">
        The requested issue could not be loaded.
      </AlertBanner>
    );
  }

  const floorEdges = floorMap?.edges ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Facility issue verification"
        title={issue.title}
        description={`Reported ${issue.id} · ${issue.reportedBy.name} (${issue.reportedBy.role})`}
        backTo="/admin/issues"
        backLabel="Back to issue queue"
        actions={
          <div className="flex gap-2">
            <SeverityBadge severity={issue.severity} />
            <IssueStatusBadge status={issue.status} />
          </div>
        }
      />

      {otherDuplicates.length > 0 && (
        <AlertBanner variant="warning" title="Related active issues detected">
          Other open issue(s) exist at this location:{' '}
          <span className="font-semibold">
            {otherDuplicates.map((d) => `${d.id} (${d.status})`).join(', ')}
          </span>
          . Blocked pathways remain closed until all blocking issues are
          resolved.
        </AlertBanner>
      )}

      <Card>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Badge variant="info">
              <MapPin className="h-3 w-3" />
              Floor {issue.floor} · {issue.nodeName}
            </Badge>
            <Badge variant="neutral">
              <UserRound className="h-3 w-3" />
              {issue.reportedBy.name} · {issue.reportedBy.role}
            </Badge>
            {issue.affectedEdgeId && (
              <Badge variant="warning" className="font-mono">
                {issue.affectedEdgeId}
              </Badge>
            )}
          </div>

          <p className="text-sm leading-relaxed text-slate-700">
            {issue.description}
          </p>

          {issue.reporterEvidence.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-3">
              {issue.reporterEvidence.map((ev) => (
                <img
                  key={ev.id}
                  src={ev.url}
                  alt="Reporter evidence"
                  className="h-32 w-full rounded-xl border border-slate-200 object-cover"
                />
              ))}
            </div>
          )}

          {issue.status === 'PENDING' ? (
            <div className="space-y-4 border-t border-slate-100 pt-5">
              <Select
                label="Pathway edge to block upon verification (optional)"
                value={selectedEdgeId}
                onChange={(e) => setSelectedEdgeId(e.target.value)}
              >
                <option value="">No pathway blockage (non-blocking)</option>
                {floorEdges.map((edge) => (
                  <option key={edge.id} value={edge.id}>
                    {edge.id} ({edge.fromNodeId} → {edge.toNodeId})
                  </option>
                ))}
              </Select>

              <div className="flex flex-wrap gap-3">
                <Button variant="primary" onClick={() => setConfirmAction('VERIFY')}>
                  <CheckCircle2 className="h-4 w-4" />
                  Verify issue{selectedEdgeId ? ' & block pathway' : ''}
                </Button>
                <Button
                  variant="danger"
                  onClick={() => setConfirmAction('REJECT')}
                >
                  <XCircle className="h-4 w-4" />
                  Reject issue
                </Button>
              </div>
            </div>
          ) : (
            <div className="border-t border-slate-100 pt-4">
              <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-xs text-slate-500">
                This issue is already {issue.status.toLowerCase()} — no
                verification action is required.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmAction === 'VERIFY'}
        title="Confirm issue verification"
        description={
          selectedEdgeId
            ? `Verifying ${issue.id} will mark pathway "${selectedEdgeId}" as blocked in the hospital graph and recalculate public navigation routes.`
            : `Confirm verifying ${issue.id} as a valid, non-blocking facility issue?`
        }
        confirmLabel="Verify now"
        isLoading={verifyMutation.isPending}
        onConfirm={() => verifyMutation.mutate()}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        open={confirmAction === 'REJECT'}
        title="Reject facility issue"
        description={
          <div className="space-y-3">
            <p>Provide a reason for rejecting {issue.id}:</p>
            <Input
              placeholder="e.g., Duplicate report or resolved on inspection"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
        }
        variant="danger"
        confirmLabel="Reject issue"
        isLoading={rejectMutation.isPending}
        onConfirm={() => {
          if (rejectReason.trim()) rejectMutation.mutate();
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
