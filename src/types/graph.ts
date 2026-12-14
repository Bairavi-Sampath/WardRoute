export type FloorNumber = 1 | 2 | 3;

export type NodeType =
  | 'ROOM'
  | 'DEPARTMENT'
  | 'CORRIDOR'
  | 'ELEVATOR'
  | 'STAIRS'
  | 'ENTRANCE'
  | 'FACILITY';

export interface GraphNode {
  id: string; // Stable ID matching SVG data-node-id, e.g. "F1-N-LOBBY"
  floor: FloorNumber;
  name: string;
  code: string; // Short code e.g. "F1-ER"
  type: NodeType;
  department?: string;
  description?: string;
  hours?: string;
  x: number;
  y: number;
  qrCodeId?: string;
  isAccessible: boolean;
}

export interface ManualEdgeOverride {
  isOverridden: boolean;
  isBlocked: boolean;
  reason: string;
  updatedBy: string;
  updatedAt: string;
}

export interface GraphEdge {
  id: string; // Stable ID matching SVG data-edge-id, e.g. "F2-E-CORR-B2"
  fromNodeId: string;
  toNodeId: string;
  floor: FloorNumber;
  toFloor?: FloorNumber;
  distanceMeters: number;
  isStepFree: boolean;
  isTransition: boolean;
  isBlocked: boolean;
  activeIssueIds: string[];
  manualOverride?: ManualEdgeOverride;
}

export interface HospitalGraphSnapshot {
  graphVersion: number;
  updatedAt: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface RouteStep {
  stepNumber: number;
  instruction: string;
  floor: FloorNumber;
  fromNodeId: string;
  toNodeId: string;
  edgeId: string;
  distanceMeters: number;
  isFloorTransition: boolean;
  transitionType?: 'ELEVATOR' | 'STAIRS';
}

export type RouteStatus = 'OK' | 'REROUTED' | 'NO_ROUTE';

export interface RouteResult {
  graphVersion: number;
  status: RouteStatus;
  accessibleOnly: boolean;
  fromNode: GraphNode;
  toNode: GraphNode;
  pathNodeIds: string[];
  pathEdgeIds: string[];
  steps: RouteStep[];
  totalDistanceMeters: number;
  estimatedMinutes: number;
  floorsCrossed: FloorNumber[];
  blockedEdgeIdsEncountered: string[];
  warningMessage?: string;
}

export interface ImportantRoute {
  id: string;
  name: string;
  fromNodeId: string;
  toNodeId: string;
  status: 'CLEAR' | 'REROUTED' | 'BLOCKED_NO_ROUTE';
  affectedEdgeIds: string[];
  alternativeRoute?: RouteResult;
}
