import type { UserRole } from './auth';
import type { FloorNumber } from './graph';

export type IssueStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED';

export type IssueSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type IssueCategory =
  | 'BLOCKED_CORRIDOR'
  | 'ELEVATOR_OUTAGE'
  | 'SPILL_HAZARD'
  | 'STRUCTURAL_DAMAGE'
  | 'LIGHTING_SIGNAGE'
  | 'OTHER';

export interface IssueEvidence {
  id: string;
  url: string;
  uploadedAt: string;
  uploadedByRole: UserRole;
  caption?: string;
}

export interface FacilityIssue {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  severity: IssueSeverity;
  status: IssueStatus;
  floor: FloorNumber;
  nodeId: string;
  nodeName: string;
  affectedEdgeId?: string;
  blocksPathway: boolean;
  reportedBy: {
    id: string;
    name: string;
    role: UserRole;
  };
  assignedTo?: {
    id: string;
    name: string;
  };
  reporterEvidence: IssueEvidence[];
  resolutionEvidence: IssueEvidence[];
  resolutionNotes?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AuditLogEntry {
  id: string;
  action:
    | 'ISSUE_CREATED'
    | 'ISSUE_VERIFIED'
    | 'ISSUE_REJECTED'
    | 'TASK_CREATED'
    | 'TASK_ASSIGNED'
    | 'TASK_STATUS_UPDATED'
    | 'COMPLETION_REPORT_RECORDED'
    | 'COMPLETION_APPROVED'
    | 'COMPLETION_REJECTED'
    | 'TASK_REOPENED'
    | 'EDGE_BLOCKED'
    | 'EDGE_RESTORED'
    | 'EDGE_MANUAL_OVERRIDE'
    | 'USER_UPDATED'
    | 'QR_CHECKPOINT_CREATED'
    | 'QR_CHECKPOINT_UPDATED'
    | 'AUTH_LOGIN'
    | 'AUTH_LOGOUT';
  actorName: string;
  actorRole: UserRole;
  targetId: string;
  summary: string;
  createdAt: string;
}
