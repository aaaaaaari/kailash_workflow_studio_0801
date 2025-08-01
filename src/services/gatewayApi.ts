import { apiClient } from '@/lib/apiClient';
import type {
  Gateway,
  GatewayHealth,
  GatewayMetrics,
  GatewayCreateRequest,
  GatewayUpdateRequest,
  GatewayListRequest,
  GatewayListResponse,
  GatewayAuditEntry,
  GatewaySecurityScan
} from '@/types/gateway';

// Gateway API service using Nexus workflow endpoints
export const gatewayApi = {
  // List all gateways with optional filtering
  listGateways: async (params?: GatewayListRequest): Promise<GatewayListResponse> => {
    return await apiClient.post<GatewayListResponse>('/api/workflows/list_gateways', params || {});
  },

  // Create a new gateway
  createGateway: async (data: GatewayCreateRequest): Promise<Gateway> => {
    return await apiClient.post<Gateway>('/api/workflows/create_gateway', data);
  },

  // Get gateway details by ID
  getGateway: async (gatewayId: string): Promise<Gateway> => {
    return await apiClient.post<Gateway>('/api/workflows/get_gateway', {
      gateway_id: gatewayId
    });
  },

  // Update gateway configuration
  updateGateway: async (gatewayId: string, data: GatewayUpdateRequest): Promise<Gateway> => {
    return await apiClient.post<Gateway>('/api/workflows/update_gateway', {
      gateway_id: gatewayId,
      ...data
    });
  },

  // Delete a gateway
  deleteGateway: async (gatewayId: string): Promise<void> => {
    await apiClient.post('/api/workflows/delete_gateway', {
      gateway_id: gatewayId
    });
  },

  // Start gateway service
  startGateway: async (gatewayId: string): Promise<Gateway> => {
    return await apiClient.post<Gateway>('/api/workflows/start_gateway', {
      gateway_id: gatewayId
    });
  },

  // Stop gateway service
  stopGateway: async (gatewayId: string): Promise<Gateway> => {
    return await apiClient.post<Gateway>('/api/workflows/stop_gateway', {
      gateway_id: gatewayId
    });
  },

  // Get gateway health status
  getGatewayHealth: async (gatewayId: string): Promise<GatewayHealth> => {
    return await apiClient.post<GatewayHealth>('/api/workflows/gateway_health', {
      gateway_id: gatewayId
    });
  },

  // Get gateway performance metrics
  getGatewayMetrics: async (gatewayId: string, timeRange?: { start: string; end: string }): Promise<GatewayMetrics[]> => {
    return await apiClient.post<GatewayMetrics[]>('/api/workflows/gateway_metrics', {
      gateway_id: gatewayId,
      ...timeRange
    });
  },

  // Get gateway audit trail
  getGatewayAudit: async (gatewayId: string, limit?: number): Promise<GatewayAuditEntry[]> => {
    return await apiClient.post<GatewayAuditEntry[]>('/api/workflows/gateway_audit', {
      gateway_id: gatewayId,
      limit: limit || 100
    });
  },

  // Run security scan on gateway
  runSecurityScan: async (gatewayId: string): Promise<GatewaySecurityScan> => {
    return await apiClient.post<GatewaySecurityScan>('/api/workflows/gateway_security_scan', {
      gateway_id: gatewayId
    });
  },

  // Register workflow to gateway
  registerWorkflow: async (gatewayId: string, workflowId: string, config: {
    channels: string[];
    endpoint_path?: string;
    authentication_required?: boolean;
    rate_limit?: number;
  }): Promise<void> => {
    await apiClient.post('/api/workflows/register_workflow_to_gateway', {
      gateway_id: gatewayId,
      workflow_id: workflowId,
      ...config
    });
  },

  // Unregister workflow from gateway
  unregisterWorkflow: async (gatewayId: string, workflowId: string): Promise<void> => {
    await apiClient.post('/api/workflows/unregister_workflow_from_gateway', {
      gateway_id: gatewayId,
      workflow_id: workflowId
    });
  },

  // Get gateway status
  getGatewayStatus: async (gatewayId: string): Promise<{ status: string; message: string }> => {
    return await apiClient.post<{ status: string; message: string }>('/api/workflows/gateway_status', {
      gateway_id: gatewayId
    });
  }
};