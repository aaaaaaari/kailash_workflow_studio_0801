// Execution API hooks using React Query
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  executionApiService,
  executionApiKeys,
} from "../services/executionApi";
import type {
  ExecutionStatsParams,
  ExecutionListParams,
  ExecutionStartRequest,
} from "../types/executionTypes";
import toast from "react-hot-toast";
import React from "react";

/**
 * Hook to get execution statistics
 */
export const useExecutionStats = (params: ExecutionStatsParams = {}) => {
  return useQuery({
    queryKey: executionApiKeys.stats(params),
    queryFn: () => executionApiService.getExecutionStats(params),
    staleTime: 30000, // 30 seconds
    refetchInterval: 60000, // 1 minute
  });
};

/**
 * Hook to get a paginated list of executions
 */
export const useExecutionList = (params: ExecutionListParams = {}) => {
  return useQuery({
    queryKey: executionApiKeys.list(params),
    queryFn: () => executionApiService.listExecutions(params),
    staleTime: 30000, // 30 seconds
  });
};

/**
 * Hook to get details of a specific execution
 */
export const useExecutionDetails = (executionId: string) => {
  return useQuery({
    queryKey: executionApiKeys.details(executionId),
    queryFn: () => executionApiService.getExecution(executionId),
    enabled: !!executionId,
    staleTime: 10000, // 10 seconds
  });
};

/**
 * Hook to get real-time progress for an execution
 */
export const useExecutionProgress = (
  executionId: string,
  enabled: boolean = true
) => {
  const [consecutive404Count, setConsecutive404Count] = React.useState(0);
  const max404Retries = 10;

  return useQuery({
    queryKey: executionApiKeys.progress(executionId),
    queryFn: async () => {
      try {
        const result = await executionApiService.getExecutionProgress(
          executionId
        );
        // Reset 404 count on successful response
        setConsecutive404Count(0);
        return result;
      } catch (error: any) {
        // Check if it's a 404 error
        if (error?.status === 404 || error?.message?.includes("404")) {
          const newCount = consecutive404Count + 1;
          setConsecutive404Count(newCount);

          // If we've hit the max retries, stop polling
          if (newCount >= max404Retries) {
            console.log(
              `Stopping execution progress polling after ${max404Retries} consecutive 404 errors`
            );
            throw new Error(
              `Execution not found after ${max404Retries} attempts`
            );
          }
        }
        throw error;
      }
    },
    enabled: !!executionId && consecutive404Count < max404Retries && enabled,
    refetchInterval: () => {
      // Stop polling if we've hit max 404 retries
      if (consecutive404Count >= max404Retries) {
        return false;
      }
      // Stop polling if disabled
      if (!enabled) {
        return false;
      }
      return 2000; // 2 seconds
    },
    staleTime: 0, // Always fetch fresh data
    retry: false, // Don't retry on error, let our custom logic handle it
  });
};

/**
 * Hook to get execution counts for a specific workflow
 */
export const useWorkflowExecutionCounts = (workflowId: string) => {
  return useQuery({
    queryKey: executionApiKeys.workflowCounts(workflowId),
    queryFn: () => executionApiService.getWorkflowExecutionCounts(workflowId),
    enabled: !!workflowId,
    staleTime: 60000, // 1 minute
  });
};

/**
 * Hook to start a new workflow execution
 */
export const useStartExecution = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ExecutionStartRequest) =>
      executionApiService.startExecution(data),
    onSuccess: () => {
      toast.success("Workflow execution started successfully!");
      // Invalidate relevant queries
      queryClient.invalidateQueries({
        queryKey: executionApiKeys.all,
      });
    },
    onError: (error) => {
      toast.error("Failed to start workflow execution");
      console.error("Start execution error:", error);
    },
  });
};

/**
 * Hook to cancel a running execution
 */
export const useCancelExecution = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      executionId,
      reason,
    }: {
      executionId: string;
      reason?: string;
    }) => executionApiService.cancelExecution(executionId, reason),
    onSuccess: () => {
      toast.success("Execution cancelled successfully!");
      // Invalidate relevant queries
      queryClient.invalidateQueries({
        queryKey: executionApiKeys.all,
      });
    },
    onError: (error) => {
      toast.error("Failed to cancel execution");
      console.error("Cancel execution error:", error);
    },
  });
};
