import { Outlet, useParams, useLocation } from "react-router-dom";
import {
  ChevronDown,
  FileText,
  Copy,
  Download,
  Play,
  MessageSquare,
  Code,
  FileCode,
  Server,
} from "lucide-react";
import { useWorkflowStore } from "@/store/workflowStore";
import {
  useCreateWorkflow,
  useUpdateWorkflow,
  useDeleteWorkflow,
  useCloneWorkflow,
} from "@/hooks/useWorkflowApi";
import { useOrientation } from "@/hooks/useOrientation";
import { useState, useCallback, useEffect } from "react";
import toast from "react-hot-toast";
import { HeaderButton } from "@/components/ui/HeaderButton";
import { SettingsDropdown } from "@/components/ui/SettingsDropdown";
import { WorkflowModal } from "@/components/ui/WorkflowModal";
import { WorkflowDescriptionModal } from "@/components/ui/WorkflowDescriptionModal";
import { TemplateModal } from "@/components/ui/TemplateModal";
import { WorkflowChatModal } from "@/components/ui/WorkflowChatModal";
import { CloneWorkflowModal } from "@/components/ui/CloneWorkflowModal";
import Logo from "@/components/ui/Logo";
import UserAccountDropdown from "./UserAccountDropdown";
import { useNavigationGuard } from "@/hooks/useNavigationGuard";
import { NavigationProvider } from "@/contexts/NavigationContext";
import "@/styles/globals.css";
import { ROUTES } from "@/configs/routeConfig";

const Layout = () => {
  const { workflowId } = useParams();
  const { isPortrait } = useOrientation();
  const location = useLocation();
  const [showNewDropdown, setShowNewDropdown] = useState(false);
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: "rename" | "delete";
  }>({ isOpen: false, type: "rename" });
  const [descriptionModalOpen, setDescriptionModalOpen] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [cloneModalOpen, setCloneModalOpen] = useState(false);
  const [deletedWorkflowId, setDeletedWorkflowId] = useState<string | null>(
    null
  );

  // React Query mutations
  const createWorkflowMutation = useCreateWorkflow();
  const updateWorkflowMutation = useUpdateWorkflow();
  const deleteWorkflowMutation = useDeleteWorkflow();
  const cloneWorkflowMutation = useCloneWorkflow();

  const {
    workflowId: currentWorkflowId,
    workflowName,
    workflowDescription,
    saveStatus,
    executeWorkflow,
    clearWorkflow,
    loadWorkflow,
    setWorkflowId,
    setWorkflowName,
    setWorkflowDescription,
    exportWorkflow,
  } = useWorkflowStore();

  // Navigation guard for unsaved changes
  const { safeNavigate } = useNavigationGuard({
    enabled: true,
    message:
      "You have unsaved changes to your workflow. Do you want to save them before leaving?",
  });

  const hasWorkflow = Boolean(currentWorkflowId);
  const canExport = hasWorkflow;
  const canExecute = hasWorkflow;

  // Add/remove app-layout class to body for overflow control
  useEffect(() => {
    document.body.classList.add("app-layout");
    return () => {
      document.body.classList.remove("app-layout");
    };
  }, []);

  // Load workflow when workflowId changes
  useEffect(() => {
    if (
      workflowId &&
      workflowId !== currentWorkflowId &&
      workflowId !== deletedWorkflowId
    ) {
      loadWorkflow(workflowId)
        .then(() => {
          setWorkflowId(workflowId);
        })
        .catch((error) => {
          console.error("Failed to load workflow:", error);
          toast.error("Failed to load workflow");
          safeNavigate(ROUTES.HOME);
        })
        .finally(() => {});
    }
  }, [
    workflowId,
    currentWorkflowId,
    deletedWorkflowId,
    loadWorkflow,
    setWorkflowId,
    safeNavigate,
  ]);

  const handleCreateBlank = useCallback(async () => {
    try {
      const newWorkflow = await createWorkflowMutation.mutateAsync({
        name: "Untitled Workflow",
        description: "A new workflow",
      });

      // Clear current workflow
      clearWorkflow();

      // Load the new workflow and wait for it to complete
      await loadWorkflow(newWorkflow.id);

      // Set the workflow ID and name
      setWorkflowId(newWorkflow.id);
      setWorkflowName(newWorkflow.name);

      // Navigate to the new workflow only after it's fully loaded
      safeNavigate(ROUTES.WORKFLOW_DETAIL_BY_ID(newWorkflow.id));
      toast.success("New workflow created!");
    } catch (error) {
      toast.error("Failed to create workflow");
      console.error("Create workflow error:", error);
    }
    setShowNewDropdown(false);
  }, [
    createWorkflowMutation,
    clearWorkflow,
    loadWorkflow,
    setWorkflowId,
    setWorkflowName,
    safeNavigate,
  ]);

  const handleCreateFromTemplate = useCallback(() => {
    setTemplateModalOpen(true);
    setShowNewDropdown(false);
  }, []);

  const handleTemplateWorkflowCreated = useCallback(
    async (workflowId: string) => {
      try {
        // Clear current workflow
        clearWorkflow();

        // Load the new workflow and wait for it to complete
        await loadWorkflow(workflowId);

        // Set the workflow ID and name
        setWorkflowId(workflowId);

        // Navigate to the new workflow only after it's fully loaded
        safeNavigate(ROUTES.WORKFLOW_DETAIL_BY_ID(workflowId));
      } catch (error) {
        console.error("Failed to load workflow from template:", error);
        toast.error("Failed to load workflow from template");
        safeNavigate(ROUTES.HOME);
      }
    },
    [clearWorkflow, loadWorkflow, setWorkflowId, safeNavigate]
  );

  const handleChatWorkflowCreated = useCallback(
    async (workflowId: string) => {
      try {
        // The WorkflowChatModal has already created the workflow and applied the state
        // Set the currentWorkflowId to prevent the useEffect from triggering a reload
        setWorkflowId(workflowId);

        // Navigate to the new workflow
        safeNavigate(ROUTES.WORKFLOW_DETAIL_BY_ID(workflowId));
      } catch (error) {
        console.error("Failed to handle workflow from chat:", error);
        toast.error("Failed to handle workflow from chat");
        safeNavigate(ROUTES.HOME);
      }
    },
    [setWorkflowId, safeNavigate]
  );

  const handleCloneWorkflow = useCallback(async () => {
    if (!hasWorkflow) {
      toast.error("No workflow to clone");
      return;
    }
    setCloneModalOpen(true);
    setShowNewDropdown(false);
  }, [hasWorkflow]);

  const handleCloneWorkflowConfirm = useCallback(
    async (data: { name: string; description?: string }) => {
      if (!currentWorkflowId) return;

      try {
        const clonedWorkflow = await cloneWorkflowMutation.mutateAsync({
          workflowId: currentWorkflowId,
          name: data.name,
          description: data.description,
        });

        // Clear current workflow
        clearWorkflow();

        // Load the cloned workflow and wait for it to complete
        await loadWorkflow(clonedWorkflow.id);

        // Set the workflow ID and name
        setWorkflowId(clonedWorkflow.id);
        setWorkflowName(clonedWorkflow.name);

        // Navigate to the cloned workflow only after it's fully loaded
        safeNavigate(ROUTES.WORKFLOW_DETAIL_BY_ID(clonedWorkflow.id));
        toast.success(`Workflow "${data.name}" cloned successfully!`);
      } catch (error) {
        toast.error("Failed to clone workflow");
        console.error("Clone workflow error:", error);
        throw error;
      }
    },
    [
      currentWorkflowId,
      cloneWorkflowMutation,
      clearWorkflow,
      loadWorkflow,
      setWorkflowId,
      setWorkflowName,
      safeNavigate,
    ]
  );

  const handleCloneModalClose = useCallback(() => {
    setCloneModalOpen(false);
  }, []);

  const handleCreateFromChat = useCallback(() => {
    setChatModalOpen(true);
    setShowNewDropdown(false);
  }, []);

  const handleRename = useCallback(() => {
    setModalState({ isOpen: true, type: "rename" });
  }, []);

  const handleDelete = useCallback(() => {
    setModalState({ isOpen: true, type: "delete" });
  }, []);

  const handleEditDescription = useCallback(() => {
    setDescriptionModalOpen(true);
  }, []);

  const handleModalClose = useCallback(() => {
    setModalState({ isOpen: false, type: "rename" });
  }, []);

  const handleDescriptionModalClose = useCallback(() => {
    setDescriptionModalOpen(false);
  }, []);

  const handleModalConfirm = useCallback(
    async (data: { name?: string }) => {
      if (!currentWorkflowId) return;

      try {
        if (modalState.type === "rename" && data.name) {
          await updateWorkflowMutation.mutateAsync({
            workflowId: currentWorkflowId,
            data: { name: data.name },
          });
          setWorkflowName(data.name);
          toast.success("Workflow renamed successfully!");
        } else if (modalState.type === "delete") {
          await deleteWorkflowMutation.mutateAsync({
            workflowId: currentWorkflowId,
            force: false,
          });
          setDeletedWorkflowId(currentWorkflowId);
          clearWorkflow();
          safeNavigate(ROUTES.HOME);
          toast.success("Workflow deleted successfully!");
        }
      } catch (error) {
        console.error("Modal action failed:", error);
        toast.error(
          modalState.type === "rename"
            ? "Failed to rename workflow"
            : "Failed to delete workflow"
        );
        throw error;
      }
    },
    [
      currentWorkflowId,
      modalState.type,
      updateWorkflowMutation,
      deleteWorkflowMutation,
      setWorkflowName,
      clearWorkflow,
      safeNavigate,
    ]
  );

  const handleDescriptionModalConfirm = useCallback(
    async (data: { description: string }) => {
      if (!currentWorkflowId) return;

      try {
        await updateWorkflowMutation.mutateAsync({
          workflowId: currentWorkflowId,
          data: { description: data.description },
        });
        setWorkflowDescription(data.description);
        toast.success("Workflow description updated successfully!");
      } catch (error) {
        console.error("Failed to update workflow description:", error);
        toast.error("Failed to update workflow description");
        throw error;
      }
    },
    [currentWorkflowId, updateWorkflowMutation, setWorkflowDescription]
  );

  const handleExport = useCallback(
    async (format: "python" | "yaml" = "python") => {
      if (!hasWorkflow) {
        toast.error("No workflow to export");
        return;
      }

      try {
        await exportWorkflow(format);
        toast.success(
          `Workflow exported as ${format.toUpperCase()} successfully!`
        );
      } catch (error) {
        toast.error("Failed to export workflow");
        console.error("Export workflow error:", error);
      }
      setShowExportDropdown(false);
    },
    [hasWorkflow, exportWorkflow]
  );

  const handleExecute = useCallback(async () => {
    if (!hasWorkflow) {
      toast.error("No workflow to execute");
      return;
    }

    try {
      await executeWorkflow();
      toast.success("Workflow executed successfully!");
    } catch (error) {
      toast.error("Failed to execute workflow");
      console.error("Execute workflow error:", error);
    }
  }, [hasWorkflow, executeWorkflow]);

  const handleWorkflowNameDoubleClick = useCallback(() => {
    handleRename();
  }, [handleRename]);

  const getStatusColor = useCallback(() => {
    switch (saveStatus) {
      case "saved":
        return "status-saved";
      case "saving":
      case "edited":
        return "status-saving";
      case "error":
        return "status-error";
      default:
        return "status-saved";
    }
  }, [saveStatus]);

  const getSaveStatusText = useCallback(() => {
    switch (saveStatus) {
      case "saved":
        return "Saved";
      case "saving":
        return "Saving...";
      case "edited":
        return "Edited";
      case "error":
        return "Error";
      default:
        return "Saved";
    }
  }, [saveStatus]);

  return (
    <nav>
      <div
        className={`app-container ${
          isPortrait ? "portrait-mode" : "landscape-mode"
        }`}
      >
        <header className="header">
          <Logo onNavigate={safeNavigate} />

          {/* Workflow Status Bar - Only show in landscape mode */}
          {hasWorkflow && !isPortrait && (
            <div className="workflow-status">
              <span
                className="workflow-name cursor-pointer hover:text-blue-400 transition-colors"
                onDoubleClick={handleWorkflowNameDoubleClick}
                title="Double-click to rename"
              >
                {workflowName}
              </span>
              <span className="status-separator">•</span>
              <span className={`status-indicator ${getStatusColor()}`}>
                {getSaveStatusText()}
              </span>
            </div>
          )}

          <div className="header-controls">
            {/* New Workflow Dropdown - Only show in landscape mode */}
            {!isPortrait && (
              <div
                className="relative"
                style={{ position: "relative", zIndex: 1002 }}
              >
                <HeaderButton
                  icon={ChevronDown}
                  onClick={() => setShowNewDropdown(!showNewDropdown)}
                >
                  New
                </HeaderButton>

                {showNewDropdown && (
                  <div
                    className="dropdown-menu"
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                  >
                    <button
                      className="dropdown-item"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCreateBlank();
                      }}
                    >
                      <FileText className="w-4 h-4" />
                      From Blank
                    </button>
                    <button
                      className="dropdown-item"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCreateFromTemplate();
                      }}
                    >
                      <FileText className="w-4 h-4" />
                      From Template
                    </button>
                    <button
                      className={`dropdown-item ${
                        !hasWorkflow ? "disabled" : ""
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCloneWorkflow();
                      }}
                      disabled={!hasWorkflow}
                    >
                      <Copy className="w-4 h-4" />
                      Clone Existing
                    </button>
                    <button
                      className="dropdown-item"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCreateFromChat();
                      }}
                    >
                      <MessageSquare className="w-4 h-4" />
                      From Chat
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Workflow Actions - Only show in landscape mode */}
            {!isPortrait && (
              <>
                <div className="relative">
                  <HeaderButton
                    icon={Download}
                    onClick={() => setShowExportDropdown(!showExportDropdown)}
                    disabled={!canExport}
                  >
                    Export
                  </HeaderButton>

                  {showExportDropdown && (
                    <div
                      className="dropdown-menu"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      <button
                        className="dropdown-item"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleExport("python");
                        }}
                      >
                        <Code className="w-4 h-4" />
                        Export as Python
                      </button>
                      <button
                        className="dropdown-item"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleExport("yaml");
                        }}
                      >
                        <FileCode className="w-4 h-4" />
                        Export as YAML
                      </button>
                    </div>
                  )}
                </div>

                <HeaderButton
                  icon={Play}
                  onClick={handleExecute}
                  disabled={!canExecute}
                >
                  Execute
                </HeaderButton>

                {/* Settings Dropdown */}
                <SettingsDropdown
                  onRename={handleRename}
                  onDelete={handleDelete}
                  onEditDescription={handleEditDescription}
                  disabled={!hasWorkflow}
                />

                {/* Gateway Management Button - Only show in landscape mode */}
                {!isPortrait && (
                  <HeaderButton
                    icon={Server}
                    onClick={() => safeNavigate(ROUTES.GATEWAYS)}
                    className={
                      location.pathname.startsWith("/gateways")
                        ? "bg-blue-100 dark:bg-blue-900"
                        : ""
                    }
                  >
                    Gateways
                  </HeaderButton>
                )}
              </>
            )}

            <UserAccountDropdown onNavigate={safeNavigate} />
          </div>
        </header>
        <NavigationProvider safeNavigate={safeNavigate}>
          <Outlet />
        </NavigationProvider>

        {/* Floating Status Island - Only show in portrait mode */}
        {hasWorkflow && isPortrait && (
          <div className="floating-status-island">
            <div className="status-island-content">
              <span
                className="workflow-name cursor-pointer hover:text-blue-400 transition-colors"
                onDoubleClick={handleWorkflowNameDoubleClick}
                title="Double-click to rename"
              >
                {workflowName}
              </span>
              <span className="status-separator">•</span>
              <span className={`status-indicator ${getStatusColor()}`}>
                {getSaveStatusText()}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Click outside to close dropdown */}
      {showNewDropdown && (
        <div
          className="fixed inset-0 z-[5]"
          onClick={() => setShowNewDropdown(false)}
        />
      )}

      {/* Click outside to close export dropdown */}
      {showExportDropdown && (
        <div
          className="fixed inset-0 z-[5]"
          onClick={() => setShowExportDropdown(false)}
        />
      )}

      {/* Workflow Modal */}
      <WorkflowModal
        isOpen={modalState.isOpen}
        onClose={handleModalClose}
        type={modalState.type}
        workflowName={workflowName}
        onConfirm={handleModalConfirm}
        isLoading={
          updateWorkflowMutation.isPending || deleteWorkflowMutation.isPending
        }
      />

      {/* Workflow Description Modal */}
      <WorkflowDescriptionModal
        isOpen={descriptionModalOpen}
        onClose={handleDescriptionModalClose}
        workflowDescription={workflowDescription}
        onConfirm={handleDescriptionModalConfirm}
        isLoading={updateWorkflowMutation.isPending}
      />

      {/* Template Modal */}
      <TemplateModal
        isOpen={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        onWorkflowCreated={handleTemplateWorkflowCreated}
      />

      {/* Chat Modal */}
      <WorkflowChatModal
        isOpen={chatModalOpen}
        onClose={() => setChatModalOpen(false)}
        onWorkflowCreated={handleChatWorkflowCreated}
      />

      {/* Clone Workflow Modal */}
      <CloneWorkflowModal
        isOpen={cloneModalOpen}
        onClose={handleCloneModalClose}
        originalWorkflowName={workflowName}
        onConfirm={handleCloneWorkflowConfirm}
        isLoading={cloneWorkflowMutation.isPending}
      />
    </nav>
  );
};

export default Layout;
