// Execution-related types based on API schema
export type ExecutionStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export interface ExecutionStatsResponse {
  total_executions: number;
  running_executions: number;
  completed_executions: number;
  failed_executions: number;
  average_duration_seconds?: number | null;
  success_rate_percentage: number;
  executions_last_24h: number;
  executions_last_7d: number;
  total_cpu_hours?: number | null;
  peak_memory_usage_mb?: number | null;
}

export interface ExecutionResponse {
  id: string;
  execution_id: string;
  workflow_id: string;
  tenant_id: string;
  status: ExecutionStatus;
  trigger_type: string;
  trigger_data: Record<string, any>;
  started_at?: string | null;
  completed_at?: string | null;
  duration_seconds?: number | null;
  inputs: Record<string, any>;
  outputs?: Record<string, any> | null;
  total_nodes: number;
  completed_nodes: number;
  failed_nodes: number;
  progress_percentage: number;
  error_message?: string | null;
  error_details?: Record<string, any> | null;
  started_by?: string | null;
  created_at: string;
  updated_at: string;
  node_executions: NodeExecutionResponse[];
}

export interface NodeExecutionResponse {
  id: string;
  node_id: string;
  node_type: string;
  status: string;
  started_at?: string | null;
  completed_at?: string | null;
  duration_seconds?: number | null;
  inputs: Record<string, any>;
  outputs?: Record<string, any> | null;
  error_message?: string | null;
  error_details?: Record<string, any> | null;
  retry_count: number;
  memory_usage_mb?: number | null;
  cpu_time_seconds?: number | null;
}

export interface ExecutionListResponse {
  executions: ExecutionResponse[];
  total: number;
  page: number;
  pages: number;
}

export interface ExecutionListParams {
  page?: number;
  limit?: number;
  status?: string | null;
  workflow_id?: string | null;
  trigger_type?: string | null;
  started_after?: string | null;
  started_before?: string | null;
  tenant_id?: string;
  session_id?: string | null;
  [key: string]: unknown;
}

export interface ExecutionStatsParams {
  tenant_id?: string;
  session_id?: string | null;
  [key: string]: unknown;
}

export interface ExecutionStartRequest {
  workflow_id: string;
  inputs?: Record<string, any>;
  trigger_type?: string;
}

export interface ExecutionProgressResponse {
  execution_id: string;
  current_node_id?: string | null;
  progress_percentage: number;
  status_message?: string | null;
  estimated_completion_time?: string | null;
  nodes_completed: number;
  nodes_total: number;
  nodes_failed: number;
  throughput_nodes_per_second?: number | null;
  memory_usage_mb?: number | null;
  cpu_usage_percentage?: number | null;
  updated_at: string;
}
