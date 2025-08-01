import { useCallback, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useWorkflowStore } from "@/store/workflowStore";
import toast from "react-hot-toast";

interface NavigationGuardOptions {
  enabled?: boolean;
  message?: string;
}

export const useNavigationGuard = (options: NavigationGuardOptions = {}) => {
  const {
    enabled = true,
    message = "You have unsaved changes. Do you want to save them before leaving?",
  } = options;
  const navigate = useNavigate();
  const location = useLocation();
  const { isDirty, saveStatus, saveWorkflow } = useWorkflowStore();
  const isNavigatingRef = useRef(false);

  // Handle browser back/forward and page refresh
  useEffect(() => {
    if (!enabled) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isDirty && saveStatus !== "saving") {
        event.preventDefault();
        event.returnValue = message;
        return message;
      }
    };

    const handlePopState = (event: PopStateEvent) => {
      if (isDirty && saveStatus !== "saving" && !isNavigatingRef.current) {
        event.preventDefault();
        const confirmed = window.confirm(message);
        if (!confirmed) {
          // Push the current state back to prevent navigation
          window.history.pushState(null, "", location.pathname);
        }
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [enabled, isDirty, saveStatus, message, location.pathname]);

  // Safe navigation function that checks for unsaved changes
  const safeNavigate = useCallback(
    async (to: string, options?: { replace?: boolean; state?: any }) => {
      if (!enabled || !isDirty || saveStatus === "saving") {
        isNavigatingRef.current = true;
        navigate(to, options);
        return;
      }

      // Show confirmation dialog
      const confirmed = window.confirm(message);

      if (confirmed) {
        try {
          // Try to save the workflow first
          if (saveStatus === "edited") {
            await saveWorkflow();
            toast.success("Workflow saved successfully");
          }
          isNavigatingRef.current = true;
          navigate(to, options);
        } catch (error) {
          console.error("Failed to save workflow before navigation:", error);
          toast.error("Failed to save workflow. Please try again.");
          // Still allow navigation even if save fails
          isNavigatingRef.current = true;
          navigate(to, options);
        }
      }
    },
    [enabled, isDirty, saveStatus, message, navigate, saveWorkflow]
  );

  // Reset navigation flag when location changes
  useEffect(() => {
    isNavigatingRef.current = false;
  }, [location]);

  return {
    safeNavigate,
    isDirty,
    saveStatus,
    isNavigating: isNavigatingRef.current,
  };
};
