import { Outlet, useLocation } from "react-router-dom";
import { useState, useCallback } from "react";
import { ChevronDown, FileText, MessageSquare, Server } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { HeaderButton } from "@/components/ui/HeaderButton";
import UserAccountDropdown from "./UserAccountDropdown";
import { TemplateModal } from "@/components/ui/TemplateModal";
import { ChatModal } from "@/components/ui/ChatModal";
import { useCreateWorkflow } from "@/hooks/useWorkflowApi";
import { useWorkflowStore } from "@/store/workflowStore";
import { useNavigationGuard } from "@/hooks/useNavigationGuard";
import { ROUTES } from "@/configs/routeConfig";
import toast from "react-hot-toast";
import "@/styles/globals.css";

const FullWidthLayout = () => {
  const [showNewDropdown, setShowNewDropdown] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const location = useLocation();

  // React Query mutations
  const createWorkflowMutation = useCreateWorkflow();

  const { clearWorkflow, loadWorkflow, setWorkflowId, setWorkflowName } =
    useWorkflowStore();

  // Navigation guard disabled for non-workflow pages
  const { safeNavigate } = useNavigationGuard({
    enabled: false,
  });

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

  const handleCreateFromChat = useCallback(() => {
    setChatModalOpen(true);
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
        // The ChatModal has already created the workflow and applied the state
        // We just need to navigate to it
        safeNavigate(ROUTES.WORKFLOW_DETAIL_BY_ID(workflowId));
      } catch (error) {
        console.error("Failed to handle workflow from chat:", error);
        toast.error("Failed to handle workflow from chat");
        safeNavigate(ROUTES.HOME);
      }
    },
    [safeNavigate]
  );

  return (
    <nav>
      <div className="full-width-container">
        <header className="header">
          <Logo onNavigate={safeNavigate} />
          <div className="header-controls">
            {/* New Workflow Dropdown */}
            <div
              className="relative"
              style={{ position: "relative", zIndex: 1002 }}
            >
              <HeaderButton
                icon={ChevronDown}
                onClick={() => setShowNewDropdown(!showNewDropdown)}
              >
                New Workflow
              </HeaderButton>

              {showNewDropdown && (
                <div
                  className="dropdown-menu"
                  style={{ right: 0, left: "auto" }}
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

            {/* Gateway Management Button */}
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

            <UserAccountDropdown onNavigate={safeNavigate} />
          </div>
        </header>
        <main className="full-width-content">
          <Outlet />
        </main>
      </div>

      {/* Click outside to close dropdown */}
      {showNewDropdown && (
        <div
          className="fixed inset-0 z-[5]"
          onClick={() => setShowNewDropdown(false)}
        />
      )}

      {/* Template Modal */}
      <TemplateModal
        isOpen={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        onWorkflowCreated={handleTemplateWorkflowCreated}
      />

      {/* Chat Modal */}
      <ChatModal
        isOpen={chatModalOpen}
        onClose={() => setChatModalOpen(false)}
        onWorkflowCreated={handleChatWorkflowCreated}
      />
    </nav>
  );
};

export default FullWidthLayout;
