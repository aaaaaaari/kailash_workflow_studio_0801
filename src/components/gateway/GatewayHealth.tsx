import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, 
  Cpu, 
  HardDrive, 
  Clock, 
  AlertCircle,
  CheckCircle,
  XCircle
} from 'lucide-react';
import type { GatewayHealth, GatewayMetrics } from '@/types/gateway';

interface GatewayHealthProps {
  health?: GatewayHealth;
  metrics?: GatewayMetrics[];
  gatewayName: string;
}

export const GatewayHealthComponent: React.FC<GatewayHealthProps> = ({
  health,
  metrics,
  gatewayName,
}) => {
  const getHealthStatusIcon = (status: GatewayHealth['status']) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'degraded':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'unhealthy':
        return <XCircle className="h-5 w-5 text-red-500" />;
    }
  };

  const getHealthStatusColor = (status: GatewayHealth['status']) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-500';
      case 'degraded':
        return 'bg-yellow-500';
      case 'unhealthy':
        return 'bg-red-500';
    }
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  const latestMetrics = metrics?.[0];

  if (!health) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Gateway Health</CardTitle>
          <CardDescription>{gatewayName}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-32 text-muted-foreground">
            No health data available
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Gateway Health</CardTitle>
              <CardDescription>{gatewayName}</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {getHealthStatusIcon(health.status)}
              <Badge className={`${getHealthStatusColor(health.status)} text-white`}>
                {health.status}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                Uptime
              </div>
              <p className="text-2xl font-semibold">{formatUptime(health.uptime_seconds)}</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Activity className="h-4 w-4" />
                Requests/min
              </div>
              <p className="text-2xl font-semibold">{health.requests_per_minute}</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <AlertCircle className="h-4 w-4" />
                Error Rate
              </div>
              <p className="text-2xl font-semibold">{(health.error_rate * 100).toFixed(2)}%</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                Last Check
              </div>
              <p className="text-sm">
                {health.last_check
                  ? new Date(health.last_check).toLocaleTimeString()
                  : 'Never'}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <Cpu className="h-4 w-4" />
                  CPU Usage
                </div>
                <span className="text-sm font-medium">{health.cpu_usage.toFixed(1)}%</span>
              </div>
              <Progress value={health.cpu_usage} className="h-2" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <HardDrive className="h-4 w-4" />
                  Memory Usage
                </div>
                <span className="text-sm font-medium">{health.memory_usage.toFixed(1)}%</span>
              </div>
              <Progress value={health.memory_usage} className="h-2" />
            </div>
          </div>
        </CardContent>
      </Card>

      {latestMetrics && (
        <Card>
          <CardHeader>
            <CardTitle>Performance Metrics</CardTitle>
            <CardDescription>
              Last updated: {new Date(latestMetrics.timestamp).toLocaleString()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Total Requests</p>
                <p className="text-xl font-semibold">{latestMetrics.requests_total}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Success Rate</p>
                <p className="text-xl font-semibold">
                  {((latestMetrics.requests_success / latestMetrics.requests_total) * 100).toFixed(1)}%
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Avg Response Time</p>
                <p className="text-xl font-semibold">{latestMetrics.average_response_time_ms}ms</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Active Connections</p>
                <p className="text-xl font-semibold">{latestMetrics.active_connections}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Bandwidth In</p>
                <p className="text-xl font-semibold">{latestMetrics.bandwidth_in_mb.toFixed(2)} MB</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Bandwidth Out</p>
                <p className="text-xl font-semibold">{latestMetrics.bandwidth_out_mb.toFixed(2)} MB</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};