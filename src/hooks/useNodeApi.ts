import { useQuery } from "@tanstack/react-query";
import { nodeApiService } from "../services/nodeApi";
import { authStore } from "../store/authStore";
import type {
  GetNodeTypesParams,
  GetNodeTypesFullParams,
} from "../types/nodeTypes";

// Query keys for React Query - Updated to use new endpoints
export const nodeQueryKeys = {
  all: ["nodes"] as const,
  types: (params?: GetNodeTypesParams) =>
    [...nodeQueryKeys.all, "types", params] as const,
  typesFull: (params?: GetNodeTypesFullParams) =>
    [...nodeQueryKeys.all, "typesFull", params] as const,
  typeDetails: (nodeType: string, sessionId?: string) =>
    [...nodeQueryKeys.all, "typeDetails", nodeType, sessionId] as const,
  categories: () => [...nodeQueryKeys.all, "categories"] as const,
  search: (searchTerm: string) =>
    [...nodeQueryKeys.all, "search", searchTerm] as const,
  customNodes: (params?: {
    category?: string;
    created_by?: string;
    search?: string;
  }) => [...nodeQueryKeys.all, "customNodes", params] as const,
  customNode: (nodeType: string) =>
    [...nodeQueryKeys.all, "customNode", nodeType] as const,
  customNodeTemplates: () =>
    [...nodeQueryKeys.all, "customNodeTemplates"] as const,
};

// Hook for fetching all node types with full information
export function useNodeTypesFull(params?: GetNodeTypesFullParams) {
  return useQuery({
    queryKey: nodeQueryKeys.typesFull(params),
    queryFn: () => nodeApiService.getNodeTypesFull(params),
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    retry: 2,
    retryDelay: 1000,
  });
}

// Hook for fetching specific node type details
export function useNodeTypeDetails(nodeType: string) {
  const sessionId = authStore.getSessionId();

  return useQuery({
    queryKey: nodeQueryKeys.typeDetails(nodeType, sessionId),
    queryFn: () => nodeApiService.getNodeTypeDetails(nodeType, sessionId),
    enabled: !!nodeType,
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    retry: 2,
    retryDelay: 1000,
  });
}

// Legacy hook for backward compatibility
export function useNodeTypes(params?: GetNodeTypesParams) {
  return useQuery({
    queryKey: nodeQueryKeys.types(params),
    queryFn: () => nodeApiService.getNodeTypes(params),
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    retry: 2,
    retryDelay: 1000,
  });
}

// Hook for fetching node categories (now derived from typesFull)
export function useNodeCategories() {
  const { data: nodeTypesFull } = useNodeTypesFull();

  return useQuery({
    queryKey: nodeQueryKeys.categories(),
    queryFn: () => {
      if (!nodeTypesFull) return [];
      return nodeTypesFull.categories;
    },
    enabled: !!nodeTypesFull,
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
  });
}

// Hook for searching nodes (now derived from typesFull)
export function useNodeSearch(searchTerm: string, enabled: boolean = true) {
  const { data: nodeTypesFull } = useNodeTypesFull();

  return useQuery({
    queryKey: nodeQueryKeys.search(searchTerm),
    queryFn: () => {
      if (!nodeTypesFull || !searchTerm.trim()) return [];

      const term = searchTerm.toLowerCase();
      return nodeTypesFull.nodes.filter(
        (node) =>
          node.name.toLowerCase().includes(term) ||
          node.description.toLowerCase().includes(term) ||
          node.tags.some((tag) => tag.toLowerCase().includes(term)) ||
          node.node_type.toLowerCase().includes(term)
      );
    },
    enabled: enabled && !!nodeTypesFull && !!searchTerm.trim(),
    staleTime: 5 * 60 * 1000, // 5 minutes for search results
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

// Hook for fetching custom nodes
export function useCustomNodes(params?: {
  category?: string;
  created_by?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: nodeQueryKeys.customNodes(params),
    queryFn: () => nodeApiService.getCustomNodes(params),
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    retry: 2,
    retryDelay: 1000,
  });
}

// Hook for fetching a specific custom node
export function useCustomNode(nodeType: string) {
  return useQuery({
    queryKey: nodeQueryKeys.customNode(nodeType),
    queryFn: () => nodeApiService.getCustomNode(nodeType),
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 60 * 60 * 1000, // 1 hour
    retry: 2,
    retryDelay: 1000,
    enabled: !!nodeType,
  });
}

// Hook for fetching custom node templates
export function useCustomNodeTemplates() {
  return useQuery({
    queryKey: nodeQueryKeys.customNodeTemplates(),
    queryFn: () => nodeApiService.getCustomNodeTemplates(),
    staleTime: 60 * 60 * 1000, // 1 hour
    gcTime: 2 * 60 * 60 * 1000, // 2 hours
    retry: 2,
    retryDelay: 1000,
  });
}
