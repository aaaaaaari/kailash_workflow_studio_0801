import React, { useState, useEffect, useCallback } from "react";
import { useWorkflowStore } from "@/store/workflowStore";
import { useNodeTypeDetails } from "@/hooks/useNodeApi";

const MIN_WIDTH = 250;
const MAX_WIDTH = 500;

export function PropertiesPanel() {
  const {
    selectedNodeId,
    nodes,
    updateNode,
    propertiesWidth,
    setPropertiesWidth,
    propertiesHeight,
  } = useWorkflowStore();

  const selectedNode = nodes.find((node) => node.id === selectedNodeId);

  // Use React Query for fetching node type details
  const { data: nodeTypeData, isLoading: nodeTypeLoading } = useNodeTypeDetails(
    selectedNode?.data.nodeType || ""
  );

  const [nodeLabel, setNodeLabel] = useState("");
  const [nodeConfig, setNodeConfig] = useState<Record<string, unknown>>({});
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    if (selectedNode) {
      setNodeLabel(selectedNode.data.label);
      setNodeConfig(selectedNode.data.config || {});
    } else {
      setNodeLabel("");
      setNodeConfig({});
    }
  }, [selectedNode?.id]);

  const handleLabelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNodeLabel(e.target.value);
  };

  const handleLabelBlur = useCallback(() => {
    if (selectedNode && nodeLabel.trim()) {
      updateNode(selectedNode.id, {
        data: { ...selectedNode.data, label: nodeLabel.trim() },
      });
    }
  }, [selectedNode, nodeLabel, updateNode]);

  const handleConfigChange = useCallback(
    (key: string, value: unknown) => {
      const newConfig = { ...nodeConfig, [key]: value };
      setNodeConfig(newConfig);

      if (selectedNode) {
        updateNode(selectedNode.id, {
          data: { ...selectedNode.data, config: newConfig },
        });
      }
    },
    [selectedNode, nodeConfig, updateNode]
  );

  const stopResizing = useCallback(() => {
    setIsResizing(false);
  }, []);

  const resize = useCallback(
    (e: MouseEvent) => {
      if (isResizing) {
        const newWidth = window.innerWidth - e.clientX;
        if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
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
    <div
      className="properties-panel"
      style={{
        width: `${propertiesWidth}px`,
        height: `${propertiesHeight}px`,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div className="panel-header">
        <div className="panel-header-content">
          <div className="panel-title">
            <h3>Node Properties</h3>
          </div>
        </div>
      </div>

      {selectedNode ? (
        <div className="properties-content">
          <div className="properties-scroll-container">
            <div className="property-section">
              <div className="section-header">
                <h4>General</h4>
              </div>

              <div className="property-group">
                <label className="property-label">
                  Label
                  <span className="required-indicator">*</span>
                </label>
                <input
                  type="text"
                  className="property-input"
                  value={nodeLabel}
                  onChange={handleLabelChange}
                  onBlur={handleLabelBlur}
                  placeholder="Enter node label..."
                />
              </div>

              <div className="property-group">
                <label className="property-label">Type</label>
                <div className="property-display property-display-readonly">
                  <span className="property-display-value property-display-readonly-value">
                    {selectedNode.data.nodeType}
                  </span>
                </div>
              </div>

              <div className="property-group">
                <label className="property-label">Category</label>
                <div className="property-display property-display-readonly">
                  <span className="category-name property-display-readonly-value">
                    {selectedNode.data.category}
                  </span>
                </div>
              </div>
            </div>

            <div className="property-section">
              <div className="section-header">
                <h4>Configuration</h4>
              </div>

              {nodeTypeLoading ? (
                <div className="loading-state">
                  <div className="loading-spinner"></div>
                  <span>Loading configuration schema...</span>
                </div>
              ) : nodeTypeData?.schema?.parameters ? (
                renderDynamicConfigFromParameters(
                  nodeTypeData.schema.parameters,
                  nodeConfig,
                  handleConfigChange
                )
              ) : (
                renderNodeSpecificConfig(
                  selectedNode.data.nodeType,
                  nodeConfig,
                  handleConfigChange
                )
              )}
            </div>

            <div className="property-section">
              <div className="section-header">
                <h4>Debug Info</h4>
              </div>
              <div className="property-group">
                <label className="property-label">Node ID</label>
                <div className="property-display property-display-readonly">
                  <span className="property-display-value property-display-readonly-value debug-id">
                    {selectedNode.id}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <p>Select a node from the canvas to view and edit its properties</p>
        </div>
      )}
    </div>
  );
}

// Render dynamic configuration based on API parameters array
function renderDynamicConfigFromParameters(
  parameters: Array<{
    name: string;
    type: string;
    description: string;
    required: boolean;
    default: unknown;
    options: string[] | null;
  }>,
  config: Record<string, unknown>,
  onChange: (key: string, value: unknown) => void
) {
  return parameters.map((param) => {
    const currentValue = config[param.name] ?? param.default ?? "";

    switch (param.type) {
      case "boolean":
      case "bool":
        return (
          <div className="property-group" key={param.name}>
            <label className="property-label checkbox-label">
              <input
                type="checkbox"
                className="property-checkbox"
                checked={
                  typeof currentValue === "boolean"
                    ? currentValue
                    : Boolean(currentValue && typeof currentValue !== "object")
                }
                onChange={(e) => onChange(param.name, e.target.checked)}
              />
              <span className="checkbox-text flex items-center gap-2">
                {param.name.charAt(0).toUpperCase() + param.name.slice(1)}
                {param.required && (
                  <span className="required-indicator">*</span>
                )}
              </span>
            </label>
            {param.description && (
              <div className="property-description">{param.description}</div>
            )}
          </div>
        );

      case "number":
      case "int":
      case "float":
        return (
          <div className="property-group" key={param.name}>
            <label className="property-label">
              {param.name}
              {param.required && <span className="required-indicator">*</span>}
            </label>
            <input
              type="number"
              className="property-input"
              value={typeof currentValue === "number" ? currentValue : ""}
              onChange={(e) => onChange(param.name, Number(e.target.value))}
              placeholder={param.description}
            />
            {param.description && (
              <div className="property-description">{param.description}</div>
            )}
          </div>
        );

      case "object":
      case "dict":
        return (
          <div className="property-group" key={param.name}>
            <label className="property-label">
              {param.name}
              {param.required && <span className="required-indicator">*</span>}
            </label>
            <textarea
              className="property-input property-textarea"
              rows={4}
              value={
                typeof currentValue === "object" && currentValue !== null
                  ? JSON.stringify(currentValue, null, 2)
                  : String(currentValue || "{}")
              }
              onChange={(e) => {
                try {
                  const parsed = JSON.parse(e.target.value);
                  onChange(param.name, parsed);
                } catch {
                  onChange(param.name, e.target.value);
                }
              }}
              placeholder={param.description || "Enter JSON object..."}
            />
            {param.description && (
              <div className="property-description">{param.description}</div>
            )}
          </div>
        );

      case "array":
      case "list":
        return (
          <div className="property-group" key={param.name}>
            <label className="property-label">
              {param.name}
              {param.required && <span className="required-indicator">*</span>}
            </label>
            <div className="list-items-container">
              {Array.isArray(currentValue) ? (
                currentValue.map((item, index) => (
                  <div key={index} className="list-item-row">
                    <input
                      type="text"
                      className="property-input list-item-input"
                      value={String(item || "")}
                      onChange={(e) => {
                        const newList = [...currentValue];
                        newList[index] = e.target.value;
                        onChange(param.name, newList);
                      }}
                      placeholder={`Item ${index + 1}`}
                    />
                    <button
                      type="button"
                      className="list-item-remove-btn"
                      onClick={() => {
                        const newList = currentValue.filter(
                          (_, i) => i !== index
                        );
                        onChange(param.name, newList);
                      }}
                      title="Remove item"
                    >
                      ×
                    </button>
                  </div>
                ))
              ) : (
                <div className="empty-list-message">No items in list</div>
              )}
              <button
                type="button"
                className="list-item-add-btn"
                onClick={() => {
                  const newList = Array.isArray(currentValue)
                    ? [...currentValue, ""]
                    : [""];
                  onChange(param.name, newList);
                }}
              >
                + Add Item
              </button>
            </div>
            {param.description && (
              <div className="property-description">{param.description}</div>
            )}
          </div>
        );

      case "string":
      case "str":
      default:
        // Check if this should be a select based on options
        if (param.options && param.options.length > 0) {
          return (
            <div className="property-group" key={param.name}>
              <label className="property-label">
                {param.name}
                {param.required && (
                  <span className="required-indicator">*</span>
                )}
              </label>
              <select
                className="property-input property-select"
                value={String(currentValue || "")}
                onChange={(e) => onChange(param.name, e.target.value)}
              >
                {!param.required && <option value="">-- Select --</option>}
                {param.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {param.description && (
                <div className="property-description">{param.description}</div>
              )}
            </div>
          );
        } else {
          return (
            <div className="property-group" key={param.name}>
              <label className="property-label">
                {param.name}
                {param.required && (
                  <span className="required-indicator">*</span>
                )}
              </label>
              <input
                type="text"
                className="property-input"
                value={String(currentValue || "")}
                onChange={(e) => onChange(param.name, e.target.value)}
                placeholder={param.description}
              />
              {param.description && (
                <div className="property-description">{param.description}</div>
              )}
            </div>
          );
        }
    }
  });
}

// Render node-specific configuration based on node type
function renderNodeSpecificConfig(
  nodeType: string,
  config: Record<string, unknown>,
  onChange: (key: string, value: unknown) => void
) {
  switch (nodeType) {
    case "SwitchNode":
      return (
        <>
          <div className="property-group">
            <label className="property-label">
              Condition
              <span className="required-indicator">*</span>
            </label>
            <input
              type="text"
              className="property-input"
              value={String(config.condition || "")}
              onChange={(e) => onChange("condition", e.target.value)}
              placeholder="e.g., data.value > 10"
            />
            <div className="property-description">
              JavaScript expression that determines the switch path
            </div>
          </div>
        </>
      );

    case "LoopNode":
      return (
        <>
          <div className="property-group">
            <label className="property-label">
              Condition Type
              <span className="required-indicator">*</span>
            </label>
            <select
              className="property-input property-select"
              value={String(config.conditionType || "counter")}
              onChange={(e) => onChange("conditionType", e.target.value)}
            >
              <option value="counter">Counter</option>
              <option value="expression">Expression</option>
              <option value="callback">Callback</option>
            </select>
          </div>
          {config.conditionType === "counter" && (
            <div className="property-group">
              <label className="property-label">
                Max Iterations
                <span className="required-indicator">*</span>
              </label>
              <input
                type="number"
                className="property-input"
                value={
                  typeof config.maxIterations === "number"
                    ? config.maxIterations
                    : 100
                }
                onChange={(e) =>
                  onChange("maxIterations", Number(e.target.value))
                }
                min="1"
                max="10000"
              />
            </div>
          )}
          {config.conditionType === "expression" && (
            <div className="property-group">
              <label className="property-label">
                Expression
                <span className="required-indicator">*</span>
              </label>
              <input
                type="text"
                className="property-input"
                value={String(config.expression || "")}
                onChange={(e) => onChange("expression", e.target.value)}
                placeholder="e.g., iteration < 10"
              />
            </div>
          )}
        </>
      );

    case "PythonCodeNode":
      return (
        <>
          <div className="property-group">
            <label className="property-label">
              Code
              <span className="required-indicator">*</span>
            </label>
            <textarea
              className="property-input property-textarea code-textarea"
              rows={12}
              value={String(config.code || "")}
              onChange={(e) => onChange("code", e.target.value)}
              placeholder="# Python code here&#10;# Access input data via 'data' variable&#10;# Return output via 'return' statement"
            />
            <div className="property-description">
              Write Python code to process your data. Use the 'data' variable to
              access input.
            </div>
          </div>
        </>
      );

    case "HTTPRequestNode":
      return (
        <>
          <div className="property-group">
            <label className="property-label">
              URL
              <span className="required-indicator">*</span>
            </label>
            <input
              type="text"
              className="property-input"
              value={String(config.url || "")}
              onChange={(e) => onChange("url", e.target.value)}
              placeholder="https://api.example.com/data"
            />
          </div>
          <div className="property-group">
            <label className="property-label">
              Method
              <span className="required-indicator">*</span>
            </label>
            <select
              className="property-input property-select"
              value={String(config.method || "GET")}
              onChange={(e) => onChange("method", e.target.value)}
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
            </select>
          </div>
        </>
      );

    case "CSVReaderNode":
      return (
        <>
          <div className="property-group">
            <label className="property-label">
              File Path
              <span className="required-indicator">*</span>
            </label>
            <input
              type="text"
              className="property-input"
              value={String(config.filePath || "")}
              onChange={(e) => onChange("filePath", e.target.value)}
              placeholder="/path/to/file.csv"
            />
          </div>
          <div className="property-group">
            <label className="property-label checkbox-label">
              <input
                type="checkbox"
                className="property-checkbox"
                checked={config.hasHeader !== false}
                onChange={(e) => onChange("hasHeader", e.target.checked)}
              />
              <span className="checkbox-text">Has Header Row</span>
            </label>
          </div>
        </>
      );

    case "LLMAgentNode":
      return (
        <>
          <div className="property-group">
            <label className="property-label">
              Provider
              <span className="required-indicator">*</span>
            </label>
            <select
              className="property-input property-select"
              value={String(config.provider || "openai")}
              onChange={(e) => onChange("provider", e.target.value)}
            >
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic</option>
              <option value="ollama">Ollama</option>
              <option value="mock">Mock (Testing)</option>
            </select>
          </div>
          <div className="property-group">
            <label className="property-label">
              Model
              <span className="required-indicator">*</span>
            </label>
            <input
              type="text"
              className="property-input"
              value={String(config.model || "")}
              onChange={(e) => onChange("model", e.target.value)}
              placeholder="e.g., gpt-4, claude-3"
            />
          </div>
          <div className="property-group">
            <label className="property-label">Temperature</label>
            <input
              type="number"
              className="property-input"
              value={
                typeof config.temperature === "number"
                  ? config.temperature
                  : 0.7
              }
              min="0"
              max="2"
              step="0.1"
              onChange={(e) => onChange("temperature", Number(e.target.value))}
            />
            <div className="property-description">
              Controls randomness in responses (0 = deterministic, 2 = very
              random)
            </div>
          </div>
          <div className="property-group">
            <label className="property-label">System Prompt</label>
            <textarea
              className="property-input property-textarea"
              rows={4}
              value={String(config.systemPrompt || "")}
              onChange={(e) => onChange("systemPrompt", e.target.value)}
              placeholder="You are a helpful assistant..."
            />
            <div className="property-description">
              Instructions that define the AI's behavior and role
            </div>
          </div>
        </>
      );

    default:
      return (
        <div className="property-group">
          <div className="no-config-message">
            <span className="no-config-icon">⚙️</span>
            <p>No specific configuration for this node type.</p>
          </div>
        </div>
      );
  }
}
