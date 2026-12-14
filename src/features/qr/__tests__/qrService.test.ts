import {
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/lib/api-client';
import type { GraphNode } from '@/types/graph';
import { qrService } from '../qrService';

const entrance: GraphNode = {
  id: 'F1-N-ENTRANCE',
  floor: 1,
  name: 'Main Entrance',
  code: 'F1-ENT',
  type: 'ENTRANCE',
  x: 90,
  y: 310,
  isAccessible: true,
};

function axiosResponse<T>(data: T): AxiosResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() } as InternalAxiosRequestConfig,
  };
}

function axiosError(status: number, message: string) {
  return Object.assign(new AxiosError(message), {
    response: {
      status,
      data: { error: { message } },
      statusText: '',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
    },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('QR checkpoint resolution', () => {
  it('resolves legacy wall signs when no managed checkpoint exists', async () => {
    const get = vi.spyOn(apiClient, 'get');
    get.mockRejectedValueOnce(axiosError(404, 'Checkpoint not found.'));
    get.mockResolvedValueOnce(axiosResponse({ node: entrance }));

    await expect(qrService.resolve('WR-F1-ENTRANCE')).resolves.toEqual(
      entrance,
    );
    expect(get).toHaveBeenNthCalledWith(1, '/qr-checkpoints/WR-F1-ENTRANCE');
    expect(get).toHaveBeenNthCalledWith(
      2,
      '/locations/qr/WR-F1-ENTRANCE',
    );
  });

  it('does not use legacy resolution for deactivated checkpoints', async () => {
    const get = vi
      .spyOn(apiClient, 'get')
      .mockRejectedValueOnce(
        axiosError(410, 'Mongo database detail must not be exposed.'),
      );

    await expect(qrService.resolve('WR-F1-ENTRANCE')).rejects.toThrow(
      'This WardRoute sign is inactive.',
    );
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('uses the managed checkpoint response when available', async () => {
    const get = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce(axiosResponse({ node: entrance }));

    await expect(qrService.resolve('WR-F1-ENTRANCE')).resolves.toEqual(
      entrance,
    );
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('does not expose server error details for unknown checkpoints', async () => {
    const get = vi.spyOn(apiClient, 'get');
    get.mockRejectedValueOnce(axiosError(404, 'Not found'));
    get.mockRejectedValueOnce(
      axiosError(500, 'MongoServerError: internal host and credentials'),
    );

    await expect(qrService.resolve('INVALID-CODE')).rejects.toThrow(
      'We couldn’t verify that WardRoute sign.',
    );
    expect(get).toHaveBeenCalledTimes(2);
  });
});
