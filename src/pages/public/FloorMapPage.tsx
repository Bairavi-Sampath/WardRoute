import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  Compass,
  MapPin,
  Route,
  TriangleAlert,
} from 'lucide-react';
import { FloorSwitcher } from '@/features/navigation/FloorSwitcher';
import { InteractiveFloorMap } from '@/features/navigation/InteractiveFloorMap';
import { navigationService } from '@/features/navigation/navigationService';
import type { FloorNumber, GraphNode } from '@/types/graph';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Skeleton,
} from '@/components/ui';

export function FloorMapPage() {
  const [floor, setFloor] = useState<FloorNumber>(1);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  const { data: mapSnapshot, isLoading, isError } = useQuery({
    queryKey: ['navigation', 'floor-map', floor],
    queryFn: () => navigationService.getFloorMap(floor),
    refetchInterval: 30_000,
  });

  const blockedCount =
    mapSnapshot?.edges.filter((e) => e.isBlocked).length ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hospital floor maps"
        title="Look around before you walk"
        description="Tap any location pin to inspect it, check step-free access, or start a route from here."
        actions={
          <Badge variant={blockedCount > 0 ? 'warning' : 'success'} dot>
            {blockedCount > 0
              ? `${blockedCount} closed pathway${blockedCount === 1 ? '' : 's'}`
              : 'All pathways open'}
          </Badge>
        }
      />

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <FloorSwitcher
          activeFloor={floor}
          onChange={(nextFloor) => {
            setFloor(nextFloor);
            setSelectedNode(null);
          }}
        />
        <Link
          to="/navigate"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-pine hover:underline"
        >
          Need directions instead?
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {blockedCount > 0 && (
        <AlertBanner variant="warning" title="Active pathway closures">
          {blockedCount} pathway{blockedCount === 1 ? ' is' : 's are'} currently
          blocked on Floor {floor}. Indoor navigation routes around closures
          automatically — no need to find a workaround yourself.
        </AlertBanner>
      )}

      {isError && (
        <AlertBanner variant="danger" title="Map unavailable">
          We couldn’t load this floor map. Please refresh the page.
        </AlertBanner>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
        <div className="min-w-0">
          {isLoading || !mapSnapshot ? (
            <Skeleton className="h-[460px] w-full rounded-2xl" />
          ) : (
            <InteractiveFloorMap
              floor={floor}
              nodes={mapSnapshot.nodes}
              edges={mapSnapshot.edges}
              selectedNodeId={selectedNode?.id}
              onSelectNode={setSelectedNode}
            />
          )}
        </div>

        <div className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader className="bg-slate-50/50">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-teal-light text-brand-pine">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                    Selected location
                  </p>
                  <CardTitle className="text-[15px]">
                    {selectedNode ? selectedNode.name : 'Tap a pin on the map'}
                  </CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedNode ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="info">Floor {selectedNode.floor}</Badge>
                    <Badge variant="neutral" className="font-mono">
                      {selectedNode.code}
                    </Badge>
                    {selectedNode.isAccessible && (
                      <Badge variant="teal">
                        <Accessibility className="h-3 w-3" />
                        Step-free
                      </Badge>
                    )}
                  </div>

                  {selectedNode.description && (
                    <p className="text-[13px] leading-relaxed text-slate-600">
                      {selectedNode.description}
                    </p>
                  )}

                  {selectedNode.hours && (
                    <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                      Opening hours · {selectedNode.hours}
                    </p>
                  )}

                  <div className="flex flex-col gap-2 pt-1">
                    <Link to={`/navigate?to=${selectedNode.id}`}>
                      <Button className="w-full">
                        <Compass className="h-4 w-4" />
                        Navigate here
                      </Button>
                    </Link>
                    <div className="grid grid-cols-2 gap-2">
                      <Link to={`/navigate?from=${selectedNode.id}`}>
                        <Button variant="outline" size="sm" className="w-full">
                          <Route className="h-3.5 w-3.5" />
                          Start here
                        </Button>
                      </Link>
                      <Link to={`/locations/${selectedNode.id}`}>
                        <Button variant="ghost" size="sm" className="w-full">
                          Details
                        </Button>
                      </Link>
                    </div>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4">
                  <p className="text-[13px] leading-relaxed text-slate-500">
                    Every pin is interactive. Choose a department, room, or
                    elevator to see its details and shortcuts here.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="rounded-2xl border border-brand-teal/15 bg-brand-teal-light/40 p-4">
            <div className="flex items-start gap-2.5">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-pine" />
              <p className="text-xs leading-relaxed text-brand-pine">
                <span className="font-bold">Closures are live.</span> Red
                pathways are blocked by verified maintenance issues. Public
                routes already avoid them.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
