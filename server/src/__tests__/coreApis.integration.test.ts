import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { AuditLogModel } from '../models/AuditLog.js';
import { IssueModel } from '../models/Issue.js';
import { MaintenanceTaskModel } from '../models/MaintenanceTask.js';
import { UserModel } from '../models/User.js';
import { seedHospitalGraph } from '../scripts/graphSeedData.js';
import { migrateMaintenanceTaskIssueIdIndex } from '../scripts/migrations/maintenanceTaskIssueIdIndex.js';
import type { UserRole } from '../utils/jwt.js';
import mongoose from 'mongoose';

let mongod: MongoMemoryServer;
const app = createApp();
const TEST_PASSWORD = 'TestPassword#2026';

function extractCookieValue(cookies: string[] | undefined, name: string): string {
  const match = cookies?.find((c) => c.startsWith(`${name}=`));
  return match?.split(';')[0]?.split('=')[1] ?? '';
}

async function loginAs(email: string) {
  const res = await request(app).post('/api/v1/auth/login').send({
    email,
    password: TEST_PASSWORD,
  });
  const cookies = res.headers['set-cookie'] as unknown as string[];
  return {
    user: res.body.user as { id: string; role: UserRole },
    cookies,
    xsrf: extractCookieValue(cookies, 'XSRF-TOKEN'),
  };
}

describe('WardRoute Backend Phase 2 — Navigation, Issues, Admin Impact & Maintenance', () => {
  let docSession: Awaited<ReturnType<typeof loginAs>>;
  let staffSession: Awaited<ReturnType<typeof loginAs>>;
  let adminSession: Awaited<ReturnType<typeof loginAs>>;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDatabase(mongod.getUri());
    await seedHospitalGraph();
    await MaintenanceTaskModel.createIndexes();
    const database = mongoose.connection.db;
    if (!database) throw new Error('Test database connection is unavailable.');
    await migrateMaintenanceTaskIssueIdIndex(
      database.collection('maintenancetasks'),
      true,
    );

    const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);
    await UserModel.insertMany([
      { email: 'doctor@wardroute.org', name: 'Dr. Vance', role: 'DOCTOR', passwordHash, isActive: true },
      { email: 'staff@wardroute.org', name: 'Staff Chen', role: 'STAFF', passwordHash, isActive: true },
      { email: 'admin@wardroute.org', name: 'Admin Jenkins', role: 'ADMIN', passwordHash, isActive: true },
    ]);

    docSession = await loginAs('doctor@wardroute.org');
    staffSession = await loginAs('staff@wardroute.org');
    adminSession = await loginAs('admin@wardroute.org');
  });

  afterAll(async () => {
    await disconnectDatabase();
    if (mongod) await mongod.stop();
  });

  it('serves public locations, QR resolution, 3-floor maps, and Dijkstra routing without auth', async () => {
    const locRes = await request(app).get('/api/v1/locations?floor=3');
    expect(locRes.status).toBe(200);
    expect(locRes.body.items.some((n: { id: string }) => n.id === 'F3-N-ICU')).toBe(true);

    const qrRes = await request(app).get('/api/v1/locations/qr/WR-F3-ICU');
    expect(qrRes.status).toBe(200);
    expect(qrRes.body.node.id).toBe('F3-N-ICU');

    const mapRes = await request(app).get('/api/v1/map/floors/2');
    expect(mapRes.status).toBe(200);
    expect(mapRes.body.graphVersion).toBe(1);
    expect(mapRes.body.nodes.length).toBeGreaterThan(0);

    const routeRes = await request(app).post('/api/v1/navigation/route').send({
      fromId: 'F1-N-ENTRANCE',
      toId: 'F3-N-ICU',
      accessibleOnly: true,
    });
    expect(routeRes.status).toBe(200);
    expect(routeRes.body.status).toBe('OK');
    expect(routeRes.body.floorsCrossed).toEqual([1, 2, 3]);
    expect(routeRes.body.pathEdgeIds).not.toContain('T-STR-1-2');

    const badRoute = await request(app).post('/api/v1/navigation/route').send({
      fromId: 'NON_EXISTENT',
      toId: 'F3-N-ICU',
      accessibleOnly: false,
    });
    expect(badRoute.status).toBe(404);
  });

  it('creates standalone tasks, enforces linked-task uniqueness, and restricts creation to Admin', async () => {
    const payload = {
      title: 'Inspect ground-floor handrail',
      workDescription: 'Inspect and tighten the loose corridor handrail.',
      assigneeName: 'Facilities Team A',
      location: 'Ground-floor corridor',
      floor: 1,
      priority: 'MEDIUM',
    };

    const publicRes = await request(app)
      .post('/api/v1/admin/maintenance-tasks')
      .send(payload);
    expect(publicRes.status).toBe(401);

    for (const session of [docSession, staffSession]) {
      const forbiddenRes = await request(app)
        .post('/api/v1/admin/maintenance-tasks')
        .set('Cookie', session.cookies)
        .set('X-XSRF-TOKEN', session.xsrf)
        .send(payload);
      expect(forbiddenRes.status).toBe(403);
    }

    const standaloneResults = await Promise.all([
      request(app)
        .post('/api/v1/admin/maintenance-tasks')
        .set('Cookie', adminSession.cookies)
        .set('X-XSRF-TOKEN', adminSession.xsrf)
        .send(payload),
      request(app)
        .post('/api/v1/admin/maintenance-tasks')
        .set('Cookie', adminSession.cookies)
        .set('X-XSRF-TOKEN', adminSession.xsrf)
        .send({ ...payload, issueId: null, title: 'Inspect lobby lighting' }),
    ]);
    expect(standaloneResults.map((res) => res.status)).toEqual([201, 201]);
    expect(
      await MaintenanceTaskModel.countDocuments({
        issueId: { $exists: false },
      }),
    ).toBeGreaterThanOrEqual(2);

    const invalidIssueRes = await request(app)
      .post('/api/v1/admin/maintenance-tasks')
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ ...payload, issueId: 'not-an-object-id' });
    expect(invalidIssueRes.status).toBe(400);

    const missingIssueRes = await request(app)
      .post('/api/v1/admin/maintenance-tasks')
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ ...payload, issueId: new mongoose.Types.ObjectId().toString() });
    expect(missingIssueRes.status).toBe(404);

    const issue = await IssueModel.create({
      title: 'Verified handrail issue',
      description: 'Loose handrail requires maintenance.',
      category: 'STRUCTURAL_DAMAGE',
      severity: 'LOW',
      status: 'VERIFIED',
      floor: 1,
      nodeKey: 'F1-N-ENTRANCE',
      nodeName: 'Main Entrance',
      blocksPathway: false,
      reportedBy: new mongoose.Types.ObjectId(docSession.user.id),
    });
    const createLinkedTask = () =>
      request(app)
        .post('/api/v1/admin/maintenance-tasks')
        .set('Cookie', adminSession.cookies)
        .set('X-XSRF-TOKEN', adminSession.xsrf)
        .send({ ...payload, issueId: String(issue._id) });
    const linkedResults = await Promise.all([
      createLinkedTask(),
      createLinkedTask(),
    ]);
    expect(linkedResults.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(
      await MaintenanceTaskModel.countDocuments({ issueId: issue._id }),
    ).toBe(1);
    const successfulTask = linkedResults.find((res) => res.status === 201);
    expect(
      await AuditLogModel.countDocuments({
        action: 'TASK_CREATED',
        targetId: successfulTask.body.task.id,
      }),
    ).toBe(1);
  });

  it('runs full issue lifecycle: multi-issue edge blocking, important routes impact, and restoration', async () => {
    // 0. Admin can reject an invalid report (audited, no pathway impact)
    const invalidIssueRes = await request(app)
      .post('/api/v1/issues')
      .set('Cookie', docSession.cookies)
      .set('X-XSRF-TOKEN', docSession.xsrf)
      .field('title', 'Faded corridor signage')
      .field('description', 'Signage is faded but the corridor remains passable')
      .field('category', 'LIGHTING_SIGNAGE')
      .field('severity', 'LOW')
      .field('nodeId', 'F3-N-CORR-3A')
      .field('blocksPathway', 'false');
    expect(invalidIssueRes.status).toBe(201);

    const rejectIssueRes = await request(app)
      .post(`/api/v1/admin/issues/${invalidIssueRes.body.issue.id}/reject`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ reason: 'Duplicate of an existing signage work order' });
    expect(rejectIssueRes.status).toBe(200);
    expect(rejectIssueRes.body.issue.status).toBe('REJECTED');

    // 1. Doctor & Staff each report an issue on F3-E-CC-ICU
    const docIssueRes = await request(app)
      .post('/api/v1/issues')
      .set('Cookie', docSession.cookies)
      .set('X-XSRF-TOKEN', docSession.xsrf)
      .field('title', 'Water leak in ICU corridor')
      .field('description', 'Slippery hazard blocking passage to ICU')
      .field('category', 'SPILL_HAZARD')
      .field('severity', 'HIGH')
      .field('nodeId', 'F3-N-CORR-3A')
      .field('affectedEdgeId', 'F3-E-CC-ICU')
      .field('blocksPathway', 'true');
    expect(docIssueRes.status).toBe(201);
    const issue1Id = docIssueRes.body.issue.id as string;

    const staffIssueRes = await request(app)
      .post('/api/v1/issues')
      .set('Cookie', staffSession.cookies)
      .set('X-XSRF-TOKEN', staffSession.xsrf)
      .field('title', 'Fallen ceiling tile in ICU corridor')
      .field('description', 'Debris obstructing the same ICU corridor')
      .field('category', 'BLOCKED_CORRIDOR')
      .field('severity', 'MEDIUM')
      .field('nodeId', 'F3-N-CORR-3A')
      .field('affectedEdgeId', 'F3-E-CC-ICU')
      .field('blocksPathway', 'true');
    expect(staffIssueRes.status).toBe(201);
    expect(staffIssueRes.body.potentialDuplicates.length).toBeGreaterThanOrEqual(1);
    const issue2Id = staffIssueRes.body.issue.id as string;

    // Staff cannot read Doctor's issue directly
    const forbiddenRead = await request(app)
      .get(`/api/v1/issues/${issue1Id}`)
      .set('Cookie', staffSession.cookies);
    expect(forbiddenRead.status).toBe(403);

    // 2. Admin verifies both issues blocking F3-E-CC-ICU
    const v1 = await request(app)
      .post(`/api/v1/admin/issues/${issue1Id}/verify`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ blockedEdgeIds: ['F3-E-CC-ICU'] });
    expect(v1.status).toBe(200);

    const v2 = await request(app)
      .post(`/api/v1/admin/issues/${issue2Id}/verify`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ blockedEdgeIds: ['F3-E-CC-ICU'] });
    expect(v2.status).toBe(200);

    // Impact report shows IMP-MAIN-ICU is REROUTED
    const impactRes = await request(app)
      .get('/api/v1/admin/navigation/impact')
      .set('Cookie', adminSession.cookies);
    expect(impactRes.status).toBe(200);
    const icuImpact = impactRes.body.importantRoutes.find(
      (r: { id: string }) => r.id === 'IMP-MAIN-ICU',
    );
    expect(icuImpact.status).toBe('REROUTED');

    // Public route is automatically REROUTED
    const reroutedRes = await request(app)
      .post('/api/v1/navigation/route')
      .send({ fromId: 'F1-N-ENTRANCE', toId: 'F3-N-ICU', accessibleOnly: true });
    expect(reroutedRes.status).toBe(200);
    expect(reroutedRes.body.status).toBe('REROUTED');
    expect(reroutedRes.body.pathEdgeIds).not.toContain('F3-E-CC-ICU');

    // 3. Admin creates maintenance tasks for both issues
    const taskIds: string[] = [];
    for (const id of [issue1Id, issue2Id]) {
      const createTaskRes = await request(app)
        .post('/api/v1/admin/maintenance-tasks')
        .set('Cookie', adminSession.cookies)
        .set('X-XSRF-TOKEN', adminSession.xsrf)
        .send({
          issueId: id,
          title: `Fix ${id}`,
          workDescription: 'Clear ICU corridor',
          assigneeName: 'Facilities Team A',
          location: 'Critical Care Corridor',
          floor: 3,
          priority: 'HIGH',
        });
      expect(createTaskRes.status).toBe(201);
      taskIds.push(createTaskRes.body.task.id);
    }

    // 4. Admin records completion, rejects it, then re-records and approves
    // the 1st task -> edge remains blocked (edgeRestored: false)
    await request(app)
      .post(`/api/v1/admin/maintenance-tasks/${taskIds[0]}/completion-report`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({
        description: 'Leak dried',
        workPerformed: 'Mopped corridor',
        facilityReady: false,
      });

    const rejectCompletionRes = await request(app)
      .post(`/api/v1/admin/maintenance-tasks/${taskIds[0]}/reject-completion`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ reason: 'Corridor still damp near the ICU doors' });
    expect(rejectCompletionRes.status).toBe(200);
    expect(rejectCompletionRes.body.task.status).toBe('IN_PROGRESS');

    await request(app)
      .post(`/api/v1/admin/maintenance-tasks/${taskIds[0]}/completion-report`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({
        description: 'Leak dried and verified',
        workPerformed: 'Mopped and sealed pipe',
        facilityReady: true,
      });

    // Admin can reassign a task by team/person name.
    const reassignRes = await request(app)
      .patch(`/api/v1/admin/maintenance-tasks/${taskIds[0]}/assign`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ assigneeName: 'Facilities Team B' });
    expect(reassignRes.status).toBe(200);
    expect(reassignRes.body.task.assigneeName).toBe('Facilities Team B');

    const app1 = await request(app)
      .post(`/api/v1/admin/maintenance-tasks/${taskIds[0]}/approve`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf);
    expect(app1.status).toBe(200);
    expect(app1.body.edgeRestored).toBe(false);

    // Admin records completion & approves 2nd task -> edge is restored (edgeRestored: true)
    await request(app)
      .post(`/api/v1/admin/maintenance-tasks/${taskIds[1]}/completion-report`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({
        description: 'Debris cleared',
        workPerformed: 'Removed fallen tile',
        facilityReady: true,
      });
    const app2 = await request(app)
      .post(`/api/v1/admin/maintenance-tasks/${taskIds[1]}/approve`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf);
    expect(app2.status).toBe(200);
    expect(app2.body.edgeRestored).toBe(true);

    // 5. Reopening a resolved task re-blocks its pathway; Admin must approve
    // completion again before the edge is restored.
    const reopenRes = await request(app)
      .patch(`/api/v1/admin/maintenance-tasks/${taskIds[1]}/status`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ status: 'REOPENED', notes: 'Debris returned overnight' });
    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.edgeBlocked).toBe(true);

    const impactReopened = await request(app)
      .get('/api/v1/admin/navigation/impact')
      .set('Cookie', adminSession.cookies);
    expect(
      impactReopened.body.importantRoutes.find(
        (r: { id: string }) => r.id === 'IMP-MAIN-ICU',
      ).status,
    ).toBe('REROUTED');

    await request(app)
      .post(`/api/v1/admin/maintenance-tasks/${taskIds[1]}/completion-report`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({
        description: 'Debris cleared again',
        workPerformed: 'Re-cleaned corridor and verified clear',
        facilityReady: true,
      });
    const reapproveRes = await request(app)
      .post(`/api/v1/admin/maintenance-tasks/${taskIds[1]}/approve`)
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf);
    expect(reapproveRes.status).toBe(200);
    expect(reapproveRes.body.edgeRestored).toBe(true);

    // Task history contains the full Admin-managed audit trail.
    const historyRes = await request(app)
      .get(`/api/v1/admin/maintenance-tasks/${taskIds[1]}/history`)
      .set('Cookie', adminSession.cookies);
    expect(historyRes.status).toBe(200);
    const historyActions = historyRes.body.items.map(
      (l: { action: string }) => l.action,
    );
    expect(historyActions).toContain('TASK_CREATED');
    expect(historyActions).toContain('TASK_REOPENED');
    expect(historyActions).toContain('EDGE_BLOCKED');
    expect(historyActions).toContain('EDGE_RESTORED');
    expect(historyActions).toContain('COMPLETION_APPROVED');

    // Retired Maintenance endpoints are gone and non-Admin roles are denied.
    const legacyStaffRes = await request(app)
      .get('/api/v1/admin/maintenance-staff')
      .set('Cookie', adminSession.cookies);
    expect(legacyStaffRes.status).toBe(404);

    const doctorAdminRes = await request(app)
      .get('/api/v1/admin/maintenance-tasks')
      .set('Cookie', docSession.cookies);
    expect(doctorAdminRes.status).toBe(403);

    // 6. Manual override blocks T-ELV-1-2 -> BLOCKED_NO_ROUTE in step-free mode
    const ovRes = await request(app)
      .patch('/api/v1/admin/navigation/edges/T-ELV-1-2/override')
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ isBlocked: true, reason: 'Elevator motor inspection' });
    expect(ovRes.status).toBe(200);

    const blockedImpact = await request(app)
      .get('/api/v1/admin/navigation/impact')
      .set('Cookie', adminSession.cookies);
    const icuNoRoute = blockedImpact.body.importantRoutes.find(
      (r: { id: string }) => r.id === 'IMP-MAIN-ICU',
    );
    expect(icuNoRoute.status).toBe('BLOCKED_NO_ROUTE');

    // Clear manual override
    const clearOv = await request(app)
      .delete('/api/v1/admin/navigation/edges/T-ELV-1-2/override')
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf);
    expect(clearOv.status).toBe(200);

    // Audit logs & analytics
    const auditRes = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Cookie', adminSession.cookies);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.total).toBeGreaterThan(0);

    const analyticsRes = await request(app)
      .get('/api/v1/admin/analytics')
      .set('Cookie', adminSession.cookies);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.resolvedIssues).toBe(2);
  });

  it('applies and audits only one of two concurrent issue rejections', async () => {
    const created = await request(app)
      .post('/api/v1/issues')
      .set('Cookie', docSession.cookies)
      .set('X-XSRF-TOKEN', docSession.xsrf)
      .field('title', 'Concurrent synthetic issue rejection test')
      .field('description', 'Synthetic report used only to test concurrent updates')
      .field('category', 'OTHER')
      .field('severity', 'LOW')
      .field('nodeId', 'F1-N-ENTRANCE')
      .field('blocksPathway', 'false');
    expect(created.status).toBe(201);
    const issueId = created.body.issue.id as string;

    const rejectionResponses = await Promise.all([
      request(app)
        .post(`/api/v1/admin/issues/${issueId}/reject`)
        .set('Cookie', adminSession.cookies)
        .set('X-XSRF-TOKEN', adminSession.xsrf)
        .send({ reason: 'Concurrent test rejection A' }),
      request(app)
        .post(`/api/v1/admin/issues/${issueId}/reject`)
        .set('Cookie', adminSession.cookies)
        .set('X-XSRF-TOKEN', adminSession.xsrf)
        .send({ reason: 'Concurrent test rejection B' }),
    ]);

    expect(rejectionResponses.map((response) => response.status).sort()).toEqual([
      200,
      409,
    ]);

    const finalIssue = await request(app)
      .get(`/api/v1/issues/${issueId}`)
      .set('Cookie', docSession.cookies);
    expect(finalIssue.status).toBe(200);
    expect(finalIssue.body.issue.status).toBe('REJECTED');

    const rejectionAuditCount = await AuditLogModel.countDocuments({
      action: 'ISSUE_REJECTED',
      targetId: issueId,
    });
    expect(rejectionAuditCount).toBe(1);
  });

  it('validates QR checkpoints, supports Admin activation, and serves the requested routes', async () => {
    // Public QR payload is only an ID; the server resolves floor + node.
    const entranceQr = await request(app).get(
      '/api/v1/qr-checkpoints/WR-F1-ENTRANCE',
    );
    expect(entranceQr.status).toBe(200);
    expect(entranceQr.body.node.id).toBe('F1-N-ENTRANCE');
    expect(entranceQr.body.checkpoint.floor).toBe(1);
    expect(entranceQr.body.checkpoint.isActive).toBe(true);

    // Legacy QR route continues to resolve seeded wall signs.
    const legacyQr = await request(app).get(
      '/api/v1/locations/qr/WR-F1-ENTRANCE',
    );
    expect(legacyQr.status).toBe(200);
    expect(legacyQr.body.node.id).toBe('F1-N-ENTRANCE');

    const invalidQr = await request(app).get(
      '/api/v1/qr-checkpoints/WR-NOT-A-CHECKPOINT',
    );
    expect(invalidQr.status).toBe(404);

    // Admin sees the seeded checkpoint directory; non-Admin cannot.
    const listRes = await request(app)
      .get('/api/v1/admin/qr-checkpoints')
      .set('Cookie', adminSession.cookies);
    expect(listRes.status).toBe(200);
    expect(listRes.body.items.length).toBeGreaterThanOrEqual(30);
    expect(
      listRes.body.items.every(
        (c: { nodeKey: string; checkpointId: string }) =>
          Boolean(c.nodeKey) && Boolean(c.checkpointId),
      ),
    ).toBe(true);

    const doctorList = await request(app)
      .get('/api/v1/admin/qr-checkpoints')
      .set('Cookie', docSession.cookies);
    expect(doctorList.status).toBe(403);

    const createRes = await request(app)
      .post('/api/v1/admin/qr-checkpoints')
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({
        checkpointId: 'WR-TEST-QR-OPD',
        nodeKey: 'F1-N-OPD',
        locationName: 'OPD Test Sign',
        isActive: true,
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.checkpoint.floor).toBe(1);

    const duplicateRes = await request(app)
      .post('/api/v1/admin/qr-checkpoints')
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ checkpointId: 'WR-TEST-QR-OPD', nodeKey: 'F1-N-OPD' });
    expect(duplicateRes.status).toBe(409);

    // Deactivation rejects scans gracefully (410) while records are retained.
    const deactivateRes = await request(app)
      .patch('/api/v1/admin/qr-checkpoints/WR-TEST-QR-OPD')
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ isActive: false });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.checkpoint.isActive).toBe(false);

    const inactiveScan = await request(app).get(
      '/api/v1/qr-checkpoints/WR-TEST-QR-OPD',
    );
    expect(inactiveScan.status).toBe(410);
    expect(inactiveScan.body.error.code).toBe('QR_CHECKPOINT_INACTIVE');

    const inactiveLegacyScan = await request(app).get(
      '/api/v1/locations/qr/WR-TEST-QR-OPD',
    );
    expect(inactiveLegacyScan.status).toBe(410);

    // Admin can reactivate and reassign a sign without changing its ID.
    const reactivateRes = await request(app)
      .patch('/api/v1/admin/qr-checkpoints/WR-TEST-QR-OPD')
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ isActive: true, nodeKey: 'F1-N-PHARMACY' });
    expect(reactivateRes.status).toBe(200);
    expect(reactivateRes.body.checkpoint.isActive).toBe(true);
    expect(reactivateRes.body.checkpoint.nodeKey).toBe('F1-N-PHARMACY');
    expect(reactivateRes.body.checkpoint.floor).toBe(1);

    const afterScan = await request(app).get(
      '/api/v1/qr-checkpoints/WR-TEST-QR-OPD',
    );
    expect(afterScan.status).toBe(200);
    expect(afterScan.body.node.id).toBe('F1-N-PHARMACY');

    // Requested sample routes.
    const requestedRoutes = [
      ['F1-N-ENTRANCE', 'F1-N-ER'],
      ['F1-N-RECEPTION', 'F1-N-PHARMACY'],
      ['F1-N-ENTRANCE', 'F3-N-ICU'],
      ['F2-N-LAB', 'F3-N-WARD-A'],
    ];
    for (const [fromId, toId] of requestedRoutes) {
      const res = await request(app)
        .post('/api/v1/navigation/route')
        .send({ fromId, toId, accessibleOnly: true });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('OK');
      expect(res.body.pathNodeIds[0]).toBe(fromId);
      expect(res.body.pathNodeIds.at(-1)).toBe(toId);
    }

    // Blocking the entrance's direct corridor link forces an alternative.
    const blockRes = await request(app)
      .patch('/api/v1/admin/navigation/edges/F1-E-ENT-C1/override')
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf)
      .send({ isBlocked: true, reason: 'Entrance corridor cleaning' });
    expect(blockRes.status).toBe(200);

    const rerouted = await request(app)
      .post('/api/v1/navigation/route')
      .send({
        fromId: 'F1-N-ENTRANCE',
        toId: 'F1-N-ER',
        accessibleOnly: true,
      });
    expect(rerouted.status).toBe(200);
    expect(rerouted.body.status).toBe('REROUTED');
    expect(rerouted.body.pathEdgeIds).not.toContain('F1-E-ENT-C1');
    expect(rerouted.body.pathEdgeIds).toContain('F1-E-ENT-LOB');

    const restore = await request(app)
      .delete('/api/v1/admin/navigation/edges/F1-E-ENT-C1/override')
      .set('Cookie', adminSession.cookies)
      .set('X-XSRF-TOKEN', adminSession.xsrf);
    expect(restore.status).toBe(200);

    const restoredRoute = await request(app)
      .post('/api/v1/navigation/route')
      .send({
        fromId: 'F1-N-ENTRANCE',
        toId: 'F1-N-ER',
        accessibleOnly: true,
      });
    expect(restoredRoute.body.status).toBe('OK');

    // QR checkpoint changes are audited for Admin review.
    const auditRes = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Cookie', adminSession.cookies);
    const actions = auditRes.body.items.map(
      (entry: { action: string }) => entry.action,
    );
    expect(actions).toContain('QR_CHECKPOINT_CREATED');
    expect(actions).toContain('QR_CHECKPOINT_UPDATED');
  });
});
