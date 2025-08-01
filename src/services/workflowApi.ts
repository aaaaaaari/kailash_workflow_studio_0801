import { apiClient } from "../lib/apiClient";
import { authStore } from "../store/authStore";
import type {
  WorkflowCreateRequest,
  WorkflowUpdateRequest,
  WorkflowResponse,
  WorkflowListResponse,
  WorkflowValidationResponse,
  ExportResponse,
} from "@/types/workflowTypes";

class WorkflowApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "WorkflowApiError";
    this.status = status;
    this.details = details;
  }
}

class WorkflowApiService {
  private buildQueryString(params: Record<string, unknown> = {}): string {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    return queryString ? `?${queryString}` : "";
  }

  private getAuthHeaders(): Record<string, string> {
    const sessionId = authStore.getSessionId();

    if (sessionId) {
      return {
        "X-Session-ID": sessionId,
        Authorization: `Session ${sessionId}`,
      };
    }

    return {};
  }

  async listWorkflows(
    params: Record<string, unknown> = {}
  ): Promise<WorkflowListResponse> {
    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.get<WorkflowListResponse>(
        `/api/workflows${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async createWorkflow(
    data: WorkflowCreateRequest,
    params?: Record<string, unknown>
  ): Promise<WorkflowResponse> {
    // Ensure tags are strings (backend workaround)
    const processedData = {
      ...data,
      tags: data.tags ? data.tags.map((tag) => String(tag)) : data.tags,
    };

    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.post<WorkflowResponse>(
        `/api/workflows${queryString}`,
        processedData
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async getWorkflow(
    workflowId: string,
    params?: Record<string, unknown>
  ): Promise<WorkflowResponse> {
    console.log(
      "API: Getting workflow with ID:",
      workflowId,
      "params:",
      params
    );
    const queryString = this.buildQueryString(params);
    try {
      const response = await apiClient.get<WorkflowResponse>(
        `/api/workflows/${workflowId}${queryString}`
      );
      console.log("API: Workflow response:", response);
      return response;
    } catch (error) {
      this.handleError(error);
    }
  }

  async updateWorkflow(
    workflowId: string,
    data: WorkflowUpdateRequest,
    params?: Record<string, unknown>
  ): Promise<WorkflowResponse> {
    // Ensure tags are strings (backend workaround)
    const processedData = {
      ...data,
      tags: data.tags ? data.tags.map((tag) => String(tag)) : data.tags,
    };

    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.put<WorkflowResponse>(
        `/api/workflows/${workflowId}${queryString}`,
        processedData
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async deleteWorkflow(
    workflowId: string,
    params?: Record<string, unknown>
  ): Promise<void> {
    const queryString = this.buildQueryString(params);
    try {
      await apiClient.delete<void>(
        `/api/workflows/${workflowId}${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async exportWorkflow(
    workflowId: string,
    format: "python" | "yaml" = "python",
    params?: Record<string, unknown>
  ): Promise<ExportResponse> {
    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.post<ExportResponse>(
        `/api/workflows/${workflowId}/export${queryString}`,
        { format }
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async downloadExportWorkflow(
    workflowId: string,
    format: "python" | "yaml" = "python",
    params?: Record<string, unknown>
  ): Promise<Blob> {
    const queryString = this.buildQueryString({ ...params, format });
    try {
      const response = await fetch(
        `/api/workflows/${workflowId}/export/download${queryString}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...this.getAuthHeaders(),
          },
          body: JSON.stringify({ format }),
        }
      );

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        let details: unknown = null;
        try {
          const errorData = await response.json();
          if (errorData.detail) {
            errorMessage = errorData.detail;
            details = errorData;
          }
        } catch {
          // Could not parse error response
        }
        throw new WorkflowApiError(response.status, errorMessage, details);
      }

      return await response.blob();
    } catch (error) {
      this.handleError(error);
    }
  }

  async validateWorkflow(
    workflowId: string,
    params?: Record<string, unknown>
  ): Promise<WorkflowValidationResponse> {
    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.post<WorkflowValidationResponse>(
        `/api/workflows/${workflowId}/validate${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async createFromTemplate(
    templateId: string,
    name: string,
    params?: Record<string, unknown>
  ): Promise<WorkflowResponse> {
    const queryString = this.buildQueryString({ name, ...params });
    try {
      return await apiClient.post<WorkflowResponse>(
        `/api/workflows/from-template/${templateId}${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  async cloneWorkflow(
    workflowId: string,
    name: string,
    params?: Record<string, unknown>
  ): Promise<WorkflowResponse> {
    const queryString = this.buildQueryString({ new_name: name, ...params });
    try {
      return await apiClient.post<WorkflowResponse>(
        `/api/workflows/${workflowId}/clone${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  private handleError(error: unknown): never {
    if (error instanceof WorkflowApiError) {
      throw error;
    }

    if (error instanceof Error) {
      // Try to extract status from error message if it's an HTTP error
      const httpMatch = error.message.match(/HTTP (\d+):/);
      const status = httpMatch ? parseInt(httpMatch[1]) : 0;

      throw new WorkflowApiError(
        status,
        `Workflow API error: ${error.message}`,
        error
      );
    }

    throw new WorkflowApiError(0, `Workflow API error: Unknown error`, error);
  }
}

export const workflowApiService = new WorkflowApiService();
export { WorkflowApiError };
