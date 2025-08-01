import React, { useEffect, useRef, useState } from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import { useExecutionProgress } from "@/hooks/useExecutionApi";
import {
  Play,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Activity,
  Zap,
} from "lucide-react";

interface ExecutionProgressProps {
  className?: string;
}

const ExecutionProgress: React.FC<ExecutionProgressProps> = ({
  className = "",
}) => {
  const { currentExecution } = useWorkflowStore();
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [lastProgress, setLastProgress] = useState<any>(null);
  const [lastError, setLastError] = useState<any>(null);
  const [closed, setClosed] = useState(false);
  const [haltPolling, setHaltPolling] = useState(false);
  const firstFetchDone = useRef(false);

  // Always call the hook, but disable it when needed
  const {
    data: progress,
    isLoading,
    isFetching,
    error,
  } = useExecutionProgress(
    currentExecution?.id || "",
    !closed && !!currentExecution && !haltPolling
  );

  // Track if we've loaded at least once
  useEffect(() => {
    if (!firstFetchDone.current && (progress || error)) {
      setHasLoadedOnce(true);
      firstFetchDone.current = true;
    }
  }, [progress, error]);

  // Store last result after first fetch
  useEffect(() => {
    if (progress) {
      setLastProgress(progress);
      setLastError(null);
    } else if (error) {
      setLastError(error);
    }
  }, [progress, error]);

  // If closed, do not render or poll
  if (!currentExecution || closed) {
    return null;
  }

  // Show loading spinner only for the very first fetch (before any data has been loaded)
  if (!hasLoadedOnce && isLoading) {
    return (
      <div
        className={`fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 bg-[#1a1a1a] border border-[#333] rounded-xl p-6 shadow-lg ${className}`}
        style={{ maxWidth: "500px", width: "90vw" }}
      >
        <div className="flex items-center justify-center h-16">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-400">
            Loading execution progress...
          </span>
        </div>
      </div>
    );
  }

  // After the first fetch, always show the last result (error or success)
  if (lastError) {
    return (
      <div
        className={`fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 bg-[#1a1a1a] border border-[#333] rounded-xl p-6 shadow-lg flex items-center ${className}`}
        style={{ maxWidth: "500px", width: "90vw" }}
      >
        <div className="flex-1 flex items-center justify-center space-x-3">
          <XCircle className="w-6 h-6 text-red-500" />
          <p className="text-red-400 text-sm m-0">
            Failed to load execution progress
            {isFetching && (
              <span className="ml-2 animate-spin inline-block align-middle">
                <svg
                  className="w-4 h-4 text-red-400"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8z"
                  ></path>
                </svg>
              </span>
            )}
          </p>
        </div>
        <button
          className="ml-4 text-gray-500 hover:text-gray-300 text-lg focus:outline-none"
          title="Close"
          onClick={() => {
            setClosed(true);
            setHaltPolling(true);
          }}
        >
          &#10005;
        </button>
      </div>
    );
  }

  if (!lastProgress) {
    return null;
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "failed":
        return <XCircle className="w-5 h-5 text-red-500" />;
      case "running":
        return <Play className="w-5 h-5 text-blue-500 animate-pulse" />;
      case "pending":
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case "cancelled":
        return <AlertCircle className="w-5 h-5 text-gray-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-400" />;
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

  return (
    <div
      className={`fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 bg-[#1a1a1a] border border-[#333] rounded-xl p-6 shadow-lg flex items-center ${className}`}
      style={{ maxWidth: "500px", width: "90vw" }}
    >
      <div className="flex-1">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Activity className="w-5 h-5 text-blue-500 mr-2" />
            <h3 className="text-lg font-semibold text-white">
              Execution Progress
              {isFetching && (
                <span className="ml-2 animate-spin inline-block align-middle">
                  <svg
                    className="w-4 h-4 text-blue-400"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8z"
                    ></path>
                  </svg>
                </span>
              )}
            </h3>
          </div>
          <div className="flex items-center space-x-2">
            {getStatusIcon(lastProgress.status)}
            <span
              className={`text-sm font-medium ${getStatusColor(
                lastProgress.status
              )}`}
            >
              {lastProgress.status.charAt(0).toUpperCase() +
                lastProgress.status.slice(1)}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <span className="text-gray-400 text-sm">Progress</span>
            <div className="flex items-center gap-2">
              <span className="text-white font-medium">
                {lastProgress.progress_percentage}%
              </span>
              {isFetching && (
                <div className="w-3 h-3 border border-blue-400 border-t-transparent rounded-full animate-spin"></div>
              )}
            </div>
          </div>
          <div className="w-full bg-[#333] rounded-full h-3">
            <div
              className={`bg-gradient-to-r from-blue-500 to-green-500 h-3 rounded-full transition-all duration-300 ${
                isFetching ? "animate-pulse" : ""
              }`}
              style={{ width: `${lastProgress.progress_percentage}%` }}
            ></div>
          </div>
        </div>

        {/* Execution Details */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-400">Nodes Completed:</span>
            <div className="text-white font-medium">
              {lastProgress.nodes_completed}/{lastProgress.nodes_total}
            </div>
          </div>

          <div>
            <span className="text-gray-400">Nodes Failed:</span>
            <div className="text-white font-medium">
              {lastProgress.nodes_failed}
            </div>
          </div>

          {lastProgress.throughput_nodes_per_second && (
            <div>
              <span className="text-gray-400">Throughput:</span>
              <div className="text-white font-medium flex items-center">
                <Zap className="w-3 h-3 mr-1" />
                {lastProgress.throughput_nodes_per_second}/s
              </div>
            </div>
          )}

          {lastProgress.memory_usage_mb && (
            <div>
              <span className="text-gray-400">Memory:</span>
              <div className="text-white font-medium">
                {lastProgress.memory_usage_mb} MB
              </div>
            </div>
          )}
        </div>

        {/* Status Message */}
        {lastProgress.status_message && (
          <div className="mt-4 p-3 bg-[#2a2a2a] border border-[#444] rounded-lg">
            <div className="text-gray-400 text-sm mb-1">Current Status:</div>
            <div className="text-white">{lastProgress.status_message}</div>
          </div>
        )}

        {/* Estimated Completion */}
        {lastProgress.estimated_completion_time && (
          <div className="mt-3 text-sm text-gray-400">
            Estimated completion:{" "}
            {new Date(
              lastProgress.estimated_completion_time
            ).toLocaleTimeString()}
          </div>
        )}

        {/* Last Updated */}
        <div className="mt-3 text-xs text-gray-500 flex items-center gap-2">
          <span>
            Last updated:{" "}
            {new Date(lastProgress.updated_at).toLocaleTimeString()}
          </span>
          {isFetching && <span className="text-blue-400">• Updating...</span>}
        </div>
      </div>
      <button
        className="ml-4 text-gray-500 hover:text-gray-300 text-lg focus:outline-none"
        title="Close"
        onClick={() => {
          setClosed(true);
          setHaltPolling(true);
        }}
      >
        &#10005;
      </button>
    </div>
  );
};

export default ExecutionProgress;
