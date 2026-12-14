import { isAxiosError } from 'axios';
import { apiClient } from '@/lib/api-client';
import { devOperationsStore } from '@/lib/devOperationsStore';
import { USE_DEV_FIXTURES } from '@/lib/env';
import type { GraphNode } from '@/types/graph';
import type { QrCheckpoint } from '@/types/qr';
import type { AuthUser } from '@/types/auth';

function publicQrError(error: unknown): string {
  if (!isAxiosError(error)) {
    return 'We couldn’t verify that WardRoute sign. Please try again or choose your starting location manually.';
  }
  if (!error.response) {
    return 'We couldn’t reach WardRoute to verify the sign. Check your connection and try again.';
  }
  if (error.response.status === 410) {
    return 'This WardRoute sign is inactive. Scan another sign or choose your starting location manually.';
  }
  if (error.response.status === 400 || error.response.status === 404) {
    return 'That code wasn’t recognized. Check the sign and try again, or choose your starting location manually.';
  }
  return 'We couldn’t verify that WardRoute sign. Please try again or choose your starting location manually.';
}

export const qrService = {
  async listCheckpoints(params?: {
    floor?: number | 'ALL';
    status?: 'ALL' | 'ACTIVE' | 'INACTIVE';
    q?: string;
  }): Promise<QrCheckpoint[]> {
    if (USE_DEV_FIXTURES) {
      return devOperationsStore.getQrCheckpoints(params);
    }
    const { data } = await apiClient.get<{ items: QrCheckpoint[] }>(
      '/admin/qr-checkpoints',
      { params },
    );
    return data.items;
  },

  async createCheckpoint(
    input: {
      checkpointId?: string;
      nodeKey: string;
      locationName?: string;
      isActive: boolean;
    },
    adminUser: AuthUser,
  ): Promise<QrCheckpoint> {
    if (USE_DEV_FIXTURES) {
      return devOperationsStore.createQrCheckpoint(input, adminUser);
    }
    const { data } = await apiClient.post<{ checkpoint: QrCheckpoint }>(
      '/admin/qr-checkpoints',
      input,
    );
    return data.checkpoint;
  },

  async updateCheckpoint(
    id: string,
    input: {
      nodeKey?: string;
      locationName?: string;
      isActive?: boolean;
    },
    adminUser: AuthUser,
  ): Promise<QrCheckpoint> {
    if (USE_DEV_FIXTURES) {
      return devOperationsStore.updateQrCheckpoint(id, input, adminUser);
    }
    const { data } = await apiClient.patch<{ checkpoint: QrCheckpoint }>(
      `/admin/qr-checkpoints/${encodeURIComponent(id)}`,
      input,
    );
    return data.checkpoint;
  },

  async resolve(code: string): Promise<GraphNode> {
    if (USE_DEV_FIXTURES) {
      return devOperationsStore.resolveQrCheckpoint(code);
    }
    try {
      try {
        const { data } = await apiClient.get<{
          node: GraphNode;
        }>(`/qr-checkpoints/${encodeURIComponent(code)}`);
        return data.node;
      } catch (error) {
        if (!isAxiosError(error) || error.response?.status !== 404) {
          throw error;
        }

        const { data } = await apiClient.get<{ node: GraphNode }>(
          `/locations/qr/${encodeURIComponent(code)}`,
        );
        return data.node;
      }
    } catch (error) {
      throw new Error(publicQrError(error));
    }
  },
};
