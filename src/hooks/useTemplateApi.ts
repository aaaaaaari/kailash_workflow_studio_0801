import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { templateApiService } from "../services/templateApi";
import type {
  TemplateListParams,
  CreateWorkflowFromTemplateParams,
} from "@/types/templateTypes";
import { workflowQueryKeys } from "./useWorkflowApi";

// Query keys for React Query
export const templateQueryKeys = {
  all: ["templates"] as const,
  lists: () => [...templateQueryKeys.all, "list"] as const,
  list: (params?: TemplateListParams) =>
    [...templateQueryKeys.lists(), params] as const,
  details: () => [...templateQueryKeys.all, "detail"] as const,
  detail: (templateId: string) =>
    [...templateQueryKeys.details(), templateId] as const,
  categories: () => [...templateQueryKeys.all, "categories"] as const,
};

// Hook for fetching template list
export function useTemplateList(params?: TemplateListParams) {
  return useQuery({
    queryKey: templateQueryKeys.list(params),
    queryFn: () => templateApiService.listTemplates(params),
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    retryDelay: 1000,
  });
}

// Hook for fetching a single template
export function useTemplate(templateId: string) {
  return useQuery({
    queryKey: templateQueryKeys.detail(templateId),
    queryFn: () => templateApiService.getTemplate(templateId),
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    retryDelay: 1000,
    enabled: !!templateId, // Only run if templateId is provided
  });
}

// Hook for fetching template categories
export function useTemplateCategories() {
  return useQuery({
    queryKey: templateQueryKeys.categories(),
    queryFn: async () => {
      try {
        return await templateApiService.getTemplateCategories();
      } catch (error) {
        console.warn(
          "Categories endpoint not available, using fallback:",
          error
        );
        // Return empty array as fallback so UI doesn't break
        return [];
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 1, // Only retry once since we have fallback
    retryDelay: 1000,
  });
}

// Hook for creating workflow from template
export function useCreateWorkflowFromTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      templateId,
      params,
    }: {
      templateId: string;
      params: CreateWorkflowFromTemplateParams;
    }) => templateApiService.createWorkflowFromTemplate(templateId, params),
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
      console.error("Failed to create workflow from template:", error);
    },
  });
}
