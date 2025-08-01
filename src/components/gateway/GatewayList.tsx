import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Play, Square, Edit, Trash2, Activity } from 'lucide-react';
import type { Gateway } from '@/types/gateway';

interface GatewayListProps {
  gateways: Gateway[];
  onStart: (gateway: Gateway) => void;
  onStop: (gateway: Gateway) => void;
  onEdit: (gateway: Gateway) => void;
  onDelete: (gateway: Gateway) => void;
  onViewHealth: (gateway: Gateway) => void;
  onSelect: (gateway: Gateway) => void;
}

export const GatewayList: React.FC<GatewayListProps> = ({
  gateways,
  onStart,
  onStop,
  onEdit,
  onDelete,
  onViewHealth,
  onSelect,
}) => {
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

  const getEnvironmentColor = (env: Gateway['environment']) => {
    switch (env) {
      case 'production':
        return 'bg-red-500';
      case 'staging':
        return 'bg-yellow-500';
      case 'development':
        return 'bg-blue-500';
      default:
        return 'bg-gray-500';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Environment</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Host</TableHead>
          <TableHead>Channels</TableHead>
          <TableHead>Workflows</TableHead>
          <TableHead>Created</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {gateways.map((gateway) => (
          <TableRow
            key={gateway.id}
            className="cursor-pointer hover:bg-muted/50"
            onClick={() => onSelect(gateway)}
          >
            <TableCell className="font-medium">{gateway.name}</TableCell>
            <TableCell>
              <Badge
                variant="secondary"
                className={`${getEnvironmentColor(gateway.environment)} text-white`}
              >
                {gateway.environment}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge
                variant="secondary"
                className={`${getStatusColor(gateway.status)} text-white`}
              >
                {gateway.status}
              </Badge>
            </TableCell>
            <TableCell>
              <code className="text-sm">
                {gateway.host}:{gateway.port}
              </code>
            </TableCell>
            <TableCell>
              <div className="flex gap-1">
                {gateway.channels.map((channel) => (
                  <Badge key={channel} variant="outline" className="text-xs">
                    {channel.toUpperCase()}
                  </Badge>
                ))}
              </div>
            </TableCell>
            <TableCell>{gateway.workflow_count}</TableCell>
            <TableCell>{formatDate(gateway.created_at)}</TableCell>
            <TableCell className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" className="h-8 w-8 p-0">
                    <span className="sr-only">Open menu</span>
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {gateway.status === 'inactive' && (
                    <DropdownMenuItem onClick={() => onStart(gateway)}>
                      <Play className="mr-2 h-4 w-4" />
                      Start Gateway
                    </DropdownMenuItem>
                  )}
                  {gateway.status === 'active' && (
                    <DropdownMenuItem onClick={() => onStop(gateway)}>
                      <Square className="mr-2 h-4 w-4" />
                      Stop Gateway
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => onViewHealth(gateway)}>
                    <Activity className="mr-2 h-4 w-4" />
                    View Health
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onEdit(gateway)}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onDelete(gateway)}
                    className="text-red-600"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};