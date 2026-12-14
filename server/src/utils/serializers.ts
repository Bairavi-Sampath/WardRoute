import type { IAuditLog } from '../models/AuditLog.js';
import type { IHospitalLocation } from '../models/HospitalLocation.js';
import type { IIssue } from '../models/Issue.js';
import type { INavigationEdge } from '../models/NavigationEdge.js';
import type { INavigationNode } from '../models/NavigationNode.js';
import type { UserRole } from './jwt.js';

export function serializeNode(
  node: INavigationNode,
  loc?: IHospitalLocation | null,
) {
  return {
    id: node.nodeKey,
    floor: node.floor,
    name: node.name,
    code: node.code,
    type: node.type,
    department: loc?.department,
    description: loc?.description,
    hours: loc?.hours,
    x: node.x,
    y: node.y,
    qrCodeId: node.qrCodeId,
    isAccessible: node.isAccessible,
  };
}

export function serializeEdge(edge: INavigationEdge) {
  return {
    id: edge.edgeKey,
    fromNodeId: edge.fromNodeKey,
    toNodeId: edge.toNodeKey,
    floor: edge.floor,
    toFloor: edge.toFloor,
    distanceMeters: edge.distanceMeters,
    isStepFree: edge.isStepFree,
    isTransition: edge.isTransition,
    isBlocked: edge.isBlocked,
    activeIssueIds: edge.activeIssueIds.map((id) => String(id)),
    manualOverride: edge.manualOverride?.isOverridden
      ? {
          isOverridden: true,
          isBlocked: edge.manualOverride.isBlocked,
          reason: edge.manualOverride.reason,
          updatedBy: String(edge.manualOverride.updatedBy),
          updatedAt: edge.manualOverride.updatedAt.toISOString(),
        }
      : undefined,
  };
}

export function serializeIssue(
  issue: IIssue,
  populated?: {
    reporter?: { _id: unknown; name: string; role: UserRole };
    assignee?: { _id: unknown; name: string } | null;
  },
) {
  const rep =
    populated?.reporter ||
    (issue.reportedBy as unknown as {
      _id?: unknown;
      name?: string;
      role?: UserRole;
    });
  const asg =
    populated?.assignee !== undefined
      ? populated.assignee
      : (issue.assignedTo as unknown as {
          _id?: unknown;
          name?: string;
        } | null);

  return {
    id: String(issue._id),
    title: issue.title,
    description: issue.description,
    category: issue.category,
    severity: issue.severity,
    status: issue.status,
    floor: issue.floor,
    nodeId: issue.nodeKey,
    nodeName: issue.nodeName,
    affectedEdgeId: issue.affectedEdgeKey,
    blocksPathway: issue.blocksPathway,
    reportedBy: {
      id: String(rep?._id ?? issue.reportedBy),
      name: rep?.name ?? 'Unknown',
      role: rep?.role ?? 'STAFF',
    },
    assignedTo:
      asg && asg._id
        ? {
            id: String(asg._id),
            name: asg.name ?? 'Maintenance',
          }
        : undefined,
    reporterEvidence: issue.reporterEvidenceUrls.map((url, idx) => ({
      id: `${issue._id}-rep-${idx}`,
      url,
      uploadedAt: (issue as unknown as { createdAt: Date }).createdAt?.toISOString() ?? new Date().toISOString(),
      uploadedByRole: rep?.role ?? 'STAFF',
    })),
    resolutionEvidence: issue.resolutionEvidenceUrls.map((url, idx) => ({
      id: `${issue._id}-res-${idx}`,
      url,
      uploadedAt: (issue as unknown as { updatedAt: Date }).updatedAt?.toISOString() ?? new Date().toISOString(),
      // Resolution evidence is now recorded through Admin-managed workflows.
      uploadedByRole: 'ADMIN' as const,
    })),
    resolutionNotes: issue.resolutionNotes,
    rejectionReason: issue.rejectionReason,
    createdAt: (issue as unknown as { createdAt: Date }).createdAt.toISOString(),
    updatedAt: (issue as unknown as { updatedAt: Date }).updatedAt.toISOString(),
    resolvedAt: issue.resolvedAt?.toISOString(),
  };
}

export function serializeAuditLog(log: IAuditLog) {
  return {
    id: String(log._id),
    action: log.action,
    actorName: log.actorName,
    actorRole: log.actorRole,
    targetId: log.targetId,
    summary: log.summary,
    createdAt: (log as unknown as { createdAt: Date }).createdAt.toISOString(),
  };
}
