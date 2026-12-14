import { getCurrentGraphVersion } from '../models/GraphState.js';
import { HospitalLocationModel } from '../models/HospitalLocation.js';
import { NavigationEdgeModel, type INavigationEdge } from '../models/NavigationEdge.js';
import { NavigationNodeModel, type INavigationNode } from '../models/NavigationNode.js';
import { NotFoundError } from '../utils/errors.js';
import { serializeEdge, serializeNode } from '../utils/serializers.js';

export const IMPORTANT_ROUTE_DEFS = [
  {
    id: 'IMP-MAIN-ER',
    name: 'Main Entrance → Emergency Department',
    fromNodeId: 'F1-N-ENTRANCE',
    toNodeId: 'F1-N-ER',
  },
  {
    id: 'IMP-MAIN-ICU',
    name: 'Main Entrance → Intensive Care Unit (ICU)',
    fromNodeId: 'F1-N-ENTRANCE',
    toNodeId: 'F3-N-ICU',
  },
  {
    id: 'IMP-MAIN-PHM',
    name: 'Main Entrance → Outpatient Pharmacy',
    fromNodeId: 'F1-N-ENTRANCE',
    toNodeId: 'F1-N-PHARMACY',
  },
  {
    id: 'IMP-MAIN-LAB',
    name: 'Main Entrance → Clinical Laboratory',
    fromNodeId: 'F1-N-ENTRANCE',
    toNodeId: 'F2-N-LAB',
  },
  {
    id: 'IMP-MAIN-CRD',
    name: 'Main Entrance → Cardiology Department',
    fromNodeId: 'F1-N-ENTRANCE',
    toNodeId: 'F3-N-CARDIO',
  },
];

function runDijkstra(
  fromId: string,
  toId: string,
  accessibleOnly: boolean,
  nodes: INavigationNode[],
  edges: INavigationEdge[],
  ignoreBlocks: boolean,
) {
  const nodeMap = new Map(nodes.map((n) => [n.nodeKey, n]));
  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeKey: string; edge: INavigationEdge }>();
  const unvisited = new Set<string>(nodes.map((n) => n.nodeKey));

  for (const n of nodes) {
    dist.set(n.nodeKey, Infinity);
  }
  dist.set(fromId, 0);

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const key of unvisited) {
      const d = dist.get(key) ?? Infinity;
      if (d < best) {
        best = d;
        current = key;
      }
    }

    if (!current || best === Infinity || current === toId) break;
    unvisited.delete(current);

    for (const edge of edges) {
      if (!ignoreBlocks && edge.isBlocked) continue;
      if (accessibleOnly && !edge.isStepFree) continue;

      const neighbor =
        edge.fromNodeKey === current
          ? edge.toNodeKey
          : edge.toNodeKey === current
            ? edge.fromNodeKey
            : null;

      if (!neighbor || !unvisited.has(neighbor)) continue;

      const alt = best + edge.distanceMeters;
      if (alt < (dist.get(neighbor) ?? Infinity)) {
        dist.set(neighbor, alt);
        prev.set(neighbor, { nodeKey: current, edge });
      }
    }
  }

  const pathNodeIds: string[] = [];
  const pathEdgeIds: string[] = [];
  const stepsRaw: Array<{ from: string; to: string; edge: INavigationEdge }> =
    [];

  if (fromId === toId) {
    pathNodeIds.push(fromId);
  } else if (prev.has(toId)) {
    let curr: string | undefined = toId;
    while (curr && curr !== fromId) {
      pathNodeIds.unshift(curr);
      const link = prev.get(curr);
      if (!link) break;
      pathEdgeIds.unshift(link.edge.edgeKey);
      stepsRaw.unshift({ from: link.nodeKey, to: curr, edge: link.edge });
      curr = link.nodeKey;
    }
    pathNodeIds.unshift(fromId);
  }

  return { nodeMap, pathNodeIds, pathEdgeIds, stepsRaw };
}

export async function calculateHospitalRoute(params: {
  fromId: string;
  toId: string;
  accessibleOnly: boolean;
}) {
  const [graphVersion, nodes, edges, locations] = await Promise.all([
    getCurrentGraphVersion(),
    NavigationNodeModel.find(),
    NavigationEdgeModel.find(),
    HospitalLocationModel.find(),
  ]);

  const locByCode = new Map(locations.map((l) => [l.code, l]));
  const nodeMap = new Map(nodes.map((n) => [n.nodeKey, n]));

  const fromDoc = nodeMap.get(params.fromId);
  const toDoc = nodeMap.get(params.toId);
  if (!fromDoc || !toDoc) {
    throw new NotFoundError('Origin or destination node ID does not exist.');
  }

  const fromNode = serializeNode(fromDoc, locByCode.get(fromDoc.code));
  const toNode = serializeNode(toDoc, locByCode.get(toDoc.code));

  const baseline = runDijkstra(
    params.fromId,
    params.toId,
    params.accessibleOnly,
    nodes,
    edges,
    true,
  );
  const current = runDijkstra(
    params.fromId,
    params.toId,
    params.accessibleOnly,
    nodes,
    edges,
    false,
  );

  const blockedSet = new Set(
    edges.filter((e) => e.isBlocked).map((e) => e.edgeKey),
  );
  const blockedOnBaseline = baseline.pathEdgeIds.filter((id) =>
    blockedSet.has(id),
  );

  if (
    current.pathNodeIds.length === 0 ||
    (params.fromId !== params.toId && current.stepsRaw.length === 0)
  ) {
    return {
      graphVersion,
      status: 'NO_ROUTE' as const,
      accessibleOnly: params.accessibleOnly,
      fromNode,
      toNode,
      pathNodeIds: [],
      pathEdgeIds: [],
      steps: [],
      totalDistanceMeters: 0,
      estimatedMinutes: 0,
      floorsCrossed: [],
      blockedEdgeIdsEncountered: blockedOnBaseline,
      warningMessage: params.accessibleOnly
        ? 'No step-free accessible route is currently available due to blocked pathways. Please contact Reception.'
        : 'No valid route is currently available due to active closures.',
    };
  }

  const floorsSet = new Set<1 | 2 | 3>([fromDoc.floor, toDoc.floor]);
  const steps = current.stepsRaw.map((s, idx) => {
    const fn = nodeMap.get(s.from)!;
    const tn = nodeMap.get(s.to)!;
    floorsSet.add(fn.floor);
    floorsSet.add(tn.floor);

    const transitionType =
      fn.type === 'ELEVATOR' && tn.type === 'ELEVATOR'
        ? ('ELEVATOR' as const)
        : fn.type === 'STAIRS' && tn.type === 'STAIRS'
          ? ('STAIRS' as const)
          : undefined;

    const instruction = s.edge.isTransition
      ? `Take ${transitionType === 'STAIRS' ? 'Stairs' : 'Elevator'} from Floor ${fn.floor} to Floor ${tn.floor}`
      : `Proceed from ${fn.name} to ${tn.name} (${s.edge.distanceMeters} m)`;

    return {
      stepNumber: idx + 1,
      instruction,
      floor: fn.floor,
      fromNodeId: s.from,
      toNodeId: s.to,
      edgeId: s.edge.edgeKey,
      distanceMeters: s.edge.distanceMeters,
      isFloorTransition: s.edge.isTransition,
      transitionType,
    };
  });

  const totalDistanceMeters = steps.reduce(
    (sum, s) => sum + s.distanceMeters,
    0,
  );

  return {
    graphVersion,
    status: blockedOnBaseline.length > 0 ? ('REROUTED' as const) : ('OK' as const),
    accessibleOnly: params.accessibleOnly,
    fromNode,
    toNode,
    pathNodeIds: current.pathNodeIds,
    pathEdgeIds: current.pathEdgeIds,
    steps,
    totalDistanceMeters,
    estimatedMinutes: Math.max(1, Math.ceil(totalDistanceMeters / 60)),
    floorsCrossed: Array.from(floorsSet).sort(),
    blockedEdgeIdsEncountered: blockedOnBaseline,
  };
}

export async function getImportantRoutesImpactReport() {
  const [graphVersion, edges] = await Promise.all([
    getCurrentGraphVersion(),
    NavigationEdgeModel.find(),
  ]);

  const blockedEdges = edges.filter((e) => e.isBlocked).map(serializeEdge);
  const allEdges = edges.map(serializeEdge);

  const importantRoutes = await Promise.all(
    IMPORTANT_ROUTE_DEFS.map(async (def) => {
      const route = await calculateHospitalRoute({
        fromId: def.fromNodeId,
        toId: def.toNodeId,
        accessibleOnly: true,
      });

      if (route.status === 'NO_ROUTE') {
        return {
          ...def,
          status: 'BLOCKED_NO_ROUTE' as const,
          affectedEdgeIds: route.blockedEdgeIdsEncountered,
        };
      }

      if (route.status === 'REROUTED') {
        return {
          ...def,
          status: 'REROUTED' as const,
          affectedEdgeIds: route.blockedEdgeIdsEncountered,
          alternativeRoute: route,
        };
      }

      return {
        ...def,
        status: 'CLEAR' as const,
        affectedEdgeIds: [],
        alternativeRoute: route,
      };
    }),
  );

  return {
    graphVersion,
    blockedEdges,
    importantRoutes,
    allEdges,
  };
}
