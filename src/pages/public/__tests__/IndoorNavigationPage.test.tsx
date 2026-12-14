import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { navigationService } from '@/features/navigation/navigationService';
import {
  computeDevFixtureRoute,
  DEV_GRAPH_SNAPSHOT,
  DEV_HOSPITAL_NODES,
} from '@/features/navigation/devGraphFixtures';
import { IndoorNavigationPage } from '../IndoorNavigationPage';

vi.mock('@/features/navigation/OutdoorCampusMap', () => ({
  OutdoorCampusMap: () => null,
}));

vi.mock('@/features/navigation/InteractiveFloorMap', () => ({
  InteractiveFloorMap: () => null,
}));

function renderPage(initialEntry = '/navigate') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <IndoorNavigationPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  window.sessionStorage.clear();
});

describe('IndoorNavigationPage', () => {
  it('restores a saved starting point without choosing a destination', async () => {
    window.sessionStorage.setItem('wardroute-starting-node', 'F1-N-ENTRANCE');
    const calculateRoute = vi.spyOn(navigationService, 'calculateRoute');
    vi.spyOn(navigationService, 'getLocations').mockResolvedValue(
      DEV_HOSPITAL_NODES,
    );
    vi.spyOn(navigationService, 'getBlockedEdges').mockResolvedValue({
      graphVersion: DEV_GRAPH_SNAPSHOT.graphVersion,
      blockedEdges: [],
    });
    vi.spyOn(navigationService, 'getFloorMap').mockResolvedValue(
      DEV_GRAPH_SNAPSHOT,
    );

    renderPage();

    await waitFor(() => {
      expect(screen.getByLabelText('Starting point')).toHaveValue(
        'F1-N-ENTRANCE',
      );
    });
    expect(screen.getByLabelText('Destination')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Step-free route' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(calculateRoute).not.toHaveBeenCalled();
  });

  it('updates floor guidance when manually progressing across floors', async () => {
    window.sessionStorage.setItem('wardroute-starting-node', 'F1-N-ENTRANCE');
    const route = computeDevFixtureRoute(
      'F1-N-ENTRANCE',
      'F3-N-ICU',
      true,
    );
    expect(route.status).not.toBe('NO_ROUTE');
    vi.spyOn(navigationService, 'getLocations').mockResolvedValue(
      DEV_HOSPITAL_NODES,
    );
    vi.spyOn(navigationService, 'getBlockedEdges').mockResolvedValue({
      graphVersion: route.graphVersion,
      blockedEdges: [],
    });
    vi.spyOn(navigationService, 'getFloorMap').mockImplementation(
      async (floor) => ({
        ...DEV_GRAPH_SNAPSHOT,
        nodes: DEV_GRAPH_SNAPSHOT.nodes.filter((node) => node.floor === floor),
        edges: DEV_GRAPH_SNAPSHOT.edges.filter((edge) => edge.floor === floor),
      }),
    );
    const calculateRoute = vi
      .spyOn(navigationService, 'calculateRoute')
      .mockResolvedValue(route);

    renderPage();

    await waitFor(() => {
      expect(screen.getByLabelText('Starting point')).toHaveValue(
        'F1-N-ENTRANCE',
      );
    });
    fireEvent.change(screen.getByLabelText('Destination'), {
      target: { value: 'F3-N-ICU' },
    });
    await waitFor(() => {
      expect(calculateRoute).toHaveBeenCalledWith({
        fromId: 'F1-N-ENTRANCE',
        toId: 'F3-N-ICU',
        accessibleOnly: true,
      });
    });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Start guidance' }),
    );
    expect(await screen.findByText('Current floor: Floor 1')).toBeInTheDocument();

    const transitionIndex = route.steps.findIndex(
      (step) => step.isFloorTransition,
    );
    expect(transitionIndex).toBeGreaterThanOrEqual(0);

    for (let index = 0; index <= transitionIndex; index += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    }

    expect(await screen.findByText('Current floor: Floor 2')).toBeInTheDocument();
  });
});
