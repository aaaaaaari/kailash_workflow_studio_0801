// Kailash Execution API service
import { apiClient } from "../lib/apiClient";
import type {
  ExecutionStatsResponse,
  ExecutionListResponse,
  ExecutionResponse,
  ExecutionListParams,
  ExecutionStatsParams,
  ExecutionStartRequest,
  ExecutionProgressResponse,
} from "../types/executionTypes";

class ExecutionApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ExecutionApiError";
    this.status = status;
    this.details = details;
  }
}

class ExecutionApiService {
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

  private handleError(error: unknown): never {
    if (error instanceof ExecutionApiError) {
      throw error;
    }

    if (error instanceof Error) {
      const errorMessage = error.message;
      const httpMatch = errorMessage.match(/HTTP (\d+):/);
      const status = httpMatch ? parseInt(httpMatch[1]) : 0;

      throw new ExecutionApiError(
        status,
        `Execution API error: ${errorMessage}`,
        error
      );
    }

    throw new ExecutionApiError(
      0,
      "Execution API error: Unknown error occurred",
      error
    );
  }

  /**
   * Get execution statistics
   */
  async getExecutionStats(
    params: ExecutionStatsParams = {}
  ): Promise<ExecutionStatsResponse> {
    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.get<ExecutionStatsResponse>(
        `/api/executions/stats${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  /**
   * Get a paginated list of executions
   */
  async listExecutions(
    params: ExecutionListParams = {}
  ): Promise<ExecutionListResponse> {
    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.get<ExecutionListResponse>(
        `/api/executions${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  /**
   * Get details of a specific execution
   */
  async getExecution(
    executionId: string,
    params?: Record<string, unknown>
  ): Promise<ExecutionResponse> {
    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.get<ExecutionResponse>(
        `/api/executions/${executionId}${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  /**
   * Start a new workflow execution
   */
  async startExecution(
    data: ExecutionStartRequest,
    params?: Record<string, unknown>
  ): Promise<ExecutionResponse> {
    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.post<ExecutionResponse>(
        `/api/executions/start${queryString}`,
        data
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  /**
   * Cancel a running execution
   */
  async cancelExecution(
    executionId: string,
    reason?: string,
    params?: Record<string, unknown>
  ): Promise<ExecutionResponse> {
    const queryParams = { ...params };
    if (reason) {
      queryParams.reason = reason;
    }
    const queryString = this.buildQueryString(queryParams);
    try {
      return await apiClient.post<ExecutionResponse>(
        `/api/executions/${executionId}/cancel${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  /**
   * Get real-time progress for an execution
   */
  async getExecutionProgress(
    executionId: string,
    params?: Record<string, unknown>
  ): Promise<ExecutionProgressResponse> {
    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.get<ExecutionProgressResponse>(
        `/api/executions/${executionId}/progress${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }

  /**
   * Get execution counts for a specific workflow
   */
  async getWorkflowExecutionCounts(
    workflowId: string,
    params?: Record<string, unknown>
  ): Promise<Record<string, number>> {
    const queryString = this.buildQueryString(params);
    try {
      return await apiClient.get<Record<string, number>>(
        `/api/executions/workflows/${workflowId}/counts${queryString}`
      );
    } catch (error) {
      this.handleError(error);
    }
  }
}

// Export singleton instance
export const executionApiService = new ExecutionApiService();

// Helper functions for React Query integration
export const executionApiKeys = {
  all: ["executionApi"] as const,
  stats: (params?: ExecutionStatsParams) =>
    [...executionApiKeys.all, "stats", params] as const,
  list: (params?: ExecutionListParams) =>
    [...executionApiKeys.all, "list", params] as const,
  details: (executionId: string) =>
    [...executionApiKeys.all, "details", executionId] as const,
  progress: (executionId: string) =>
    [...executionApiKeys.all, "progress", executionId] as const,
  workflowCounts: (workflowId: string) =>
    [...executionApiKeys.all, "workflowCounts", workflowId] as const,
};
