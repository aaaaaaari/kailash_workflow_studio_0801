// Status string unions
export type WorkflowStatus = "draft" | "active" | "archived" | "deprecated";
export type ExecutionStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";
export type SaveStatus = "saved" | "saving" | "edited" | "error";

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  status: WorkflowStatus;
  version: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  tags?: string[];
  metadata?: Record<string, any>;
  nodes?: Record<string, any> | any[];
  connections?: any[];
  definition?: {
    nodes: Array<{
      id: string;
      type: string;
      parameters: Record<string, any>;
      position: { x: number; y: number; z?: number };
      metadata?: Record<string, any>;
    }>;
    connections: Array<{
      source: string;
      target: string;
      sourceHandle: string;
      targetHandle: string;
      metadata?: Record<string, any>;
    }>;
  };
  tenant_id?: string;
}

export interface WorkflowCreateRequest {
  name: string;
  description?: string;
  status?: WorkflowStatus;
  tags?: string[];
  metadata?: Record<string, any>;
  definition?: {
    nodes: Array<{
      id: string;
      type: string;
      parameters: Record<string, any>;
      position: { x: number; y: number; z?: number };
      metadata?: Record<string, any>;
    }>;
    connections: Array<{
      source: string;
      target: string;
      sourceHandle: string;
      targetHandle: string;
      metadata?: Record<string, any>;
    }>;
  };
  layout?: {
    viewport: { x: number; y: number; zoom?: number };
    grid_size?: number;
    theme?: string;
  };
  template_id?: string;
  parameters?: Record<string, any>;
}

export interface WorkflowUpdateRequest {
  name?: string;
  description?: string;
  status?: WorkflowStatus;
  tags?: string[];
  metadata?: Record<string, any>;
  definition?: {
    nodes: Array<{
      id: string;
      type: string;
      parameters: Record<string, any>;
      position: { x: number; y: number; z?: number };
      metadata?: Record<string, any>;
    }>;
    connections: Array<{
      source: string;
      target: string;
      sourceHandle: string;
      targetHandle: string;
      metadata?: Record<string, any>;
    }>;
  };
  layout?: {
    viewport: { x: number; y: number; zoom?: number };
    grid_size?: number;
    theme?: string;
  };
}

export interface WorkflowResponse extends Workflow {
  message?: string;
}

export interface WorkflowListResponse {
  workflows: Workflow[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface ExecutionResponse {
  execution_id: string;
  workflow_id: string;
  status: ExecutionStatus;
  started_at: string;
  completed_at?: string;
  results?: Record<string, any>;
  errors?: string[];
  logs?: string[];
}

export interface WorkflowValidationResponse {
  is_valid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
}

export interface WorkflowApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export interface WorkflowCreationOption {
  type: "blank" | "template" | "clone";
  label: string;
  description: string;
  disabled?: boolean;
  templateId?: string;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  preview_image?: string;
  parameters?: Record<string, any>;
}

export interface WorkflowExecutionInput {
  inputs?: Record<string, any>;
  parameters?: Record<string, any>;
  options?: {
    timeout?: number;
    priority?: number;
    tags?: string[];
  };
}

export type WorkflowExportFormat = "python" | "yaml" | "json";

export interface ExportRequest {
  format: "python" | "yaml";
}

export interface ExportResponse {
  format: "python" | "yaml";
  content: string;
  filename: string;
}

export interface WorkflowExportResponse {
  content: string;
  format: WorkflowExportFormat;
  filename: string;
  mime_type: string;
}
