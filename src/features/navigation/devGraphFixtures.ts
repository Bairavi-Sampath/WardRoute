import type {
  FloorNumber,
  GraphEdge,
  GraphNode,
  HospitalGraphSnapshot,
  NodeType,
  RouteResult,
  RouteStep,
} from '@/types/graph';

/**
 * Typed development fixtures for the 3-floor DEMO hospital graph.
 * Used ONLY when VITE_USE_DEV_FIXTURES=true.
 *
 * Keep this geometry aligned with server/src/scripts/graphSeedData.ts.
 */
function node(
  id: string,
  floor: FloorNumber,
  name: string,
  code: string,
  type: NodeType,
  x: number,
  y: number,
  extra: Partial<GraphNode> = {},
): GraphNode {
  return {
    id,
    floor,
    name,
    code,
    type,
    x,
    y,
    isAccessible: true,
    ...extra,
  };
}

function edge(
  id: string,
  fromNodeId: string,
  toNodeId: string,
  floor: FloorNumber,
  distanceMeters: number,
  extra: Partial<GraphEdge> = {},
): GraphEdge {
  return {
    id,
    fromNodeId,
    toNodeId,
    floor,
    distanceMeters,
    isStepFree: true,
    isTransition: false,
    isBlocked: false,
    activeIssueIds: [],
    ...extra,
  };
}

export const DEV_HOSPITAL_NODES: GraphNode[] = [
  // Floor 1 — Ground
  node('F1-N-ENTRANCE', 1, 'Main Entrance', 'F1-ENT', 'ENTRANCE', 90, 310, {
    description: 'Primary hospital entrance with wheelchair ramp and drop-off.',
    hours: '24/7',
    qrCodeId: 'WR-F1-ENTRANCE',
  }),
  node('F1-N-RECEPTION', 1, 'Main Lobby & Reception', 'F1-LOB', 'FACILITY', 210, 430, {
    description: 'Visitor check-in, information desk, and wheelchair assistance.',
    hours: '24/7',
    qrCodeId: 'WR-F1-LOBBY',
  }),
  node('F1-N-WAITING', 1, 'Waiting Area', 'F1-WTG', 'FACILITY', 210, 190, {
    description: 'Seated waiting area beside Reception with accessible washrooms nearby.',
    hours: '24/7',
    qrCodeId: 'WR-F1-WAITING',
  }),
  node('F1-N-CORR-1A', 1, 'Ground Corridor West', 'F1-CW', 'CORRIDOR', 320, 310, {
    qrCodeId: 'WR-F1-CORR-1A',
  }),
  node('F1-N-ER', 1, 'Emergency Department', 'F1-ER', 'DEPARTMENT', 380, 190, {
    department: 'Emergency Medicine',
    description: '24/7 Emergency & Trauma triage.',
    hours: '24/7',
    qrCodeId: 'WR-F1-ER',
  }),
  node('F1-N-OPD', 1, 'Outpatient Department (OPD)', 'F1-OPD', 'DEPARTMENT', 560, 190, {
    department: 'Outpatient Clinics',
    description: 'General outpatient consultation rooms and clinic check-in.',
    hours: '07:00 – 20:00',
    qrCodeId: 'WR-F1-OPD',
  }),
  node('F1-N-PHARMACY', 1, 'Outpatient Pharmacy', 'F1-PHM', 'DEPARTMENT', 380, 430, {
    department: 'Pharmacy',
    description: 'Prescription pickup and clinical consultation.',
    hours: '07:00 – 22:00',
    qrCodeId: 'WR-F1-PHARMACY',
  }),
  node('F1-N-WASHROOM', 1, 'Ground Floor Washrooms', 'F1-WC', 'FACILITY', 530, 430, {
    description: 'Accessible and family washrooms next to the Pharmacy.',
    hours: '24/7',
    qrCodeId: 'WR-F1-WASHROOM',
  }),
  node('F1-N-CORR-1B', 1, 'Ground Corridor East', 'F1-CE', 'CORRIDOR', 650, 310, {
    qrCodeId: 'WR-F1-CORR-1B',
  }),
  node('F1-N-ELEV-A', 1, 'Central Elevator A (F1)', 'F1-ELV', 'ELEVATOR', 740, 310, {
    description: 'Step-free accessible elevator serving Floors 1, 2, and 3.',
    hours: '24/7',
    qrCodeId: 'WR-F1-ELEV-A',
  }),
  node('F1-N-STAIRS-A', 1, 'East Stairwell (F1)', 'F1-STR', 'STAIRS', 860, 310, {
    description: 'Staircase access to Floors 2 and 3 (not step-free).',
    hours: '24/7',
    qrCodeId: 'WR-F1-STAIRS-A',
    isAccessible: false,
  }),

  // Floor 2 — First
  node('F2-N-ELEV-A', 2, 'Central Elevator A (F2)', 'F2-ELV', 'ELEVATOR', 740, 310, {
    hours: '24/7',
    qrCodeId: 'WR-F2-ELEV-A',
  }),
  node('F2-N-STAIRS-A', 2, 'East Stairwell (F2)', 'F2-STR', 'STAIRS', 860, 310, {
    hours: '24/7',
    qrCodeId: 'WR-F2-STAIRS-A',
    isAccessible: false,
  }),
  node('F2-N-CORR-2A', 2, 'Diagnostics Corridor West', 'F2-CW', 'CORRIDOR', 320, 310, {
    qrCodeId: 'WR-F2-CORR-2A',
  }),
  node('F2-N-CORR-2B', 2, 'Diagnostics Corridor East', 'F2-CE', 'CORRIDOR', 650, 310, {
    qrCodeId: 'WR-F2-CORR-2B',
  }),
  node('F2-N-LAB', 2, 'Clinical Laboratory', 'F2-LAB', 'DEPARTMENT', 210, 190, {
    department: 'Pathology & Labs',
    description: 'Blood draw, pathology, and specimen drop-off.',
    hours: '06:30 – 20:00',
    qrCodeId: 'WR-F2-LAB',
  }),
  node('F2-N-RADIOLOGY', 2, 'Radiology & Imaging', 'F2-RAD', 'DEPARTMENT', 380, 190, {
    department: 'Diagnostic Imaging',
    description: 'X-Ray, MRI, CT, and Ultrasound suites.',
    hours: '07:00 – 21:00',
    qrCodeId: 'WR-F2-RADIOLOGY',
  }),
  node('F2-N-CONSULT-1', 2, 'Consultation Room 201', 'F2-C201', 'ROOM', 530, 190, {
    department: 'Outpatient Clinics',
    hours: '08:00 – 18:00',
    qrCodeId: 'WR-F2-CONSULT-1',
  }),
  node('F2-N-CONSULT-2', 2, 'Consultation Room 202', 'F2-C202', 'ROOM', 650, 190, {
    department: 'Outpatient Clinics',
    hours: '08:00 – 18:00',
    qrCodeId: 'WR-F2-CONSULT-2',
  }),
  node('F2-N-ICU-STEPDOWN', 2, 'ICU Step-Down Unit', 'F2-ICUS', 'DEPARTMENT', 220, 430, {
    department: 'Critical Care',
    description: 'Step-down critical care beds for patients leaving the main ICU.',
    hours: '24/7',
    qrCodeId: 'WR-F2-ICU-STEPDOWN',
  }),
  node('F2-N-NURSE-2', 2, 'Floor 2 Nursing Station', 'F2-NS', 'FACILITY', 390, 430, {
    hours: '24/7',
    qrCodeId: 'WR-F2-NURSE-2',
  }),
  node('F2-N-CONSULT-3', 2, 'Consultation Room 203', 'F2-C203', 'ROOM', 530, 430, {
    department: 'Outpatient Clinics',
    hours: '08:00 – 18:00',
    qrCodeId: 'WR-F2-CONSULT-3',
  }),
  node('F2-N-WASHROOM', 2, 'Floor 2 Washrooms', 'F2-WC', 'FACILITY', 640, 430, {
    hours: '24/7',
    qrCodeId: 'WR-F2-WASHROOM',
  }),
  node('F2-N-WAITING', 2, 'Diagnostics Waiting Area', 'F2-WTG', 'FACILITY', 750, 430, {
    description: 'Waiting area for Laboratory and Imaging appointments.',
    hours: '06:30 – 21:00',
    qrCodeId: 'WR-F2-WAITING',
  }),

  // Floor 3 — Second
  node('F3-N-ELEV-A', 3, 'Central Elevator A (F3)', 'F3-ELV', 'ELEVATOR', 740, 310, {
    hours: '24/7',
    qrCodeId: 'WR-F3-ELEV-A',
  }),
  node('F3-N-STAIRS-A', 3, 'East Stairwell (F3)', 'F3-STR', 'STAIRS', 860, 310, {
    hours: '24/7',
    qrCodeId: 'WR-F3-STAIRS-A',
    isAccessible: false,
  }),
  node('F3-N-CORR-3A', 3, 'Critical Care Corridor', 'F3-CC', 'CORRIDOR', 320, 310, {
    qrCodeId: 'WR-F3-CORR-3A',
  }),
  node('F3-N-CORR-3B', 3, 'Ward Corridor', 'F3-WC', 'CORRIDOR', 650, 310, {
    qrCodeId: 'WR-F3-CORR-3B',
  }),
  node('F3-N-ICU', 3, 'Intensive Care Unit (ICU)', 'F3-ICU', 'DEPARTMENT', 220, 190, {
    department: 'Critical Care',
    description: '24/7 Intensive Care Unit. Visitor check-in required.',
    hours: '24/7',
    qrCodeId: 'WR-F3-ICU',
  }),
  node('F3-N-CARDIO', 3, 'Cardiology Department', 'F3-CRD', 'DEPARTMENT', 380, 190, {
    department: 'Cardiology',
    description: 'Cardiac outpatient clinic and telemetry.',
    hours: '08:00 – 18:00',
    qrCodeId: 'WR-F3-CARDIO',
  }),
  node('F3-N-STAFF', 3, 'Staff Facilities & Lounge', 'F3-STF', 'FACILITY', 550, 190, {
    description: 'Staff break room, lockers, and changing facilities.',
    hours: '24/7',
    qrCodeId: 'WR-F3-STAFF',
  }),
  node('F3-N-WASHROOM', 3, 'Floor 3 Washrooms', 'F3-WC', 'FACILITY', 670, 190, {
    hours: '24/7',
    qrCodeId: 'WR-F3-WASHROOM',
  }),
  node('F3-N-SURGERY', 3, 'Surgical Recovery Ward', 'F3-SRG', 'ROOM', 210, 430, {
    department: 'Surgery',
    hours: '24/7',
    qrCodeId: 'WR-F3-SURGERY',
  }),
  node('F3-N-WARD-A', 3, 'General Ward A', 'F3-WA', 'ROOM', 380, 430, {
    department: 'Inpatient Wards',
    description: 'General inpatient beds 301–316 with shared nursing support.',
    hours: '24/7',
    qrCodeId: 'WR-F3-WARD-A',
  }),
  node('F3-N-PATIENT-301', 3, 'Patient Rooms 301–304', 'F3-P301', 'ROOM', 550, 430, {
    department: 'Inpatient Wards',
    hours: '24/7',
    qrCodeId: 'WR-F3-PATIENT-301',
  }),
  node('F3-N-NURSE-3', 3, 'Floor 3 Nursing Station', 'F3-NS', 'FACILITY', 700, 430, {
    hours: '24/7',
    qrCodeId: 'WR-F3-NURSE-3',
  }),
  node('F3-N-WARD-B', 3, 'General Ward B', 'F3-WB', 'ROOM', 860, 430, {
    department: 'Inpatient Wards',
    description: 'General inpatient beds 317–332 at the east end of the ward corridor.',
    hours: '24/7',
    qrCodeId: 'WR-F3-WARD-B',
  }),
];

export const DEV_HOSPITAL_EDGES: GraphEdge[] = [
  // Floor 1
  edge('F1-E-ENT-LOB', 'F1-N-ENTRANCE', 'F1-N-RECEPTION', 1, 12),
  edge('F1-E-ENT-C1', 'F1-N-ENTRANCE', 'F1-N-CORR-1A', 1, 23),
  edge('F1-E-LOB-CW', 'F1-N-RECEPTION', 'F1-N-CORR-1A', 1, 17),
  edge('F1-E-CW-WAIT', 'F1-N-CORR-1A', 'F1-N-WAITING', 1, 12),
  edge('F1-E-CW-ER', 'F1-N-CORR-1A', 'F1-N-ER', 1, 14),
  edge('F1-E-CW-PHM', 'F1-N-CORR-1A', 'F1-N-PHARMACY', 1, 14),
  edge('F1-E-ER-ELV', 'F1-N-CORR-1A', 'F1-N-CORR-1B', 1, 33),
  edge('F1-E-C2-OPD', 'F1-N-CORR-1B', 'F1-N-OPD', 1, 15),
  edge('F1-E-C2-WASH', 'F1-N-CORR-1B', 'F1-N-WASHROOM', 1, 15),
  edge('F1-E-PHM-ELV', 'F1-N-CORR-1B', 'F1-N-ELEV-A', 1, 9),
  edge('F1-E-ELV-STR', 'F1-N-ELEV-A', 'F1-N-STAIRS-A', 1, 12),

  // Floor 2
  edge('F2-E-ELV-CD', 'F2-N-ELEV-A', 'F2-N-CORR-2B', 2, 9),
  edge('F2-E-ELV-STR', 'F2-N-ELEV-A', 'F2-N-STAIRS-A', 2, 12),
  edge('F2-E-CD-LAB', 'F2-N-CORR-2A', 'F2-N-LAB', 2, 14),
  edge('F2-E-CD-NS', 'F2-N-CORR-2A', 'F2-N-NURSE-2', 2, 14),
  edge('F2-E-NS-RAD', 'F2-N-CORR-2A', 'F2-N-RADIOLOGY', 2, 12),
  edge('F2-E-LAB-RAD', 'F2-N-LAB', 'F2-N-RADIOLOGY', 2, 17),
  edge('F2-E-C1-ICU', 'F2-N-CORR-2A', 'F2-N-ICU-STEPDOWN', 2, 14),
  edge('F2-E-C1-C2', 'F2-N-CORR-2A', 'F2-N-CORR-2B', 2, 33),
  edge('F2-E-C2-CON1', 'F2-N-CORR-2B', 'F2-N-CONSULT-1', 2, 13),
  edge('F2-E-C2-CON2', 'F2-N-CORR-2B', 'F2-N-CONSULT-2', 2, 11),
  edge('F2-E-C2-CON3', 'F2-N-CORR-2B', 'F2-N-CONSULT-3', 2, 14),
  edge('F2-E-C2-WASH', 'F2-N-CORR-2B', 'F2-N-WASHROOM', 2, 9),
  edge('F2-E-C2-WAIT', 'F2-N-CORR-2B', 'F2-N-WAITING', 2, 14),

  // Floor 3
  edge('F3-E-ELV-CC', 'F3-N-ELEV-A', 'F3-N-CORR-3A', 3, 42),
  edge('F3-E-ELV-WARD', 'F3-N-ELEV-A', 'F3-N-CORR-3B', 3, 9),
  edge('F3-E-ELV-STR', 'F3-N-ELEV-A', 'F3-N-STAIRS-A', 3, 12),
  edge('F3-E-CC-ICU', 'F3-N-CORR-3A', 'F3-N-ICU', 3, 12),
  edge('F3-E-CC-CRD', 'F3-N-CORR-3A', 'F3-N-CARDIO', 3, 12),
  edge('F3-E-ICU-SRG', 'F3-N-ICU', 'F3-N-SURGERY', 3, 24),
  edge('F3-E-SRG-CRD', 'F3-N-SURGERY', 'F3-N-CARDIO', 3, 24),
  edge('F3-E-C1-C2', 'F3-N-CORR-3A', 'F3-N-CORR-3B', 3, 33),
  edge('F3-E-C2-WARD-A', 'F3-N-CORR-3B', 'F3-N-WARD-A', 3, 14),
  edge('F3-E-C2-PATIENT', 'F3-N-CORR-3B', 'F3-N-PATIENT-301', 3, 12),
  edge('F3-E-C2-NURSE', 'F3-N-CORR-3B', 'F3-N-NURSE-3', 3, 9),
  edge('F3-E-C2-STAFF', 'F3-N-CORR-3B', 'F3-N-STAFF', 3, 13),
  edge('F3-E-C2-WASH', 'F3-N-CORR-3B', 'F3-N-WASHROOM', 3, 12),
  edge('F3-E-C2-WARD-B', 'F3-N-CORR-3B', 'F3-N-WARD-B', 3, 25),

  // Floor transitions
  edge('T-ELV-1-2', 'F1-N-ELEV-A', 'F2-N-ELEV-A', 1, 12, {
    toFloor: 2,
    isTransition: true,
  }),
  edge('T-ELV-2-3', 'F2-N-ELEV-A', 'F3-N-ELEV-A', 2, 12, {
    toFloor: 3,
    isTransition: true,
  }),
  edge('T-STR-1-2', 'F1-N-STAIRS-A', 'F2-N-STAIRS-A', 1, 10, {
    toFloor: 2,
    isTransition: true,
    isStepFree: false,
  }),
  edge('T-STR-2-3', 'F2-N-STAIRS-A', 'F3-N-STAIRS-A', 2, 10, {
    toFloor: 3,
    isTransition: true,
    isStepFree: false,
  }),
];

export const DEV_GRAPH_SNAPSHOT: HospitalGraphSnapshot = {
  graphVersion: 1,
  updatedAt: new Date().toISOString(),
  nodes: DEV_HOSPITAL_NODES,
  edges: DEV_HOSPITAL_EDGES,
};

/**
 * Dev-only Dijkstra solver so public navigation can be exercised end-to-end
 * when VITE_USE_DEV_FIXTURES=true. Production uses backend POST /navigation/route.
 */
export function computeDevFixtureRoute(
  fromId: string,
  toId: string,
  accessibleOnly: boolean,
  snapshot: HospitalGraphSnapshot = DEV_GRAPH_SNAPSHOT,
): RouteResult {
  const nodeMap = new Map(snapshot.nodes.map((n) => [n.id, n]));
  const fromNode = nodeMap.get(fromId);
  const toNode = nodeMap.get(toId);

  if (!fromNode || !toNode) {
    throw new Error('Selected origin or destination does not exist.');
  }

  const baseline = runDevDijkstra(
    fromId,
    toId,
    accessibleOnly,
    snapshot,
    true,
  );
  const current = runDevDijkstra(
    fromId,
    toId,
    accessibleOnly,
    snapshot,
    false,
  );

  const blockedSet = new Set(
    snapshot.edges.filter((e) => e.isBlocked).map((e) => e.id),
  );
  const blockedOnBaseline = baseline.pathEdgeIds.filter((id) =>
    blockedSet.has(id),
  );

  if (
    current.pathNodeIds.length === 0 ||
    (fromId !== toId && current.stepsRaw.length === 0)
  ) {
    return {
      graphVersion: snapshot.graphVersion,
      status: 'NO_ROUTE',
      accessibleOnly,
      fromNode,
      toNode,
      pathNodeIds: [],
      pathEdgeIds: [],
      steps: [],
      totalDistanceMeters: 0,
      estimatedMinutes: 0,
      floorsCrossed: [],
      blockedEdgeIdsEncountered: blockedOnBaseline,
      warningMessage: accessibleOnly
        ? 'No step-free accessible route is currently available due to blocked pathways. Please contact Reception.'
        : 'No valid route is currently available due to active closures.',
    };
  }

  const floorsSet = new Set<FloorNumber>([fromNode.floor, toNode.floor]);
  const steps: RouteStep[] = current.stepsRaw.map((s, idx) => {
    const fn = nodeMap.get(s.from)!;
    const tn = nodeMap.get(s.to)!;
    floorsSet.add(fn.floor);
    floorsSet.add(tn.floor);

    const transitionType =
      fn.type === 'ELEVATOR' && tn.type === 'ELEVATOR'
        ? 'ELEVATOR'
        : fn.type === 'STAIRS' && tn.type === 'STAIRS'
          ? 'STAIRS'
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
      edgeId: s.edge.id,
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
    graphVersion: snapshot.graphVersion,
    status: blockedOnBaseline.length > 0 ? 'REROUTED' : 'OK',
    accessibleOnly,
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

function runDevDijkstra(
  fromId: string,
  toId: string,
  accessibleOnly: boolean,
  snapshot: HospitalGraphSnapshot,
  ignoreBlocks: boolean,
) {
  const dist = new Map<string, number>();
  const prev = new Map<string, { nodeId: string; edge: GraphEdge }>();
  const unvisited = new Set<string>(snapshot.nodes.map((n) => n.id));

  for (const n of snapshot.nodes) {
    dist.set(n.id, Infinity);
  }
  dist.set(fromId, 0);

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < best) {
        best = d;
        current = id;
      }
    }

    if (!current || best === Infinity || current === toId) break;
    unvisited.delete(current);

    for (const edge of snapshot.edges) {
      if (!ignoreBlocks && edge.isBlocked) continue;
      if (accessibleOnly && !edge.isStepFree) continue;

      const neighbor =
        edge.fromNodeId === current
          ? edge.toNodeId
          : edge.toNodeId === current
            ? edge.fromNodeId
            : null;

      if (!neighbor || !unvisited.has(neighbor)) continue;

      const alt = best + edge.distanceMeters;
      if (alt < (dist.get(neighbor) ?? Infinity)) {
        dist.set(neighbor, alt);
        prev.set(neighbor, { nodeId: current, edge });
      }
    }
  }

  const pathNodeIds: string[] = [];
  const pathEdgeIds: string[] = [];
  const stepsRaw: Array<{ from: string; to: string; edge: GraphEdge }> = [];

  if (fromId === toId) {
    pathNodeIds.push(fromId);
  } else if (prev.has(toId)) {
    let curr: string | undefined = toId;
    while (curr && curr !== fromId) {
      pathNodeIds.unshift(curr);
      const link = prev.get(curr);
      if (!link) break;
      pathEdgeIds.unshift(link.edge.id);
      stepsRaw.unshift({ from: link.nodeId, to: curr, edge: link.edge });
      curr = link.nodeId;
    }
    pathNodeIds.unshift(fromId);
  }

  return { pathNodeIds, pathEdgeIds, stepsRaw };
}
