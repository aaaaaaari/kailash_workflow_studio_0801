// TypeScript interfaces for Kailash Node API responses

export interface NodeTypeResponse {
  node_type: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  icon: string; // Individual node icon
  node_schema: {
    parameters: Array<{
      name: string;
      type: string;
      description: string;
      required: boolean;
      default: unknown;
      options: string[] | null;
    }>;
    inputs: string[];
    outputs: string[];
  };
  version: string;
  is_deprecated: boolean;
  is_custom: boolean;
}

// New API response for /api/nodes/types (flat array)
export interface NodeTypesArrayResponse extends Array<NodeTypeResponse> {}

// New API response for /api/nodes/types/full (categorized)
export interface NodeTypesFullResponse {
  categories: NodeCategoryResponse[];
  nodes: NodeTypeResponse[];
  total_nodes: number;
  total_categories: number;
}

export interface NodeSchema {
  inputs: Record<string, InputSchema>;
  outputs: Record<string, OutputSchema>;
  config: Record<string, ConfigFieldSchema>;
}

export interface InputSchema {
  type: string;
  description: string;
  required: boolean;
  default?: unknown;
}

export interface OutputSchema {
  type: string;
  description: string;
}

export interface ConfigFieldSchema {
  type:
    | "string"
    | "number"
    | "boolean"
    | "select"
    | "textarea"
    | "file"
    | "array"
    | "object";
  description: string;
  required: boolean;
  default?: unknown;
  options?: string[]; // For select fields
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    minLength?: number;
    maxLength?: number;
  };
  placeholder?: string;
  multiline?: boolean; // For textarea
}

export interface NodeMetadata {
  icon?: string;
  color?: string;
  documentation?: string;
  examples?: NodeExample[];
  author?: string;
  created_at?: string;
  updated_at?: string;
}

export interface NodeExample {
  title: string;
  description: string;
  config: Record<string, unknown>;
}

// Legacy type for backward compatibility
export interface NodeTypesResponse extends NodeTypesFullResponse {}

export interface NodeCategoryData {
  name: string;
  description: string;
  icon: string;
  color: string;
  nodes: NodeTypeResponse[];
  count: number;
}

export interface NodeCategoryResponse {
  category: string;
  name: string;
  description: string;
  icon: string;
  node_count: number;
}

// Custom node types
export interface CustomNodeRequest {
  name: string;
  description: string;
  category: string;
  schema: {
    parameters: Array<{
      name: string;
      type: string;
      description: string;
      required: boolean;
      default?: unknown;
      options?: string[];
    }>;
    inputs: string[];
    outputs: string[];
  };
  implementation: string; // Python code
  tags?: string[];
  icon?: string;
}

export interface CustomNodeResponse extends NodeTypeResponse {
  implementation: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  usage_count: number;
}

export interface CustomNodeTemplate {
  name: string;
  description: string;
  category: string;
  template: string;
  parameters: Array<{
    name: string;
    type: string;
    description: string;
    required: boolean;
    default?: unknown;
  }>;
}

// API request parameters
export interface GetNodeTypesParams {
  category?: string;
  include_deprecated?: boolean;
  search?: string;
  include_custom?: boolean;
}

export interface GetNodeTypesFullParams extends GetNodeTypesParams {}

export interface GetNodeCategoriesParams {
  include_empty?: boolean;
}

export interface SearchNodesParams {
  q: string;
  category?: string;
  limit?: number;
}

export interface GetCustomNodesParams {
  category?: string;
  created_by?: string;
  search?: string;
}

// Error types
export interface ApiError {
  detail: string;
  status_code: number;
}

export interface ValidationError {
  detail: Array<{
    loc: string[];
    msg: string;
    type: string;
  }>;
}

// Legacy compatibility types (for existing hardcoded categories)
export interface LegacyNodeCategory {
  icon: string;
  color: string;
  nodes: string[];
}

export interface LegacyNodeCategories {
  [key: string]: LegacyNodeCategory;
}

// Utility types for store integration
export interface NodeTypeWithCategory extends NodeTypeResponse {
  categoryData: NodeCategoryData;
}

export interface ApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
}
