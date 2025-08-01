import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, Settings, Shield, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import toast from 'react-hot-toast';
import { GatewayHealthComponent } from '@/components/gateway/GatewayHealth';
import { WorkflowRegistration } from '@/components/gateway/WorkflowRegistration';
import { useGatewayStore } from '@/store/gatewayStore';
import { gatewayApi } from '@/services/gatewayApi';
import { workflowApiService } from '@/services/workflowApi';
import type { Gateway, GatewayHealth, GatewayMetrics, GatewayAuditEntry, GatewaySecurityScan } from '@/types/gateway';
import type { WorkflowResponse } from '@/types/workflowTypes';

export const GatewayDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { selectedGateway, setGatewayHealth, setGatewayMetrics, selectGateway } = useGatewayStore();

  const [gateway, setGateway] = useState<Gateway | null>(selectedGateway);
  const [health, setHealth] = useState<GatewayHealth | undefined>();
  const [metrics, setMetrics] = useState<GatewayMetrics[] | undefined>();
  const [registeredWorkflows, setRegisteredWorkflows] = useState<WorkflowResponse[]>([]);
  const [auditEntries, setAuditEntries] = useState<GatewayAuditEntry[]>([]);
  const [securityScan, setSecurityScan] = useState<GatewaySecurityScan | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRegistrationOpen, setIsRegistrationOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (id) {
      fetchGatewayDetails();
    }
  }, [id]);

  useEffect(() => {
    if (gateway?.id && activeTab === 'health') {
      fetchHealthData();
    }
  }, [gateway?.id, activeTab]);

  const fetchGatewayDetails = async () => {
    if (!id) return;

    try {
      setLoading(true);
      const gatewayData = await gatewayApi.getGateway(id);
      setGateway(gatewayData);
      selectGateway(gatewayData);
      
      // Fetch registered workflows
      const allWorkflows = await workflowApiService.listWorkflows();
      // Filter workflows registered to this gateway (this would need backend support)
      setRegisteredWorkflows(allWorkflows.workflows || []);
    } catch (error) {
      console.error('Failed to fetch gateway details:', error);
      toast.error('Failed to load gateway details.');
    } finally {
      setLoading(false);
    }
  };

  const fetchHealthData = async () => {
    if (!gateway?.id) return;

    try {
      const [healthData, metricsData] = await Promise.all([
        gatewayApi.getGatewayHealth(gateway.id),
        gatewayApi.getGatewayMetrics(gateway.id),
      ]);
      
      setHealth(healthData);
      setMetrics(metricsData);
      setGatewayHealth(gateway.id, healthData);
      setGatewayMetrics(gateway.id, metricsData);
    } catch (error) {
      console.error('Failed to fetch health data:', error);
    }
  };

  const fetchAuditData = async () => {
    if (!gateway?.id) return;

    try {
      const auditData = await gatewayApi.getGatewayAudit(gateway.id, 50);
      setAuditEntries(auditData);
    } catch (error) {
      console.error('Failed to fetch audit data:', error);
    }
  };

  const runSecurityScan = async () => {
    if (!gateway?.id) return;

    try {
      const scanResult = await gatewayApi.runSecurityScan(gateway.id);
      setSecurityScan(scanResult);
      toast.success(`Security Scan Complete: Found ${scanResult.vulnerabilities} vulnerabilities and ${scanResult.warnings} warnings.`);
    } catch (error) {
      console.error('Failed to run security scan:', error);
      toast.error('Failed to run security scan.');
    }
  };

  const handleWorkflowRegistration = async (data: {
    workflow_id: string;
    channels: string[];
    endpoint_path?: string;
    authentication_required: boolean;
    rate_limit?: number;
  }) => {
    if (!gateway?.id) return;

    try {
      await gatewayApi.registerWorkflow(gateway.id, data.workflow_id, {
        channels: data.channels,
        endpoint_path: data.endpoint_path,
        authentication_required: data.authentication_required,
        rate_limit: data.rate_limit,
      });
      
      setIsRegistrationOpen(false);
      toast.success('Workflow registered to gateway successfully.');
      
      // Refresh registered workflows
      fetchGatewayDetails();
    } catch (error) {
      console.error('Failed to register workflow:', error);
      toast.error('Failed to register workflow.');
    }
  };

  useEffect(() => {
    if (activeTab === 'audit') {
      fetchAuditData();
    }
  }, [activeTab, gateway?.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-muted-foreground">Loading gateway details...</div>
      </div>
    );
  }

  if (!gateway) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-muted-foreground">Gateway not found</div>
      </div>
    );
  }

  const getStatusColor = (status: Gateway['status']) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'inactive':
        return 'bg-gray-500';
      case 'starting':
      case 'stopping':
        return 'bg-yellow-500';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-6 border-b">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/gateways')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold">{gateway.name}</h1>
              <Badge className={`${getStatusColor(gateway.status)} text-white`}>
                {gateway.status}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {gateway.host}:{gateway.port} • {gateway.environment}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchGatewayDetails()}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" size="sm">
            <Settings className="h-4 w-4 mr-2" />
            Configure
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
        <TabsList className="px-6 py-4 border-b">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="health">Health & Metrics</TabsTrigger>
          <TabsTrigger value="workflows">Registered Workflows</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="audit">Audit Log</TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-auto">
          <TabsContent value="overview" className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Gateway Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Gateway ID</span>
                    <code className="text-sm">{gateway.id}</code>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Environment</span>
                    <span>{gateway.environment}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status</span>
                    <Badge className={`${getStatusColor(gateway.status)} text-white`}>
                      {gateway.status}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Created</span>
                    <span>{new Date(gateway.created_at).toLocaleDateString()}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Channels & Workflows</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Active Channels</span>
                    <div className="flex gap-1">
                      {gateway.channels.map((channel) => (
                        <Badge key={channel} variant="outline" className="text-xs">
                          {channel.toUpperCase()}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Registered Workflows</span>
                    <span>{gateway.workflow_count}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="health" className="p-6">
            <GatewayHealthComponent
              health={health}
              metrics={metrics}
              gatewayName={gateway.name}
            />
          </TabsContent>

          <TabsContent value="workflows" className="p-6">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Registered Workflows</h3>
                <Button size="sm" onClick={() => setIsRegistrationOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Register Workflow
                </Button>
              </div>
              
              {registeredWorkflows.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <p className="text-muted-foreground">No workflows registered to this gateway</p>
                    <Button className="mt-4" onClick={() => setIsRegistrationOpen(true)}>
                      Register First Workflow
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Workflow Name</TableHead>
                      <TableHead>Channels</TableHead>
                      <TableHead>Endpoint</TableHead>
                      <TableHead>Auth Required</TableHead>
                      <TableHead>Rate Limit</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registeredWorkflows.map((workflow) => (
                      <TableRow key={workflow.id}>
                        <TableCell className="font-medium">{workflow.name}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Badge variant="outline" className="text-xs">API</Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <code className="text-xs">/api/workflows/{workflow.id}</code>
                        </TableCell>
                        <TableCell>Yes</TableCell>
                        <TableCell>100/min</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">
                            Unregister
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </TabsContent>

          <TabsContent value="security" className="p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Security Status</h3>
              <Button onClick={runSecurityScan}>
                <Shield className="h-4 w-4 mr-2" />
                Run Security Scan
              </Button>
            </div>

            {securityScan && (
              <Card>
                <CardHeader>
                  <CardTitle>Latest Security Scan</CardTitle>
                  <CardDescription>
                    Scanned on {new Date(securityScan.timestamp).toLocaleString()}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span>Status</span>
                    <Badge className={securityScan.status === 'passed' ? 'bg-green-500' : 'bg-red-500'}>
                      {securityScan.status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Vulnerabilities</span>
                    <span className="font-semibold">{securityScan.vulnerabilities}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Warnings</span>
                    <span className="font-semibold">{securityScan.warnings}</span>
                  </div>
                  {securityScan.recommendations.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2">Recommendations</h4>
                      <ul className="list-disc list-inside space-y-1">
                        {securityScan.recommendations.map((rec, index) => (
                          <li key={index} className="text-sm text-muted-foreground">{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="audit" className="p-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Audit Log</h3>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditEntries.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>{new Date(entry.timestamp).toLocaleString()}</TableCell>
                      <TableCell>{entry.action}</TableCell>
                      <TableCell>{entry.user_id}</TableCell>
                      <TableCell>
                        <code className="text-xs">{JSON.stringify(entry.details)}</code>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </div>
      </Tabs>

      {gateway && (
        <WorkflowRegistration
          gateway={gateway}
          isOpen={isRegistrationOpen}
          onClose={() => setIsRegistrationOpen(false)}
          onRegister={handleWorkflowRegistration}
        />
      )}
    </div>
  );
};