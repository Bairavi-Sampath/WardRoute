import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  MapPin,
  Send,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { issueService } from '@/features/issues/issueService';
import { navigationService } from '@/features/navigation/navigationService';
import type { IssueCategory, IssueSeverity } from '@/types/issue';
import {
  AlertBanner,
  Button,
  Card,
  CardContent,
  Input,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';

const reportSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters.').max(120),
  category: z.enum([
    'BLOCKED_CORRIDOR',
    'ELEVATOR_OUTAGE',
    'SPILL_HAZARD',
    'STRUCTURAL_DAMAGE',
    'LIGHTING_SIGNAGE',
    'OTHER',
  ]),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  nodeId: z.string().min(1, 'Please select the affected hospital location.'),
  affectedEdgeId: z.string().optional(),
  blocksPathway: z.boolean(),
  description: z
    .string()
    .min(10, 'Please provide at least 10 characters describing the issue.'),
});

type ReportFormValues = z.infer<typeof reportSchema>;

const MAX_PHOTOS = 3;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function ReportIssuePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [photos, setPhotos] = useState<File[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [submittedIssueId, setSubmittedIssueId] = useState<string | null>(null);

  const basePath = user?.role === 'DOCTOR' ? '/doctor' : '/staff';

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ReportFormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      category: 'BLOCKED_CORRIDOR',
      severity: 'MEDIUM',
      blocksPathway: false,
    },
  });

  const selectedNodeId = watch('nodeId');
  const selectedEdgeId = watch('affectedEdgeId');

  const { data: locations } = useQuery({
    queryKey: ['locations', 'all-for-report'],
    queryFn: () => navigationService.getLocations(),
  });

  const selectedNode = locations?.find((l) => l.id === selectedNodeId);

  const { data: floorMap } = useQuery({
    queryKey: ['navigation', 'floor-map', selectedNode?.floor ?? 1],
    queryFn: () => navigationService.getFloorMap(selectedNode?.floor ?? 1),
    enabled: Boolean(selectedNode),
  });

  const connectedEdges =
    floorMap?.edges.filter(
      (e) => e.fromNodeId === selectedNodeId || e.toNodeId === selectedNodeId,
    ) ?? [];

  const { data: duplicates } = useQuery({
    queryKey: ['issues', 'duplicates', selectedNodeId, selectedEdgeId],
    queryFn: () => issueService.checkDuplicates(selectedNodeId, selectedEdgeId),
    enabled: Boolean(selectedNodeId),
  });

  const submitMutation = useMutation({
    mutationFn: (values: ReportFormValues) =>
      issueService.submitIssue(
        {
          title: values.title,
          description: values.description,
          category: values.category as IssueCategory,
          severity: values.severity as IssueSeverity,
          nodeId: values.nodeId,
          affectedEdgeId: values.affectedEdgeId || undefined,
          blocksPathway: values.blocksPathway,
          photos,
        },
        user!,
      ),
    onSuccess: (res) => {
      setSubmittedIssueId(res.issue.id);
      void queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const files = Array.from(e.target.files ?? []);
    if (photos.length + files.length > MAX_PHOTOS) {
      setPhotoError(`Maximum ${MAX_PHOTOS} photos allowed per report.`);
      return;
    }
    for (const f of files) {
      if (!f.type.startsWith('image/')) {
        setPhotoError('Only image files (JPG, PNG, WebP) are allowed.');
        return;
      }
      if (f.size > MAX_FILE_BYTES) {
        setPhotoError(`"${f.name}" exceeds the 5 MB file limit.`);
        return;
      }
    }
    setPhotos((prev) => [...prev, ...files]);
    e.target.value = '';
  };

  if (submittedIssueId) {
    return (
      <div className="mx-auto max-w-xl">
        <Card className="overflow-hidden text-center">
          <div className="bg-brand-teal-light/60 px-6 py-9">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-status-success text-white shadow-soft">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-brand-pine">
              Report received
            </p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-[-0.03em] text-brand-ink">
              Thank you — it’s in the queue
            </h1>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
              Report{' '}
              <span className="font-mono font-semibold text-brand-ink">
                {submittedIssueId}
              </span>{' '}
              is awaiting admin verification. If it blocks a corridor, public
              routes update the moment it is verified.
            </p>
          </div>
          <CardContent className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button
              variant="primary"
              onClick={() => navigate(`${basePath}/reports/${submittedIssueId}`)}
            >
              View report details
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate(`${basePath}/reports`)}
            >
              Go to my reports
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Facility reporting"
        title="Report a facility issue"
        description={`Submitted as ${user?.name ?? 'hospital staff'} (${user?.role ?? 'STAFF'}). Clear details help admins verify faster.`}
        backTo={`${basePath}/dashboard`}
        backLabel="Back to dashboard"
      />

      {duplicates && duplicates.length > 0 && (
        <AlertBanner
          variant="warning"
          title={`Possible duplicate detected (${duplicates.length} active report${duplicates.length > 1 ? 's' : ''})`}
        >
          There {duplicates.length === 1 ? 'is' : 'are'} already active issue(s)
          at this location:{' '}
          <span className="font-semibold">
            {duplicates.map((d) => `${d.id} (${d.title})`).join(', ')}
          </span>
          . Please confirm yours is a distinct issue before submitting.
        </AlertBanner>
      )}

      {submitMutation.isError && (
        <AlertBanner variant="danger" title="Submission failed">
          {submitMutation.error instanceof Error
            ? submitMutation.error.message
            : 'Unable to submit issue report.'}
        </AlertBanner>
      )}

      <form
        onSubmit={handleSubmit((v) => submitMutation.mutate(v))}
        className="space-y-5"
        noValidate
      >
        <Card>
          <CardContent className="space-y-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-teal">
                Step 1
              </p>
              <h2 className="mt-1 text-base font-bold text-brand-ink">
                What’s wrong?
              </h2>
            </div>

            <Input
              label="Issue title"
              placeholder="e.g., Water leak blocking Floor 3 ICU corridor"
              error={errors.title?.message}
              {...register('title')}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Category"
                error={errors.category?.message}
                {...register('category')}
              >
                <option value="BLOCKED_CORRIDOR">Blocked corridor</option>
                <option value="ELEVATOR_OUTAGE">Elevator outage</option>
                <option value="SPILL_HAZARD">Spill / slip hazard</option>
                <option value="STRUCTURAL_DAMAGE">Structural damage</option>
                <option value="LIGHTING_SIGNAGE">Lighting / signage</option>
                <option value="OTHER">Other facility issue</option>
              </Select>

              <Select
                label="Severity"
                error={errors.severity?.message}
                {...register('severity')}
              >
                <option value="LOW">Low — minor inconvenience</option>
                <option value="MEDIUM">Medium — needs attention</option>
                <option value="HIGH">High — safety or access impact</option>
                <option value="CRITICAL">
                  Critical — immediate clinical risk
                </option>
              </Select>
            </div>

            <Textarea
              label="Detailed description"
              rows={4}
              placeholder="Describe the exact obstruction, safety risk, or equipment fault…"
              error={errors.description?.message}
              {...register('description')}
            />

            <label className="flex items-start gap-3 rounded-2xl border border-status-warning/25 bg-status-warning-bg/50 p-4">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-pine"
                {...register('blocksPathway')}
              />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-bold text-brand-ink">
                  <AlertTriangle
                    className="h-4 w-4 text-status-warning"
                    aria-hidden="true"
                  />
                  This blocks pedestrian or wheelchair passage
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                  Once verified, navigation will route visitors around this
                  pathway until it is restored.
                </span>
              </span>
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-teal">
                Step 2
              </p>
              <h2 className="mt-1 flex items-center gap-2 text-base font-bold text-brand-ink">
                <MapPin className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                Where is it?
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Hospital location"
                error={errors.nodeId?.message}
                {...register('nodeId')}
              >
                <option value="">Select location…</option>
                {locations?.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    Floor {loc.floor} — {loc.name} ({loc.code})
                  </option>
                ))}
              </Select>

              <Select
                label="Connected pathway (optional)"
                error={errors.affectedEdgeId?.message}
                disabled={!selectedNodeId}
                {...register('affectedEdgeId')}
              >
                <option value="">Not specific to one corridor</option>
                {connectedEdges.map((edge) => (
                  <option key={edge.id} value={edge.id}>
                    {edge.id} ({edge.distanceMeters} m)
                  </option>
                ))}
              </Select>
            </div>

            {selectedNode && (
              <p className="rounded-xl bg-brand-teal-light/40 px-3.5 py-2.5 text-xs text-brand-pine">
                <span className="font-bold">{selectedNode.name}</span> · Floor{' '}
                {selectedNode.floor} · {selectedNode.code}
                {selectedNode.isAccessible ? ' · step-free access' : ''}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-teal">
                Step 3
              </p>
              <h2 className="mt-1 text-base font-bold text-brand-ink">
                Photo evidence{' '}
                <span className="font-normal text-slate-500">(optional)</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Up to {MAX_PHOTOS} images, 5 MB each. Photos help admins verify
                without walking to the corridor.
              </p>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-surface-muted/50 px-4 py-7 text-center transition-colors hover:border-brand-teal/50 hover:bg-brand-teal-light/30">
              <ImagePlus className="mb-2 h-6 w-6 text-brand-teal" aria-hidden="true" />
              <span className="text-xs font-bold text-brand-ink">
                Attach facility photographs
              </span>
              <span className="mt-0.5 text-[11px] text-slate-500">
                JPG, PNG, or WebP
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
            {photoError && (
              <p className="text-xs font-medium text-status-danger" role="alert">
                {photoError}
              </p>
            )}
            {photos.length > 0 && (
              <ul className="grid gap-2 sm:grid-cols-3">
                {photos.map((file, idx) => (
                  <li
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium text-slate-700">
                      {file.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="shrink-0 rounded-full p-1 text-slate-500 transition-colors hover:bg-status-danger-bg hover:text-status-danger"
                      aria-label={`Remove ${file.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <Link to={`${basePath}/dashboard`}>
            <Button variant="ghost" className="w-full sm:w-auto">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={submitMutation.isPending}
            className="w-full sm:w-auto"
          >
            <Send className="h-4 w-4" />
            Submit issue report
          </Button>
        </div>
      </form>
    </div>
  );
}
