import type { AuthUser, UserRole } from '@/types/auth';
import type {
  GraphEdge,
  GraphNode,
  HospitalGraphSnapshot,
  ImportantRoute,
} from '@/types/graph';
import type { QrCheckpoint } from '@/types/qr';
import { DEV_QR_CHECKPOINTS } from '@/features/qr/devQrFixtures';
import type {
  AuditLogEntry,
  FacilityIssue,
  IssueCategory,
  IssueSeverity,
  IssueStatus,
} from '@/types/issue';
import {
  computeDevFixtureRoute,
  DEV_HOSPITAL_EDGES,
  DEV_HOSPITAL_NODES,
} from '@/features/navigation/devGraphFixtures';

/**
 * Shared in-memory development fixture store.
 * Used ONLY when VITE_USE_DEV_FIXTURES=true to simulate backend state transitions.
 * Production mode calls backend REST endpoints directly.
 */

const devNodes = [...DEV_HOSPITAL_NODES];
const devEdges: GraphEdge[] = DEV_HOSPITAL_EDGES.map((e) => ({
  ...e,
  activeIssueIds: [...e.activeIssueIds],
}));

let graphVersion = 1;

const devQrCheckpoints: QrCheckpoint[] = DEV_QR_CHECKPOINTS.map((c) => ({
  ...c,
}));

const devUsers: AuthUser[] = [
  {
    id: 'usr-doc-01',
    name: 'Dr. Elena Vance',
    email: 'doctor@wardroute.org',
    role: 'DOCTOR',
    department: 'Cardiology',
    isActive: true,
  },
  {
    id: 'usr-stf-01',
    name: 'Marcus Chen',
    email: 'staff@wardroute.org',
    role: 'STAFF',
    department: 'Nursing Station F2',
    isActive: true,
  },
  {
    id: 'usr-adm-01',
    name: 'Sarah Jenkins',
    email: 'admin@wardroute.org',
    role: 'ADMIN',
    department: 'Facility Operations',
    isActive: true,
  },
];

const devIssues: FacilityIssue[] = [
  {
    id: 'ISS-1001',
    title: 'Water leak near Critical Care Corridor',
    description:
      'Ceiling pipe condensation creating a slippery hazard along the main ICU corridor.',
    category: 'SPILL_HAZARD',
    severity: 'HIGH',
    status: 'PENDING',
    floor: 3,
    nodeId: 'F3-N-CORR-3A',
    nodeName: 'Critical Care Corridor',
    affectedEdgeId: 'F3-E-CC-ICU',
    blocksPathway: true,
    reportedBy: {
      id: 'usr-doc-01',
      name: 'Dr. Elena Vance',
      role: 'DOCTOR',
    },
    reporterEvidence: [],
    resolutionEvidence: [],
    createdAt: new Date(Date.now() - 3600_000 * 3).toISOString(),
    updatedAt: new Date(Date.now() - 3600_000 * 3).toISOString(),
  },
  {
    id: 'ISS-1002',
    title: 'Dim corridor lighting outside Radiology',
    description: 'Two overhead LED panels flickering near Radiology entrance.',
    category: 'LIGHTING_SIGNAGE',
    severity: 'LOW',
    status: 'ASSIGNED',
    floor: 2,
    nodeId: 'F2-N-RADIOLOGY',
    nodeName: 'Radiology & Imaging',
    affectedEdgeId: 'F2-E-NS-RAD',
    blocksPathway: false,
    reportedBy: {
      id: 'usr-stf-01',
      name: 'Marcus Chen',
      role: 'STAFF',
    },
    assignedTo: {
      id: 'usr-mnt-01',
      name: 'David Morales',
    },
    reporterEvidence: [],
    resolutionEvidence: [],
    createdAt: new Date(Date.now() - 3600_000 * 12).toISOString(),
    updatedAt: new Date(Date.now() - 3600_000 * 5).toISOString(),
  },
];

const devAuditLogs: AuditLogEntry[] = [
  {
    id: 'AUD-01',
    action: 'ISSUE_CREATED',
    actorName: 'Dr. Elena Vance',
    actorRole: 'DOCTOR',
    targetId: 'ISS-1001',
    summary: 'Reported HIGH severity SPILL_HAZARD at Critical Care Corridor',
    createdAt: new Date(Date.now() - 3600_000 * 3).toISOString(),
  },
  {
    id: 'AUD-02',
    action: 'TASK_ASSIGNED',
    actorName: 'Sarah Jenkins',
    actorRole: 'ADMIN',
    targetId: 'ISS-1002',
    summary: 'Assigned ISS-1002 to David Morales (Maintenance)',
    createdAt: new Date(Date.now() - 3600_000 * 5).toISOString(),
  },
];

const IMPORTANT_ROUTE_DEFS = [
  {
    id: 'IMP-MAIN-ER',
    name: 'Main Entrance → Emergency Department',
    fromNodeId: 'F1-N-ENTRANCE',
    toNodeId: 'F1-N-ER',
  },
  {
    id: 'IMP-MAIN-ICU',
    name: 'Main Entrance → Intensive Care Unit (ICU)',
    fromNodeId: 'F1-N-ENTRANCE',
    toNodeId: 'F3-N-ICU',
  },
  {
    id: 'IMP-MAIN-PHM',
    name: 'Main Entrance → Outpatient Pharmacy',
    fromNodeId: 'F1-N-ENTRANCE',
    toNodeId: 'F1-N-PHARMACY',
  },
  {
    id: 'IMP-MAIN-LAB',
    name: 'Main Entrance → Clinical Laboratory',
    fromNodeId: 'F1-N-ENTRANCE',
    toNodeId: 'F2-N-LAB',
  },
  {
    id: 'IMP-MAIN-CRD',
    name: 'Main Entrance → Cardiology Department',
    fromNodeId: 'F1-N-ENTRANCE',
    toNodeId: 'F3-N-CARDIO',
  },
];

function recomputeEdgeBlocked(edge: GraphEdge) {
  const hasManualOverride = edge.manualOverride?.isOverridden ?? false;
  if (hasManualOverride && edge.manualOverride) {
    edge.isBlocked = edge.manualOverride.isBlocked;
  } else {
    edge.isBlocked = edge.activeIssueIds.length > 0;
  }
}

function addAudit(
  action: AuditLogEntry['action'],
  actorName: string,
  actorRole: UserRole,
  targetId: string,
  summary: string,
) {
  devAuditLogs.unshift({
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 100)}`,
    action,
    actorName,
    actorRole,
    targetId,
    summary,
    createdAt: new Date().toISOString(),
  });
}

export const devOperationsStore = {
  getGraphSnapshot(): HospitalGraphSnapshot {
    return {
      graphVersion,
      updatedAt: new Date().toISOString(),
      nodes: devNodes,
      edges: devEdges.map((e) => ({ ...e })),
    };
  },

  getEdges(): GraphEdge[] {
    return devEdges.map((e) => ({ ...e }));
  },

  getQrCheckpoints(filters?: {
    floor?: number | 'ALL';
    status?: 'ALL' | 'ACTIVE' | 'INACTIVE';
    q?: string;
  }): QrCheckpoint[] {
    return devQrCheckpoints
      .filter((checkpoint) => {
        if (
          filters?.floor &&
          filters.floor !== 'ALL' &&
          checkpoint.floor !== filters.floor
        ) {
          return false;
        }
        if (filters?.status === 'ACTIVE' && !checkpoint.isActive) return false;
        if (filters?.status === 'INACTIVE' && checkpoint.isActive) return false;
        if (filters?.q?.trim()) {
          const q = filters.q.trim().toLowerCase();
          if (
            !checkpoint.checkpointId.toLowerCase().includes(q) &&
            !checkpoint.locationName.toLowerCase().includes(q) &&
            !checkpoint.nodeKey.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort(
        (a, b) =>
          a.floor - b.floor ||
          a.checkpointId.localeCompare(b.checkpointId),
      )
      .map((checkpoint) => ({ ...checkpoint }));
  },

  createQrCheckpoint(
    input: {
      checkpointId?: string;
      nodeKey: string;
      locationName?: string;
      isActive: boolean;
    },
    adminUser: AuthUser,
  ): QrCheckpoint {
    const node = devNodes.find((n) => n.id === input.nodeKey);
    if (!node) throw new Error('Navigation node not found.');

    const checkpointId = (
      input.checkpointId?.trim().toUpperCase() ||
      `WR-CP-F${node.floor}-${node.code.replace(/[^A-Za-z0-9]/g, '').toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 7)
        .toUpperCase()}`
    ).toUpperCase();

    if (devQrCheckpoints.some((c) => c.checkpointId === checkpointId)) {
      throw new Error(`Checkpoint ID ${checkpointId} is already assigned.`);
    }

    const now = new Date().toISOString();
    const checkpoint: QrCheckpoint = {
      id: `dev-qr-${Date.now()}`,
      checkpointId,
      hospitalId: 'DEMO-HOSPITAL-01',
      floor: node.floor,
      nodeKey: node.id,
      locationName: input.locationName?.trim() || node.name,
      isActive: input.isActive,
      label: input.locationName?.trim() || node.name,
      nodeName: node.name,
      nodeCode: node.code,
      nodeType: node.type,
      createdAt: now,
      updatedAt: now,
    };

    devQrCheckpoints.unshift(checkpoint);
    addAudit(
      'QR_CHECKPOINT_CREATED',
      adminUser.name,
      adminUser.role,
      checkpoint.checkpointId,
      `Created QR checkpoint ${checkpoint.checkpointId} for ${node.name} (Floor ${node.floor})`,
    );
    return { ...checkpoint };
  },

  updateQrCheckpoint(
    id: string,
    input: {
      nodeKey?: string;
      locationName?: string;
      isActive?: boolean;
    },
    adminUser: AuthUser,
  ): QrCheckpoint {
    const checkpoint = devQrCheckpoints.find(
      (c) => c.id === id || c.checkpointId === id.toUpperCase(),
    );
    if (!checkpoint) throw new Error('QR checkpoint not found.');

    if (input.nodeKey) {
      const node = devNodes.find((n) => n.id === input.nodeKey);
      if (!node) throw new Error('Navigation node not found.');
      checkpoint.nodeKey = node.id;
      checkpoint.floor = node.floor;
      checkpoint.nodeName = node.name;
      checkpoint.nodeCode = node.code;
      checkpoint.nodeType = node.type;
    }
    if (input.locationName) checkpoint.locationName = input.locationName;
    if (typeof input.isActive === 'boolean') {
      checkpoint.isActive = input.isActive;
    }
    checkpoint.updatedAt = new Date().toISOString();

    addAudit(
      'QR_CHECKPOINT_UPDATED',
      adminUser.name,
      adminUser.role,
      checkpoint.checkpointId,
      typeof input.isActive === 'boolean'
        ? `${input.isActive ? 'Activated' : 'Deactivated'} QR checkpoint ${checkpoint.checkpointId} at ${checkpoint.locationName}`
        : `Updated QR checkpoint ${checkpoint.checkpointId} (${checkpoint.locationName})`,
    );

    return { ...checkpoint };
  },

  resolveQrCheckpoint(code: string): GraphNode {
    const normalized = code.trim().toUpperCase();
    const checkpoint = devQrCheckpoints.find(
      (c) => c.checkpointId === normalized,
    );

    if (checkpoint && !checkpoint.isActive) {
      throw new Error(
        'This QR checkpoint has been deactivated. Please scan another WardRoute sign or ask at Reception.',
      );
    }

    const node = checkpoint
      ? devNodes.find((n) => n.id === checkpoint.nodeKey)
      : devNodes.find(
          (n) =>
            n.qrCodeId?.toUpperCase() === normalized ||
            n.code.toUpperCase() === normalized ||
            n.id.toUpperCase() === normalized,
        );

    if (!node) {
      throw new Error(`No hospital location matches QR code "${code}".`);
    }
    return node;
  },

  findDuplicateIssues(nodeId: string, edgeId?: string): FacilityIssue[] {
    return devIssues.filter(
      (i) =>
        i.status !== 'RESOLVED' &&
        i.status !== 'REJECTED' &&
        (i.nodeId === nodeId || (edgeId && i.affectedEdgeId === edgeId)),
    );
  },

  createIssue(input: {
    title: string;
    description: string;
    category: IssueCategory;
    severity: IssueSeverity;
    nodeId: string;
    affectedEdgeId?: string;
    blocksPathway: boolean;
    reporter: AuthUser;
    photoUrls: string[];
  }): { issue: FacilityIssue; potentialDuplicates: FacilityIssue[] } {
    const node = devNodes.find((n) => n.id === input.nodeId);
    if (!node) throw new Error('Invalid location node selected.');

    const potentialDuplicates = this.findDuplicateIssues(
      input.nodeId,
      input.affectedEdgeId,
    );

    const now = new Date().toISOString();
    const issue: FacilityIssue = {
      id: `ISS-${1000 + devIssues.length + 1}`,
      title: input.title,
      description: input.description,
      category: input.category,
      severity: input.severity,
      status: 'PENDING',
      floor: node.floor,
      nodeId: node.id,
      nodeName: node.name,
      affectedEdgeId: input.affectedEdgeId || undefined,
      blocksPathway: input.blocksPathway,
      reportedBy: {
        id: input.reporter.id,
        name: input.reporter.name,
        role: input.reporter.role,
      },
      reporterEvidence: input.photoUrls.map((url, idx) => ({
        id: `EVD-${Date.now()}-${idx}`,
        url,
        uploadedAt: now,
        uploadedByRole: input.reporter.role,
      })),
      resolutionEvidence: [],
      createdAt: now,
      updatedAt: now,
    };

    devIssues.unshift(issue);
    addAudit(
      'ISSUE_CREATED',
      input.reporter.name,
      input.reporter.role,
      issue.id,
      `Reported ${issue.severity} ${issue.category} at ${issue.nodeName}`,
    );

    return { issue, potentialDuplicates };
  },

  getMyIssues(userId: string): FacilityIssue[] {
    return devIssues.filter((i) => i.reportedBy.id === userId);
  },

  getIssueById(id: string): FacilityIssue | undefined {
    return devIssues.find((i) => i.id === id);
  },

  getAllIssues(filters?: {
    status?: IssueStatus | 'ALL';
    severity?: IssueSeverity | 'ALL';
    floor?: number | 'ALL';
    q?: string;
  }): FacilityIssue[] {
    return devIssues.filter((i) => {
      if (filters?.status && filters.status !== 'ALL' && i.status !== filters.status)
        return false;
      if (
        filters?.severity &&
        filters.severity !== 'ALL' &&
        i.severity !== filters.severity
      )
        return false;
      if (filters?.floor && filters.floor !== 'ALL' && i.floor !== filters.floor)
        return false;
      if (filters?.q?.trim()) {
        const q = filters.q.toLowerCase();
        if (
          !i.title.toLowerCase().includes(q) &&
          !i.nodeName.toLowerCase().includes(q) &&
          !i.id.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  },

  verifyIssue(
    id: string,
    blockedEdgeIds: string[],
    adminUser: AuthUser,
  ): FacilityIssue {
    const issue = devIssues.find((i) => i.id === id);
    if (!issue) throw new Error('Issue not found.');

    issue.status = 'VERIFIED';
    issue.blocksPathway = blockedEdgeIds.length > 0;
    if (blockedEdgeIds[0]) {
      issue.affectedEdgeId = blockedEdgeIds[0];
    }
    issue.updatedAt = new Date().toISOString();

    for (const edgeId of blockedEdgeIds) {
      const edge = devEdges.find((e) => e.id === edgeId);
      if (edge) {
        if (!edge.activeIssueIds.includes(issue.id)) {
          edge.activeIssueIds.push(issue.id);
        }
        recomputeEdgeBlocked(edge);
      }
    }

    if (blockedEdgeIds.length > 0) {
      graphVersion += 1;
      addAudit(
        'EDGE_BLOCKED',
        adminUser.name,
        adminUser.role,
        blockedEdgeIds.join(', '),
        `Verified ${issue.id}; blocked edge(s): ${blockedEdgeIds.join(', ')}`,
      );
    }

    addAudit(
      'ISSUE_VERIFIED',
      adminUser.name,
      adminUser.role,
      issue.id,
      `Verified issue ${issue.id} (${issue.title})`,
    );

    return { ...issue };
  },

  rejectIssue(id: string, reason: string, adminUser: AuthUser): FacilityIssue {
    const issue = devIssues.find((i) => i.id === id);
    if (!issue) throw new Error('Issue not found.');
    issue.status = 'REJECTED';
    issue.rejectionReason = reason;
    issue.updatedAt = new Date().toISOString();

    addAudit(
      'ISSUE_REJECTED',
      adminUser.name,
      adminUser.role,
      issue.id,
      `Rejected ${issue.id}: ${reason}`,
    );

    return { ...issue };
  },

  manualOverrideEdge(
    edgeId: string,
    isBlocked: boolean,
    reason: string,
    adminUser: AuthUser,
  ): GraphEdge {
    const edge = devEdges.find((e) => e.id === edgeId);
    if (!edge) throw new Error('Edge not found.');

    edge.manualOverride = {
      isOverridden: true,
      isBlocked,
      reason,
      updatedBy: adminUser.name,
      updatedAt: new Date().toISOString(),
    };
    recomputeEdgeBlocked(edge);
    graphVersion += 1;

    addAudit(
      'EDGE_MANUAL_OVERRIDE',
      adminUser.name,
      adminUser.role,
      edgeId,
      `Manual override on ${edgeId} -> ${isBlocked ? 'BLOCKED' : 'UNBLOCKED'} (${reason})`,
    );

    return { ...edge };
  },

  clearManualOverride(edgeId: string, adminUser: AuthUser): GraphEdge {
    const edge = devEdges.find((e) => e.id === edgeId);
    if (!edge) throw new Error('Edge not found.');
    edge.manualOverride = undefined;
    recomputeEdgeBlocked(edge);
    graphVersion += 1;

    addAudit(
      'EDGE_MANUAL_OVERRIDE',
      adminUser.name,
      adminUser.role,
      edgeId,
      `Cleared manual override on ${edgeId}`,
    );

    return { ...edge };
  },

  getImportantRoutesImpact(): {
    graphVersion: number;
    blockedEdges: GraphEdge[];
    importantRoutes: ImportantRoute[];
  } {
    const snapshot = this.getGraphSnapshot();
    const unblockedSnapshot: HospitalGraphSnapshot = {
      ...snapshot,
      edges: snapshot.edges.map((e) => ({ ...e, isBlocked: false })),
    };

    const blockedEdges = snapshot.edges.filter((e) => e.isBlocked);
    const blockedIds = new Set(blockedEdges.map((e) => e.id));

    const importantRoutes: ImportantRoute[] = IMPORTANT_ROUTE_DEFS.map((def) => {
      const baseline = computeDevFixtureRoute(
        def.fromNodeId,
        def.toNodeId,
        true,
        unblockedSnapshot,
      );
      const current = computeDevFixtureRoute(
        def.fromNodeId,
        def.toNodeId,
        true,
        snapshot,
      );

      const affectedEdgeIds = baseline.pathEdgeIds.filter((eid) =>
        blockedIds.has(eid),
      );

      if (current.status === 'NO_ROUTE') {
        return {
          ...def,
          status: 'BLOCKED_NO_ROUTE',
          affectedEdgeIds,
        };
      }

      if (affectedEdgeIds.length > 0) {
        return {
          ...def,
          status: 'REROUTED',
          affectedEdgeIds,
          alternativeRoute: current,
        };
      }

      return {
        ...def,
        status: 'CLEAR',
        affectedEdgeIds: [],
        alternativeRoute: current,
      };
    });

    return {
      graphVersion,
      blockedEdges,
      importantRoutes,
    };
  },

  updateTaskAsAdmin(
    taskId: string,
    status: 'IN_PROGRESS' | 'RESOLVED',
    notes: string,
    photoUrls: string[],
    adminUser: AuthUser,
  ): { task: FacilityIssue; edgeRestored: boolean; graphVersion: number } {
    const issue = devIssues.find((i) => i.id === taskId);
    if (!issue) throw new Error('Task not found.');

    const now = new Date().toISOString();
    issue.status = status;
    if (notes) issue.resolutionNotes = notes;
    if (photoUrls.length > 0) {
      issue.resolutionEvidence.push(
        ...photoUrls.map((url, idx) => ({
          id: `RES-${Date.now()}-${idx}`,
          url,
          uploadedAt: now,
          uploadedByRole: adminUser.role,
        })),
      );
    }
    issue.updatedAt = now;

    let edgeRestored = false;

    if (status === 'RESOLVED') {
      issue.resolvedAt = now;
      if (issue.affectedEdgeId) {
        const edge = devEdges.find((e) => e.id === issue.affectedEdgeId);
        if (edge) {
          edge.activeIssueIds = edge.activeIssueIds.filter(
            (id) => id !== issue.id,
          );
          const wasBlocked = edge.isBlocked;
          recomputeEdgeBlocked(edge);
          // Restores ONLY when no other active verified issue blocks it and no manual block remains
          if (wasBlocked && !edge.isBlocked) {
            edgeRestored = true;
            graphVersion += 1;
            addAudit(
              'EDGE_RESTORED',
              adminUser.name,
              adminUser.role,
              edge.id,
              `Restored pathway ${edge.id} after resolving ${issue.id}`,
            );
          }
        }
      }
    }

    addAudit(
      'TASK_STATUS_UPDATED',
      adminUser.name,
      adminUser.role,
      issue.id,
      `Updated ${issue.id} status to ${status}`,
    );

    return { task: { ...issue }, edgeRestored, graphVersion };
  },

  getUsers(): AuthUser[] {
    return [...devUsers];
  },

  createUser(input: {
    name: string;
    email: string;
    role: UserRole;
    department?: string;
  }): AuthUser {
    const newUser: AuthUser = {
      id: `usr-${Date.now()}`,
      name: input.name,
      email: input.email,
      role: input.role,
      department: input.department,
      isActive: true,
    };
    devUsers.push(newUser);
    return newUser;
  },

  toggleUserActive(userId: string, adminUser: AuthUser): AuthUser {
    const user = devUsers.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    user.isActive = !user.isActive;
    addAudit(
      'USER_UPDATED',
      adminUser.name,
      adminUser.role,
      user.id,
      `${user.isActive ? 'Activated' : 'Deactivated'} user ${user.name}`,
    );
    return { ...user };
  },

  getAuditLogs(): AuditLogEntry[] {
    return [...devAuditLogs];
  },
};
