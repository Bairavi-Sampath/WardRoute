import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Footprints, MapPin } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader } from '@/components/ui';
import type { GraphNode, RouteResult } from '@/types/graph';

interface RouteFollowingPanelProps {
  route: RouteResult;
  locations: GraphNode[];
  activeStepIndex: number;
  isComplete: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onViewOverview: () => void;
  onExitNavigation: () => void;
}

export function RouteFollowingPanel({
  route,
  locations,
  activeStepIndex,
  isComplete,
  onPrevious,
  onNext,
  onViewOverview,
  onExitNavigation,
}: RouteFollowingPanelProps) {
  const activeStep = route.steps[activeStepIndex];
  const nextStep = route.steps[activeStepIndex + 1];
  const remainingDistance = isComplete
    ? 0
    : route.steps
        .slice(activeStepIndex)
        .reduce((distance, step) => distance + step.distanceMeters, 0);
  const estimatedMinutes = Math.ceil(remainingDistance / 60);
  const currentFloor = isComplete
    ? route.toNode.floor
    : activeStep?.floor ?? route.fromNode.floor;
  const transitionDestination = activeStep?.isFloorTransition
    ? locations.find((location) => location.id === activeStep.toNodeId)
    : undefined;
  const changesFloor =
    transitionDestination && transitionDestination.floor !== currentFloor;

  return (
    <Card className="overflow-hidden border-brand-pine/30">
      <CardHeader className="flex flex-row items-center justify-between gap-3 bg-surface-muted/60">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-pine">
            Route guidance
          </p>
          <p className="mt-1 text-sm font-semibold text-brand-ink">
            {isComplete
              ? 'Route complete'
              : `Step ${activeStepIndex + 1} of ${route.steps.length}`}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onViewOverview}
          aria-label="View route overview"
        >
          Route overview
        </Button>
      </CardHeader>

      <CardContent className="space-y-5">
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {isComplete
            ? `Route complete. You have reached ${route.toNode.name}.`
            : activeStep
              ? `Step ${activeStepIndex + 1} of ${route.steps.length}. ${activeStep.instruction}`
              : 'Route guidance is unavailable.'}
        </p>

        {isComplete ? (
          <div className="rounded-2xl bg-status-success-bg p-5 text-center">
            <CheckCircle2
              className="mx-auto h-8 w-8 text-status-success"
              aria-hidden="true"
            />
            <h3 className="mt-2 text-lg font-semibold text-brand-ink">
              You’ve reached {route.toNode.name}
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Route completion was confirmed manually. WardRoute does not track
              your indoor position.
            </p>
          </div>
        ) : (
          <>
            <div className="rounded-2xl bg-brand-panel p-5 text-white">
              <Badge variant="info">Current floor: Floor {currentFloor}</Badge>
              <h3 className="mt-4 text-xl font-semibold leading-snug">
                {activeStep?.instruction ?? 'No route instruction available.'}
              </h3>
              {changesFloor && transitionDestination && (
                <p className="mt-3 flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm font-semibold">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Floor change: Floor {currentFloor} to Floor{' '}
                  {transitionDestination.floor}
                </p>
              )}
            </div>

            {nextStep && (
              <div className="rounded-xl border border-slate-200 bg-surface-card p-4">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                  Next
                </p>
                <p className="mt-1 text-sm font-semibold text-brand-ink">
                  {nextStep.instruction}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-surface-muted p-3">
                <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Footprints className="h-4 w-4" aria-hidden="true" />
                  Distance remaining
                </p>
                <p className="mt-1 text-base font-semibold text-brand-ink">
                  {remainingDistance} m
                </p>
              </div>
              <div className="rounded-xl bg-surface-muted p-3">
                <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  Estimated time
                </p>
                <p className="mt-1 text-base font-semibold text-brand-ink">
                  About {estimatedMinutes} min
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-500">
              Progress is manual. Check the map and your surroundings as you go;
              WardRoute does not use GPS or indoor position tracking.
            </p>
          </>
        )}

        <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-4">
          {isComplete ? (
            <Button variant="outline" onClick={onViewOverview}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              View route overview
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={onPrevious}
              disabled={activeStepIndex === 0}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </Button>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={onExitNavigation}>
              Exit navigation
            </Button>
            {!isComplete && (
              <Button onClick={onNext}>
                {activeStepIndex === route.steps.length - 1
                  ? 'Finish route'
                  : 'Next step'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
