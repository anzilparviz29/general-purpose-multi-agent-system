import { apiClient } from './client';

export interface KnowledgeBase {
  id: string;
  title: string;
  content: string;
  documentType: 'SOP' | 'DESK_PROCEDURE' | 'TROUBLESHOOTING' | 'SAFETY' | 'TECHNICAL_SPEC' | 'TRAINING' | 'POLICY' | 'OTHER';
  category?: string;
  tags?: string;
  author?: string;
  version: string;
  status: 'DRAFT' | 'REVIEW' | 'APPROVED' | 'ARCHIVED';
  filePath?: string;
  fileUrl?: string;
  fileSize?: number;
  mimeType?: string;
  isIndexed: boolean;
  lastIndexedAt?: string;
  isPublic: boolean;
  allowedRoles?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateKnowledgeBaseDto {
  title: string;
  content: string;
  documentType?: KnowledgeBase['documentType'];
  category?: string;
  tags?: string;
  author?: string;
  version?: string;
  status?: KnowledgeBase['status'];
  filePath?: string;
  fileUrl?: string;
  fileSize?: number;
  mimeType?: string;
  isPublic?: boolean;
  allowedRoles?: string;
}

export const knowledgeBaseService = {
  async getAll(filters?: {
    documentType?: string;
    category?: string;
    status?: string;
    search?: string;
  }): Promise<{ success: boolean; data: KnowledgeBase[]; count: number }> {
    const params = new URLSearchParams();
    if (filters?.documentType) params.append('documentType', filters.documentType);
    if (filters?.category) params.append('category', filters.category);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.search) params.append('search', filters.search);

    const response = await apiClient.get<{ success: boolean; data: KnowledgeBase[]; count: number }>(
      `/knowledge-base?${params.toString()}`
    );
    return response.data;
  },

  async getById(id: string): Promise<{ success: boolean; data: KnowledgeBase }> {
    const response = await apiClient.get<{ success: boolean; data: KnowledgeBase }>(
      `/knowledge-base/${id}`
    );
    return response.data;
  },

  async create(data: CreateKnowledgeBaseDto): Promise<{ success: boolean; data: KnowledgeBase }> {
    const response = await apiClient.post<{ success: boolean; data: KnowledgeBase }>(
      '/knowledge-base',
      data
    );
    return response.data;
  },

  async update(
    id: string,
    data: Partial<CreateKnowledgeBaseDto>
  ): Promise<{ success: boolean; data: KnowledgeBase }> {
    const response = await apiClient.patch<{ success: boolean; data: KnowledgeBase }>(
      `/knowledge-base/${id}`,
      data
    );
    return response.data;
  },

  async delete(id: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.delete<{ success: boolean; message: string }>(
      `/knowledge-base/${id}`
    );
    return response.data;
  },

  async search(query: string): Promise<{ success: boolean; data: KnowledgeBase[]; count: number }> {
    const response = await apiClient.get<{ success: boolean; data: KnowledgeBase[]; count: number }>(
      `/knowledge-base/search?q=${encodeURIComponent(query)}`
    );
    return response.data;
  },

  async getCategories(): Promise<{ success: boolean; data: string[] }> {
    const response = await apiClient.get<{ success: boolean; data: string[] }>(
      '/knowledge-base/categories'
    );
    return response.data;
  },

  async markAsIndexed(id: string): Promise<{ success: boolean; data: KnowledgeBase }> {
    const response = await apiClient.post<{ success: boolean; data: KnowledgeBase }>(
      `/knowledge-base/${id}/index`
    );
    return response.data;
  },
};
