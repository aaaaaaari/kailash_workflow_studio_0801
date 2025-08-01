import {
  ReactFlow,
  Controls,
  Background,
  BackgroundVariant,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useRef, useEffect, useState } from "react";
import { useWorkflowStore } from "../../store/workflowStore";
import KailashNode from "./KailashNode";
import { KailashEdge } from "./KailashEdge";

function WorkflowCanvasInner() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();
  const [contextMenu, setContextMenu] = useState<{
    show: boolean;
    x: number;
    y: number;
    edgeId?: string;
    nodeId?: string;
  }>({ show: false, x: 0, y: 0 });

  // Track the last clicked item to determine what to delete
  const [lastClickedItem, setLastClickedItem] = useState<{
    type: "node" | "edge";
    id: string;
  } | null>(null);

  // Track if we've already auto-fitted for the current workflow
  const [hasAutoFitted, setHasAutoFitted] = useState(false);

  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addNode,
    deleteNode,
    deleteEdge,
    setSelectedEdge,
    setSelectedNode,
    ensureEdgeMarkers,
    lastUpdate,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useWorkflowStore();

  // Ensure all edges have proper arrow markers on mount
  useEffect(() => {
    ensureEdgeMarkers();
  }, [ensureEdgeMarkers]);

  // Auto-fit the graph when nodes or edges change (but only once per workflow load)
  useEffect(() => {
    if (nodes.length > 0 || edges.length > 0) {
      // Only auto-fit if we haven't already done so for this workflow
      if (!hasAutoFitted) {
        // Use a small delay to ensure the nodes are properly rendered
        const timer = setTimeout(() => {
          fitView({
            padding: 0.1,
            includeHiddenNodes: false,
            minZoom: 0.1,
            maxZoom: 2,
          });
          setHasAutoFitted(true);
          console.log("Auto-fitted graph to viewport");
        }, 100);

        return () => clearTimeout(timer);
      }
    } else {
      // Reset auto-fit flag when workflow is cleared
      setHasAutoFitted(false);
      // Reset to default view when workflow is empty
      const timer = setTimeout(() => {
        fitView({
          padding: 0.1,
          includeHiddenNodes: false,
          minZoom: 0.1,
          maxZoom: 2,
        });
        console.log("Reset to default view for empty workflow");
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [nodes, edges, hasAutoFitted, fitView]);

  // Reset auto-fit flag when lastUpdate changes (indicates workflow was loaded)
  useEffect(() => {
    setHasAutoFitted(false);
  }, [lastUpdate]);

  // Debug: Log when nodes or edges change
  useEffect(() => {
    console.log("Canvas nodes/edges updated:", {
      nodesCount: nodes.length,
      edgesCount: edges.length,
      lastUpdate,
      nodes: nodes,
      edges: edges,
    });
  }, [nodes, edges, lastUpdate]);

  // Manual fit view function
  const handleFitView = useCallback(() => {
    fitView({
      padding: 0.1,
      includeHiddenNodes: false,
      minZoom: 0.1,
      maxZoom: 2,
    });
    console.log("Manual fit view triggered");
  }, [fitView]);

  // Focus the canvas wrapper
  const focusCanvas = () => {
    if (reactFlowWrapper.current) {
      reactFlowWrapper.current.focus();
    }
  };

  // Focus canvas when clicking on nodes or edges
  const handleNodeClick = useCallback((nodeId: string) => {
    console.log("Node clicked, setting last clicked item:", {
      type: "node",
      id: nodeId,
    });
    setLastClickedItem({ type: "node", id: nodeId });
    focusCanvas();
  }, []);

  // Define node and edge types with the click handler
  const nodeTypes = {
    kailashNode: (props: any) => (
      <KailashNode {...props} onNodeClick={handleNodeClick} />
    ),
  } as any;
  const edgeTypes = {
    default: KailashEdge,
  };

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const nodeType = event.dataTransfer.getData("application/reactflow");
      if (!nodeType) return;

      // Use ReactFlow's screenToFlowPosition to properly convert coordinates
      // This accounts for zoom and pan transformations
      const flowPosition = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      // Adjust position to account for:
      // 1. Where the user grabbed the node card (offset)
      // 2. Center the node (assuming node width ~180px, height ~80px)
      const nodeWidth = 180;
      const nodeHeight = 80;

      const position = {
        x: flowPosition.x - nodeWidth / 2,
        y: flowPosition.y - nodeHeight / 2,
      };

      addNode(nodeType, position);
    },
    [addNode, screenToFlowPosition]
  );

  // Focus canvas when clicking on edges
  const onEdgeClick = useCallback(
    (event: any, edge: any) => {
      console.log("Edge clicked:", edge.id);
      event.stopPropagation();
      event.preventDefault();
      setSelectedEdge(edge.id);
      console.log("Edge clicked, setting last clicked item:", {
        type: "edge",
        id: edge.id,
      });
      setLastClickedItem({ type: "edge", id: edge.id });
      focusCanvas();
    },
    [setSelectedEdge]
  );

  const onEdgeContextMenu = useCallback((event: any, edge: any) => {
    event.preventDefault();
    setContextMenu({
      show: true,
      x: event.clientX,
      y: event.clientY,
      edgeId: edge.id,
    });
  }, []);

  const onNodeContextMenu = useCallback((event: any, node: any) => {
    event.preventDefault();
    setContextMenu({
      show: true,
      x: event.clientX,
      y: event.clientY,
      nodeId: node.id,
    });
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedEdge(null);
    setSelectedNode(null);
    setLastClickedItem(null);
    setContextMenu({ show: false, x: 0, y: 0 });
    focusCanvas();
  }, [setSelectedEdge, setSelectedNode]);

  const handleContextMenuAction = useCallback(
    (action: string) => {
      if (action === "delete") {
        if (contextMenu.edgeId) {
          deleteEdge(contextMenu.edgeId);
        } else if (contextMenu.nodeId) {
          deleteNode(contextMenu.nodeId);
        }
      }
      setContextMenu({ show: false, x: 0, y: 0 });
    },
    [contextMenu.edgeId, contextMenu.nodeId, deleteEdge, deleteNode]
  );

  // Handle keyboard events for deletion and undo/redo
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Only handle keyboard events if the canvas is focused
      if (event.target !== reactFlowWrapper.current) {
        return;
      }

      // Handle Ctrl/Cmd+F for fit view
      if ((event.ctrlKey || event.metaKey) && event.key === "f") {
        event.preventDefault();
        handleFitView();
        return;
      }

      // Handle Ctrl/Cmd+Z for undo
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key === "z" &&
        !event.shiftKey
      ) {
        event.preventDefault();
        if (canUndo()) {
          console.log("Undo triggered via keyboard");
          undo();
        } else {
          console.log("No more states to undo");
        }
        return;
      }

      // Handle Ctrl/Cmd+Y or Ctrl/Cmd+Shift+Z for redo
      if (
        (event.ctrlKey || event.metaKey) &&
        (event.key === "y" || (event.key === "z" && event.shiftKey))
      ) {
        event.preventDefault();
        if (canRedo()) {
          console.log("Redo triggered via keyboard");
          redo();
        } else {
          console.log("No more states to redo");
        }
        return;
      }

      // Handle Delete/Backspace for deletion
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();

        // Only delete the last clicked item
        if (lastClickedItem) {
          console.log("Deleting last clicked item:", lastClickedItem);
          if (lastClickedItem.type === "node") {
            deleteNode(lastClickedItem.id);
          } else if (lastClickedItem.type === "edge") {
            deleteEdge(lastClickedItem.id);
          }
        } else {
          console.log("No last clicked item to delete");
        }
      }
    };

    // Add event listener to the canvas wrapper
    const canvasElement = reactFlowWrapper.current;
    if (canvasElement) {
      canvasElement.addEventListener("keydown", handleKeyDown);
      // Make the canvas focusable
      canvasElement.tabIndex = 0;
    }

    return () => {
      if (canvasElement) {
        canvasElement.removeEventListener("keydown", handleKeyDown);
      }
    };
  }, [
    lastClickedItem,
    deleteNode,
    deleteEdge,
    undo,
    redo,
    canUndo,
    canRedo,
    handleFitView,
  ]);

  // Global keyboard event listener for undo/redo (works even when canvas is not focused)
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      // Handle Ctrl/Cmd+F for fit view
      if ((event.ctrlKey || event.metaKey) && event.key === "f") {
        // Only handle if we're not in an input field
        const target = event.target as HTMLElement;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.contentEditable === "true")
        ) {
          return; // Let the input handle it
        }

        event.preventDefault();
        console.log("Fit view triggered via global keyboard");
        handleFitView();
        return;
      }

      // Handle Ctrl/Cmd+Z for undo
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key === "z" &&
        !event.shiftKey
      ) {
        // Only handle if we're not in an input field
        const target = event.target as HTMLElement;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.contentEditable === "true")
        ) {
          return; // Let the input handle it
        }

        event.preventDefault();
        if (canUndo()) {
          console.log("Undo triggered via global keyboard");
          undo();
        } else {
          console.log("No more states to undo");
        }
        return;
      }

      // Handle Ctrl/Cmd+Y or Ctrl/Cmd+Shift+Z for redo
      if (
        (event.ctrlKey || event.metaKey) &&
        (event.key === "y" || (event.key === "z" && event.shiftKey))
      ) {
        // Only handle if we're not in an input field
        const target = event.target as HTMLElement;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.contentEditable === "true")
        ) {
          return; // Let the input handle it
        }

        event.preventDefault();
        if (canRedo()) {
          console.log("Redo triggered via global keyboard");
          redo();
        } else {
          console.log("No more states to redo");
        }
        return;
      }
    };

    // Add global event listener
    document.addEventListener("keydown", handleGlobalKeyDown);

    return () => {
      document.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [undo, redo, canUndo, canRedo, handleFitView]);

  // Close context menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      setContextMenu({ show: false, x: 0, y: 0 });
    };

    if (contextMenu.show) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [contextMenu.show]);

  // Determine context menu title and icon based on what's being deleted
  const getContextMenuInfo = () => {
    if (contextMenu.edgeId) {
      return { title: "Delete Edge" };
    } else if (contextMenu.nodeId) {
      return { title: "Delete Node" };
    }
    return { title: "Delete" };
  };

  const contextMenuInfo = getContextMenuInfo();

  return (
    <div className="canvas" ref={reactFlowWrapper}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onEdgeClick={onEdgeClick}
        onEdgeContextMenu={onEdgeContextMenu}
        onNodeContextMenu={onNodeContextMenu}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
        style={{ width: "100%", height: "100%" }}
      >
        <Controls>
          <button
            onClick={handleFitView}
            title="Fit View (Ctrl/Cmd+F)"
            style={{
              width: "28px",
              height: "28px",
              border: "1px solid #555",
              borderRadius: "3px",
              background: "#333",
              color: "#fff",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "12px",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#444";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "#333";
            }}
          >
            ⤢
          </button>
        </Controls>
        <Background
          variant={BackgroundVariant.Dots}
          gap={12}
          size={1}
          color="#333"
        />
      </ReactFlow>

      {/* Context Menu */}
      {contextMenu.show && (
        <div
          style={{
            position: "fixed",
            top: contextMenu.y,
            left: contextMenu.x,
            background: "#333",
            border: "1px solid #555",
            borderRadius: "6px",
            padding: "4px 0",
            zIndex: 1000,
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          }}
        >
          <button
            onClick={() => handleContextMenuAction("delete")}
            style={{
              display: "block",
              width: "100%",
              padding: "8px 16px",
              background: "none",
              border: "none",
              color: "#e0e0e0",
              cursor: "pointer",
              fontSize: "13px",
              textAlign: "left",
              minWidth: "120px",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#444";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
            }}
          >
            {contextMenuInfo.title}
          </button>
        </div>
      )}
    </div>
  );
}

export function WorkflowCanvas() {
  return (
    <div className="workflow-canvas">
      <ReactFlowProvider>
        <WorkflowCanvasInner />
      </ReactFlowProvider>
    </div>
  );
}
