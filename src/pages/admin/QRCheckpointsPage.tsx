import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  FileDown,
  MapPin,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { navigationService } from '@/features/navigation/navigationService';
import {
  checkpointQrDataUrl,
  downloadCheckpointSheet,
} from '@/features/qr/qrSheet';
import { qrService } from '@/features/qr/qrService';
import type { QrCheckpoint } from '@/types/qr';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Skeleton,
} from '@/components/ui';

const floorLabels: Record<number, string> = {
  1: 'Ground Floor',
  2: 'First Floor',
  3: 'Second Floor',
};

export function QRCheckpointsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [floor, setFloor] = useState<'ALL' | '1' | '2' | '3'>('ALL');
  const [status, setStatus] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<QrCheckpoint | null>(null);
  const [qrPreview, setQrPreview] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newNodeKey, setNewNodeKey] = useState('');
  const [newCheckpointId, setNewCheckpointId] = useState('');
  const [newActive, setNewActive] = useState(true);

  const checkpointsQuery = useQuery({
    queryKey: ['admin', 'qr-checkpoints', floor, status, search],
    queryFn: () =>
      qrService.listCheckpoints({
        floor: floor === 'ALL' ? 'ALL' : Number(floor),
        status,
        q: search,
      }),
  });

  const locationsQuery = useQuery({
    queryKey: ['locations', 'qr-admin'],
    queryFn: () => navigationService.getLocations({ includeCorridors: true }),
  });

  const checkpoints = checkpointsQuery.data ?? [];
  const activeCount = checkpoints.filter((c) => c.isActive).length;
  const inactiveCount = checkpoints.length - activeCount;

  const createMutation = useMutation({
    mutationFn: () =>
      qrService.createCheckpoint(
        {
          nodeKey: newNodeKey,
          checkpointId: newCheckpointId.trim() || undefined,
          isActive: newActive,
        },
        user!,
      ),
    onSuccess: (checkpoint) => {
      setNotice(
        `Checkpoint ${checkpoint.checkpointId} created for ${checkpoint.locationName}.`,
      );
      setError(null);
      setNewCheckpointId('');
      setNewNodeKey('');
      setNewActive(true);
      setSelected(checkpoint);
      queryClient.invalidateQueries({ queryKey: ['admin', 'qr-checkpoints'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-summary'] });
    },
    onError: (err) => {
      setNotice(null);
      setError(err instanceof Error ? err.message : 'Could not create checkpoint.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (input: {
      id: string;
      nodeKey?: string;
      locationName?: string;
      isActive?: boolean;
    }) => {
      const { id, ...rest } = input;
      return qrService.updateCheckpoint(id, rest, user!);
    },
    onSuccess: (checkpoint) => {
      setNotice(
        `Checkpoint ${checkpoint.checkpointId} updated (${checkpoint.isActive ? 'active' : 'inactive'}).`,
      );
      setError(null);
      setSelected((current) =>
        current?.id === checkpoint.id ? checkpoint : current,
      );
      queryClient.invalidateQueries({ queryKey: ['admin', 'qr-checkpoints'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-summary'] });
    },
    onError: (err) => {
      setNotice(null);
      setError(err instanceof Error ? err.message : 'Could not update checkpoint.');
    },
  });

  useEffect(() => {
    let cancelled = false;
    if (!selected) {
      setQrPreview(null);
      return;
    }
    void checkpointQrDataUrl(selected.checkpointId)
      .then((url) => {
        if (!cancelled) setQrPreview(url);
      })
      .catch(() => {
        if (!cancelled) setQrPreview(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const handleDownload = async (items: QrCheckpoint[], title: string) => {
    if (items.length === 0) {
      setError('There are no checkpoints in the current filter to export.');
      return;
    }
    try {
      await downloadCheckpointSheet(items, title);
      setError(null);
      setNotice(`QR sheet generated for ${items.length} checkpoint(s).`);
    } catch {
      setError('Could not generate the QR sheet. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Indoor positioning"
        title="QR checkpoint management"
        description="Associate wall signs with validated navigation nodes, activate or retire checkpoints, and print scannable demo sheets."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void checkpointsQuery.refetch();
            }}
            isLoading={checkpointsQuery.isFetching}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      {notice && (
        <AlertBanner variant="success" title="Checkpoint updated">
          {notice}
        </AlertBanner>
      )}
      {error && (
        <AlertBanner variant="danger" title="Checkpoint action failed">
          {error}
        </AlertBanner>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Checkpoints in view', value: checkpoints.length },
          { label: 'Active', value: activeCount },
          { label: 'Inactive', value: inactiveCount },
          {
            label: 'Navigation nodes available',
            value: locationsQuery.data?.length ?? 0,
          },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="space-y-1 py-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                {item.label}
              </p>
              <p className="text-2xl font-bold text-brand-navy">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <AlertBanner variant="info" title="How QR positioning works">
        A scanned code contains only a checkpoint identifier. The server validates
        it, checks whether it is active, and resolves the linked floor and
        navigation node. Visitors are never tracked continuously; their position
        changes only when they scan another sign.
      </AlertBanner>

      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="h-4 w-4 text-brand-teal" />
                Checkpoint directory
              </CardTitle>
              <CardDescription>
                Filter by floor or status, reassign a sign to another node, or
                download a printable sheet.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Select
                  label="Floor"
                  value={floor}
                  onChange={(e) =>
                    setFloor(e.target.value as 'ALL' | '1' | '2' | '3')
                  }
                >
                  <option value="ALL">All floors</option>
                  <option value="1">Ground Floor</option>
                  <option value="2">First Floor</option>
                  <option value="3">Second Floor</option>
                </Select>
                <Select
                  label="Status"
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
                  }
                >
                  <option value="ALL">All statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </Select>
                <Input
                  label="Search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Checkpoint, location or node"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void handleDownload(
                      checkpoints,
                      `WardRoute QR checkpoints — ${floor === 'ALL' ? 'all floors' : floorLabels[Number(floor)]}`,
                    )
                  }
                >
                  <FileDown className="h-4 w-4" />
                  Download filtered sheet
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    void handleDownload(
                      checkpoints.filter((c) => c.isActive),
                      'WardRoute active QR checkpoints',
                    )
                  }
                >
                  <Download className="h-4 w-4" />
                  Active only
                </Button>
              </div>

              {checkpointsQuery.isLoading ? (
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((index) => (
                    <Skeleton key={index} className="h-24 w-full" />
                  ))}
                </div>
              ) : checkpoints.length === 0 ? (
                <EmptyState
                  icon={<QrCode className="h-6 w-6" />}
                  title="No checkpoints match"
                  description="Adjust the filters or create a checkpoint for a navigation node."
                />
              ) : (
                <div className="space-y-2.5">
                  {checkpoints.map((checkpoint) => (
                    <div
                      key={checkpoint.id}
                      className={`rounded-xl border p-3.5 transition-colors ${
                        selected?.id === checkpoint.id
                          ? 'border-brand-teal/50 bg-brand-teal-light/25'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelected(checkpoint)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-brand-ink">
                            {checkpoint.locationName}
                            <Badge
                              variant={checkpoint.isActive ? 'success' : 'danger'}
                              dot
                            >
                              {checkpoint.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                            <span className="font-mono font-semibold text-brand-pine">
                              {checkpoint.checkpointId}
                            </span>
                            <span>{floorLabels[checkpoint.floor]}</span>
                            <span className="font-mono">{checkpoint.nodeKey}</span>
                          </p>
                        </button>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelected(checkpoint)}
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            QR
                          </Button>
                          <Button
                            size="sm"
                            variant={checkpoint.isActive ? 'ghost' : 'teal'}
                            isLoading={
                              updateMutation.isPending &&
                              updateMutation.variables?.id === checkpoint.id
                            }
                            onClick={() =>
                              updateMutation.mutate({
                                id: checkpoint.id,
                                isActive: !checkpoint.isActive,
                              })
                            }
                          >
                            {checkpoint.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                        <Select
                          label="Linked navigation node"
                          value={checkpoint.nodeKey}
                          onChange={(e) =>
                            updateMutation.mutate({
                              id: checkpoint.id,
                              nodeKey: e.target.value,
                            })
                          }
                        >
                          {(locationsQuery.data ?? []).map((location) => (
                            <option key={location.id} value={location.id}>
                              Floor {location.floor} — {location.name}
                            </option>
                          ))}
                        </Select>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            void handleDownload(
                              [checkpoint],
                              `WardRoute QR — ${checkpoint.locationName}`,
                            )
                          }
                        >
                          <Download className="h-3.5 w-3.5" />
                          Sheet
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-brand-blue" />
                New checkpoint
              </CardTitle>
              <CardDescription>
                Bind a new sign to an approved navigation node. Leave the code
                blank to generate one.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select
                label="Navigation node"
                value={newNodeKey}
                onChange={(e) => setNewNodeKey(e.target.value)}
              >
                <option value="">Select a node…</option>
                {(locationsQuery.data ?? []).map((location) => (
                  <option key={location.id} value={location.id}>
                    Floor {location.floor} — {location.name}
                  </option>
                ))}
              </Select>
              <Input
                label="Checkpoint ID (optional)"
                value={newCheckpointId}
                onChange={(e) => setNewCheckpointId(e.target.value.toUpperCase())}
                placeholder="WR-CP-F1-…"
                helperText="Letters, numbers and hyphens only."
              />
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-sm font-semibold text-brand-ink">
                <input
                  type="checkbox"
                  checked={newActive}
                  onChange={(e) => setNewActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-brand-pine"
                />
                Activate immediately
              </label>
              <Button
                className="w-full"
                isLoading={createMutation.isPending}
                disabled={!newNodeKey}
                onClick={() => createMutation.mutate()}
              >
                <Plus className="h-4 w-4" />
                Create checkpoint
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-teal" />
                {selected ? selected.locationName : 'QR preview'}
              </CardTitle>
              <CardDescription>
                {selected
                  ? `${selected.checkpointId} · ${floorLabels[selected.floor]}`
                  : 'Select a checkpoint from the directory.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {selected ? (
                <>
                  <div className="mx-auto flex h-56 w-56 items-center justify-center rounded-2xl border border-slate-200 bg-white p-3">
                    {qrPreview ? (
                      <img
                        src={qrPreview}
                        alt={`QR code for ${selected.checkpointId}`}
                        className="h-full w-full"
                      />
                    ) : (
                      <Skeleton className="h-full w-full" />
                    )}
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5 font-bold text-brand-ink">
                      <ShieldCheck className="h-3.5 w-3.5 text-brand-teal" />
                      Server-validated payload
                    </p>
                    <p className="mt-1 leading-relaxed">
                      The printed QR contains only{' '}
                      <span className="font-mono font-semibold">
                        {selected.checkpointId}
                      </span>
                      . No coordinates or destination data are embedded.
                    </p>
                  </div>
                  <Button
                    className="w-full"
                    variant="outline"
                    onClick={() =>
                      void handleDownload(
                        [selected],
                        `WardRoute QR — ${selected.locationName}`,
                      )
                    }
                  >
                    <Download className="h-4 w-4" />
                    Download this sign
                  </Button>
                </>
              ) : (
                <div className="flex h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                  <Search className="h-6 w-6 text-slate-400" />
                  <p className="mt-2 text-sm font-bold text-brand-ink">
                    No checkpoint selected
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Choose a row to preview its QR payload and download a sign.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
