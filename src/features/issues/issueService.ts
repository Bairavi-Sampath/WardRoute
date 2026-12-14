import { apiClient } from '@/lib/api-client';
import { devOperationsStore } from '@/lib/devOperationsStore';
import type { AuthUser } from '@/types/auth';
import type {
  FacilityIssue,
  IssueCategory,
  IssueSeverity,
  PaginatedResponse,
} from '@/types/issue';

import { USE_DEV_FIXTURES } from '@/lib/env';

export interface SubmitIssueInput {
  title: string;
  description: string;
  category: IssueCategory;
  severity: IssueSeverity;
  nodeId: string;
  affectedEdgeId?: string;
  blocksPathway: boolean;
  photos: File[];
}

export const issueService = {
  async checkDuplicates(
    nodeId: string,
    edgeId?: string,
  ): Promise<FacilityIssue[]> {
    if (USE_DEV_FIXTURES) {
      return devOperationsStore.findDuplicateIssues(nodeId, edgeId);
    }
    const { data } = await apiClient.get<{ duplicates: FacilityIssue[] }>(
      '/issues/duplicates',
      { params: { nodeId, edgeId } },
    );
    return data.duplicates;
  },

  async submitIssue(
    input: SubmitIssueInput,
    currentUser: AuthUser,
  ): Promise<{ issue: FacilityIssue; potentialDuplicates: FacilityIssue[] }> {
    if (USE_DEV_FIXTURES) {
      const photoUrls = input.photos.map((f) => URL.createObjectURL(f));
      return devOperationsStore.createIssue({
        title: input.title,
        description: input.description,
        category: input.category,
        severity: input.severity,
        nodeId: input.nodeId,
        affectedEdgeId: input.affectedEdgeId,
        blocksPathway: input.blocksPathway,
        reporter: currentUser,
        photoUrls,
      });
    }

    const formData = new FormData();
    formData.append('title', input.title);
    formData.append('description', input.description);
    formData.append('category', input.category);
    formData.append('severity', input.severity);
    formData.append('nodeId', input.nodeId);
    if (input.affectedEdgeId) {
      formData.append('affectedEdgeId', input.affectedEdgeId);
    }
    formData.append('blocksPathway', String(input.blocksPathway));
    input.photos.forEach((file) => formData.append('photos', file));

    const { data } = await apiClient.post<{
      issue: FacilityIssue;
      potentialDuplicates: FacilityIssue[];
    }>('/issues', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async getMyIssues(
    currentUser: AuthUser,
    page = 1,
    pageSize = 10,
  ): Promise<PaginatedResponse<FacilityIssue>> {
    if (USE_DEV_FIXTURES) {
      const all = devOperationsStore.getMyIssues(currentUser.id);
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
      '/issues/mine',
      { params: { page, pageSize } },
    );
    return data;
  },

  async getIssueById(id: string): Promise<FacilityIssue> {
    if (USE_DEV_FIXTURES) {
      const found = devOperationsStore.getIssueById(id);
      if (!found) throw new Error('Issue report not found.');
      return found;
    }

    const { data } = await apiClient.get<{ issue: FacilityIssue }>(
      `/issues/${id}`,
    );
    return data.issue;
  },
};
