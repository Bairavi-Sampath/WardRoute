import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  ArrowUpDown,
  Clock,
  Compass,
  Footprints,
  Layers,
  MapPin,
  Navigation,
  RotateCcw,
  Route as RouteIcon,
} from 'lucide-react';
import { FloorSwitcher } from '@/features/navigation/FloorSwitcher';
import { InteractiveFloorMap } from '@/features/navigation/InteractiveFloorMap';
import { OutdoorCampusMap } from '@/features/navigation/OutdoorCampusMap';
import { RouteFollowingPanel } from '@/features/navigation/RouteFollowingPanel';
import {
  clearStartingLocation,
  readStartingLocation,
  saveStartingLocation,
} from '@/features/navigation/startingLocationStorage';
import { navigationService } from '@/features/navigation/navigationService';
import { formatDistance } from '@/lib/utils';
import type { FloorNumber } from '@/types/graph';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  PageHeader,
  Select,
  Skeleton,
} from '@/components/ui';

export function IndoorNavigationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [fromId, setFromId] = useState(
    () => searchParams.get('from') || readStartingLocation() || '',
  );
  const [toId, setToId] = useState(() => searchParams.get('to') || '');
  const [accessibleOnly, setAccessibleOnly] = useState(
    () => searchParams.get('accessible') !== 'false',
  );
  const [activeFloor, setActiveFloor] = useState<FloorNumber>(1);
  const [mapResetKey, setMapResetKey] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [routeComplete, setRouteComplete] = useState(false);
  const [expiredStart, setExpiredStart] = useState(false);
  const [storageWarning, setStorageWarning] = useState(false);
  const [routeUpdateNotice, setRouteUpdateNotice] = useState<string | null>(
    null,
  );
  const lastRouteSignature = useRef<string | null>(null);

  const {
    data: locations,
    isLoading: isLocationsLoading,
    isError: isLocationsError,
  } = useQuery({
    queryKey: ['locations', 'all-nav'],
    queryFn: () => navigationService.getLocations({ includeCorridors: true }),
  });

  const {
    data: blockedSync,
    isError: isBlockedSyncError,
  } = useQuery({
    queryKey: ['navigation', 'blocked-edges'],
    queryFn: () => navigationService.getBlockedEdges(),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });

  const fromLocation = locations?.find((location) => location.id === fromId);
  const toLocation = locations?.find(
    (location) => location.id === toId && location.type !== 'CORRIDOR',
  );

  useEffect(() => {
    if (!locations) return;

    if (fromId && !locations.some((location) => location.id === fromId)) {
      setExpiredStart(true);
      setFromId('');
      clearStartingLocation();
    }

    if (
      toId &&
      !locations.some(
        (location) => location.id === toId && location.type !== 'CORRIDOR',
      )
    ) {
      setToId('');
    }
  }, [fromId, locations, toId]);

  useEffect(() => {
    if (!fromLocation) return;
    setStorageWarning(!saveStartingLocation(fromLocation.id));
  }, [fromLocation]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (fromId) next.set('from', fromId);
    if (toId) next.set('to', toId);
    next.set('accessible', String(accessibleOnly));
    setSearchParams(next, { replace: true });
  }, [accessibleOnly, fromId, setSearchParams, toId]);

  const accessibleEndpointError = Boolean(
    accessibleOnly &&
      ((fromLocation && !fromLocation.isAccessible) ||
        (toLocation && !toLocation.isAccessible)),
  );
  const sameLocation = Boolean(fromId && toId && fromId === toId);

  const {
    data: route,
    isLoading: isRouting,
    isFetching: isRouteFetching,
    isError: isRouteError,
  } = useQuery({
    queryKey: [
      'navigation',
      'route',
      fromId,
      toId,
      accessibleOnly,
      blockedSync?.graphVersion ?? 0,
    ],
    queryFn: () =>
      navigationService.calculateRoute({ fromId, toId, accessibleOnly }),
    enabled: Boolean(
      fromLocation &&
        toLocation &&
        !sameLocation &&
        !accessibleEndpointError,
    ),
  });

  const {
    data: floorMap,
    isLoading: isFloorMapLoading,
    isError: isFloorMapError,
  } = useQuery({
    queryKey: [
      'navigation',
      'floor-map',
      activeFloor,
      blockedSync?.graphVersion ?? 0,
    ],
    queryFn: () => navigationService.getFloorMap(activeFloor),
  });

  const routeSignature = route
    ? `${route.status}:${route.pathEdgeIds.join('|')}`
    : null;

  useEffect(() => {
    if (!routeSignature) return;
    if (
      lastRouteSignature.current &&
      lastRouteSignature.current !== routeSignature
    ) {
      setActiveStepIndex(0);
      setRouteComplete(false);
      if (isFollowing) {
        setIsFollowing(false);
        setRouteUpdateNotice(
          'The route changed, so guidance was paused. Review the updated route before continuing.',
        );
      }
    }
    lastRouteSignature.current = routeSignature;
  }, [isFollowing, routeSignature]);

  useEffect(() => {
    if (fromLocation) setActiveFloor(fromLocation.floor);
  }, [fromLocation]);

  const changeStart = (nextFromId: string) => {
    setFromId(nextFromId);
    setExpiredStart(false);
    setRouteUpdateNotice(null);
    setIsFollowing(false);
    setActiveStepIndex(0);
    setRouteComplete(false);
    if (nextFromId) {
      setStorageWarning(!saveStartingLocation(nextFromId));
    } else {
      clearStartingLocation();
      setStorageWarning(false);
    }
  };

  const changeDestination = (nextToId: string) => {
    setToId(nextToId);
    setRouteUpdateNotice(null);
    setIsFollowing(false);
    setActiveStepIndex(0);
    setRouteComplete(false);
  };

  const swapLocations = () => {
    const nextFromId = toId;
    const nextToId = fromId;
    setFromId(nextFromId);
    setToId(nextToId);
    setRouteUpdateNotice(null);
    setIsFollowing(false);
    setActiveStepIndex(0);
    setRouteComplete(false);
    if (nextFromId) {
      setStorageWarning(!saveStartingLocation(nextFromId));
    } else {
      clearStartingLocation();
      setStorageWarning(false);
    }
  };

  const startGuidance = () => {
    if (!route || route.status === 'NO_ROUTE' || route.steps.length === 0) {
      return;
    }
    setRouteUpdateNotice(null);
    setRouteComplete(false);
    setActiveStepIndex(0);
    setActiveFloor(route.steps[0]?.floor ?? route.fromNode.floor);
    setIsFollowing(true);
  };

  const goToNextStep = () => {
    if (!route) return;
    if (activeStepIndex >= route.steps.length - 1) {
      setRouteComplete(true);
      setActiveFloor(route.toNode.floor);
      return;
    }
    const nextIndex = activeStepIndex + 1;
    setActiveStepIndex(nextIndex);
    setActiveFloor(route.steps[nextIndex].floor);
  };

  const goToPreviousStep = () => {
    if (activeStepIndex <= 0 || !route) return;
    const previousIndex = activeStepIndex - 1;
    setActiveStepIndex(previousIndex);
    setActiveFloor(route.steps[previousIndex].floor);
    setRouteComplete(false);
  };

  const destinationOptions =
    locations?.filter(
      (location) =>
        location.type !== 'CORRIDOR' &&
        (!accessibleOnly || location.isAccessible),
    ) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Indoor wayfinding"
        title="Plan your route"
        description="Choose a starting point and destination. Step-free routing is on by default and uses the backend’s current graph and closure data."
        actions={
          route ? (
            <Badge variant="neutral" className="font-mono">
              Graph v{route.graphVersion}
            </Badge>
          ) : undefined
        }
      />

      <AlertBanner variant="warning" title="Demo navigation data">
        The floor plans and locations are synthetic examples, not a verified
        hospital layout. Confirm directions with hospital staff.
      </AlertBanner>

      {expiredStart && (
        <AlertBanner variant="warning" title="Saved starting point unavailable">
          That location is no longer in the public directory. Choose a new
          starting point or scan another sign.
        </AlertBanner>
      )}

      {storageWarning && (
        <AlertBanner variant="warning" title="Starting point not saved">
          Your selected location is valid, but this browser could not preserve
          it for the current session. Keep this page open while navigating.
        </AlertBanner>
      )}

      {routeUpdateNotice && (
        <AlertBanner variant="warning" title="Route guidance paused">
          {routeUpdateNotice}
        </AlertBanner>
      )}

      {isLocationsError && (
        <AlertBanner variant="danger" title="Location directory unavailable">
          We couldn’t load the location directory. Check your connection and try
          again.
        </AlertBanner>
      )}

      {isBlockedSyncError && (
        <AlertBanner variant="warning" title="Live closure check unavailable">
          WardRoute couldn’t refresh pathway status. The displayed route may not
          include the latest closure information; check with hospital staff.
        </AlertBanner>
      )}

      <Card className="overflow-visible">
        <CardContent className="grid gap-4 p-5 sm:p-6 lg:grid-cols-[1fr_auto_1fr_auto] lg:items-end">
          <Select
            label="Starting point"
            value={fromId}
            disabled={isLocationsLoading || isLocationsError}
            onChange={(event) => changeStart(event.target.value)}
          >
            <option value="">Choose a starting location</option>
            {locations?.map((location) => (
              <option key={location.id} value={location.id}>
                Floor {location.floor} — {location.name}
              </option>
            ))}
          </Select>

          <button
            type="button"
            onClick={swapLocations}
            aria-label="Swap start and destination"
            disabled={!fromId || !toId}
            className="inline-flex h-11 w-11 items-center justify-center justify-self-start rounded-xl border border-slate-200 bg-surface-card text-slate-500 shadow-sm transition-colors hover:border-brand-teal/50 hover:text-brand-pine disabled:opacity-50 lg:justify-self-center"
          >
            <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="space-y-2">
            <Select
              label="Destination"
              value={toId}
              disabled={isLocationsLoading || isLocationsError}
              onChange={(event) => changeDestination(event.target.value)}
            >
              <option value="">Choose a destination</option>
              {destinationOptions.map((location) => (
                <option key={location.id} value={location.id}>
                  Floor {location.floor} — {location.name}
                </option>
              ))}
            </Select>
            <Link
              to="/search"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-pine hover:underline"
            >
              Search the location directory
              <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setAccessibleOnly((value) => !value)}
            aria-pressed={accessibleOnly}
            className={`inline-flex min-h-11 items-center justify-center gap-2 justify-self-start rounded-xl border px-4 text-sm font-semibold transition-colors ${
              accessibleOnly
                ? 'border-brand-pine bg-brand-pine text-brand-on-primary shadow-soft'
                : 'border-slate-300 bg-surface-card text-slate-600 hover:border-brand-teal/50 hover:text-brand-pine'
            }`}
          >
            <Accessibility className="h-4 w-4" aria-hidden="true" />
            Step-free route
          </button>
        </CardContent>

        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm text-slate-600" aria-live="polite">
            {fromLocation ? (
              <>
                Starting at <strong className="text-brand-ink">{fromLocation.name}</strong>
                {' · '}Floor {fromLocation.floor}
              </>
            ) : (
              'Choose a starting point or scan a WardRoute sign.'
            )}
            {toLocation && (
              <>
                {' · '}Destination{' '}
                <strong className="text-brand-ink">{toLocation.name}</strong>
                {' · '}Floor {toLocation.floor}
              </>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to="/scan">
              <Button variant="outline" size="sm">
                Scan a different sign
              </Button>
            </Link>
            <Link to="/search?selectStart=true">
              <Button variant="ghost" size="sm">
                Change starting location
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {sameLocation && (
        <AlertBanner variant="info" title="You’re already at this destination">
          Choose a different destination to see walking directions.
        </AlertBanner>
      )}

      {accessibleEndpointError && (
        <AlertBanner variant="warning" title="Step-free route unavailable">
          The selected starting point or destination is marked as not accessible
          in the graph. Choose a step-free location, or turn off step-free
          routing to request a different route.
        </AlertBanner>
      )}

      {isRouteError && (
        <AlertBanner variant="danger" title="Route unavailable">
          We couldn’t calculate this route. Check the selected locations and try
          again.
        </AlertBanner>
      )}

      {route?.status === 'NO_ROUTE' && (
        <AlertBanner variant="danger" title="No valid route available">
          {route.warningMessage ||
            'No route is currently available because of pathway restrictions. Ask hospital staff for assistance.'}
        </AlertBanner>
      )}

      {route?.status === 'REROUTED' && (
        <AlertBanner variant="warning" title="Route changed around a closure">
          WardRoute found an alternative using the latest available graph.
          Review the route before continuing.
        </AlertBanner>
      )}

      {route && route.status !== 'NO_ROUTE' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              label: 'Walking distance',
              value: formatDistance(route.totalDistanceMeters),
              icon: Footprints,
            },
            {
              label: 'Estimated time',
              value: `About ${route.estimatedMinutes} min`,
              icon: Clock,
            },
            {
              label: 'Floors crossed',
              value: route.floorsCrossed.join(' → '),
              icon: Layers,
            },
            {
              label: 'Route type',
              value: route.accessibleOnly ? 'Step-free' : 'Standard',
              icon: Accessibility,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200/80 bg-surface-card p-4 shadow-soft"
              >
                <Icon className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                  {item.label}
                </p>
                <p className="mt-0.5 font-display text-lg font-semibold tracking-[-0.02em] text-brand-ink">
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <FloorSwitcher
              activeFloor={activeFloor}
              onChange={setActiveFloor}
              routeFloors={route?.floorsCrossed ?? []}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMapResetKey((current) => current + 1)}
              aria-label="Re-center map"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Re-center map
            </Button>
          </div>
          {isFloorMapError ? (
            <AlertBanner variant="danger" title="Floor map unavailable">
              We couldn’t load this sample floor map. Try another floor or check
              your connection.
            </AlertBanner>
          ) : isFloorMapLoading || !floorMap ? (
            <Skeleton className="h-[460px] w-full rounded-2xl" />
          ) : (
            <InteractiveFloorMap
              key={`${activeFloor}-${mapResetKey}`}
              floor={activeFloor}
              nodes={floorMap.nodes}
              edges={floorMap.edges}
              highlightedNodeIds={route?.pathNodeIds ?? []}
              highlightedEdgeIds={route?.pathEdgeIds ?? []}
              fromNodeId={fromId}
              toNodeId={toId}
            />
          )}
        </div>

        <Card className="flex h-full flex-col overflow-hidden">
          <CardHeader className="bg-surface-muted/50">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-teal-light text-brand-pine">
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                    {isFollowing ? 'Following route' : 'Route overview'}
                  </p>
                  <p className="text-sm font-bold text-brand-ink">
                    {route && route.status !== 'NO_ROUTE'
                      ? `${route.steps.length} steps to ${route.toNode.name}`
                      : 'Your directions'}
                  </p>
                </div>
              </div>
              {route && route.status !== 'NO_ROUTE' && !isFollowing && (
                <Button
                  size="sm"
                  onClick={startGuidance}
                  disabled={isRouting || isRouteFetching}
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  Start guidance
                </Button>
              )}
            </div>
          </CardHeader>

          {isFollowing && route && route.status !== 'NO_ROUTE' ? (
            <CardContent>
              <RouteFollowingPanel
                route={route}
                locations={locations ?? []}
                activeStepIndex={activeStepIndex}
                isComplete={routeComplete}
                onPrevious={goToPreviousStep}
                onNext={goToNextStep}
                onViewOverview={() => setIsFollowing(false)}
                onExitNavigation={() => navigate('/search')}
              />
            </CardContent>
          ) : (
            <CardContent className="scrollbar-thin flex-1 overflow-y-auto">
              {isRouting || isRouteFetching ? (
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((index) => (
                    <Skeleton key={index} className="h-16 w-full" />
                  ))}
                </div>
              ) : route && route.status !== 'NO_ROUTE' && route.steps.length > 0 ? (
                <ol className="relative space-y-1">
                  {route.steps.map((step, index) => {
                    const isLast = index === route.steps.length - 1;
                    return (
                      <li key={step.stepNumber} className="relative flex gap-3">
                        {!isLast && (
                          <span
                            className="absolute left-[15px] top-9 h-[calc(100%-8px)] w-px bg-slate-200"
                            aria-hidden="true"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveFloor(step.floor)}
                          className="group flex min-h-11 flex-1 items-start gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-brand-teal-light/40"
                        >
                          <span
                            className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                              index === 0
                                ? 'bg-brand-pine text-brand-on-primary'
                                : isLast
                                  ? 'bg-brand-panel text-brand-mint'
                                  : 'border border-slate-200 bg-surface-card text-slate-500'
                            }`}
                          >
                            {step.stepNumber}
                          </span>
                          <div className="min-w-0 pt-0.5">
                            <p className="text-[13px] font-semibold leading-snug text-brand-ink group-hover:text-brand-pine">
                              {step.instruction}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3" aria-hidden="true" />
                                Floor {step.floor}
                              </span>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span>{step.distanceMeters} m</span>
                              {step.isFloorTransition && (
                                <Badge variant="teal">
                                  {step.transitionType ?? 'Floor change'}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="flex h-full flex-col items-center justify-center py-10 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                    <RouteIcon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-bold text-brand-ink">
                    Choose a start and destination
                  </p>
                  <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-slate-500">
                    Directions appear here after the backend finds a route.
                  </p>
                </div>
              )}
            </CardContent>
          )}

          {route && route.status !== 'NO_ROUTE' && (
            <div className="border-t border-slate-100 p-4">
              <div className="flex items-start gap-2 rounded-xl bg-brand-teal-light/50 px-3 py-2.5">
                <Compass className="mt-0.5 h-4 w-4 shrink-0 text-brand-pine" aria-hidden="true" />
                <p className="text-[11px] font-semibold text-brand-pine">
                  Follow the highlighted route on the sample map. Route progress
                  is manual; no indoor position is tracked.
                </p>
              </div>
            </div>
          )}
        </Card>
      </div>

      <OutdoorCampusMap />
    </div>
  );
}
