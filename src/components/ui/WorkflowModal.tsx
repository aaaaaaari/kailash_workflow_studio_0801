import React, { useState, useEffect } from "react";
import { X, AlertTriangle } from "lucide-react";

interface WorkflowModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "rename" | "delete";
  workflowName: string;
  onConfirm: (data: { name?: string }) => Promise<void>;
  isLoading?: boolean;
}

export const WorkflowModal: React.FC<WorkflowModalProps> = ({
  isOpen,
  onClose,
  type,
  workflowName,
  onConfirm,
  isLoading = false,
}) => {
  const [name, setName] = useState(workflowName);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setName(workflowName);
      setError("");
    }
  }, [isOpen, workflowName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (type === "rename" && (!name.trim() || name.trim().length > 255)) {
      setError("Name must be between 1 and 255 characters");
      return;
    }

    try {
      await onConfirm(type === "rename" ? { name: name.trim() } : {});
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="relative bg-gray-800 border border-gray-700 rounded-lg shadow-xl w-full max-w-md mx-4"
        onKeyDown={handleKeyDown}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            {type === "delete" && (
              <AlertTriangle className="w-5 h-5 text-red-400" />
            )}
            <h2 className="text-lg font-semibold text-white">
              {type === "rename" ? "Rename Workflow" : "Delete Workflow"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
            disabled={isLoading}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6">
          {type === "rename" ? (
            <div className="space-y-4">
              <p className="text-gray-300 text-sm">
                Enter a new name for your workflow:
              </p>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                placeholder="Workflow name"
                autoFocus
                disabled={isLoading}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-gray-300 text-sm">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-white">
                  "{workflowName}"
                </span>
                ? This action cannot be undone.
              </p>
            </div>
          )}

          {error && (
            <div className="mt-4 p-3 bg-red-900 border border-red-700 rounded-md">
              <p className="text-red-200 text-sm">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`flex-1 px-4 py-2 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                type === "delete"
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "bg-blue-600 text-white hover:bg-blue-700"
              }`}
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  {type === "rename" ? "Renaming..." : "Deleting..."}
                </div>
              ) : type === "rename" ? (
                "Rename"
              ) : (
                "Delete"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
