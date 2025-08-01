import React from "react";
import { useExecutionList } from "@/hooks/useExecutionApi";
import { useAuth } from "@/hooks/useAuth";
import {
  Play,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  ExternalLink,
  Calendar,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/configs/routeConfig";

interface RecentExecutionsProps {
  className?: string;
  limit?: number;
}

const RecentExecutions: React.FC<RecentExecutionsProps> = ({
  className = "",
  limit = 5,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    data: executionsData,
    isLoading,
    error,
  } = useExecutionList({
    limit,
    tenant_id: user?.tenant_id,
  });

  if (isLoading) {
    return (
      <div
        className={`bg-[#1a1a1a] border border-[#333] rounded-xl p-6 ${className}`}
      >
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-400">
            Loading recent executions...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`bg-[#1a1a1a] border border-[#333] rounded-xl p-6 ${className}`}
      >
        <div className="text-center">
          <XCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <p className="text-red-400 text-sm">
            Failed to load recent executions
          </p>
        </div>
      </div>
    );
  }

  const executions = executionsData?.executions || [];

  if (executions.length === 0) {
    return (
      <div
        className={`bg-[#1a1a1a] border border-[#333] rounded-xl p-6 ${className}`}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">
            Recent Executions
          </h2>
          <Clock className="w-5 h-5 text-gray-500" />
        </div>
        <div className="text-center py-8">
          <div className="text-4xl mb-2">📊</div>
          <p className="text-gray-400">No executions yet</p>
          <p className="text-gray-500 text-sm">
            Start running workflows to see execution history
          </p>
        </div>
      </div>
    );
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-red-500" />;
      case "running":
        return <Play className="w-4 h-4 text-blue-500 animate-pulse" />;
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case "cancelled":
        return <AlertCircle className="w-4 h-4 text-gray-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "text-green-500";
      case "failed":
        return "text-red-500";
      case "running":
        return "text-blue-500";
      case "pending":
        return "text-yellow-500";
      case "cancelled":
        return "text-gray-500";
      default:
        return "text-gray-400";
    }
  };

  const formatDuration = (seconds: number | null | undefined): string => {
    if (!seconds) return "N/A";
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
    return `${Math.round(seconds / 3600)}h`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60)
    );

    if (diffInHours < 1) {
      return "Just now";
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else if (diffInHours < 168) {
      // 7 days
      return `${Math.floor(diffInHours / 24)}d ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const handleExecutionClick = (execution: any) => {
    // Navigate to workflow detail page
    navigate(ROUTES.WORKFLOW_DETAIL_BY_ID(execution.workflow_id));
  };

  return (
    <div
      className={`bg-[#1a1a1a] border border-[#333] rounded-xl p-6 ${className}`}
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-white">Recent Executions</h2>
        <div className="text-sm text-gray-400">
          {executions.length} of {executionsData?.total || 0} total
        </div>
      </div>

      <div className="space-y-3">
        {executions.map((execution) => (
          <div
            key={execution.id}
            className="bg-[#2a2a2a] border border-[#444] rounded-lg p-4 hover:border-[#666] transition-colors cursor-pointer"
            onClick={() => handleExecutionClick(execution)}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-3">
                {getStatusIcon(execution.status)}
                <div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-sm font-medium ${getStatusColor(
                        execution.status
                      )}`}
                    >
                      {execution.status.charAt(0).toUpperCase() +
                        execution.status.slice(1)}
                    </span>
                    <span className="text-xs text-gray-500">
                      #{execution.execution_id}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    Workflow ID: {execution.workflow_id}
                  </p>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-gray-500" />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-gray-400">Duration:</span>
                <div className="text-white font-medium">
                  {formatDuration(execution.duration_seconds)}
                </div>
              </div>

              <div>
                <span className="text-gray-400">Progress:</span>
                <div className="text-white font-medium">
                  {execution.progress_percentage}%
                </div>
              </div>

              <div>
                <span className="text-gray-400">Nodes:</span>
                <div className="text-white font-medium">
                  {execution.completed_nodes}/{execution.total_nodes}
                </div>
              </div>

              <div>
                <span className="text-gray-400">Started:</span>
                <div className="text-white font-medium flex items-center">
                  <Calendar className="w-3 h-3 mr-1" />
                  {formatDate(execution.created_at)}
                </div>
              </div>
            </div>

            {execution.error_message && (
              <div className="mt-3 p-2 bg-red-900/20 border border-red-500/30 rounded text-xs text-red-300">
                <strong>Error:</strong> {execution.error_message}
              </div>
            )}
          </div>
        ))}
      </div>

      {executionsData && executionsData.total > limit && (
        <div className="mt-4 text-center">
          <button className="text-blue-500 hover:text-blue-400 text-sm">
            View all {executionsData.total} executions →
          </button>
        </div>
      )}
    </div>
  );
};

export default RecentExecutions;
