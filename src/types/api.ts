// API Request/Response Types

export interface ChatRequest {
  message: string;
  workflow_id?: string;
  context?: Record<string, any>;
  language?: string;
  intent_hint?: string;
  use_claude_code?: boolean;
  stream?: boolean;
}

export interface ChatResponse {
  response: string;
  workflow_update?: WorkflowUpdate | null;
  suggested_actions?: string[] | null;
  session_id?: string;
  message_id?: string;
  navigation?: {
    newWorkflowId?: string;
  };
}

export interface WorkflowUpdate {
  action: "created" | "modified";
  workflow_id: string;
  config?: Record<string, any>;
  modifications?: Record<string, any>;
}

export interface ChatSessionResponse {
  session_id: string;
  created_at: string;
  capabilities: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  workflow_update?: WorkflowUpdate;
  suggested_actions?: string[];
}

export interface ChatHistoryResponse {
  session_id: string;
  messages: ChatMessage[];
  analytics?: {
    total_messages: number;
    workflow_modifications: number;
    average_response_time: number;
  };
}

export interface NodeTypesResponse {
  categories: Record<string, NodeCategory>;
}

export interface NodeCategory {
  nodes: NodeSchema[];
}

export interface NodeSchema {
  name: string;
  display_name: string;
  description: string;
  schema: Record<string, any>;
  icon: string;
  color: string;
}

export interface ExportRequest {
  format: "python" | "yaml";
}

export interface ExportResponse {
  format: "python" | "yaml";
  content: string;
  filename: string;
}

export interface ExecutionRequest {
  workflow_id: string;
}

export interface ExecutionResponse {
  execution_id: string;
  status: string;
  started_at?: string;
  completed_at?: string;
  nodes_completed?: number;
  total_nodes?: number;
  results?: Record<string, any>;
}

export interface WebSocketMessage {
  type:
    | "execution_started"
    | "node_progress"
    | "node_completed"
    | "execution_completed"
    | "execution_error";
  data: Record<string, any>;
}

export interface ApiError {
  message: string;
  code: string;
  details?: Record<string, any>;
}

// Authentication Types
export interface UserContext {
  user_id: string;
  username: string;
  tenant_id: string;
  roles: string[];
  permissions: string[];
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  session_id: string;
  access_token: null;
  refresh_token: null;
  token_type: null;
  expires_in: null;
  user_context: UserContext;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  confirm_password: string;
  first_name: string;
  last_name: string;
}

export interface RegisterResponse {
  message: string;
  user_id: string;
  username: string;
  email: string;
  session_id: string;
  access_token: null;
  refresh_token: null;
}

export interface AuthState {
  isAuthenticated: boolean;
  session_id: string | null;
  user_context: UserContext | null;
}

// Streaming Chat Types
export interface StreamingChatRequest extends ChatRequest {
  stream: true;
}

export interface SSEMessage {
  type: "message" | "tool_start" | "tool_result" | "workflow_update" | "error" | "done";
  data: any;
}

export interface StreamingMessageData {
  content: string;
  type: "text";
}

export interface StreamingToolStartData {
  tool: string;
  parameters: Record<string, any>;
}

export interface StreamingToolResultData {
  tool: string;
  result: Record<string, any>;
  duration_ms?: number;
}

export interface StreamingWorkflowUpdateData {
  action: "created" | "modified";
  workflow_id: string;
  changes?: Record<string, any>;
}

export interface StreamingErrorData {
  error: string;
  details?: string;
}

export interface StreamingDoneData {
  suggestions?: string[];
  total_tokens?: number;
  duration_ms?: number;
}
