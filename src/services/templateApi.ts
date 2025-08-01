import { apiClient } from "../lib/apiClient";
import type {
  TemplateListResponse,
  TemplateResponse,
  TemplateCategory,
  TemplateListParams,
  CreateWorkflowFromTemplateParams,
} from "@/types/templateTypes";
import type { WorkflowResponse } from "@/types/workflowTypes";

class TemplateApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "TemplateApiError";
    this.status = status;
    this.details = details;
  }
}

class TemplateApiService {
  private buildQueryString<T extends Record<string, unknown>>(
    params: T = {} as T
  ): string {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    return queryString ? `?${queryString}` : "";
  }

  private handleError(error: unknown): never {
    if (error instanceof TemplateApiError) {
      throw error;
    }
    throw new TemplateApiError(
      0,
      `Network error: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }

  async listTemplates(
    params: TemplateListParams = {}
  ): Promise<TemplateListResponse> {
    const queryString = this.buildQueryString(
      params as Record<string, unknown>
    );
    try {
      return await apiClient.get<TemplateListResponse>(
        `/api/templates/${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getTemplate(
    templateId: string,
    params?: Record<string, unknown>
  ): Promise<TemplateResponse> {
    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.get<TemplateResponse>(
        `/api/templates/${templateId}${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getTemplateCategories(
    params?: Record<string, unknown>
  ): Promise<TemplateCategory[]> {
    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.get<TemplateCategory[]>(
        `/api/templates/categories${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async createWorkflowFromTemplate(
    templateId: string,
    params: CreateWorkflowFromTemplateParams
  ): Promise<WorkflowResponse> {
    // Only include name, description, tenant_id, session_id as query params
    const { name, description, tenant_id, session_id } = params;
    const queryParams: Record<string, unknown> = {};
    if (name) queryParams.name = name;
    if (description) queryParams.description = description;
    if (tenant_id) queryParams.tenant_id = tenant_id;
    if (session_id) queryParams.session_id = session_id;
    const queryString = this.buildQueryString(queryParams);
    try {
      return await apiClient.post<WorkflowResponse>(
        `/api/templates/${templateId}/instantiate${queryString}`,
        params.parameters || {}
      );
    } catch (error) {
      this.handleError(error);
    }
  }
}

export const templateApiService = new TemplateApiService();
