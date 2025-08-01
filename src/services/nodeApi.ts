// Kailash Node API service
import { apiClient } from "../lib/apiClient";
import { get } from "lodash";
import type {
  NodeTypeResponse,
  NodeCategoryResponse,
  GetNodeTypesParams,
  GetNodeTypesFullParams,
  GetNodeCategoriesParams,
  SearchNodesParams,
  CustomNodeRequest,
  CustomNodeResponse,
  CustomNodeTemplate,
  GetCustomNodesParams,
  NodeTypesFullResponse,
} from "../types/nodeTypes";

class NodeApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "NodeApiError";
    this.status = status;
    this.details = details;
  }
}

class NodeApiService {
  private buildQueryString(
    params:
      | Record<string, unknown>
      | GetNodeTypesParams
      | GetNodeCategoriesParams
      | SearchNodesParams
      | GetCustomNodesParams
  ): string {
    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]: [string, unknown]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });

    const queryString = searchParams.toString();
    return queryString ? `?${queryString}` : "";
  }

  private handleApiError(error: unknown, operation: string): never {
    if (error instanceof Error) {
      const errorMessage = get(error, "message", "Unknown error");

      // Try to extract status from error message if it's an HTTP error
      const httpMatch = errorMessage.match(/HTTP (\d+):/);
      const status = httpMatch ? parseInt(httpMatch[1]) : 0;

      throw new NodeApiError(status, `${operation}: ${errorMessage}`, error);
    }

    throw new NodeApiError(0, `${operation}: Unknown error`, error);
  }

  /**
   * Get all available node types from the /api/nodes/types/full endpoint
   * This returns comprehensive information about all nodes organized by category
   */
  async getNodeTypesFull(
    params: GetNodeTypesFullParams = {}
  ): Promise<NodeTypesFullResponse> {
    try {
      const queryString = this.buildQueryString(params);
      const endpoint = `/api/nodes/types/full${queryString}`;
      return await apiClient.get<NodeTypesFullResponse>(endpoint);
    } catch (error) {
      this.handleApiError(error, "Failed to fetch node types");
    }
  }

  /**
   * Get detailed information about a specific node type
   * Uses the new /api/nodes/types/{node_type} endpoint
   */
  async getNodeTypeDetails(
    nodeType: string,
    sessionId?: string
  ): Promise<NodeTypeResponse> {
    try {
      const params: Record<string, string> = {};
      if (sessionId) {
        params.session_id = sessionId;
      }
      const queryString = this.buildQueryString(params);
      const endpoint = `/api/nodes/types/${encodeURIComponent(
        nodeType
      )}${queryString}`;
      return await apiClient.get<NodeTypeResponse>(endpoint);
    } catch (error) {
      this.handleApiError(
        error,
        `Failed to fetch node type details for ${nodeType}`
      );
    }
  }

  /**
   * Get all available node types from the single /api/nodes endpoint
   * This replaces the previous multiple endpoints approach
   * @deprecated Use getNodeTypesFull instead
   */
  async getNodeTypes(
    params: GetNodeTypesParams = {}
  ): Promise<NodeTypeResponse[]> {
    try {
      const queryString = this.buildQueryString(params);
      const endpoint = `/api/nodes${queryString}`;
      return await apiClient.get<NodeTypeResponse[]>(endpoint);
    } catch (error) {
      this.handleApiError(error, "Failed to fetch node types");
    }
  }

  /**
   * Get all node categories with their node counts
   */
  async getNodeCategories(
    params: GetNodeCategoriesParams = {}
  ): Promise<NodeCategoryResponse[]> {
    try {
      const queryString = this.buildQueryString(params);
      const endpoint = `/api/nodes/categories${queryString}`;
      return await apiClient.get<NodeCategoryResponse[]>(endpoint);
    } catch (error) {
      this.handleApiError(error, "Failed to fetch node categories");
    }
  }

  /**
   * Get node categories from cached node data
   * This method should be used after calling getNodeTypes to get the full data
   */
  getNodeCategoriesFromCache(
    cachedNodes: NodeTypeResponse[]
  ): NodeCategoryResponse[] {
    const categoryMap = new Map<
      string,
      { count: number; icon: string; name: string }
    >();

    cachedNodes.forEach((node) => {
      const category = node.category;
      if (!categoryMap.has(category)) {
        categoryMap.set(category, {
          count: 0,
          icon: "📦", // Default icon since individual node icons are no longer available
          name:
            category.charAt(0).toUpperCase() +
            category.slice(1).replace(/_/g, " "),
        });
      }
      categoryMap.get(category)!.count++;
    });

    return Array.from(categoryMap.entries()).map(([category, data]) => ({
      category,
      name: data.name,
      icon: data.icon,
      node_count: data.count,
      description: `${data.count} node${
        data.count !== 1 ? "s" : ""
      } in this category`,
    }));
  }

  /**
   * Search for nodes by name, description, or tags from cached data
   * This method should be used after calling getNodeTypes to get the full data
   */
  searchNodesFromCache(
    searchTerm: string,
    cachedNodes: NodeTypeResponse[]
  ): NodeTypeResponse[] {
    const term = searchTerm.toLowerCase();
    return cachedNodes.filter(
      (node) =>
        node.name.toLowerCase().includes(term) ||
        node.description.toLowerCase().includes(term) ||
        node.tags.some((tag) => tag.toLowerCase().includes(term)) ||
        node.node_type.toLowerCase().includes(term)
    );
  }

  /**
   * Create a new custom node
   */
  async createCustomNode(data: CustomNodeRequest): Promise<CustomNodeResponse> {
    try {
      return await apiClient.post<CustomNodeResponse>(
        `/api/nodes/custom`,
        data
      );
    } catch (error) {
      this.handleApiError(error, "Failed to create custom node");
    }
  }

  /**
   * Get list of custom nodes
   */
  async getCustomNodes(
    params: GetCustomNodesParams = {}
  ): Promise<CustomNodeResponse[]> {
    try {
      const queryString = this.buildQueryString(params);
      const endpoint = `/api/nodes/custom${queryString}`;
      return await apiClient.get<CustomNodeResponse[]>(endpoint);
    } catch (error) {
      this.handleApiError(error, "Failed to fetch custom nodes");
    }
  }

  /**
   * Get details of a specific custom node
   */
  async getCustomNode(nodeType: string): Promise<CustomNodeResponse> {
    try {
      const endpoint = `/api/nodes/custom/${encodeURIComponent(nodeType)}`;
      return await apiClient.get<CustomNodeResponse>(endpoint);
    } catch (error) {
      this.handleApiError(error, `Failed to fetch custom node ${nodeType}`);
    }
  }

  /**
   * Update an existing custom node
   */
  async updateCustomNode(
    nodeType: string,
    data: CustomNodeRequest
  ): Promise<CustomNodeResponse> {
    try {
      const endpoint = `/api/nodes/custom/${encodeURIComponent(nodeType)}`;
      return await apiClient.put<CustomNodeResponse>(endpoint, data);
    } catch (error) {
      this.handleApiError(error, `Failed to update custom node ${nodeType}`);
    }
  }

  /**
   * Delete a custom node
   */
  async deleteCustomNode(nodeType: string): Promise<{ message: string }> {
    try {
      const endpoint = `/api/nodes/custom/${encodeURIComponent(nodeType)}`;
      return await apiClient.delete<{ message: string }>(endpoint);
    } catch (error) {
      this.handleApiError(error, `Failed to delete custom node ${nodeType}`);
    }
  }

  /**
   * Get custom node templates
   */
  async getCustomNodeTemplates(): Promise<Record<string, CustomNodeTemplate>> {
    try {
      return await apiClient.get<Record<string, CustomNodeTemplate>>(
        `/api/nodes/custom/templates`
      );
    } catch (error) {
      this.handleApiError(error, "Failed to fetch custom node templates");
    }
  }

  /**
   * Increment usage count for a custom node
   */
  async incrementCustomNodeUsage(
    nodeType: string
  ): Promise<{ message: string }> {
    try {
      const endpoint = `/api/nodes/custom/${encodeURIComponent(
        nodeType
      )}/usage`;
      return await apiClient.post<{ message: string }>(endpoint);
    } catch (error) {
      this.handleApiError(
        error,
        `Failed to increment usage for custom node ${nodeType}`
      );
    }
  }

  /**
   * Health check endpoint
   */
  async healthCheck(): Promise<boolean> {
    try {
      await apiClient.get<{ status: string }>("/api/nodes/health");
      return true;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const nodeApiService = new NodeApiService();

// Export error class for error handling
export { NodeApiError };

// Helper functions for React Query integration
export const nodeApiKeys = {
  all: ["nodeApi"] as const,
  nodeTypesArray: (params?: GetNodeTypesParams) =>
    [...nodeApiKeys.all, "nodeTypesArray", params] as const,
  nodeTypesFull: (params?: GetNodeTypesFullParams) =>
    [...nodeApiKeys.all, "nodeTypesFull", params] as const,
  nodeTypeDetails: (nodeType: string) =>
    [...nodeApiKeys.all, "nodeTypeDetails", nodeType] as const,
  categories: (params?: GetNodeCategoriesParams) =>
    [...nodeApiKeys.all, "categories", params] as const,
  search: (params: SearchNodesParams) =>
    [...nodeApiKeys.all, "search", params] as const,
  customNodes: (params?: GetCustomNodesParams) =>
    [...nodeApiKeys.all, "customNodes", params] as const,
  customNode: (nodeType: string) =>
    [...nodeApiKeys.all, "customNode", nodeType] as const,
  customNodeTemplates: () =>
    [...nodeApiKeys.all, "customNodeTemplates"] as const,
};
