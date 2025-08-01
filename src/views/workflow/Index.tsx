import { Chatbot } from "@/components/chatbot/Chatbot";
import { NodePalette } from "@/components/node-palette";
import { PropertiesPanel } from "@/components/properties-panel/PropertiesPanel";
import { WorkflowCanvas } from "@/components/workflow-canvas";
import ExecutionProgress from "@/components/ExecutionProgress";
import { useWorkflowStore } from "@/store/workflowStore";
import { useNavigationContext } from "@/contexts/NavigationContext";
import { useOrientation } from "@/hooks/useOrientation";
import { useEffect, useCallback, useState } from "react";

interface RightColumnProps {
  onNavigate?: (to: string) => void;
}

function RightColumn({ onNavigate }: RightColumnProps) {
  const { propertiesWidth, setPropertiesWidth } = useWorkflowStore();
  const [isResizing, setIsResizing] = useState(false);

  const startResizing = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const stopResizing = useCallback(() => {
    setIsResizing(false);
  }, []);

  const resize = useCallback(
    (e: MouseEvent) => {
      if (isResizing) {
        const newWidth = window.innerWidth - e.clientX;
        if (newWidth >= 250 && newWidth <= 500) {
          setPropertiesWidth(newWidth);
        }
      }
    },
    [isResizing, setPropertiesWidth]
  );

  useEffect(() => {
    if (isResizing) {
      window.addEventListener("mousemove", resize);
      window.addEventListener("mouseup", stopResizing);
      return () => {
        window.removeEventListener("mousemove", resize);
        window.removeEventListener("mouseup", stopResizing);
      };
    }
  }, [isResizing, resize, stopResizing]);

  return (
    <div className="right-column" style={{ width: `${propertiesWidth}px` }}>
      <div className="properties-resize-handle" onMouseDown={startResizing} />
      <PropertiesPanel />
      <Chatbot onNavigate={onNavigate} />
    </div>
  );
}

const WorkflowPage = () => {
  const { sidebarWidth, propertiesWidth } = useWorkflowStore();
  const { safeNavigate } = useNavigationContext();
  const { isPortrait } = useOrientation();

  useEffect(() => {
    if (isPortrait) {
      // In portrait mode, set sidebar and properties width to 0 since components are not rendered
      document.documentElement.style.setProperty("--sidebar-width", "0px");
      document.documentElement.style.setProperty("--properties-width", "0px");
    } else {
      // In landscape mode, use the actual widths
      document.documentElement.style.setProperty(
        "--sidebar-width",
        `${sidebarWidth}px`
      );
      document.documentElement.style.setProperty(
        "--properties-width",
        `${propertiesWidth}px`
      );
    }
  }, [sidebarWidth, propertiesWidth, isPortrait]);

  return (
    <>
      {!isPortrait && <NodePalette />}
      <WorkflowCanvas />
      {!isPortrait && <RightColumn onNavigate={safeNavigate} />}
      <ExecutionProgress />
    </>
  );
};

export default WorkflowPage;
