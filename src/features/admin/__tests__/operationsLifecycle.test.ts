import { describe, expect, it } from 'vitest';
import { DEV_FIXTURE_USERS } from '@/features/auth/devFixtures';
import { devOperationsStore } from '@/lib/devOperationsStore';

describe('Navigation Impact & Edge Restoration Lifecycle', () => {
  const doctor = DEV_FIXTURE_USERS['doctor@wardroute.org'];
  const admin = DEV_FIXTURE_USERS['admin@wardroute.org'];

  it('keeps an edge blocked until all active blocking issues are resolved', () => {
    const first = devOperationsStore.createIssue({
      title: 'Pipe leak A',
      description: 'Water leak blocking corridor to ICU',
      category: 'SPILL_HAZARD',
      severity: 'HIGH',
      nodeId: 'F3-N-CORR-3A',
      affectedEdgeId: 'F3-E-CC-ICU',
      blocksPathway: true,
      reporter: doctor,
      photoUrls: [],
    });

    const second = devOperationsStore.createIssue({
      title: 'Debris B',
      description: 'Second obstruction on the same ICU corridor',
      category: 'BLOCKED_CORRIDOR',
      severity: 'MEDIUM',
      nodeId: 'F3-N-CORR-3A',
      affectedEdgeId: 'F3-E-CC-ICU',
      blocksPathway: true,
      reporter: doctor,
      photoUrls: [],
    });

    // Verify both issues blocking F3-E-CC-ICU
    devOperationsStore.verifyIssue(first.issue.id, ['F3-E-CC-ICU'], admin);
    devOperationsStore.verifyIssue(second.issue.id, ['F3-E-CC-ICU'], admin);

    const impactWhileBlocked = devOperationsStore.getImportantRoutesImpact();
    const icuRoute = impactWhileBlocked.importantRoutes.find(
      (r) => r.id === 'IMP-MAIN-ICU',
    );
    expect(icuRoute?.status).toBe('REROUTED');

    // Admin records resolution of first issue -> edge must stay blocked
    const res1 = devOperationsStore.updateTaskAsAdmin(
      first.issue.id,
      'RESOLVED',
      'Cleaned leak',
      [],
      admin,
    );
    expect(res1.edgeRestored).toBe(false);

    // Admin records resolution of second issue -> edge is now restored
    const res2 = devOperationsStore.updateTaskAsAdmin(
      second.issue.id,
      'RESOLVED',
      'Cleared debris',
      [],
      admin,
    );
    expect(res2.edgeRestored).toBe(true);

    const impactAfter = devOperationsStore.getImportantRoutesImpact();
    const icuAfter = impactAfter.importantRoutes.find(
      (r) => r.id === 'IMP-MAIN-ICU',
    );
    expect(icuAfter?.status).toBe('CLEAR');
  });

  it('enforces manual edge overrides and reports BLOCKED_NO_ROUTE when elevator transition is blocked', () => {
    const vBefore = devOperationsStore.getGraphSnapshot().graphVersion;

    devOperationsStore.manualOverrideEdge(
      'T-ELV-1-2',
      true,
      'Elevator motor inspection',
      admin,
    );

    const vAfterBlock = devOperationsStore.getGraphSnapshot().graphVersion;
    expect(vAfterBlock).toBeGreaterThan(vBefore);

    const impact = devOperationsStore.getImportantRoutesImpact();
    const icuRoute = impact.importantRoutes.find(
      (r) => r.id === 'IMP-MAIN-ICU',
    );
    expect(icuRoute?.status).toBe('BLOCKED_NO_ROUTE');

    devOperationsStore.clearManualOverride('T-ELV-1-2', admin);
    const impactRestored = devOperationsStore.getImportantRoutesImpact();
    const icuRestored = impactRestored.importantRoutes.find(
      (r) => r.id === 'IMP-MAIN-ICU',
    );
    expect(icuRestored?.status).toBe('CLEAR');
  });

  it('validates, reassigns, deactivates and reactivates QR checkpoints', () => {
    const created = devOperationsStore.createQrCheckpoint(
      {
        checkpointId: 'WR-TEST-DEV-QR',
        nodeKey: 'F1-N-OPD',
        isActive: true,
      },
      admin,
    );
    expect(created.checkpointId).toBe('WR-TEST-DEV-QR');
    expect(created.floor).toBe(1);
    expect(created.nodeKey).toBe('F1-N-OPD');

    // The scanned payload resolves server-side to the linked node.
    const resolved = devOperationsStore.resolveQrCheckpoint('wr-test-dev-qr');
    expect(resolved.id).toBe('F1-N-OPD');

    // Admin reassignment moves the sign without changing its printed ID.
    const reassigned = devOperationsStore.updateQrCheckpoint(
      created.id,
      { nodeKey: 'F1-N-PHARMACY' },
      admin,
    );
    expect(reassigned.nodeKey).toBe('F1-N-PHARMACY');

    // Deactivation is rejected by the resolver, and the record is retained.
    devOperationsStore.updateQrCheckpoint(
      created.id,
      { isActive: false },
      admin,
    );
    expect(() => devOperationsStore.resolveQrCheckpoint('WR-TEST-DEV-QR')).toThrow(
      /deactivated/i,
    );

    const inactive = devOperationsStore.getQrCheckpoints({
      status: 'INACTIVE',
    });
    expect(
      inactive.some((checkpoint) => checkpoint.checkpointId === 'WR-TEST-DEV-QR'),
    ).toBe(true);

    // Reactivation restores scanning and the node association.
    devOperationsStore.updateQrCheckpoint(
      created.id,
      { isActive: true },
      admin,
    );
    expect(devOperationsStore.resolveQrCheckpoint('WR-TEST-DEV-QR').id).toBe(
      'F1-N-PHARMACY',
    );

    // Unknown IDs are still rejected.
    expect(() => devOperationsStore.resolveQrCheckpoint('WR-UNKNOWN-QR')).toThrow(
      /No hospital location matches/i,
    );
  });
});
