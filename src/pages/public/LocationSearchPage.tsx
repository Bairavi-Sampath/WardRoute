import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  ArrowUpDown,
  Building2,
  Coffee,
  Compass,
  DoorOpen,
  MapPin,
  Search,
  Waypoints,
  X,
} from 'lucide-react';
import { navigationService } from '@/features/navigation/navigationService';
import type { FloorNumber, NodeType } from '@/types/graph';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Skeleton,
} from '@/components/ui';

const typeIcons: Record<NodeType, typeof MapPin> = {
  ROOM: DoorOpen,
  DEPARTMENT: Building2,
  CORRIDOR: Waypoints,
  ELEVATOR: ArrowUpDown,
  STAIRS: ArrowUpDown,
  ENTRANCE: DoorOpen,
  FACILITY: Coffee,
};

const typeLabels: Record<NodeType, string> = {
  ROOM: 'Room',
  DEPARTMENT: 'Department',
  CORRIDOR: 'Corridor',
  ELEVATOR: 'Elevator',
  STAIRS: 'Stairs',
  ENTRANCE: 'Entrance',
  FACILITY: 'Facility',
};

export function LocationSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [floor, setFloor] = useState<FloorNumber | 'ALL'>('ALL');
  const [accessibleOnly, setAccessibleOnly] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState(query.trim());
  const selectingStart = searchParams.get('selectStart') === 'true';

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setDebouncedQuery(query.trim()),
      250,
    );
    return () => window.clearTimeout(timeout);
  }, [query]);

  const {
    data: locations,
    isLoading,
    isFetching,
    isError,
  } = useQuery({
    queryKey: ['locations', 'search', debouncedQuery, floor, accessibleOnly],
    queryFn: () =>
      navigationService.getLocations({
        q: debouncedQuery,
        floor,
        accessibleOnly,
      }),
  });

  const clearSearch = () => {
    setQuery('');
    if (searchParams.has('q')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('q');
      setSearchParams(nextParams, { replace: true });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={selectingStart ? 'Starting location' : 'Hospital directory'}
        title={selectingStart ? 'Choose where you are' : 'Find a destination'}
        description={
          selectingStart
            ? 'Choose a location from the directory to set your starting point.'
            : 'Search departments, rooms, services, and facilities. Choose a result to plan a route.'
        }
        actions={
          <Badge variant="warning" dot>
            Demo directory
          </Badge>
        }
      />

      <AlertBanner variant="warning" title="Sample location data">
        These locations belong to a synthetic teaching layout, not a verified
        hospital directory. Confirm directions with hospital staff.
      </AlertBanner>

      <Card className="overflow-visible">
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <Input
                aria-label="Search hospital locations"
                placeholder="Search by department, room name, or code — e.g. ICU, Pharmacy, F2-LAB"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-12 pl-11 pr-11"
              />
              {query && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setAccessibleOnly((v) => !v)}
              aria-pressed={accessibleOnly}
              className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold transition-all ${
                accessibleOnly
                  ? 'border-brand-pine bg-brand-pine text-brand-on-primary shadow-soft'
                  : 'border-slate-300 bg-white text-slate-600 hover:border-brand-teal/50 hover:text-brand-pine'
              }`}
            >
              <Accessibility className="h-4 w-4" />
              Step-free only
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
              Floor
            </span>
            {(['ALL', 1, 2, 3] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFloor(f)}
                aria-pressed={floor === f}
                className={`min-h-11 rounded-xl px-4 text-xs font-bold transition-colors ${
                  floor === f
                    ? 'bg-brand-pine text-brand-on-primary shadow-soft'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-brand-ink'
                }`}
              >
                {f === 'ALL' ? 'All floors' : `Floor ${f}`}
              </button>
            ))}
            {locations && (
              <span className="ml-auto text-xs font-semibold text-slate-500">
                {locations.length} location{locations.length === 1 ? '' : 's'}
              </span>
            )}
          </div>
        </div>
      </Card>

      {isError && (
        <AlertBanner variant="danger" title="Directory unavailable">
          We couldn’t load the location directory. Check your connection and try
          again.
        </AlertBanner>
      )}

      {isLoading || isFetching ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-52 w-full" />
          ))}
        </div>
      ) : !locations || locations.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" />}
          title="No matching locations"
          description="Try a shorter search, clear the floor filter, or turn off “step-free only”."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery('');
                setFloor('ALL');
                setAccessibleOnly(false);
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {locations.map((location) => {
            const Icon = typeIcons[location.type] ?? MapPin;
            return (
              <Card
                key={location.id}
                className="group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-teal/40 hover:shadow-lift"
              >
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-teal-light text-brand-pine">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant="info">Floor {location.floor}</Badge>
                      <span className="font-mono text-[10px] font-medium text-slate-500">
                        {location.code}
                      </span>
                    </div>
                  </div>

                  <h2 className="mt-4 text-[15px] font-bold leading-snug tracking-[-0.01em] text-brand-ink group-hover:text-brand-pine">
                    {location.name}
                  </h2>
                  {location.department && (
                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                      {location.department}
                    </p>
                  )}
                  {location.description && (
                    <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-slate-500">
                      {location.description}
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
                    <Badge variant="neutral">{typeLabels[location.type]}</Badge>
                    {location.isAccessible && (
                      <Badge variant="teal">
                        <Accessibility className="h-3 w-3" />
                        Step-free
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/40 px-5 py-3">
                  <Link
                    to={
                      selectingStart
                        ? `/navigate?from=${encodeURIComponent(location.id)}`
                        : `/navigate?to=${encodeURIComponent(location.id)}`
                    }
                    className="flex-1"
                  >
                    <Button variant="primary" size="sm" className="w-full">
                      <Compass className="h-3.5 w-3.5" />
                      {selectingStart ? 'Start here' : 'Route here'}
                    </Button>
                  </Link>
                  <Link to={`/locations/${location.id}`}>
                    <Button variant="ghost" size="sm">
                      Details
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
