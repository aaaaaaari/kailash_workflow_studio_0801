import { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { useWorkflowStore } from "../../store/workflowStore";

interface KailashNodeProps extends NodeProps<any> {
  onNodeClick?: (nodeId: string) => void;
}

const KailashNode = memo(({ id, data, onNodeClick }: KailashNodeProps) => {
  const { setSelectedNode, executionResults, selectedNodeId } =
    useWorkflowStore();
  const executionResult = executionResults.get(id);

  const handleNodeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setSelectedNode(id);

    // Call the parent's onNodeClick callback to track last clicked item
    if (onNodeClick) {
      onNodeClick(id);
    }

    // Focus the canvas so keyboard shortcuts work
    const canvasElement = document.querySelector(".canvas") as HTMLElement;
    if (canvasElement) {
      canvasElement.focus();
    }
  };

  const isExecuted = executionResult !== undefined;
  const isSelected = selectedNodeId === id;

  // Helper function to render config values
  const renderConfigValue = (value: any): string => {
    if (value === null || value === undefined) return "—";
    if (typeof value === "string") {
      return value.length > 20 ? value.substring(0, 20) + "..." : value;
    }
    if (typeof value === "number") return value.toString();
    if (typeof value === "boolean") return value ? "✓" : "✗";
    if (Array.isArray(value)) return `[${value.length} items]`;
    if (typeof value === "object") return `{${Object.keys(value).length} keys}`;
    return String(value);
  };

  // Get config entries to display
  const configEntries = Object.entries(data.config || {}).slice(0, 3); // Show first 3 config items

  return (
    <div
      className={`kailash-node ${isSelected ? "selected" : ""} ${
        isExecuted ? "executed" : ""
      }`}
      onClick={handleNodeClick}
    >
      {/* Input handles */}
      {data.inputs > 0 && (
        <Handle
          type="target"
          position={Position.Top}
          id="input"
          className="kailash-handle"
          style={{
            width: "16px",
            height: "16px",
            background: "#0084ff",
            border: "2px solid #242424",
            top: "-8px",
            left: "50%",
            transform: "translateX(-50%)",
          }}
        />
      )}

      {/* Node content */}
      <div className="node-header">
        <span className="node-icon">{data.icon || "📦"}</span>
        <span className="node-label">{data.label}</span>
      </div>

      {/* Configuration section */}
      {configEntries.length > 0 && (
        <div className="node-config">
          <div className="config-items">
            {configEntries.map(([key, value]) => (
              <div key={key} className="config-item">
                <span className="config-key">{key}:</span>
                <span className="config-value">{renderConfigValue(value)}</span>
              </div>
            ))}
            {Object.keys(data.config || {}).length > 3 && (
              <div className="config-more">
                +{Object.keys(data.config || {}).length - 3} more
              </div>
            )}
          </div>
        </div>
      )}

      {/* Execution status */}
      {isExecuted && (
        <div className="execution-status">
          <span className={executionResult ? "status-success" : "status-error"}>
            {executionResult ? "✓ Executed" : "✗ Failed"}
          </span>
        </div>
      )}

      {/* Output handles - properly positioned for multiple outputs */}
      {Object.entries(data.outputs).map(([outputKey], index) => {
        const totalOutputs = Object.keys(data.outputs).length;
        const spacing = totalOutputs > 1 ? 30 : 0; // Space between handles when multiple outputs
        const startOffset =
          totalOutputs > 1 ? -((totalOutputs - 1) * spacing) / 2 : 0;
        const leftPosition =
          totalOutputs > 1
            ? `calc(50% + ${startOffset + index * spacing}px)`
            : "50%";

        return (
          <Handle
            key={outputKey}
            type="source"
            position={Position.Bottom}
            id={outputKey}
            className="kailash-handle"
            style={{
              width: "12px",
              height: "12px",
              background: "#555",
              border: "2px solid #242424",
              left: leftPosition,
              bottom: "-6px",
              transform: "translateX(-50%)",
            }}
          />
        );
      })}
    </div>
  );
});

KailashNode.displayName = "KailashNode";

export default KailashNode;
