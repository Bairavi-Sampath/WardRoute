import { useState } from 'react';
import { isAxiosError } from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  History,
  Plus,
  RotateCcw,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  adminMaintenanceApi,
  adminService,
  type MaintenancePriority,
  type MaintenanceTaskRecord,
} from '@/features/admin/adminService';
import { formatDateTime } from '@/lib/utils';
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
  EmptyState,
  Input,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui';

const statusBadgeVariant: Record<
  MaintenanceTaskRecord['status'],
  'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'teal'
> = {
  PENDING: 'neutral',
  ASSIGNED: 'info',
  IN_PROGRESS: 'warning',
  COMPLETION_REPORTED: 'teal',
  RESOLVED: 'success',
  REJECTED: 'danger',
  REOPENED: 'warning',
};

function getErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: { message?: string } }
      | undefined;
    return (
      data?.error?.message ??
      error.message ??
      'The request could not be completed.'
    );
  }
  return error instanceof Error
    ? error.message
    : 'The request could not be completed.';
}

export function MaintenanceAssignmentPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [banner, setBanner] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);

  // Create task form state
  const [issueId, setIssueId] = useState('');
  const [title, setTitle] = useState('');
  const [workDescription, setWorkDescription] = useState('');
  const [assigneeName, setAssigneeName] = useState('');
  const [location, setLocation] = useState('');
  const [floor, setFloor] = useState<1 | 2 | 3>(1);
  const [affectedFacility, setAffectedFacility] = useState('');
  const [priority, setPriority] = useState<MaintenancePriority>('MEDIUM');
  const [deadline, setDeadline] = useState('');
  const [instructions, setInstructions] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Detail / activity / reassignment state
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [assigneeDraft, setAssigneeDraft] = useState('');
  const [activityStatus, setActivityStatus] = useState<
    'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'REJECTED'
  >('IN_PROGRESS');
  const [activityNotes, setActivityNotes] = useState('');

  // Completion report modal state
  const [reportTask, setReportTask] = useState<MaintenanceTaskRecord | null>(
    null,
  );
  const [repDesc, setRepDesc] = useState('');
  const [repWork, setRepWork] = useState('');
  const [repRemarks, setRepRemarks] = useState('');
  const [repCompletedAt, setRepCompletedAt] = useState('');
  const [repReady, setRepReady] = useState(true);
  const [reportError, setReportError] = useState<string | null>(null);

  // Confirm dialogs
  const [approveTask, setApproveTask] = useState<MaintenanceTaskRecord | null>(
    null,
  );
  const [rejectTask, setRejectTask] = useState<MaintenanceTaskRecord | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState('');
  const [reopenTask, setReopenTask] = useState<MaintenanceTaskRecord | null>(
    null,
  );

  const { data: tasks, isLoading } = useQuery({
    queryKey: ['admin', 'maintenance-tasks', statusFilter],
    queryFn: () => adminMaintenanceApi.getTasks(statusFilter),
  });

  const { data: verifiedIssues } = useQuery({
    queryKey: ['admin', 'issues', 'verified-for-tasks'],
    queryFn: () =>
      adminService.getIssues({ page: 1, pageSize: 50, status: 'VERIFIED' }),
  });

  const { data: history, isLoading: historyLoading } = useQuery({
    queryKey: ['admin', 'maintenance-task-history', expandedId],
    queryFn: () => adminMaintenanceApi.getTaskHistory(expandedId!),
    enabled: Boolean(expandedId),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin'] });
    void queryClient.invalidateQueries({ queryKey: ['navigation'] });
    void queryClient.invalidateQueries({ queryKey: ['issues'] });
  };

  const createMutation = useMutation({
    mutationFn: () =>
      adminMaintenanceApi.createTask({
        issueId: issueId || undefined,
        title,
        workDescription,
        assigneeName,
        location,
        floor,
        affectedFacility: affectedFacility || undefined,
        priority,
        deadline: deadline || undefined,
        instructions: instructions || undefined,
      }),
    onSuccess: () => {
      invalidateAll();
      setIssueId('');
      setTitle('');
      setWorkDescription('');
      setAssigneeName('');
      setLocation('');
      setAffectedFacility('');
      setDeadline('');
      setInstructions('');
      setFormError(null);
      setBanner({
        variant: 'success',
        message: 'Maintenance task created and assigned to the team.',
      });
    },
    onError: (error) =>
      setBanner({ variant: 'danger', message: getErrorMessage(error) }),
  });

  const assignMutation = useMutation({
    mutationFn: (task: MaintenanceTaskRecord) =>
      adminMaintenanceApi.changeAssignment(task.id, assigneeDraft),
    onSuccess: (task) => {
      invalidateAll();
      setBanner({
        variant: 'success',
        message: `Task reassigned to ${task.assigneeName}.`,
      });
    },
    onError: (error) =>
      setBanner({ variant: 'danger', message: getErrorMessage(error) }),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
      notes,
    }: {
      id: string;
      status: 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'REOPENED' | 'REJECTED';
      notes?: string;
    }) => adminMaintenanceApi.updateTaskStatus(id, status, notes),
    onSuccess: (res) => {
      invalidateAll();
      setActivityNotes('');
      if (res.edgeBlocked) {
        setBanner({
          variant: 'success',
          message: `Task reopened. The linked pathway is blocked again (Graph v${res.graphVersion}).`,
        });
      } else {
        setBanner({
          variant: 'success',
          message: 'Maintenance activity updated.',
        });
      }
    },
    onError: (error) =>
      setBanner({ variant: 'danger', message: getErrorMessage(error) }),
  });

  const reportMutation = useMutation({
    mutationFn: () =>
      adminMaintenanceApi.recordCompletionReport(reportTask!.id, {
        description: repDesc,
        workPerformed: repWork,
        completedAt: repCompletedAt
          ? new Date(repCompletedAt).toISOString()
          : undefined,
        remarks: repRemarks || undefined,
        facilityReady: repReady,
      }),
    onSuccess: () => {
      invalidateAll();
      setReportTask(null);
      setRepDesc('');
      setRepWork('');
      setRepRemarks('');
      setRepCompletedAt('');
      setReportError(null);
      setBanner({
        variant: 'success',
        message:
          'Completion report recorded. The task is awaiting Admin approval.',
      });
    },
    onError: (error) => setReportError(getErrorMessage(error)),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => adminMaintenanceApi.approveCompletion(id),
    onSuccess: (res) => {
      invalidateAll();
      setApproveTask(null);
      setBanner({
        variant: 'success',
        message: res.edgeRestored
          ? `Task resolved and blocked pathway restored (Graph v${res.graphVersion}).`
          : 'Task approved and marked RESOLVED. The pathway stays blocked until all related issues are resolved.',
      });
    },
    onError: (error) =>
      setBanner({ variant: 'danger', message: getErrorMessage(error) }),
  });

  const rejectMutation = useMutation({
    mutationFn: () =>
      adminMaintenanceApi.rejectCompletion(rejectTask!.id, rejectReason),
    onSuccess: () => {
      invalidateAll();
      setRejectTask(null);
      setRejectReason('');
      setBanner({
        variant: 'success',
        message: 'Completion report rejected; task returned to IN_PROGRESS.',
      });
    },
    onError: (error) =>
      setBanner({ variant: 'danger', message: getErrorMessage(error) }),
  });

  const reopenMutation = useMutation({
    mutationFn: (task: MaintenanceTaskRecord) =>
      adminMaintenanceApi.updateTaskStatus(
        task.id,
        'REOPENED',
        'Reopened by Admin after resolution review.',
      ),
    onSuccess: (res) => {
      invalidateAll();
      setReopenTask(null);
      setBanner({
        variant: 'success',
        message: res.edgeBlocked
          ? `Task reopened and linked pathway re-blocked (Graph v${res.graphVersion}).`
          : 'Task reopened. Record a new completion report before resolving.',
      });
    },
    onError: (error) =>
      setBanner({ variant: 'danger', message: getErrorMessage(error) }),
  });

  const handleSelectVerifiedIssue = (id: string) => {
    setIssueId(id);
    const found = verifiedIssues?.items.find((i) => i.id === id);
    if (found) {
      setTitle(found.title);
      setWorkDescription(found.description);
      setLocation(found.nodeName);
      setFloor(found.floor);
    }
  };

  const submitCreate = () => {
    if (title.trim().length < 3) {
      setFormError('Task title must be at least 3 characters.');
      return;
    }
    if (workDescription.trim().length < 5) {
      setFormError('Work description must be at least 5 characters.');
      return;
    }
    if (assigneeName.trim().length < 2) {
      setFormError('Enter the maintenance team or person name.');
      return;
    }
    if (location.trim().length < 2) {
      setFormError('Enter the task location.');
      return;
    }
    setFormError(null);
    createMutation.mutate();
  };

  const toggleDetails = (task: MaintenanceTaskRecord) => {
    if (expandedId === task.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(task.id);
    setAssigneeDraft(task.assigneeName);
    setActivityStatus('IN_PROGRESS');
    setActivityNotes('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">
          Admin Maintenance Management
        </h1>
        <p className="text-sm text-slate-500">
          Create and assign maintenance work, record completion updates from the
          maintenance team, and approve resolutions. Only Admin confirms
          completion and restores navigation.
        </p>
      </div>

      {banner && (
        <AlertBanner
          variant={banner.variant}
          title={
            banner.variant === 'success'
              ? 'Maintenance Updated'
              : 'Action Failed'
          }
        >
          {banner.message}
        </AlertBanner>
      )}

      {/* Create / Assign Maintenance Task */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="h-4 w-4 text-brand-blue" />
            Create & Assign Maintenance Task
          </CardTitle>
          <CardDescription>
            Link a verified facility issue or create a standalone work order.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitCreate();
            }}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <Select
              label="Link Verified Issue (Optional)"
              value={issueId}
              onChange={(e) => handleSelectVerifiedIssue(e.target.value)}
            >
              <option value="">Standalone task (no linked issue)</option>
              {verifiedIssues?.items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.title} (Floor {i.floor})
                </option>
              ))}
            </Select>

            <Input
              label="Task Title"
              placeholder="e.g., Clear pipe leak in ICU corridor"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <Input
              label="Maintenance Team / Person Name"
              placeholder="e.g., Facilities Team B / David Morales"
              value={assigneeName}
              onChange={(e) => setAssigneeName(e.target.value)}
              required
            />

            <Input
              label="Location"
              placeholder="e.g., Critical Care Corridor"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />

            <Input
              label="Affected Facility / Pathway (Optional)"
              placeholder="e.g., ICU corridor, Lift lobby"
              value={affectedFacility}
              onChange={(e) => setAffectedFacility(e.target.value)}
            />

            <Select
              label="Floor"
              value={String(floor)}
              onChange={(e) => setFloor(Number(e.target.value) as 1 | 2 | 3)}
            >
              <option value="1">Floor 1</option>
              <option value="2">Floor 2</option>
              <option value="3">Floor 3</option>
            </Select>

            <Select
              label="Priority"
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value as MaintenancePriority)
              }
            >
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="URGENT">URGENT</option>
            </Select>

            <Input
              label="Deadline (Optional)"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />

            <div className="sm:col-span-2 lg:col-span-3">
              <Textarea
                label="Work Description"
                rows={2}
                placeholder="Describe the repair required..."
                value={workDescription}
                onChange={(e) => setWorkDescription(e.target.value)}
                required
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <Textarea
                label="Instructions (Optional)"
                rows={2}
                placeholder="Safety, access, or equipment instructions..."
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />
            </div>

            {formError && (
              <div className="sm:col-span-2 lg:col-span-3">
                <AlertBanner variant="danger" title="Check the form">
                  {formError}
                </AlertBanner>
              </div>
            )}

            <div className="flex justify-end sm:col-span-2 lg:col-span-3">
              <Button
                type="submit"
                variant="primary"
                isLoading={createMutation.isPending}
              >
                Create & Assign Task
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Filter & Task List */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-brand-navy">
          Maintenance Work Orders
        </h2>
        <Select
          aria-label="Filter maintenance tasks by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-56"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="ASSIGNED">Assigned</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETION_REPORTED">Completion Reported</option>
          <option value="RESOLVED">Resolved</option>
          <option value="REOPENED">Reopened</option>
          <option value="REJECTED">Rejected</option>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : !tasks || tasks.length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-6 w-6" />}
          title="No maintenance tasks found"
          description="Create a task above or adjust your status filter."
        />
      ) : (
        <div className="grid gap-4">
          {tasks.map((t) => {
            const isExpanded = expandedId === t.id;
            return (
              <Card key={t.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusBadgeVariant[t.status]}>
                        {t.status}
                      </Badge>
                      <Badge
                        variant={t.priority === 'URGENT' ? 'danger' : 'neutral'}
                      >
                        {t.priority}
                      </Badge>
                      <Badge variant="info">Floor {t.floor}</Badge>
                      {t.deadline && (
                        <Badge variant="warning">
                          Due {formatDateTime(t.deadline)}
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-brand-navy">
                      {t.title}
                    </h3>
                    <p className="text-sm text-slate-600">{t.workDescription}</p>
                    <p className="text-xs text-slate-500">
                      Assigned to{' '}
                      <span className="font-medium">{t.assigneeName}</span> •{' '}
                      {t.location} • Updated {formatDateTime(t.updatedAt)}
                    </p>
                    {t.completionReport && (
                      <div className="mt-2 rounded border border-teal-200 bg-teal-50/60 p-3 text-xs text-teal-950">
                        <p className="font-semibold">Completion Report:</p>
                        <p>{t.completionReport.workPerformed}</p>
                        <p className="text-teal-800">
                          Facility Ready:{' '}
                          {t.completionReport.facilityReady ? 'Yes' : 'No'} •
                          Completed{' '}
                          {formatDateTime(t.completionReport.completedAt)}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleDetails(t)}
                      aria-expanded={isExpanded}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                      {isExpanded ? 'Hide Details' : 'View Details'}
                    </Button>

                    {(t.status === 'ASSIGNED' || t.status === 'REOPENED') && (
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({
                            id: t.id,
                            status: 'IN_PROGRESS',
                          })
                        }
                      >
                        Mark In Progress
                      </Button>
                    )}

                    {(t.status === 'ASSIGNED' ||
                      t.status === 'IN_PROGRESS' ||
                      t.status === 'REOPENED') && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setReportError(null);
                          setReportTask(t);
                        }}
                      >
                        <ClipboardCheck className="h-4 w-4" />
                        Record Completion Report
                      </Button>
                    )}

                    {t.status === 'COMPLETION_REPORTED' && (
                      <>
                        <Button
                          variant="teal"
                          size="sm"
                          onClick={() => setApproveTask(t)}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Approve & Resolve
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setRejectTask(t)}
                        >
                          <XCircle className="h-4 w-4" />
                          Reject Completion
                        </Button>
                      </>
                    )}

                    {t.status === 'RESOLVED' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setReopenTask(t)}
                      >
                        <RotateCcw className="h-4 w-4" />
                        Reopen Task
                      </Button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-5 grid gap-5 border-t border-slate-200 pt-5 lg:grid-cols-2">
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-semibold text-brand-navy">
                          Work Order Details
                        </h4>
                        <dl className="mt-2 grid gap-x-4 gap-y-1.5 text-xs text-slate-600 sm:grid-cols-2">
                          <div>
                            <dt className="font-semibold text-slate-500">
                              Linked issue
                            </dt>
                            <dd>{t.issueId ?? 'Standalone task'}</dd>
                          </div>
                          <div>
                            <dt className="font-semibold text-slate-500">
                              Affected facility
                            </dt>
                            <dd>{t.affectedFacility ?? '—'}</dd>
                          </div>
                          <div>
                            <dt className="font-semibold text-slate-500">
                              Deadline
                            </dt>
                            <dd>
                              {t.deadline ? formatDateTime(t.deadline) : '—'}
                            </dd>
                          </div>
                          <div>
                            <dt className="font-semibold text-slate-500">
                              Started
                            </dt>
                            <dd>
                              {t.startedAt ? formatDateTime(t.startedAt) : '—'}
                            </dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="font-semibold text-slate-500">
                              Instructions
                            </dt>
                            <dd>{t.instructions ?? '—'}</dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="font-semibold text-slate-500">
                              Activity notes
                            </dt>
                            <dd>{t.notes ?? '—'}</dd>
                          </div>
                          {t.rejectionReason && (
                            <div className="sm:col-span-2">
                              <dt className="font-semibold text-slate-500">
                                Completion rejection reason
                              </dt>
                              <dd className="text-status-danger">
                                {t.rejectionReason}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </div>

                      {t.status !== 'RESOLVED' && (
                        <div className="space-y-2">
                          <h4 className="text-sm font-semibold text-brand-navy">
                            Reassign Task
                          </h4>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <Input
                              aria-label={`Assignee for ${t.title}`}
                              value={assigneeDraft}
                              onChange={(e) => setAssigneeDraft(e.target.value)}
                              placeholder="Team / person name"
                            />
                            <Button
                              variant="outline"
                              onClick={() => assignMutation.mutate(t)}
                              isLoading={assignMutation.isPending}
                              disabled={assigneeDraft.trim().length < 2}
                            >
                              Save Assignment
                            </Button>
                          </div>
                        </div>
                      )}

                      {t.status !== 'RESOLVED' && (
                        <div className="space-y-2">
                          <h4 className="text-sm font-semibold text-brand-navy">
                            Record Activity Update
                          </h4>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <Select
                              label="New status"
                              value={activityStatus}
                              onChange={(e) =>
                                setActivityStatus(
                                  e.target.value as typeof activityStatus,
                                )
                              }
                            >
                              <option value="ASSIGNED">Assigned</option>
                              <option value="IN_PROGRESS">In Progress</option>
                              <option value="PENDING">Pending</option>
                              <option value="REJECTED">Rejected</option>
                            </Select>
                            <Input
                              label="Notes (optional)"
                              value={activityNotes}
                              onChange={(e) => setActivityNotes(e.target.value)}
                              placeholder="Update reported by the team..."
                            />
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            isLoading={statusMutation.isPending}
                            onClick={() =>
                              statusMutation.mutate({
                                id: t.id,
                                status: activityStatus,
                                notes: activityNotes || undefined,
                              })
                            }
                          >
                            Save Activity Update
                          </Button>
                        </div>
                      )}
                    </div>

                    <div>
                      <h4 className="flex items-center gap-2 text-sm font-semibold text-brand-navy">
                        <History className="h-4 w-4 text-slate-500" />
                        Activity History
                      </h4>
                      {historyLoading ? (
                        <Skeleton className="mt-2 h-24 w-full" />
                      ) : !history || history.length === 0 ? (
                        <p className="mt-2 text-xs text-slate-500">
                          No recorded activity yet.
                        </p>
                      ) : (
                        <ol className="mt-2 space-y-2">
                          {history.map((entry) => (
                            <li
                              key={entry.id}
                              className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs"
                            >
                              <p className="font-semibold text-brand-navy">
                                {entry.action.replace(/_/g, ' ')}
                              </p>
                              <p className="text-slate-600">{entry.summary}</p>
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                {entry.actorName} ({entry.actorRole}) •{' '}
                                {formatDateTime(entry.createdAt)}
                              </p>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Record Completion Report Dialog */}
      <ConfirmDialog
        open={Boolean(reportTask)}
        title={`Record Completion Report — ${reportTask?.title ?? ''}`}
        description={
          <div className="space-y-3">
            {reportError && (
              <AlertBanner variant="danger" title="Could not save report">
                {reportError}
              </AlertBanner>
            )}
            <Textarea
              label="Completion Description"
              rows={2}
              placeholder="Summary of completion..."
              value={repDesc}
              onChange={(e) => setRepDesc(e.target.value)}
            />
            <Textarea
              label="Work Performed"
              rows={2}
              placeholder="Exact repair actions taken..."
              value={repWork}
              onChange={(e) => setRepWork(e.target.value)}
            />
            <Input
              label="Completed Date & Time (Optional)"
              type="datetime-local"
              value={repCompletedAt}
              onChange={(e) => setRepCompletedAt(e.target.value)}
            />
            <Textarea
              label="Remarks (Optional)"
              rows={2}
              placeholder="Any follow-up notes..."
              value={repRemarks}
              onChange={(e) => setRepRemarks(e.target.value)}
            />
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={repReady}
                onChange={(e) => setRepReady(e.target.checked)}
              />
              Facility / pathway is ready for use
            </label>
          </div>
        }
        confirmLabel="Save Completion Report"
        isLoading={reportMutation.isPending}
        onConfirm={() => {
          if (repDesc.trim().length < 5) {
            setReportError('Completion description must be at least 5 characters.');
            return;
          }
          if (repWork.trim().length < 5) {
            setReportError('Work performed must be at least 5 characters.');
            return;
          }
          setReportError(null);
          reportMutation.mutate();
        }}
        onCancel={() => setReportTask(null)}
      />

      {/* Approve Completion Dialog */}
      <ConfirmDialog
        open={Boolean(approveTask)}
        title="Approve Completion & Resolve Task"
        description={`Confirming completion for "${approveTask?.title}" will mark it RESOLVED and restore any linked blocked navigation pathway. The pathway is only restored when no other unresolved issue blocks it.`}
        confirmLabel="Approve & Resolve"
        isLoading={approveMutation.isPending}
        onConfirm={() => approveTask && approveMutation.mutate(approveTask.id)}
        onCancel={() => setApproveTask(null)}
      />

      {/* Reject Completion Dialog */}
      <ConfirmDialog
        open={Boolean(rejectTask)}
        title="Reject Completion Report"
        description={
          <div className="space-y-3">
            <p>Provide a reason for returning this task to IN_PROGRESS:</p>
            <Input
              placeholder="e.g., Area still wet, needs re-inspection"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
        }
        variant="danger"
        confirmLabel="Reject & Return"
        isLoading={rejectMutation.isPending}
        onConfirm={() => {
          if (rejectReason.trim().length >= 3) rejectMutation.mutate();
        }}
        onCancel={() => setRejectTask(null)}
      />

      {/* Reopen Task Dialog */}
      <ConfirmDialog
        open={Boolean(reopenTask)}
        title="Reopen Resolved Task"
        description={`Reopening "${reopenTask?.title}" returns it to active work and re-blocks its linked navigation pathway, unless an Admin manual override is active. Completion must be approved again before the pathway is restored.`}
        variant="danger"
        confirmLabel="Reopen Task"
        isLoading={reopenMutation.isPending}
        onConfirm={() => reopenTask && reopenMutation.mutate(reopenTask)}
        onCancel={() => setReopenTask(null)}
      />
    </div>
  );
}
