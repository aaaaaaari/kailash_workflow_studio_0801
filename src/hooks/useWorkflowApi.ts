import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { workflowApiService } from "../services/workflowApi";
import type {
  WorkflowCreateRequest,
  WorkflowUpdateRequest,
} from "../types/workflowTypes";

// Query keys for React Query
export const workflowQueryKeys = {
  all: ["workflows"] as const,
  lists: () => [...workflowQueryKeys.all, "list"] as const,
  list: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    tags?: string;
    created_by?: string;
  }) => [...workflowQueryKeys.lists(), params] as const,
  details: () => [...workflowQueryKeys.all, "detail"] as const,
  detail: (workflowId: string) =>
    [...workflowQueryKeys.details(), workflowId] as const,
};

// Hook for fetching workflow list
export function useWorkflowList(params?: {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  tags?: string;
  created_by?: string;
}) {
  return useQuery({
    queryKey: workflowQueryKeys.list(params),
    queryFn: () => workflowApiService.listWorkflows(params),
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    retryDelay: 1000,
  });
}

// Hook for fetching a single workflow
export function useWorkflow(
  workflowId: string,
  includeExecutions: boolean = true
) {
  return useQuery({
    queryKey: workflowQueryKeys.detail(workflowId),
    queryFn: () =>
      workflowApiService.getWorkflow(workflowId, {
        include_executions: includeExecutions,
      }),
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    retryDelay: 1000,
    enabled: !!workflowId, // Only run if workflowId is provided
  });
}

// Hook for creating a workflow
export function useCreateWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: WorkflowCreateRequest) =>
      workflowApiService.createWorkflow(data),
    onSuccess: (newWorkflow) => {
      // Invalidate and refetch workflow lists
      queryClient.invalidateQueries({ queryKey: workflowQueryKeys.lists() });

      // Add the new workflow to the cache
      queryClient.setQueryData(
        workflowQueryKeys.detail(newWorkflow.id),
        newWorkflow
      );
    },
    onError: (error) => {
      console.error("Failed to create workflow:", error);
    },
  });
}

// Hook for updating a workflow
export function useUpdateWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workflowId,
      data,
    }: {
      workflowId: string;
      data: WorkflowUpdateRequest;
    }) => workflowApiService.updateWorkflow(workflowId, data),
    onSuccess: (updatedWorkflow, { workflowId }) => {
      // Update the workflow in cache
      queryClient.setQueryData(
        workflowQueryKeys.detail(workflowId),
        updatedWorkflow
      );

      // Invalidate workflow lists to reflect changes
      queryClient.invalidateQueries({ queryKey: workflowQueryKeys.lists() });
    },
    onError: (error) => {
      console.error("Failed to update workflow:", error);
    },
  });
}

// Hook for deleting a workflow
export function useDeleteWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { workflowId: string; force?: boolean }) =>
      workflowApiService.deleteWorkflow(params.workflowId, {
        force: params.force,
      }),
    onSuccess: (_, { workflowId }) => {
      // Remove the workflow from cache
      queryClient.removeQueries({
        queryKey: workflowQueryKeys.detail(workflowId),
      });

      // Invalidate workflow lists
      queryClient.invalidateQueries({ queryKey: workflowQueryKeys.lists() });
    },
    onError: (error) => {
      console.error("Failed to delete workflow:", error);
    },
  });
}

// Hook for exporting a workflow
export function useExportWorkflow() {
  return useMutation({
    mutationFn: ({
      workflowId,
      format = "python",
    }: {
      workflowId: string;
      format?: "python" | "yaml";
    }) => workflowApiService.exportWorkflow(workflowId, format),
    onError: (error) => {
      console.error("Failed to export workflow:", error);
    },
  });
}

// Hook for validating a workflow
export function useValidateWorkflow() {
  return useMutation({
    mutationFn: (workflowId: string) =>
      workflowApiService.validateWorkflow(workflowId),
    onError: (error) => {
      console.error("Failed to validate workflow:", error);
    },
  });
}

// Hook for cloning a workflow
export function useCloneWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      workflowId,
      name,
      description,
    }: {
      workflowId: string;
      name: string;
      description?: string;
    }) => workflowApiService.cloneWorkflow(workflowId, name, { description }),
    onSuccess: (clonedWorkflow) => {
      // Invalidate and refetch workflow lists
      queryClient.invalidateQueries({ queryKey: workflowQueryKeys.lists() });

      // Add the cloned workflow to the cache
      queryClient.setQueryData(
        workflowQueryKeys.detail(clonedWorkflow.id),
        clonedWorkflow
      );
    },
    onError: (error) => {
      console.error("Failed to clone workflow:", error);
    },
  });
}
