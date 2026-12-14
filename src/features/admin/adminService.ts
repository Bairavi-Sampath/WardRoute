import { apiClient } from '@/lib/api-client';
import { devOperationsStore } from '@/lib/devOperationsStore';
import type { AuthUser, UserRole } from '@/types/auth';
import type { GraphEdge, ImportantRoute } from '@/types/graph';
import type {
  AuditLogEntry,
  FacilityIssue,
  IssueSeverity,
  IssueStatus,
  PaginatedResponse,
} from '@/types/issue';

import { USE_DEV_FIXTURES } from '@/lib/env';

export interface AdminAnalyticsSummary {
  totalIssues: number;
  openIssues: number;
  blockedEdgesCount: number;
  resolvedIssues: number;
  byFloor: Array<{ floor: string; count: number }>;
  byCategory: Array<{ category: string; count: number }>;
}

export const adminService = {
  async getIssues(params: {
    page?: number;
    pageSize?: number;
    status?: IssueStatus | 'ALL';
    severity?: IssueSeverity | 'ALL';
    floor?: number | 'ALL';
    q?: string;
  }): Promise<PaginatedResponse<FacilityIssue>> {
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 10;

    if (USE_DEV_FIXTURES) {
      const all = devOperationsStore.getAllIssues(params);
      const start = (page - 1) * pageSize;
      return {
        items: all.slice(start, start + pageSize),
        total: all.length,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(all.length / pageSize)),
      };
    }

    const { data } = await apiClient.get<PaginatedResponse<FacilityIssue>>(
      '/admin/issues',
      { params },
    );
    return data;
  },

  async verifyIssue(
    id: string,
    blockedEdgeIds: string[],
    adminUser: AuthUser,
  ): Promise<FacilityIssue> {
    if (USE_DEV_FIXTURES) {
      return devOperationsStore.verifyIssue(id, blockedEdgeIds, adminUser);
    }
    const { data } = await apiClient.post<{ issue: FacilityIssue }>(
      `/admin/issues/${id}/verify`,
      { blockedEdgeIds },
    );
    return data.issue;
  },

  async rejectIssue(
    id: string,
    reason: string,
    adminUser: AuthUser,
  ): Promise<FacilityIssue> {
    if (USE_DEV_FIXTURES) {
      return devOperationsStore.rejectIssue(id, reason, adminUser);
    }
    const { data } = await apiClient.post<{ issue: FacilityIssue }>(
      `/admin/issues/${id}/reject`,
      { reason },
    );
    return data.issue;
  },

  async getNavigationImpact(): Promise<{
    graphVersion: number;
    blockedEdges: GraphEdge[];
    importantRoutes: ImportantRoute[];
    allEdges: GraphEdge[];
  }> {
    if (USE_DEV_FIXTURES) {
      const impact = devOperationsStore.getImportantRoutesImpact();
      return {
        ...impact,
        allEdges: devOperationsStore.getEdges(),
      };
    }
    const { data } = await apiClient.get<{
      graphVersion: number;
      blockedEdges: GraphEdge[];
      importantRoutes: ImportantRoute[];
      allEdges: GraphEdge[];
    }>('/admin/navigation/impact');
    return data;
  },

  async overrideEdge(
    edgeId: string,
    isBlocked: boolean,
    reason: string,
    adminUser: AuthUser,
  ): Promise<GraphEdge> {
    if (USE_DEV_FIXTURES) {
      return devOperationsStore.manualOverrideEdge(
        edgeId,
        isBlocked,
        reason,
        adminUser,
      );
    }
    const { data } = await apiClient.patch<{ edge: GraphEdge }>(
      `/admin/navigation/edges/${edgeId}/override`,
      { isBlocked, reason },
    );
    return data.edge;
  },

  async clearEdgeOverride(
    edgeId: string,
    adminUser: AuthUser,
  ): Promise<GraphEdge> {
    if (USE_DEV_FIXTURES) {
      return devOperationsStore.clearManualOverride(edgeId, adminUser);
    }
    const { data } = await apiClient.delete<{ edge: GraphEdge }>(
      `/admin/navigation/edges/${edgeId}/override`,
    );
    return data.edge;
  },

  async getUsers(page = 1, pageSize = 10): Promise<PaginatedResponse<AuthUser>> {
    if (USE_DEV_FIXTURES) {
      const all = devOperationsStore.getUsers();
      const start = (page - 1) * pageSize;
      return {
        items: all.slice(start, start + pageSize),
        total: all.length,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(all.length / pageSize)),
      };
    }
    const { data } = await apiClient.get<PaginatedResponse<AuthUser>>(
      '/admin/users',
      { params: { page, pageSize } },
    );
    return data;
  },

  async createUser(input: {
    name: string;
    email: string;
    role: UserRole;
    department?: string;
  }): Promise<AuthUser> {
    if (USE_DEV_FIXTURES) {
      return devOperationsStore.createUser(input);
    }
    const { data } = await apiClient.post<{ user: AuthUser }>(
      '/admin/users',
      input,
    );
    return data.user;
  },

  async toggleUserActive(
    userId: string,
    adminUser: AuthUser,
  ): Promise<AuthUser> {
    if (USE_DEV_FIXTURES) {
      return devOperationsStore.toggleUserActive(userId, adminUser);
    }
    const { data } = await apiClient.patch<{ user: AuthUser }>(
      `/admin/users/${userId}/toggle-active`,
    );
    return data.user;
  },

  async getAuditLogs(
    page = 1,
    pageSize = 15,
  ): Promise<PaginatedResponse<AuditLogEntry>> {
    if (USE_DEV_FIXTURES) {
      const all = devOperationsStore.getAuditLogs();
      const start = (page - 1) * pageSize;
      return {
        items: all.slice(start, start + pageSize),
        total: all.length,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(all.length / pageSize)),
      };
    }
    const { data } = await apiClient.get<PaginatedResponse<AuditLogEntry>>(
      '/admin/audit-logs',
      { params: { page, pageSize } },
    );
    return data;
  },

  async getAnalytics(): Promise<AdminAnalyticsSummary> {
    if (USE_DEV_FIXTURES) {
      const issues = devOperationsStore.getAllIssues();
      const edges = devOperationsStore.getEdges();
      const byFloorMap = new Map<string, number>([
        ['Floor 1', 0],
        ['Floor 2', 0],
        ['Floor 3', 0],
      ]);
      const byCatMap = new Map<string, number>();

      for (const i of issues) {
        const fKey = `Floor ${i.floor}`;
        byFloorMap.set(fKey, (byFloorMap.get(fKey) ?? 0) + 1);
        byCatMap.set(i.category, (byCatMap.get(i.category) ?? 0) + 1);
      }

      return {
        totalIssues: issues.length,
        openIssues: issues.filter(
          (i) => i.status !== 'RESOLVED' && i.status !== 'REJECTED',
        ).length,
        blockedEdgesCount: edges.filter((e) => e.isBlocked).length,
        resolvedIssues: issues.filter((i) => i.status === 'RESOLVED').length,
        byFloor: Array.from(byFloorMap.entries()).map(([floor, count]) => ({
          floor,
          count,
        })),
        byCategory: Array.from(byCatMap.entries()).map(([category, count]) => ({
          category,
          count,
        })),
      };
    }

    const { data } = await apiClient.get<AdminAnalyticsSummary>(
      '/admin/analytics',
    );
    return data;
  },
};

export type MaintenanceTaskStatus =
  | 'PENDING'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETION_REPORTED'
  | 'RESOLVED'
  | 'REJECTED'
  | 'REOPENED';

export type MaintenancePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface MaintenanceTaskRecord {
  id: string;
  issueId?: string;
  title: string;
  workDescription: string;
  assigneeName: string;
  location: string;
  floor: 1 | 2 | 3;
  affectedFacility?: string;
  priority: MaintenancePriority;
  deadline?: string;
  instructions?: string;
  status: MaintenanceTaskStatus;
  notes?: string;
  completionReport?: {
    description: string;
    workPerformed: string;
    completedAt: string;
    remarks?: string;
    facilityReady: boolean;
  };
  rejectionReason?: string;
  startedAt?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface AdminDashboardSummary {
  totalIssues: number;
  pendingVerification: number;
  verifiedIssues: number;
  assignedTasks: number;
  inProgressTasks: number;
  awaitingApprovalTasks: number;
  resolvedTasks: number;
  qrCheckpointsTotal?: number;
  qrCheckpointsActive?: number;
}

export const adminMaintenanceApi = {
  async getDashboardSummary(): Promise<AdminDashboardSummary> {
    const { data } = await apiClient.get<AdminDashboardSummary>(
      '/admin/dashboard-summary',
    );
    return data;
  },

  async getTasks(status = 'ALL'): Promise<MaintenanceTaskRecord[]> {
    const { data } = await apiClient.get<{ items: MaintenanceTaskRecord[] }>(
      '/admin/maintenance-tasks',
      { params: { status } },
    );
    return data.items;
  },

  async getTask(id: string): Promise<MaintenanceTaskRecord> {
    const { data } = await apiClient.get<{ task: MaintenanceTaskRecord }>(
      `/admin/maintenance-tasks/${id}`,
    );
    return data.task;
  },

  async getTaskHistory(id: string): Promise<AuditLogEntry[]> {
    const { data } = await apiClient.get<{ items: AuditLogEntry[] }>(
      `/admin/maintenance-tasks/${id}/history`,
    );
    return data.items;
  },

  async changeAssignment(
    id: string,
    assigneeName: string,
  ): Promise<MaintenanceTaskRecord> {
    const { data } = await apiClient.patch<{ task: MaintenanceTaskRecord }>(
      `/admin/maintenance-tasks/${id}/assign`,
      { assigneeName },
    );
    return data.task;
  },

  async createTask(input: {
    issueId?: string;
    title: string;
    workDescription: string;
    assigneeName: string;
    location: string;
    floor: 1 | 2 | 3;
    affectedFacility?: string;
    priority: MaintenancePriority;
    deadline?: string;
    instructions?: string;
  }): Promise<MaintenanceTaskRecord> {
    const { data } = await apiClient.post<{ task: MaintenanceTaskRecord }>(
      '/admin/maintenance-tasks',
      input,
    );
    return data.task;
  },

  async updateTaskStatus(
    id: string,
    status: 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'REOPENED' | 'REJECTED',
    notes?: string,
  ): Promise<{
    task: MaintenanceTaskRecord;
    edgeBlocked: boolean;
    graphVersion: number;
  }> {
    const { data } = await apiClient.patch<{
      task: MaintenanceTaskRecord;
      edgeBlocked: boolean;
      graphVersion: number;
    }>(`/admin/maintenance-tasks/${id}/status`, { status, notes });
    return data;
  },

  async recordCompletionReport(
    id: string,
    report: {
      description: string;
      workPerformed: string;
      completedAt?: string;
      remarks?: string;
      facilityReady: boolean;
    },
  ): Promise<MaintenanceTaskRecord> {
    const { data } = await apiClient.post<{ task: MaintenanceTaskRecord }>(
      `/admin/maintenance-tasks/${id}/completion-report`,
      report,
    );
    return data.task;
  },

  async approveCompletion(id: string): Promise<{
    task: MaintenanceTaskRecord;
    edgeRestored: boolean;
    graphVersion: number;
  }> {
    const { data } = await apiClient.post<{
      task: MaintenanceTaskRecord;
      edgeRestored: boolean;
      graphVersion: number;
    }>(`/admin/maintenance-tasks/${id}/approve`);
    return data;
  },

  async rejectCompletion(
    id: string,
    reason: string,
  ): Promise<MaintenanceTaskRecord> {
    const { data } = await apiClient.post<{ task: MaintenanceTaskRecord }>(
      `/admin/maintenance-tasks/${id}/reject-completion`,
      { reason },
    );
    return data.task;
  },
};
