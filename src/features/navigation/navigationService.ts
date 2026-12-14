import { apiClient } from '@/lib/api-client';
import { devOperationsStore } from '@/lib/devOperationsStore';
import { qrService } from '@/features/qr/qrService';
import type {
  FloorNumber,
  GraphEdge,
  GraphNode,
  HospitalGraphSnapshot,
  RouteResult,
} from '@/types/graph';
import {
  computeDevFixtureRoute,
  DEV_HOSPITAL_NODES,
} from './devGraphFixtures';

import { USE_DEV_FIXTURES } from '@/lib/env';

export const navigationService = {
  async getLocations(params?: {
    q?: string;
    floor?: FloorNumber | 'ALL';
    accessibleOnly?: boolean;
    includeCorridors?: boolean;
  }): Promise<GraphNode[]> {
    if (USE_DEV_FIXTURES) {
      let items = params?.includeCorridors
        ? [...DEV_HOSPITAL_NODES]
        : DEV_HOSPITAL_NODES.filter((n) => n.type !== 'CORRIDOR');
      if (params?.floor && params.floor !== 'ALL') {
        items = items.filter((n) => n.floor === params.floor);
      }
      if (params?.accessibleOnly) {
        items = items.filter((n) => n.isAccessible);
      }
      if (params?.q?.trim()) {
        const query = params.q.trim().toLowerCase();
        items = items.filter(
          (n) =>
            n.name.toLowerCase().includes(query) ||
            n.code.toLowerCase().includes(query) ||
            n.department?.toLowerCase().includes(query),
        );
      }
      return items;
    }

    const { data } = await apiClient.get<{ items: GraphNode[] }>('/locations', {
      params,
    });
    return data.items;
  },

  async getLocationById(id: string): Promise<GraphNode> {
    if (USE_DEV_FIXTURES) {
      const found = DEV_HOSPITAL_NODES.find((n) => n.id === id);
      if (!found) throw new Error('Location not found.');
      return found;
    }
    const { data } = await apiClient.get<{ node: GraphNode }>(
      `/locations/${id}`,
    );
    return data.node;
  },

  async resolveQrCode(code: string): Promise<GraphNode> {
    return qrService.resolve(code);
  },

  async getFloorMap(floor: FloorNumber): Promise<HospitalGraphSnapshot> {
    if (USE_DEV_FIXTURES) {
      const snap = devOperationsStore.getGraphSnapshot();
      return {
        ...snap,
        nodes: snap.nodes.filter((n) => n.floor === floor),
        edges: snap.edges.filter((e) => e.floor === floor),
      };
    }
    const { data } = await apiClient.get<HospitalGraphSnapshot>(
      `/map/floors/${floor}`,
    );
    return data;
  },

  async getBlockedEdges(): Promise<{
    graphVersion: number;
    blockedEdges: GraphEdge[];
  }> {
    if (USE_DEV_FIXTURES) {
      const snap = devOperationsStore.getGraphSnapshot();
      return {
        graphVersion: snap.graphVersion,
        blockedEdges: snap.edges.filter((e) => e.isBlocked),
      };
    }
    const { data } = await apiClient.get<{
      graphVersion: number;
      blockedEdges: GraphEdge[];
    }>('/navigation/blocked-edges');
    return data;
  },

  async calculateRoute(params: {
    fromId: string;
    toId: string;
    accessibleOnly: boolean;
  }): Promise<RouteResult> {
    if (USE_DEV_FIXTURES) {
      return computeDevFixtureRoute(
        params.fromId,
        params.toId,
        params.accessibleOnly,
        devOperationsStore.getGraphSnapshot(),
      );
    }
    const { data } = await apiClient.post<RouteResult>(
      '/navigation/route',
      params,
    );
    return data;
  },
};
