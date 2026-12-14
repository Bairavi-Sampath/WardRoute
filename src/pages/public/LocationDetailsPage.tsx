import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  Building2,
  Clock,
  Compass,
  MapPin,
  QrCode,
  Route,
} from 'lucide-react';
import { navigationService } from '@/features/navigation/navigationService';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  PageHeader,
  Skeleton,
} from '@/components/ui';

export function LocationDetailsPage() {
  const { id } = useParams<{ id: string }>();

  const { data: location, isLoading, isError } = useQuery({
    queryKey: ['locations', 'detail', id],
    queryFn: () => navigationService.getLocationById(id!),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return <Skeleton className="h-80 w-full rounded-2xl" />;
  }

  if (isError || !location) {
    return (
      <AlertBanner variant="danger" title="Location not found">
        We couldn’t find that hospital location. It may have been renamed or
        removed from the directory.
      </AlertBanner>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow="Location details"
        title={location.name}
        backTo="/search"
        backLabel="Back to search"
        actions={
          <Badge variant="info">Floor {location.floor}</Badge>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader>
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-teal-light text-brand-pine">
                <Building2 className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[11px] font-semibold text-slate-500">
                  {location.code}
                </p>
                <h2 className="mt-1 text-xl font-extrabold tracking-[-0.025em] text-brand-ink">
                  {location.name}
                </h2>
                {location.department && (
                  <p className="mt-0.5 text-sm text-slate-500">
                    {location.department}
                  </p>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {location.description && (
              <p className="text-sm leading-relaxed text-slate-600">
                {location.description}
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  Opening hours
                </div>
                <p className="mt-1 text-sm font-semibold text-brand-ink">
                  {location.hours ?? 'Open during hospital hours'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  <QrCode className="h-3.5 w-3.5" />
                  QR code
                </div>
                <p className="mt-1 font-mono text-sm font-semibold text-brand-ink">
                  {location.qrCodeId ?? 'Not published'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <Badge variant="teal">
                <Accessibility className="h-3 w-3" />
                {location.isAccessible ? 'Step-free access' : 'Stairs only'}
              </Badge>
              <Badge variant="neutral">{location.type.toLowerCase()}</Badge>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Link to={`/navigate?to=${location.id}`} className="flex-1">
                <Button className="w-full">
                  <Compass className="h-4 w-4" />
                  Navigate here
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to={`/navigate?from=${location.id}`}>
                <Button variant="outline" className="w-full">
                  <Route className="h-4 w-4" />
                  Start from here
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                <MapPin className="h-3.5 w-3.5" />
                At a glance
              </div>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Floor</dt>
                  <dd className="font-semibold text-brand-ink">
                    Floor {location.floor}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Code</dt>
                  <dd className="font-mono text-xs font-semibold text-brand-ink">
                    {location.code}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Access</dt>
                  <dd className="font-semibold text-brand-ink">
                    {location.isAccessible ? 'Step-free' : 'Stairs only'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Type</dt>
                  <dd className="font-semibold capitalize text-brand-ink">
                    {location.type.toLowerCase()}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <div className="rounded-2xl border border-brand-teal/15 bg-brand-teal-light/40 p-4">
            <p className="text-xs leading-relaxed text-brand-pine">
              <span className="font-bold">Need help finding it?</span> Follow
              the mint route line on the map, or show this page at any reception
              desk.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
