import React from "react";
import { useExecutionStats } from "@/hooks/useExecutionApi";
import { useAuth } from "@/hooks/useAuth";
import {
  Play,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  Activity,
  BarChart3,
} from "lucide-react";

interface ExecutionStatsProps {
  className?: string;
}

const ExecutionStats: React.FC<ExecutionStatsProps> = ({ className = "" }) => {
  const { user } = useAuth();
  const {
    data: stats,
    isLoading,
    error,
  } = useExecutionStats({
    tenant_id: user?.tenant_id,
  });

  if (isLoading) {
    return (
      <div
        className={`bg-[#1a1a1a] border border-[#333] rounded-xl p-6 ${className}`}
      >
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-400">Loading execution stats...</span>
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
          <p className="text-red-400 text-sm">Failed to load execution stats</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  const formatDuration = (seconds: number | null | undefined): string => {
    if (!seconds) return "N/A";
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
    return `${Math.round(seconds / 3600)}h`;
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div
      className={`bg-[#1a1a1a] border border-[#333] rounded-xl p-6 ${className}`}
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <BarChart3 className="w-5 h-5 text-blue-500 mr-2" />
          <h2 className="text-lg font-semibold text-white">
            Execution Statistics
          </h2>
        </div>
        <div className="text-sm text-gray-400">
          Last updated: {new Date().toLocaleTimeString()}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {/* Total Executions */}
        <div className="bg-[#2a2a2a] rounded-lg p-4 border border-[#444]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total</p>
              <p className="text-2xl font-bold text-white">
                {formatNumber(stats.total_executions)}
              </p>
            </div>
            <Activity className="w-6 h-6 text-blue-500" />
          </div>
        </div>

        {/* Running Executions */}
        <div className="bg-[#2a2a2a] rounded-lg p-4 border border-[#444]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Running</p>
              <p className="text-2xl font-bold text-blue-500">
                {formatNumber(stats.running_executions)}
              </p>
            </div>
            <Play className="w-6 h-6 text-blue-500" />
          </div>
        </div>

        {/* Completed Executions */}
        <div className="bg-[#2a2a2a] rounded-lg p-4 border border-[#444]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Completed</p>
              <p className="text-2xl font-bold text-green-500">
                {formatNumber(stats.completed_executions)}
              </p>
            </div>
            <CheckCircle className="w-6 h-6 text-green-500" />
          </div>
        </div>

        {/* Failed Executions */}
        <div className="bg-[#2a2a2a] rounded-lg p-4 border border-[#444]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Failed</p>
              <p className="text-2xl font-bold text-red-500">
                {formatNumber(stats.failed_executions)}
              </p>
            </div>
            <XCircle className="w-6 h-6 text-red-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Performance Metrics */}
        <div className="space-y-4">
          <h3 className="text-md font-semibold text-white flex items-center">
            <TrendingUp className="w-4 h-4 mr-2 text-green-500" />
            Performance
          </h3>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm">Success Rate</span>
              <span className="text-white font-medium">
                {stats.success_rate_percentage.toFixed(1)}%
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm">Avg Duration</span>
              <span className="text-white font-medium">
                {formatDuration(stats.average_duration_seconds)}
              </span>
            </div>

            {stats.total_cpu_hours && (
              <div className="flex justify-between items-center">
                <span className="text-gray-400 text-sm">CPU Hours</span>
                <span className="text-white font-medium">
                  {stats.total_cpu_hours.toFixed(1)}h
                </span>
              </div>
            )}

            {stats.peak_memory_usage_mb && (
              <div className="flex justify-between items-center">
                <span className="text-gray-400 text-sm">Peak Memory</span>
                <span className="text-white font-medium">
                  {stats.peak_memory_usage_mb} MB
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="space-y-4">
          <h3 className="text-md font-semibold text-white flex items-center">
            <Clock className="w-4 h-4 mr-2 text-blue-500" />
            Recent Activity
          </h3>

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm">Last 24 Hours</span>
              <span className="text-white font-medium">
                {formatNumber(stats.executions_last_24h)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm">Last 7 Days</span>
              <span className="text-white font-medium">
                {formatNumber(stats.executions_last_7d)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-400 text-sm">Active Workflows</span>
              <span className="text-white font-medium">
                {stats.running_executions > 0 ? "Yes" : "No"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Success Rate Bar */}
      <div className="mt-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-gray-400 text-sm">Success Rate</span>
          <span className="text-white font-medium">
            {stats.success_rate_percentage.toFixed(1)}%
          </span>
        </div>
        <div className="w-full bg-[#333] rounded-full h-2">
          <div
            className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${stats.success_rate_percentage}%` }}
          ></div>
        </div>
      </div>
    </div>
  );
};

export default ExecutionStats;
