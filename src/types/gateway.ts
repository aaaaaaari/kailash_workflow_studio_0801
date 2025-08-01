// Gateway type definitions based on Nexus Gateway documentation

export type GatewayEnvironment = 'development' | 'staging' | 'production';
export type GatewayStatus = 'inactive' | 'starting' | 'active' | 'stopping' | 'error';
export type GatewayChannel = 'api' | 'cli' | 'mcp';

export interface Gateway {
  id: string;
  name: string;
  environment: GatewayEnvironment;
  status: GatewayStatus;
  host: string;
  port: number;
  channels: GatewayChannel[];
  workflow_count: number;
  created_at: string;
  updated_at?: string;
  health?: GatewayHealth;
}

export interface GatewayHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  uptime_seconds: number;
  cpu_usage: number;
  memory_usage: number;
  requests_per_minute: number;
  error_rate: number;
  last_check?: string;
}

export interface GatewayMetrics {
  gateway_id: string;
  timestamp: string;
  requests_total: number;
  requests_success: number;
  requests_failed: number;
  average_response_time_ms: number;
  active_connections: number;
  bandwidth_in_mb: number;
  bandwidth_out_mb: number;
}

export interface GatewayCreateRequest {
  name: string;
  environment: GatewayEnvironment;
  host: string;
  port: number;
  channels: GatewayChannel[];
  description?: string;
  tags?: string[];
}

export interface GatewayUpdateRequest {
  name?: string;
  environment?: GatewayEnvironment;
  host?: string;
  port?: number;
  channels?: GatewayChannel[];
  description?: string;
  tags?: string[];
}

export interface GatewayListRequest {
  environment?: GatewayEnvironment;
  status?: GatewayStatus;
  channel?: GatewayChannel;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface GatewayListResponse {
  gateways: Gateway[];
  total: number;
  limit: number;
  offset: number;
}

export interface GatewayAuditEntry {
  id: string;
  gateway_id: string;
  action: string;
  user_id: string;
  timestamp: string;
  details: Record<string, unknown>;
}

export interface GatewaySecurityScan {
  gateway_id: string;
  scan_id: string;
  timestamp: string;
  status: 'passed' | 'failed' | 'warnings';
  vulnerabilities: number;
  warnings: number;
  recommendations: string[];
}

export interface WorkflowRegistration {
  workflow_id: string;
  gateway_id: string;
  channels: GatewayChannel[];
  endpoint_path?: string;
  authentication_required: boolean;
  rate_limit?: number;
  created_at: string;
}