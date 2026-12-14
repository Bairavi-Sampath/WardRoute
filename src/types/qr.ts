import type { FloorNumber, GraphNode } from './graph';

export interface QrCheckpoint {
  id: string;
  checkpointId: string;
  hospitalId: string;
  floor: FloorNumber;
  nodeKey: string;
  locationName: string;
  isActive: boolean;
  label?: string;
  nodeName?: string;
  nodeCode?: string;
  nodeType?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResolvedQrCheckpoint {
  checkpoint?: {
    checkpointId: string;
    hospitalId: string;
    floor: FloorNumber;
    nodeKey: string;
    locationName: string;
    isActive: boolean;
  };
  node: GraphNode;
}
