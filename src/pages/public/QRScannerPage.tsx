import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  MapPin,
  QrCode,
  ScanLine,
  Smartphone,
  Sun,
} from 'lucide-react';
import { navigationService } from '@/features/navigation/navigationService';
import {
  clearStartingLocation,
  saveStartingLocation,
} from '@/features/navigation/startingLocationStorage';
import { QRScannerViewfinder } from '@/features/qr/QRScannerViewfinder';
import type { GraphNode } from '@/types/graph';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
} from '@/components/ui';

const tips = [
  {
    icon: ScanLine,
    title: 'Hold about 20 cm away',
    description: 'Keep the whole square sign inside the frame.',
  },
  {
    icon: Sun,
    title: 'Find even light',
    description: 'Avoid glare from windows or overhead lamps.',
  },
  {
    icon: Smartphone,
    title: 'No camera? Type the code',
    description: 'Every sign shows a short code you can enter manually.',
  },
];

export function QRScannerPage() {
  const [detectedNode, setDetectedNode] = useState<GraphNode | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const resolveMutation = useMutation({
    mutationFn: (code: string) => navigationService.resolveQrCode(code),
    onSuccess: (node) => {
      setDetectedNode(node);
      setStorageWarning(
        saveStartingLocation(node.id)
          ? null
          : 'This location is confirmed, but your browser could not save it for this session. Keep this page open while choosing a destination.',
      );
    },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow="QR identification"
        title="Scan the sign nearest you"
        description="Scan a WardRoute sign or enter its code. We’ll confirm the starting location before you choose a destination."
      />

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <QRScannerViewfinder
          onDetected={(code) => resolveMutation.mutate(code)}
          isResolving={resolveMutation.isPending}
        />

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px]">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-teal-light text-brand-pine">
                <QrCode className="h-4 w-4" />
              </span>
              Getting a good scan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {tips.map((tip) => {
              const Icon = tip.icon;
              return (
                <div key={tip.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[13px] font-bold text-brand-ink">
                      {tip.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      {tip.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {resolveMutation.isError && (
        <AlertBanner variant="danger" title="QR code not recognised">
          {resolveMutation.error instanceof Error
            ? resolveMutation.error.message
            : 'We couldn’t match that code to a hospital location. Check the sign or ask at Reception.'}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => resolveMutation.reset()}
            >
              Try again
            </Button>
            <Link to="/search?selectStart=true">
              <Button variant="outline" size="sm">
                Choose location manually
              </Button>
            </Link>
          </div>
        </AlertBanner>
      )}

      {storageWarning && (
        <AlertBanner variant="warning" title="Starting point not saved">
          {storageWarning}
        </AlertBanner>
      )}

      {detectedNode && (
        <Card className="animate-fade-up overflow-hidden border-brand-teal/40">
          <div className="flex items-start gap-4 border-b border-slate-100 bg-brand-teal-light/40 p-5 sm:p-6">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-pine text-brand-on-primary shadow-soft">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-teal">
                You are here
              </p>
              <h2 className="mt-0.5 text-xl font-extrabold tracking-[-0.025em] text-brand-ink">
                {detectedNode.name}
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge variant="info">Floor {detectedNode.floor}</Badge>
                <Badge variant="neutral" className="font-mono">
                  {detectedNode.code}
                </Badge>
                {detectedNode.isAccessible && (
                  <Badge variant="teal">Step-free</Badge>
                )}
              </div>
            </div>
          </div>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Starting point saved for this browser session. Choose a destination or scan another sign.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/search">
                <Button>
                  <Compass className="h-4 w-4" />
                  Choose destination
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to={`/navigate?from=${encodeURIComponent(detectedNode.id)}`}>
                <Button variant="outline">
                  <ArrowRight className="h-4 w-4" />
                  Open route planner
                </Button>
              </Link>
              <Button
                variant="ghost"
                onClick={() => {
                  setDetectedNode(null);
                  resolveMutation.reset();
                  setStorageWarning(
                    clearStartingLocation()
                      ? null
                      : 'The previous starting point may remain saved in this browser session.',
                  );
                }}
              >
                Scan another sign
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-surface-card p-4">
        <p className="text-sm text-slate-600">
          Can’t scan a sign? Select a starting location from the directory.
        </p>
        <Link to="/search?selectStart=true">
          <Button variant="outline">
            <MapPin className="h-4 w-4" />
            Choose starting location
          </Button>
        </Link>
      </div>
    </div>
  );
}
