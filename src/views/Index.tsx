import {
  useWorkflowList,
  useUpdateWorkflow,
  useDeleteWorkflow,
  useCloneWorkflow,
} from "@/hooks/useWorkflowApi";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Edit, Trash2, Copy } from "lucide-react";
import toast from "react-hot-toast";
import { WorkflowModal } from "@/components/ui/WorkflowModal";
import { CloneWorkflowModal } from "@/components/ui/CloneWorkflowModal";
import { ROUTES } from "@/configs/routeConfig";
import { useAuth } from "@/hooks/useAuth";
import ExecutionStats from "@/components/ExecutionStats";
import RecentExecutions from "@/components/RecentExecutions";

const HomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Use React Query hooks for API calls
  const {
    data: workflowsResponse,
    isLoading: workflowsLoading,
    error: workflowsError,
    refetch,
  } = useWorkflowList({
    created_by: user?.user_id,
  });
  const updateWorkflowMutation = useUpdateWorkflow();
  const deleteWorkflowMutation = useDeleteWorkflow();
  const cloneWorkflowMutation = useCloneWorkflow();

  const workflows = Array.isArray(workflowsResponse)
    ? workflowsResponse
    : workflowsResponse?.workflows || [];
  const [searchTerm, setSearchTerm] = useState("");
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: "rename" | "delete";
    workflowId: string;
    workflowName: string;
  }>({ isOpen: false, type: "rename", workflowId: "", workflowName: "" });
  const [cloneModalState, setCloneModalState] = useState<{
    isOpen: boolean;
    workflowId: string;
    workflowName: string;
  }>({ isOpen: false, workflowId: "", workflowName: "" });

  const handleCreateNew = () => {
    navigate(ROUTES.HOME);
  };

  const handleEditWorkflow = (workflowId: string) => {
    navigate(ROUTES.WORKFLOW_DETAIL_BY_ID(workflowId));
  };

  const handleDelete = (workflowId: string, workflowName: string) => {
    setModalState({ isOpen: true, type: "delete", workflowId, workflowName });
  };

  const handleClone = (workflowId: string, workflowName: string) => {
    setCloneModalState({ isOpen: true, workflowId, workflowName });
  };

  const handleModalConfirm = async (data: { name?: string }) => {
    try {
      if (modalState.type === "rename" && data.name) {
        const oldName = modalState.workflowName;
        await updateWorkflowMutation.mutateAsync({
          workflowId: modalState.workflowId,
          data: { name: data.name },
        });
        toast.success(
          `Workflow renamed from "${oldName}" to "${data.name}" successfully!`
        );
      } else if (modalState.type === "delete") {
        await deleteWorkflowMutation.mutateAsync({
          workflowId: modalState.workflowId,
          force: true,
        });
        toast.success(
          `Workflow "${modalState.workflowName}" deleted successfully!`
        );
      }
      setModalState({
        isOpen: false,
        type: "rename",
        workflowId: "",
        workflowName: "",
      });
    } catch (error) {
      toast.error(`Failed to ${modalState.type} workflow`);
      console.error(`${modalState.type} workflow error:`, error);
      throw error;
    }
  };

  const handleModalClose = () => {
    setModalState({
      isOpen: false,
      type: "rename",
      workflowId: "",
      workflowName: "",
    });
  };

  const handleCloneConfirm = async (data: {
    name: string;
    description?: string;
  }) => {
    try {
      const clonedWorkflow = await cloneWorkflowMutation.mutateAsync({
        workflowId: cloneModalState.workflowId,
        name: data.name,
        description: data.description,
      });

      // Navigate to the cloned workflow
      navigate(ROUTES.WORKFLOW_DETAIL_BY_ID(clonedWorkflow.id));
      toast.success(`Workflow "${data.name}" cloned successfully!`);

      setCloneModalState({ isOpen: false, workflowId: "", workflowName: "" });
    } catch (error) {
      toast.error("Failed to clone workflow");
      console.error("Clone workflow error:", error);
      throw error;
    }
  };

  const handleCloneModalClose = () => {
    setCloneModalState({ isOpen: false, workflowId: "", workflowName: "" });
  };

  const filteredWorkflows = workflows.filter(
    (workflow) =>
      workflow.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      workflow.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (workflowsLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="loading-spinner mb-4"></div>
          <p className="text-gray-400">Loading workflows...</p>
        </div>
      </div>
    );
  }

  if (workflowsError) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-red-400 mb-4">
            Error loading workflows: {workflowsError.message || "Unknown error"}
          </p>
          <button className="btn btn-primary" onClick={() => refetch()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full text-white p-8 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Your Workflows</h1>
          <p className="text-gray-400">View and manage workflows</p>
        </div>

        {/* Search */}
        <div className="lg:w-96 w-full">
          <input
            type="text"
            placeholder="Search workflows..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="node-search w-full"
          />
        </div>
      </div>

      {/* Execution Dashboard */}
      <div className="mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ExecutionStats />
          <RecentExecutions />
        </div>
      </div>

      {/* Workflows Grid */}
      <div className="overflow-y-auto h-full">
        {filteredWorkflows.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📋</div>
            <h3 className="text-xl font-semibold mb-2">
              {searchTerm ? "No workflows found" : "No workflows yet"}
            </h3>
            <p className="text-gray-400 mb-6">
              {searchTerm
                ? "Try adjusting your search terms"
                : "Create your first workflow to get started"}
            </p>
            {!searchTerm && (
              <button className="btn btn-primary" onClick={handleCreateNew}>
                Create Your First Workflow
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-8 pt-4">
            {filteredWorkflows.map((workflow) => (
              <div
                key={workflow.id}
                className="bg-[#1a1a1a] border border-[#333] rounded-xl p-6 cursor-pointer transition-all duration-200 ease-in-out hover:border-[#bb86fc] hover:-translate-y-0.5 hover:shadow-[0_8px_25px_rgba(0,0,0,0.3)]"
                onClick={() => handleEditWorkflow(workflow.id)}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1">
                    <h3 className="text-base lg:text-lg font-semibold mb-1 text-wrap">
                      {workflow.name}
                    </h3>
                    <p className="text-xs lg:text-sm text-gray-400">
                      {workflow.description || "No description"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col text-xs text-gray-400 mb-4">
                  <span>
                    Created:{" "}
                    {new Date(workflow.created_at).toLocaleDateString()}
                  </span>
                  <span>
                    Updated:{" "}
                    {new Date(workflow.updated_at).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    className="btn text-xs py-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClone(workflow.id, workflow.name);
                    }}
                    title="Clone"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    className="btn text-xs py-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(workflow.id, workflow.name);
                    }}
                    title="Delete"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                  <button
                    className="btn btn-primary text-xs py-2 ml-auto"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditWorkflow(workflow.id);
                    }}
                  >
                    <Edit className="w-3 h-3 mr-1" />
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Workflow Modal */}
      <WorkflowModal
        isOpen={modalState.isOpen}
        onClose={handleModalClose}
        type={modalState.type}
        workflowName={modalState.workflowName}
        onConfirm={handleModalConfirm}
        isLoading={
          updateWorkflowMutation.isPending || deleteWorkflowMutation.isPending
        }
      />

      {/* Clone Workflow Modal */}
      <CloneWorkflowModal
        isOpen={cloneModalState.isOpen}
        onClose={handleCloneModalClose}
        originalWorkflowName={cloneModalState.workflowName}
        onConfirm={handleCloneConfirm}
        isLoading={cloneWorkflowMutation.isPending}
      />
    </div>
  );
};

export default HomePage;
