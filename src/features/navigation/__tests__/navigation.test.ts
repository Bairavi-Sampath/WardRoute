import { describe, expect, it } from 'vitest';
import {
  computeDevFixtureRoute,
  DEV_GRAPH_SNAPSHOT,
} from '../devGraphFixtures';

describe('Indoor Navigation Graph & Dijkstra Solver', () => {
  it('computes a multi-floor step-free route from Main Entrance to ICU', () => {
    const route = computeDevFixtureRoute('F1-N-ENTRANCE', 'F3-N-ICU', true);
    expect(route.status).toBe('OK');
    expect(route.floorsCrossed).toEqual([1, 2, 3]);
    expect(route.pathEdgeIds).not.toContain('T-STR-1-2');
    expect(route.pathEdgeIds).not.toContain('T-STR-2-3');
    expect(route.totalDistanceMeters).toBeGreaterThan(0);
  });

  it('reroutes around a blocked corridor on Floor 3', () => {
    const blockedSnapshot = {
      ...DEV_GRAPH_SNAPSHOT,
      graphVersion: 2,
      edges: DEV_GRAPH_SNAPSHOT.edges.map((e) =>
        e.id === 'F3-E-CC-ICU' ? { ...e, isBlocked: true } : e,
      ),
    };

    const route = computeDevFixtureRoute(
      'F3-N-ELEV-A',
      'F3-N-ICU',
      true,
      blockedSnapshot,
    );
    expect(route.status).toBe('REROUTED');
    expect(route.blockedEdgeIdsEncountered).toContain('F3-E-CC-ICU');
    expect(route.pathEdgeIds).not.toContain('F3-E-CC-ICU');
    expect(route.pathNodeIds).toContain('F3-N-CARDIO');
  });

  it('returns NO_ROUTE when all elevator transitions are blocked in step-free mode', () => {
    const blockedSnapshot = {
      ...DEV_GRAPH_SNAPSHOT,
      graphVersion: 3,
      edges: DEV_GRAPH_SNAPSHOT.edges.map((e) =>
        e.id === 'T-ELV-1-2' ? { ...e, isBlocked: true } : e,
      ),
    };

    const route = computeDevFixtureRoute(
      'F1-N-ENTRANCE',
      'F3-N-ICU',
      true,
      blockedSnapshot,
    );
    expect(route.status).toBe('NO_ROUTE');
    expect(route.warningMessage).toBeDefined();
  });
});
