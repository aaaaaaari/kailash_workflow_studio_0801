import { create } from "zustand";
import {
  type Node,
  type Edge,
  type Connection,
  type XYPosition,
  MarkerType,
} from "@xyflow/react";
import type {
  NodeTypeResponse,
  NodeCategoryResponse,
  ApiState,
} from "../types/nodeTypes";
import type {
  Workflow,
  WorkflowCreateRequest,
  WorkflowUpdateRequest,
  WorkflowResponse,
} from "../types/workflowTypes";
import type { WorkflowUpdate } from "../types/api";
import type { ExecutionResponse } from "../types/executionTypes";
import { nodeApiService } from "../services/nodeApi";
import { workflowApiService } from "../services/workflowApi";
import { executionApiService } from "../services/executionApi";
import type { SaveStatus, WorkflowStatus } from "../types/workflowTypes";
import toast from "react-hot-toast";
import type { NodeTypesFullResponse } from "../types/nodeTypes";

// Debounce utility function
const debounce = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
): ((...args: Parameters<T>) => void) => {
  let timeoutId: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

// Helper function to calculate evenly spaced node positions
const calculateNodePositions = (
  nodeCount: number,
  startX: number = 100,
  startY: number = 100,
  spacingX: number = 200,
  spacingY: number = 150
) => {
  const positions: Array<{ x: number; y: number }> = [];

  for (let i = 0; i < nodeCount; i++) {
    // Arrange nodes in a grid pattern for better visual organization
    const row = Math.floor(i / 3); // 3 nodes per row
    const col = i % 3;

    positions.push({
      x: startX + col * spacingX,
      y: startY + row * spacingY,
    });
  }

  return positions;
};

// Helper function to get valid handles for a node type
const getValidHandlesForNode = (
  nodeType: string,
  direction: "source" | "target"
) => {
  const nodeConfig = NODE_CONFIGS[nodeType] || NODE_CONFIGS.default;

  if (direction === "source") {
    // Return valid output handles
    return Object.keys(nodeConfig.outputs);
  } else {
    // Return valid input handles (most nodes just have "input")
    return ["input"];
  }
};

// Helper function to get default handle for a node type
const getDefaultHandleForNode = (
  nodeType: string,
  direction: "source" | "target"
) => {
  const validHandles = getValidHandlesForNode(nodeType, direction);
  return validHandles[0] || (direction === "source" ? "output" : "input");
};

// Node category definitions synced with backend
export const NODE_CATEGORIES = {
  "AI & Machine Learning": {
    icon: "🤖",
    nodes: ["LLMAgentNode", "EmbeddingGeneratorNode", "SentimentAnalysisNode"],
  },
  "Data Processing": {
    icon: "📊",
    nodes: ["CSVReaderNode", "SQLDatabaseNode", "DataTransformerNode"],
  },
  "API Integration": {
    icon: "🌐",
    nodes: ["HTTPRequestNode", "OAuth2Node", "GraphQLClientNode"],
  },
  "Logic & Control": {
    icon: "⚡",
    nodes: ["SwitchNode", "MergeNode", "ConvergenceCheckerNode"],
  },
  Transform: {
    icon: "🔄",
    nodes: ["FilterNode", "HierarchicalChunkerNode"],
  },
  "Admin & Security": {
    icon: "🔒",
    nodes: ["UserManagementNode", "PermissionCheckNode", "AuditLogNode"],
  },
  Enterprise: {
    icon: "🏢",
    nodes: ["BatchProcessorNode", "DataLineageNode"],
  },
  Testing: {
    icon: "🧪",
    nodes: ["CredentialTestingNode"],
  },
  "Code Execution": {
    icon: "💻",
    nodes: ["PythonCodeNode"],
  },
  Basic: {
    icon: "⭐",
    nodes: ["StartNode", "EndNode", "NotificationNode"],
  },
};

// Get color for a category
export const getCategoryColor = (): string => {
  return "#7f8c8d"; // Default fallback color
};

// Get category for a node type
export const getNodeCategory = (nodeType: string) => {
  for (const [category, data] of Object.entries(NODE_CATEGORIES)) {
    if (data.nodes.includes(nodeType)) {
      return { name: category, ...data };
    }
  }
  return { name: "Unknown", icon: "📦", nodes: [] };
};

// Node configuration metadata
export const NODE_CONFIGS: Record<
  string,
  { outputs: Record<string, string>; inputs: number }
> = {
  SwitchNode: {
    outputs: { true: "True", false: "False" },
    inputs: 1,
  },
  MergeNode: {
    outputs: { output: "Output" },
    inputs: 2, // Can have multiple inputs
  },
  LoopNode: {
    outputs: { output: "Output" }, // LoopNode has a single output with control data
    inputs: 1,
  },
  default: {
    outputs: { output: "Output" },
    inputs: 1,
  },
};

interface NodeData {
  nodeType: string;
  label: string;
  config: Record<string, unknown>;
  inputs: number;
  outputs: Record<string, string>;
  category?: string;
  icon?: string;
  [key: string]: unknown;
}

interface BackendNode {
  type: string;
  config: Record<string, unknown>;
  position?: { x: number; y: number };
}

interface BackendConnection {
  source: string;
  target: string;
  sourceHandle: string;
  targetHandle: string;
  metadata?: Record<string, unknown>;
}

interface BackendWorkflow {
  nodes?: Record<string, BackendNode> | Array<any>; // Support both object and array formats
  connections?: BackendConnection[];
  definition?: {
    nodes: Array<{
      id: string;
      type: string;
      parameters: Record<string, unknown>;
      position: { x: number; y: number; z?: number };
      metadata?: Record<string, unknown>;
    }>;
    connections: Array<{
      source: string;
      target: string;
      sourceHandle: string;
      targetHandle: string;
      metadata?: Record<string, unknown>;
    }>;
  };
}

interface WorkflowState {
  // Canvas state
  nodes: Node<NodeData>[];
  edges: Edge[];
  selectedNodeId: string | null;
  selectedEdgeId: string | null;

  // Workflow metadata
  workflowId: string;
  workflowName: string;
  workflowDescription: string;
  isDirty: boolean;
  saveStatus: SaveStatus;
  workflowStatus: WorkflowStatus;

  // Chat session
  chatSessionId: string | null;

  // Execution state
  isExecuting: boolean;
  executionResults: Map<string, unknown>;
  currentExecution: ExecutionResponse | null;

  // Workflow list state
  workflows: Workflow[];
  workflowsLoading: boolean;
  workflowsError: string | null;

  // API state - Updated to use new endpoints
  nodeTypes: ApiState<NodeTypesFullResponse>;
  nodeCategories: ApiState<NodeCategoryResponse[]>;
  nodeTypeDetails: Map<string, ApiState<NodeTypeResponse>>;

  // UI state
  sidebarWidth: number;
  propertiesWidth: number;
  propertiesHeight: number;
  lastUpdate?: number; // Add this for forcing canvas refresh

  // Chat integration flag
  skipNextLoad: boolean; // Flag to skip the next automatic workflow load

  // Undo/Redo state
  undoHistory: Array<{
    nodes: Node<NodeData>[];
    edges: Edge[];
    timestamp: number;
  }>;
  undoIndex: number;
  maxUndoSteps: number;

  // Actions - Canvas
  addNode: (nodeType: string, position: XYPosition) => void;
  updateNode: (nodeId: string, updates: Partial<Node<NodeData>>) => void;
  deleteNode: (nodeId: string) => void;
  setSelectedNode: (nodeId: string | null) => void;
  setSelectedEdge: (edgeId: string | null) => void;

  onNodesChange: (changes: unknown[]) => void;
  onEdgesChange: (changes: unknown[]) => void;
  onConnect: (connection: Connection) => void;

  // Actions - Edges
  deleteEdge: (edgeId: string) => void;

  // Undo/Redo actions
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  saveToHistory: () => void;
  clearHistory: () => void;

  // Conversion methods
  toBackendFormat: () => {
    definition: {
      nodes: Array<{
        id: string;
        type: string;
        parameters: Record<string, unknown>;
        position: { x: number; y: number; z?: number };
        metadata?: Record<string, unknown>;
      }>;
      connections: Array<{
        source: string;
        target: string;
        sourceHandle: string;
        targetHandle: string;
        metadata?: Record<string, unknown>;
      }>;
    };
  };
  fromBackendFormat: (workflow: BackendWorkflow) => void;

  // Execution
  executeWorkflow: () => Promise<void>;
  clearExecution: () => void;

  // Utility
  resetCanvas: () => void;
  forceCanvasRefresh: () => void;
  ensureEdgeMarkers: () => void;
  setDirty: (dirty: boolean) => void;

  // Chat integration
  setChatSessionId: (sessionId: string | null) => void;
  createWorkflowIfNeeded: () => Promise<string>;
  applyWorkflowUpdate: (update: WorkflowUpdate) => void;
  setSkipNextLoad: (skip: boolean) => void;

  // Workflow management actions
  createWorkflow: (data: WorkflowCreateRequest) => Promise<Workflow>;
  loadWorkflow: (workflowId: string) => Promise<void>;
  saveWorkflow: () => Promise<void>;
  autosaveWorkflow: () => Promise<void>;
  updateWorkflow: (data: WorkflowUpdateRequest) => Promise<WorkflowResponse>;
  deleteWorkflow: (workflowId: string) => Promise<void>;
  listWorkflows: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    tags?: string;
  }) => Promise<void>;
  exportWorkflow: (format?: "python" | "yaml") => Promise<void>;
  validateWorkflow: () => Promise<void>;
  createFromTemplate: (
    templateId: string,
    name: string,
    description?: string
  ) => Promise<WorkflowResponse>;
  cloneWorkflow: (
    workflowId: string,
    name: string,
    description?: string
  ) => Promise<WorkflowResponse>;

  // Workflow state management
  setWorkflowId: (id: string) => void;
  setWorkflowName: (name: string) => void;
  setWorkflowDescription: (description: string) => void;
  setSaveStatus: (status: SaveStatus) => void;
  setWorkflowStatus: (status: WorkflowStatus) => void;
  clearWorkflow: () => void;
  triggerAutosave: () => void;

  setSidebarWidth: (width: number) => void;
  setPropertiesWidth: (width: number) => void;
  setPropertiesHeight: (height: number) => void;

  // API actions
  // These functions include built-in caching to prevent duplicate API calls
  // Data is considered fresh for 1 hour, and duplicate calls are ignored
  // Cache is only invalidated on hard refresh or after 1 hour
  fetchNodeTypes: (params?: {
    category?: string;
    search?: string;
    include_custom?: boolean;
  }) => Promise<void>;
  fetchNodeCategories: () => Promise<void>;
  fetchNodeTypeDetails: (nodeType: string) => Promise<NodeTypeResponse | null>;
  getNodeData: (nodeType: string) => {
    nodeType: string;
    name: string;
    category: string;
    icon: string;
  };
  getNodeCategoryData: (nodeType: string) => {
    name: string;
    icon: string;
    nodes: string[];
  };
  isApiAvailable: () => boolean;

  // Method to update nodeTypes data from React Query
  updateNodeTypesFromReactQuery: (data: NodeTypesFullResponse) => void;

  // Method to update nodeCategories data from React Query
  updateNodeCategoriesFromReactQuery: (data: NodeCategoryResponse[]) => void;
}

export const useWorkflowStore = create<WorkflowState>((set, get) => {
  // Create debounced autosave function
  const debouncedAutosave = debounce(() => {
    const { isDirty, workflowId } = get();
    console.log("Debounced autosave triggered:", { isDirty, workflowId });
    if (isDirty && workflowId) {
      console.log("Starting autosave...");
      get().autosaveWorkflow();
    } else {
      console.log("Autosave skipped:", { isDirty, workflowId });
    }
  }, 2000); // 2 second delay

  return {
    // Initial state
    nodes: [],
    edges: [],
    selectedNodeId: null,
    selectedEdgeId: null,
    workflowId: "",
    workflowName: "Untitled Workflow",
    workflowDescription: "",
    isDirty: false,
    saveStatus: "saved",
    workflowStatus: "draft",
    chatSessionId: null,
    isExecuting: false,
    executionResults: new Map(),
    currentExecution: null,
    workflows: [],
    workflowsLoading: false,
    workflowsError: null,
    sidebarWidth: 280,
    propertiesWidth: 320,
    propertiesHeight: 400,
    skipNextLoad: false,

    // Undo/Redo state
    undoHistory: [],
    undoIndex: 0,
    maxUndoSteps: 100, // Maximum number of steps in history

    // API state
    nodeTypes: { data: null, loading: false, error: null, lastFetched: null },
    nodeCategories: {
      data: null,
      loading: false,
      error: null,
      lastFetched: null,
    },
    nodeTypeDetails: new Map(),

    // Canvas actions
    addNode: (nodeType: string, position: XYPosition) => {
      // Save current state to history before making changes
      get().saveToHistory();

      const nodeId = `${nodeType.toLowerCase()}_${Date.now()}`;
      const nodeData = get().getNodeData(nodeType);
      const nodeConfig = NODE_CONFIGS[nodeType] || NODE_CONFIGS.default;

      // Add some sample configuration data based on node type
      let sampleConfig: Record<string, unknown> = {};
      if (nodeType === "CSVReaderNode") {
        sampleConfig = {
          file_path: "/data/input.csv",
          delimiter: ",",
          has_header: true,
        };
      } else if (nodeType === "LLMAgentNode") {
        sampleConfig = {
          model: "gpt-4",
          temperature: 0.7,
          max_tokens: 1000,
        };
      } else if (nodeType === "HTTPRequestNode") {
        sampleConfig = {
          url: "https://api.example.com",
          method: "GET",
          timeout: 30,
        };
      } else if (nodeType === "PythonCodeNode") {
        sampleConfig = {
          code: "print('Hello World')",
          timeout: 60,
        };
      }

      const newNode: Node<NodeData> = {
        id: nodeId,
        type: "kailashNode",
        position,
        data: {
          nodeType,
          label: nodeData.name, // Use the friendly name from API data
          config: sampleConfig,
          inputs: nodeConfig.inputs,
          outputs: nodeConfig.outputs,
          category: nodeData.category,
          icon: nodeData.icon, // Use individual node icon
        },
      };

      set((state) => ({
        nodes: [...state.nodes, newNode],
        isDirty: true,
        saveStatus: "edited",
      }));

      // Trigger autosave
      debouncedAutosave();
    },

    updateNode: (nodeId: string, updates: Partial<Node<NodeData>>) => {
      // Save current state to history before making changes
      get().saveToHistory();

      set((state) => ({
        nodes: state.nodes.map((node) =>
          node.id === nodeId ? { ...node, ...updates } : node
        ),
        isDirty: true,
        saveStatus: "edited",
      }));

      // Trigger autosave
      debouncedAutosave();
    },

    deleteNode: (nodeId: string) => {
      // Save current state to history before making changes
      get().saveToHistory();

      set((state) => {
        const nodeToDelete = state.nodes.find((node) => node.id === nodeId);
        console.log("Deleting node:", nodeId, "Node details:", nodeToDelete);

        // Check if node already doesn't exist (prevent duplicate deletions)
        if (!nodeToDelete) {
          console.log("Node already deleted or doesn't exist:", nodeId);
          return state;
        }

        const newNodes = state.nodes.filter((node) => node.id !== nodeId);
        const newEdges = state.edges.filter(
          (edge) => edge.source !== nodeId && edge.target !== nodeId
        );
        console.log(
          "Nodes before deletion:",
          state.nodes.length,
          "Nodes after deletion:",
          newNodes.length
        );
        console.log(
          "Edges before deletion:",
          state.edges.length,
          "Edges after deletion:",
          newEdges.length
        );
        return {
          nodes: newNodes,
          edges: newEdges,
          selectedNodeId:
            state.selectedNodeId === nodeId ? null : state.selectedNodeId,
          isDirty: true,
          saveStatus: "edited",
        };
      });

      // Trigger autosave
      debouncedAutosave();
    },

    setSelectedNode: (nodeId: string | null) => {
      set({ selectedNodeId: nodeId });
    },

    setSelectedEdge: (edgeId: string | null) => {
      set({ selectedEdgeId: edgeId });
    },

    onNodesChange: (changes: unknown[]) => {
      // Handle node changes from ReactFlow
      console.log("onNodesChange called with changes:", changes);

      // Save current state to history before making changes
      get().saveToHistory();

      set((state) => {
        // Apply changes to nodes
        let updatedNodes = [...state.nodes];

        changes.forEach((change: unknown) => {
          const changeObj = change as {
            type: string;
            id: string;
            position?: { x: number; y: number };
            dragging?: boolean;
            item?: any;
          };

          console.log("Processing node change:", changeObj);

          if (
            changeObj.type === "position" &&
            changeObj.dragging === false &&
            changeObj.position
          ) {
            updatedNodes = updatedNodes.map((node) =>
              node.id === changeObj.id
                ? { ...node, position: changeObj.position! }
                : node
            );
            console.log("Updated node position:", changeObj.id);
          } else if (changeObj.type === "remove") {
            // Remove the node
            updatedNodes = updatedNodes.filter(
              (node) => node.id !== changeObj.id
            );
            console.log("Removed node:", changeObj.id);
          } else if (changeObj.type === "add" && changeObj.item) {
            // Add the node
            updatedNodes = [...updatedNodes, changeObj.item];
            console.log("Added node:", changeObj.item.id);
          } else if (changeObj.type === "replace") {
            // Replace the node
            updatedNodes = updatedNodes.map((node) =>
              node.id === changeObj.id ? changeObj.item : node
            );
            console.log("Replaced node:", changeObj.id);
          }
        });

        console.log("Nodes after processing changes:", updatedNodes.length);
        return {
          nodes: updatedNodes,
          isDirty: true,
          saveStatus: "edited",
        };
      });

      // Trigger autosave
      debouncedAutosave();
    },

    onEdgesChange: (changes: unknown[]) => {
      // Handle edge changes from ReactFlow
      console.log("onEdgesChange called with changes:", changes);

      // Save current state to history before making changes
      get().saveToHistory();

      set((state) => {
        let updatedEdges = [...state.edges];

        changes.forEach((change: unknown) => {
          const changeObj = change as {
            type: string;
            id: string;
            item?: any;
          };

          console.log("Processing edge change:", changeObj);

          if (changeObj.type === "remove") {
            // Remove the edge
            updatedEdges = updatedEdges.filter(
              (edge) => edge.id !== changeObj.id
            );
            console.log("Removed edge:", changeObj.id);
          } else if (changeObj.type === "add" && changeObj.item) {
            // Add the edge
            updatedEdges = [...updatedEdges, changeObj.item];
            console.log("Added edge:", changeObj.item.id);
          } else if (changeObj.type === "replace") {
            // Replace the edge
            updatedEdges = updatedEdges.map((edge) =>
              edge.id === changeObj.id ? changeObj.item : edge
            );
            console.log("Replaced edge:", changeObj.id);
          }
        });

        console.log("Edges after processing changes:", updatedEdges.length);

        return {
          edges: updatedEdges,
          isDirty: true,
          saveStatus: "edited",
        };
      });

      // Trigger autosave
      debouncedAutosave();
    },

    onConnect: (connection: Connection) => {
      if (!connection.source || !connection.target) return;

      const { nodes, edges } = get();

      // Prevent self-connections
      if (connection.source === connection.target) return;

      // Check if connection already exists
      const exists = edges.some(
        (edge) =>
          edge.source === connection.source &&
          edge.target === connection.target &&
          edge.sourceHandle === connection.sourceHandle &&
          edge.targetHandle === connection.targetHandle
      );

      if (exists) return;

      // Save current state to history before making changes
      get().saveToHistory();

      // Check if this is a loop connection
      const sourceNode = nodes.find((n) => n.id === connection.source);
      const targetNode = nodes.find((n) => n.id === connection.target);
      const isLoopConnection =
        sourceNode?.data.nodeType === "LoopNode" &&
        connection.sourceHandle === "continue";

      const newEdge: Edge = {
        id: `${connection.source}-${connection.target}-${Date.now()}`,
        source: connection.source!,
        target: connection.target!,
        sourceHandle:
          connection.sourceHandle ||
          getDefaultHandleForNode(
            sourceNode?.data.nodeType || "default",
            "source"
          ),
        targetHandle:
          connection.targetHandle ||
          getDefaultHandleForNode(
            targetNode?.data.nodeType || "default",
            "target"
          ),
        type: "default",
        style: isLoopConnection
          ? {
              stroke: "#9b59b6",
              strokeWidth: 2,
            }
          : {
              stroke: "#666",
              strokeWidth: 2,
            },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 20,
          height: 20,
          color: isLoopConnection ? "#9b59b6" : "#666",
        },
      };

      set((state) => ({
        edges: [...state.edges, newEdge],
        isDirty: true,
        saveStatus: "edited",
      }));

      // Trigger autosave
      debouncedAutosave();
    },

    deleteEdge: (edgeId: string) => {
      // Save current state to history before making changes
      get().saveToHistory();

      set((state) => {
        const edgeToDelete = state.edges.find((edge) => edge.id === edgeId);
        console.log("Deleting edge:", edgeId, "Edge details:", edgeToDelete);

        // Check if edge already doesn't exist (prevent duplicate deletions)
        if (!edgeToDelete) {
          console.log("Edge already deleted or doesn't exist:", edgeId);
          return state;
        }

        const newEdges = state.edges.filter((edge) => edge.id !== edgeId);
        console.log(
          "Edges before deletion:",
          state.edges.length,
          "Edges after deletion:",
          newEdges.length
        );
        return {
          edges: newEdges,
          selectedEdgeId:
            state.selectedEdgeId === edgeId ? null : state.selectedEdgeId,
          isDirty: true,
          saveStatus: "edited",
        };
      });

      // Trigger autosave
      debouncedAutosave();
    },

    // Undo/Redo actions
    undo: () => {
      const { undoHistory, undoIndex } = get();
      if (undoIndex > 0) {
        const previousState = undoHistory[undoIndex - 1];
        set({
          nodes: JSON.parse(JSON.stringify(previousState.nodes)),
          edges: JSON.parse(JSON.stringify(previousState.edges)),
          isDirty: true,
          saveStatus: "edited",
          undoIndex: undoIndex - 1,
        });
        console.log("Undid to state:", undoIndex - 1);
      } else {
        console.log("No more states to undo.");
      }
    },
    redo: () => {
      const { undoHistory, undoIndex } = get();
      if (undoIndex < undoHistory.length - 1) {
        const nextState = undoHistory[undoIndex + 1];
        set({
          nodes: JSON.parse(JSON.stringify(nextState.nodes)),
          edges: JSON.parse(JSON.stringify(nextState.edges)),
          isDirty: true,
          saveStatus: "edited",
          undoIndex: undoIndex + 1,
        });
        console.log("Redid to state:", undoIndex + 1);
      } else {
        console.log("No more states to redo.");
      }
    },
    canUndo: () => {
      return get().undoIndex > 0;
    },
    canRedo: () => {
      return get().undoIndex < get().undoHistory.length - 1;
    },
    saveToHistory: () => {
      const { nodes, edges, undoHistory, undoIndex, maxUndoSteps } = get();

      // Create a deep copy of the current state
      const currentState = {
        nodes: JSON.parse(JSON.stringify(nodes)),
        edges: JSON.parse(JSON.stringify(edges)),
        timestamp: Date.now(),
      };

      // Remove any future history if we're not at the end
      const newHistory = undoHistory.slice(0, undoIndex + 1);

      // Add current state to history
      newHistory.push(currentState);

      // Limit history to maxUndoSteps
      if (newHistory.length > maxUndoSteps) {
        newHistory.shift(); // Remove oldest entry
      }

      set({
        undoHistory: newHistory,
        undoIndex: newHistory.length - 1,
      });

      console.log(
        "Saved state to history. Current undo index:",
        newHistory.length - 1,
        "History length:",
        newHistory.length
      );
    },
    clearHistory: () => {
      set({ undoHistory: [], undoIndex: 0 });
      console.log("History cleared.");
    },

    // Conversion methods
    toBackendFormat: () => {
      const { nodes, edges } = get();
      const backendNodes: Array<{
        id: string;
        type: string;
        parameters: Record<string, unknown>;
        position: { x: number; y: number; z?: number };
        metadata?: Record<string, unknown>;
      }> = [];
      const backendConnections: Array<{
        source: string;
        target: string;
        sourceHandle: string;
        targetHandle: string;
        metadata?: Record<string, unknown>;
      }> = [];

      // Convert nodes to array format with correct structure
      nodes.forEach((node) => {
        backendNodes.push({
          id: node.id,
          type: node.data.nodeType,
          parameters: node.data.config, // Use config as parameters
          position: {
            x: node.position.x,
            y: node.position.y,
            z: 0, // Add z coordinate if needed
          },
          metadata: {}, // Add empty metadata object
        });
      });

      // Convert edges to connections format
      edges.forEach((edge) => {
        const sourceNode = nodes.find((n) => n.id === edge.source);
        const targetNode = nodes.find((n) => n.id === edge.target);

        backendConnections.push({
          source: edge.source,
          target: edge.target,
          sourceHandle:
            edge.sourceHandle ||
            getDefaultHandleForNode(
              sourceNode?.data.nodeType || "default",
              "source"
            ),
          targetHandle:
            edge.targetHandle ||
            getDefaultHandleForNode(
              targetNode?.data.nodeType || "default",
              "target"
            ),
          metadata: {}, // Add empty metadata object
        });
      });

      return {
        definition: {
          nodes: backendNodes,
          connections: backendConnections,
        },
      };
    },

    fromBackendFormat: (workflow: BackendWorkflow) => {
      try {
        console.log("Converting workflow format:", workflow);

        if (!workflow) {
          console.warn("Workflow object is undefined, setting empty state");
          set({
            nodes: [],
            edges: [],
            isDirty: false,
            undoHistory: [],
            undoIndex: 0,
          });
          return;
        }

        const nodes: Node<NodeData>[] = [];
        const edges: Edge[] = [];

        // Handle different workflow formats
        let workflowNodes: any[] = [];
        let workflowConnections: any[] = [];

        if (workflow.definition) {
          // New format with definition object
          workflowNodes = workflow.definition.nodes || [];
          workflowConnections = workflow.definition.connections || [];
          console.log("Using definition format:", {
            workflowNodes,
            workflowConnections,
          });
        } else if (Array.isArray(workflow.nodes)) {
          // Handle array format (old API response)
          workflowNodes = workflow.nodes;
          workflowConnections = workflow.connections || [];
          console.log("Using array format:", {
            workflowNodes,
            workflowConnections,
          });
        } else if (
          typeof workflow.nodes === "object" &&
          workflow.nodes !== null
        ) {
          // Handle object format (very old format)
          workflowNodes = Object.entries(workflow.nodes).map(
            ([id, nodeData]: [string, any]) => ({
              id,
              ...nodeData,
            })
          );
          workflowConnections = workflow.connections || [];
          console.log("Using object format:", {
            workflowNodes,
            workflowConnections,
          });
        } else {
          // No nodes found, set empty state
          console.log("No nodes found in workflow, setting empty state");
          set({
            nodes: [],
            edges: [],
            isDirty: false,
            undoHistory: [],
            undoIndex: 0,
          });
          return;
        }

        console.log("Processing workflowNodes:", workflowNodes.length, "nodes");
        console.log(
          "Processing workflowConnections:",
          workflowConnections.length,
          "connections"
        );

        // Calculate positions for nodes that don't have them
        const nodesWithoutPositions = workflowNodes.filter(
          (node) => !node.position
        );
        const calculatedPositions = calculateNodePositions(
          nodesWithoutPositions.length
        );
        let positionIndex = 0;

        // Convert nodes first - ensure all nodes exist before processing connections
        workflowNodes.forEach((backendNodeData: any, index) => {
          try {
            console.log(`Processing node ${index}:`, backendNodeData);
            if (!backendNodeData || !backendNodeData.type) {
              console.warn("Invalid node data:", backendNodeData);
              return;
            }

            const nodeData = get().getNodeData(backendNodeData.type);
            const nodeConfig =
              NODE_CONFIGS[backendNodeData.type] || NODE_CONFIGS.default;

            // Use provided position or calculate a new one
            let position = backendNodeData.position;
            if (!position) {
              position = calculatedPositions[positionIndex] || {
                x: 100,
                y: 100,
              };
              positionIndex++;
            }

            const convertedNode = {
              id: backendNodeData.id,
              type: "kailashNode",
              position,
              data: {
                nodeType: backendNodeData.type,
                label:
                  backendNodeData.name ||
                  backendNodeData.type.replace("Node", ""),
                config:
                  backendNodeData.parameters || backendNodeData.config || {},
                inputs: nodeConfig.inputs,
                outputs: nodeConfig.outputs,
                category: nodeData.category,
                icon: nodeData.icon, // Use individual node icon
              },
            };

            console.log(`Converted node ${index}:`, convertedNode);
            nodes.push(convertedNode);
          } catch (nodeError) {
            console.error("Error converting node:", backendNodeData, nodeError);
          }
        });

        // Now convert connections after all nodes have been processed
        workflowConnections.forEach((conn: any, index) => {
          try {
            console.log(`Processing connection ${index}:`, conn);
            console.log(
              `Connection ${index} full data:`,
              JSON.stringify(conn, null, 2)
            );

            if (!conn) {
              console.warn("Invalid connection data:", conn);
              return;
            }

            // Handle different connection formats
            const sourceId =
              conn.source || conn.source_node || conn.from || conn.from_node;
            const targetId =
              conn.target || conn.target_node || conn.to || conn.to_node;

            // Handle source and target handles - prioritize the correct fields
            let sourceHandle =
              conn.source_output ||
              conn.sourceHandle ||
              conn.sourcePort ||
              conn.from_output ||
              "output";
            let targetHandle =
              conn.target_input ||
              conn.targetHandle ||
              conn.targetPort ||
              conn.to_input ||
              "input";

            // Clean up handle IDs - remove any dot notation and use simple identifiers
            // React Flow expects simple string identifiers, not dot notation
            if (sourceHandle && sourceHandle.includes(".")) {
              // Extract the last part after the dot, or use a default
              const parts = sourceHandle.split(".");
              sourceHandle = parts[parts.length - 1] || "output";
              console.log(
                `Cleaned source handle from "${conn.source_output}" to "${sourceHandle}"`
              );
            }

            if (targetHandle && targetHandle.includes(".")) {
              // Extract the last part after the dot, or use a default
              const parts = targetHandle.split(".");
              targetHandle = parts[parts.length - 1] || "input";
              console.log(
                `Cleaned target handle from "${conn.target_input}" to "${targetHandle}"`
              );
            }

            // Map cleaned handles to valid handles for each node type
            const sourceNode = nodes.find((n) => n.id === sourceId);
            const targetNode = nodes.find((n) => n.id === targetId);

            if (sourceNode && sourceHandle) {
              const validSourceHandles = getValidHandlesForNode(
                sourceNode.data.nodeType,
                "source"
              );
              if (!validSourceHandles.includes(sourceHandle)) {
                // Use the first valid handle as default
                const defaultSourceHandle = getDefaultHandleForNode(
                  sourceNode.data.nodeType,
                  "source"
                );
                console.log(
                  `Mapping source handle from "${sourceHandle}" to "${defaultSourceHandle}" for ${sourceNode.data.nodeType}`
                );
                sourceHandle = defaultSourceHandle;
              }
            }

            if (targetNode && targetHandle) {
              const validTargetHandles = getValidHandlesForNode(
                targetNode.data.nodeType,
                "target"
              );
              if (!validTargetHandles.includes(targetHandle)) {
                // Use the first valid handle as default
                const defaultTargetHandle = getDefaultHandleForNode(
                  targetNode.data.nodeType,
                  "target"
                );
                console.log(
                  `Mapping target handle from "${targetHandle}" to "${defaultTargetHandle}" for ${targetNode.data.nodeType}`
                );
                targetHandle = defaultTargetHandle;
              }
            }

            console.log(`Connection ${index} parsed:`, {
              sourceId,
              targetId,
              sourceHandle,
              targetHandle,
              originalSourceOutput: conn.source_output,
              originalTargetInput: conn.target_input,
              availableNodeIds: nodes.map((n) => n.id),
            });

            // Skip if we can't find source or target
            if (!sourceId || !targetId || !sourceNode || !targetNode) {
              console.warn(
                "Skipping connection due to missing source/target:",
                { sourceId, targetId, sourceNode, targetNode }
              );
              return;
            }

            const isLoopConnection =
              sourceNode?.data.nodeType === "LoopNode" &&
              (conn.source_output === "continue" ||
                sourceHandle === "continue");

            const newEdge = {
              id: `edge-${index}-${Date.now()}`,
              source: sourceId,
              target: targetId,
              sourceHandle: sourceHandle,
              targetHandle: targetHandle,
              type: "default",
              style: isLoopConnection
                ? {
                    stroke: "#9b59b6",
                    strokeWidth: 2,
                  }
                : {
                    stroke: "#666",
                    strokeWidth: 2,
                  },
              markerEnd: {
                type: MarkerType.ArrowClosed,
                width: 20,
                height: 20,
                color: isLoopConnection ? "#9b59b6" : "#666",
              },
            };

            console.log(`Converted edge ${index}:`, newEdge);
            edges.push(newEdge);
          } catch (connError) {
            console.error("Error converting connection:", conn, connError);
          }
        });

        console.log("Conversion successful:", {
          nodes: nodes.length,
          edges: edges.length,
        });

        console.log("Setting new workflow state:", {
          nodesCount: nodes.length,
          edgesCount: edges.length,
          isDirty: false,
        });

        console.log("Final nodes array:", nodes);
        console.log("Final edges array:", edges);

        set({
          nodes,
          edges,
          isDirty: false,
          undoHistory: [],
          undoIndex: 0,
        });

        console.log("Workflow state updated successfully");
      } catch (error) {
        console.error("Error in fromBackendFormat:", error);
        // Don't throw the error, just set empty state
        set({
          nodes: [],
          edges: [],
          isDirty: false,
          undoHistory: [],
          undoIndex: 0,
        });
      }
    },

    // Execution
    executeWorkflow: async () => {
      const { workflowId } = get();

      if (!workflowId) {
        console.error("No workflow ID available for execution");
        return;
      }

      set({ isExecuting: true, executionResults: new Map() });

      try {
        // Use the execution API service to start execution
        const executionResponse = await executionApiService.startExecution({
          workflow_id: workflowId,
          trigger_type: "manual",
        });

        console.log("Execution started:", executionResponse);

        // Store the current execution
        set({ currentExecution: executionResponse });

        // TODO: Set up polling for execution progress if needed
        // For now, just store the execution response
      } catch (error) {
        console.error("Workflow execution error:", error);
        // TODO: Show error notification
      } finally {
        set({ isExecuting: false });
      }
    },

    clearExecution: () => {
      set({ executionResults: new Map() });
    },

    // Utility
    resetCanvas: () => {
      set({
        nodes: [],
        edges: [],
        selectedNodeId: null,
        selectedEdgeId: null,
        isDirty: false,
        executionResults: new Map(),
        undoHistory: [],
        undoIndex: 0,
      });
    },

    // Force canvas refresh - useful after applying workflow updates
    forceCanvasRefresh: () => {
      set((state) => ({
        ...state,
        // Force a re-render by updating a timestamp
        lastUpdate: Date.now(),
      }));
    },

    // Ensure all edges have proper arrow markers
    ensureEdgeMarkers: () => {
      set((state) => ({
        edges: state.edges.map((edge) => {
          // If edge already has a markerEnd, return as is
          if (edge.markerEnd) {
            return edge;
          }

          // Add default arrow marker
          const sourceNode = state.nodes.find((n) => n.id === edge.source);
          const isLoopConnection =
            sourceNode?.data.nodeType === "LoopNode" &&
            edge.sourceHandle === "continue";

          return {
            ...edge,
            style: {
              ...edge.style,
              stroke: isLoopConnection ? "#9b59b6" : "#666",
              strokeWidth: 2,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 20,
              height: 20,
              color: isLoopConnection ? "#9b59b6" : "#666",
            },
          };
        }),
      }));
    },

    setDirty: (dirty: boolean) => {
      set({ isDirty: dirty });
    },

    setSidebarWidth: (width: number) => set({ sidebarWidth: width }),
    setPropertiesWidth: (width: number) => set({ propertiesWidth: width }),
    setPropertiesHeight: (height: number) => set({ propertiesHeight: height }),

    // Chat integration methods
    setChatSessionId: (sessionId: string | null) => {
      set({ chatSessionId: sessionId });
    },

    createWorkflowIfNeeded: async () => {
      const { workflowId } = get();

      // If we already have a workflow ID, return it
      if (workflowId) {
        return workflowId;
      }

      // Create a new workflow in the backend
      try {
        console.log("Creating new workflow for chat session");
        const createData: WorkflowCreateRequest = {
          name: "Untitled Workflow",
          definition: {
            nodes: [],
            connections: [],
          },
        };

        const response = await workflowApiService.createWorkflow(createData);
        const newWorkflowId = response.id;

        set({
          workflowId: newWorkflowId,
          workflowName: response.name,
          workflowStatus: response.status,
          saveStatus: "saved",
          isDirty: false,
        });

        console.log("Created new workflow with ID:", newWorkflowId);
        return newWorkflowId;
      } catch (error) {
        console.error("Failed to create workflow:", error);
        // Fallback to local ID if backend creation fails
        const fallbackId = `workflow_${Date.now()}`;
        set({
          workflowId: fallbackId,
          workflowName: "Untitled Workflow",
        });
        return fallbackId;
      }
    },

    applyWorkflowUpdate: (update: WorkflowUpdate) => {
      if (!update) return;

      console.log("Applying workflow update:", update);
      const { action, workflow_id, config, modifications } = update;

      if (action === "created" && config) {
        // Create a new workflow from the config
        console.log("Creating new workflow from config:", config);

        // Set the workflow ID and name (name might be in config)
        const workflowName = (config as any).name || "New Workflow";
        set({
          workflowId: workflow_id,
          workflowName: workflowName,
          isDirty: false,
          saveStatus: "saved",
          skipNextLoad: true, // Skip the next automatic workflow load to prevent conflicts
        });

        // Pass the definition property to fromBackendFormat
        if (config.definition) {
          console.log("Using definition from config:", config.definition);
          console.log("Definition nodes:", config.definition.nodes);
          console.log("Definition connections:", config.definition.connections);

          get().fromBackendFormat({
            definition: config.definition,
          });

          // Log the state after conversion
          setTimeout(() => {
            const state = get();
            console.log("State after fromBackendFormat:", {
              nodesCount: state.nodes.length,
              edgesCount: state.edges.length,
              nodes: state.nodes,
              edges: state.edges,
            });
          }, 10);
        } else {
          console.warn("No definition found in config, using config directly");
          get().fromBackendFormat(config as BackendWorkflow);
        }

        // Don't trigger autosave for new workflows from chat - they're already saved
      } else if (action === "modified") {
        console.log("Applying modifications to existing workflow");

        if (config && config.definition) {
          // New format: config contains the full definition
          console.log("Using new format with definition:", config.definition);
          get().fromBackendFormat({
            definition: config.definition,
          });

          // Force a state update to ensure re-render
          set((state) => ({
            ...state,
            isDirty: true,
            saveStatus: "edited",
          }));
        } else if (modifications) {
          // Check for new format: modifications.definition
          if (modifications.definition) {
            console.log(
              "Using new modifications.definition format:",
              modifications.definition
            );
            get().fromBackendFormat({
              definition: modifications.definition,
            });

            // Force a state update to ensure re-render
            set((state) => ({
              ...state,
              isDirty: true,
              saveStatus: "edited",
            }));
          } else {
            // Old format: modifications object with direct nodes/connections
            console.log("Using old format with modifications:", modifications);
            const { nodes: modNodes, connections: modConnections } =
              modifications as BackendWorkflow;

            if (modNodes) {
              // Add or update nodes
              const newNodeEntries = Object.entries(modNodes).filter(
                ([_nodeId, _nodeData]) => {
                  const existingNode = get().nodes.find(
                    (n) => n.id === _nodeId
                  );
                  return !existingNode;
                }
              );
              const calculatedPositions = calculateNodePositions(
                newNodeEntries.length
              );
              let positionIndex = 0;
              Object.entries(modNodes).forEach(([nodeId, nodeData]) => {
                const existingNode = get().nodes.find((n) => n.id === nodeId);

                if (existingNode) {
                  // Update existing node
                  get().updateNode(nodeId, {
                    data: {
                      ...existingNode.data,
                      config: {
                        ...existingNode.data.config,
                        ...nodeData.config,
                      },
                    },
                  });
                } else {
                  // Add new node
                  const category = get().getNodeCategoryData(nodeData.type);
                  const nodeConfig =
                    NODE_CONFIGS[nodeData.type] || NODE_CONFIGS.default;

                  // Use provided position or calculate a new one
                  let position = nodeData.position;
                  if (!position) {
                    position = calculatedPositions[positionIndex] || {
                      x: 100,
                      y: 100,
                    };
                    positionIndex++;
                  }

                  const newNode: Node<NodeData> = {
                    id: nodeId,
                    type: "kailashNode",
                    position,
                    data: {
                      nodeType: nodeData.type,
                      label: nodeData.type.replace("Node", ""),
                      config: nodeData.config,
                      inputs: nodeConfig.inputs,
                      outputs: nodeConfig.outputs,
                      category: category.name,
                      icon: category.icon,
                    },
                  };

                  set((state) => ({
                    nodes: [...state.nodes, newNode],
                    isDirty: true,
                    saveStatus: "edited",
                  }));
                }
              });
            }

            if (modConnections) {
              // Add new connections
              modConnections.forEach((conn: BackendConnection) => {
                const connectionExists = get().edges.some(
                  (edge) =>
                    edge.source === conn.source &&
                    edge.target === conn.target &&
                    edge.sourceHandle === conn.sourceHandle &&
                    edge.targetHandle === conn.targetHandle
                );

                if (!connectionExists) {
                  get().onConnect({
                    source: conn.source,
                    target: conn.target,
                    sourceHandle: conn.sourceHandle,
                    targetHandle: conn.targetHandle,
                  });
                }
              });
            }
          }
        }

        // Don't trigger autosave for workflow updates from chat - they're already saved
      }

      console.log("Workflow update applied successfully");

      // Force ensure edge markers after update
      setTimeout(() => {
        get().ensureEdgeMarkers();
      }, 50);

      // Force canvas refresh to ensure re-render
      setTimeout(() => {
        get().forceCanvasRefresh();
      }, 100);

      // Save the workflow to backend after applying the update
      setTimeout(async () => {
        try {
          console.log("Saving workflow after applying update...");
          await get().saveWorkflow();
          console.log("Workflow saved successfully after update");
        } catch (error) {
          console.error("Failed to save workflow after update:", error);
        }
      }, 200);
    },

    // API actions
    // These functions include built-in caching to prevent duplicate API calls
    // Data is considered fresh for 1 hour, and duplicate calls are ignored
    // Cache is only invalidated on hard refresh or after 1 hour
    fetchNodeTypes: async (params = {}) => {
      const { nodeTypes } = get();

      // Return early if we already have fresh data (less than 1 hour old)
      if (
        nodeTypes.data &&
        nodeTypes.lastFetched &&
        Date.now() - nodeTypes.lastFetched < 60 * 60 * 1000
      ) {
        console.log(
          "NodeTypes: Using cached data (fresh for",
          Math.round((Date.now() - nodeTypes.lastFetched) / 1000 / 60),
          "minutes)"
        );
        return;
      }

      // Return early if already loading
      if (nodeTypes.loading) {
        console.log("NodeTypes: Already loading, skipping duplicate call");
        return;
      }

      console.log("NodeTypes: Fetching fresh data from API");
      set((state) => ({
        nodeTypes: { ...state.nodeTypes, loading: true, error: null },
      }));

      try {
        // Use the new getNodeTypesFull endpoint
        const data = await nodeApiService.getNodeTypesFull({
          include_deprecated: false, // Don't include deprecated nodes by default
          include_custom: true, // Include custom nodes
          ...params,
        });

        console.log("NodeTypes: API response received", {
          totalNodes: data.total_nodes,
          totalCategories: data.total_categories,
          sampleNode: data.nodes[0],
        });

        set(() => ({
          nodeTypes: {
            data,
            loading: false,
            error: null,
            lastFetched: Date.now(),
          },
        }));
        console.log(
          "NodeTypes: Successfully fetched",
          data.total_nodes,
          "nodes"
        );
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to fetch node types";
        set((state) => ({
          nodeTypes: {
            ...state.nodeTypes,
            loading: false,
            error: errorMessage,
          },
        }));
      }
    },

    fetchNodeCategories: async () => {
      const { nodeCategories } = get();

      // Return early if we already have fresh data (less than 1 hour old)
      if (
        nodeCategories.data &&
        nodeCategories.lastFetched &&
        Date.now() - nodeCategories.lastFetched < 60 * 60 * 1000
      ) {
        console.log(
          "NodeCategories: Using cached data (fresh for",
          Math.round((Date.now() - nodeCategories.lastFetched) / 1000 / 60),
          "minutes)"
        );
        return;
      }

      // Return early if already loading
      if (nodeCategories.loading) {
        console.log("NodeCategories: Already loading, skipping duplicate call");
        return;
      }

      console.log("NodeCategories: Fetching fresh data from API");
      set((state) => ({
        nodeCategories: { ...state.nodeCategories, loading: true, error: null },
      }));

      try {
        const data = await nodeApiService.getNodeCategories({
          include_empty: true, // Include empty categories to get all available
        });

        set(() => ({
          nodeCategories: {
            data,
            loading: false,
            error: null,
            lastFetched: Date.now(),
          },
        }));
        console.log(
          "NodeCategories: Successfully fetched",
          data.length,
          "categories"
        );
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Failed to fetch node categories";
        set((state) => ({
          nodeCategories: {
            ...state.nodeCategories,
            loading: false,
            error: errorMessage,
          },
        }));
      }
    },

    fetchNodeTypeDetails: async (nodeType: string) => {
      const { nodeTypes, nodeTypeDetails } = get();

      // Return cached data if available and fresh (less than 1 hour old)
      const cached = nodeTypeDetails.get(nodeType);
      if (
        cached?.data &&
        cached.lastFetched &&
        Date.now() - cached.lastFetched < 60 * 60 * 1000
      ) {
        return cached.data;
      }

      // If we have node types data, get details from cache
      if (nodeTypes.data && nodeTypes.data.nodes) {
        const nodeData = nodeTypes.data.nodes.find(
          (node) => node.node_type === nodeType
        );
        if (nodeData) {
          const updatedMap = new Map(nodeTypeDetails);
          updatedMap.set(nodeType, {
            data: nodeData,
            loading: false,
            error: null,
            lastFetched: Date.now(),
          });
          set({ nodeTypeDetails: updatedMap });
          return nodeData;
        }
      }

      // Set loading state
      const newMap = new Map(nodeTypeDetails);
      newMap.set(nodeType, {
        data: null,
        loading: true,
        error: null,
        lastFetched: null,
      });
      set({ nodeTypeDetails: newMap });

      try {
        // Fetch node type details directly from the API
        const nodeData = await nodeApiService.getNodeTypeDetails(nodeType);

        const updatedMap = new Map(get().nodeTypeDetails);
        updatedMap.set(nodeType, {
          data: nodeData,
          loading: false,
          error: null,
          lastFetched: Date.now(),
        });
        set({ nodeTypeDetails: updatedMap });

        return nodeData;
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : "Failed to fetch node details";
        const updatedMap = new Map(get().nodeTypeDetails);
        updatedMap.set(nodeType, {
          data: null,
          loading: false,
          error: errorMessage,
          lastFetched: null,
        });
        set({ nodeTypeDetails: updatedMap });
        return null;
      }
    },

    getNodeData: (nodeType: string) => {
      const { nodeTypes } = get();

      // Try to get from API data first
      if (nodeTypes.data && nodeTypes.data.nodes) {
        // Find the node in the nodes array by node_type
        const node = nodeTypes.data.nodes.find((n) => n.node_type === nodeType);
        if (node) {
          return {
            nodeType: node.node_type,
            name: node.name,
            category: node.category,
            icon: node.icon, // Use individual node icon
          };
        }
      }

      // Fallback to hardcoded data
      return {
        nodeType,
        name: nodeType.replace("Node", ""),
        category: "Other",
        icon: "📦", // Default icon
      };
    },

    getNodeCategoryData: (nodeType: string) => {
      const { nodeTypes, nodeCategories } = get();

      // Try to get from API data first
      if (nodeTypes.data && nodeTypes.data.nodes) {
        // Find the node in the nodes array by node_type
        const node = nodeTypes.data.nodes.find((n) => n.node_type === nodeType);
        if (node) {
          // Get all nodes in this category
          const nodesInCategory = nodeTypes.data.nodes
            .filter((n) => n.category === node.category)
            .map((n) => n.node_type);

          // Try to get category info from categories endpoint
          if (nodeCategories.data && Array.isArray(nodeCategories.data)) {
            const categoryInfo = nodeCategories.data.find(
              (cat) => cat.category === node.category
            );
            if (categoryInfo) {
              return {
                name: categoryInfo.name,
                icon: categoryInfo.icon,
                nodes: nodesInCategory,
              };
            }
          }

          // Fallback to derived category info
          return {
            name:
              node.category.charAt(0).toUpperCase() +
              node.category.slice(1).replace(/_/g, " "),
            icon: "📦", // Default icon instead of individual node icon
            nodes: nodesInCategory,
          };
        }
      }

      // Fallback to legacy categories
      return getNodeCategory(nodeType);
    },

    // Method to update nodeTypes data from React Query
    updateNodeTypesFromReactQuery: (data: NodeTypesFullResponse) => {
      set(() => ({
        nodeTypes: {
          data,
          loading: false,
          error: null,
          lastFetched: Date.now(),
        },
      }));
    },

    // Method to update nodeCategories data from React Query
    updateNodeCategoriesFromReactQuery: (data: NodeCategoryResponse[]) => {
      set((state) => {
        // Update the nodeCategories data
        const updatedState = {
          nodeCategories: {
            ...state.nodeCategories,
            data,
            loading: false,
            error: null,
            lastFetched: Date.now(),
          },
        };

        // Update existing nodes on the canvas to use correct category icons
        if (data && Array.isArray(data) && state.nodes.length > 0) {
          const updatedNodes = state.nodes.map((node) => {
            // Find the category info for this node
            const categoryInfo = data.find(
              (cat) => cat.category === node.data.category
            );
            if (categoryInfo) {
              // Update the node with correct category icon
              return {
                ...node,
                data: {
                  ...node.data,
                  icon: categoryInfo.icon,
                },
              };
            }
            return node;
          });

          return {
            ...state,
            nodeCategories: updatedState.nodeCategories,
            nodes: updatedNodes,
          };
        }

        return {
          ...state,
          nodeCategories: updatedState.nodeCategories,
        };
      });
    },

    isApiAvailable: () => {
      const { nodeTypes, nodeCategories } = get();
      return (
        (nodeTypes.data !== null && !nodeTypes.error) ||
        (nodeCategories.data !== null && !nodeCategories.error)
      );
    },

    // Workflow management actions
    createWorkflow: async (data: WorkflowCreateRequest): Promise<Workflow> => {
      set({ saveStatus: "saving" });
      try {
        const response = await workflowApiService.createWorkflow(data);
        const workflow = response; // Response is the workflow object directly
        set({
          workflowId: workflow.id,
          workflowName: workflow.name,
          workflowStatus: workflow.status,
          saveStatus: "saved",
          isDirty: false,
        });
        return workflow;
      } catch (error) {
        set({ saveStatus: "error" });
        throw error;
      }
    },

    loadWorkflow: async (workflowId: string) => {
      try {
        // Check if we should skip this load (e.g., after applying chat workflow update)
        const { skipNextLoad } = get();
        if (skipNextLoad) {
          console.log("Skipping workflow load due to skipNextLoad flag");
          set({ skipNextLoad: false }); // Reset the flag
          return;
        }

        console.log("Loading workflow with ID:", workflowId);
        const response = await workflowApiService.getWorkflow(workflowId, {
          include_executions: true,
        });
        console.log("API Response:", response);

        // The API returns the workflow object directly, not wrapped in a 'workflow' property
        const workflow = response;
        console.log("Workflow object:", workflow);
        console.log("Workflow keys:", Object.keys(workflow || {}));
        console.log("Workflow definition:", workflow?.definition);
        console.log("Workflow nodes:", workflow?.definition?.nodes);
        console.log("Workflow connections:", workflow?.definition?.connections);

        // Convert backend format to frontend format
        get().fromBackendFormat({
          definition: workflow?.definition,
          nodes: workflow?.definition?.nodes, // Use definition.nodes
          connections: workflow?.definition?.connections, // Use definition.connections
        });

        set({
          workflowId: workflow.id,
          workflowName: workflow.name,
          workflowDescription: workflow.description || "",
          workflowStatus: workflow.status,
          saveStatus: "saved",
          isDirty: false,
        });

        console.log("Workflow loaded successfully");
      } catch (error) {
        console.error("Failed to load workflow:", error);
        throw error;
      }
    },

    saveWorkflow: async () => {
      const { workflowId, workflowName, isDirty } = get();

      if (!isDirty) {
        return;
      }

      set({ saveStatus: "saving" });

      try {
        const backendFormat = get().toBackendFormat();
        const updateData: WorkflowUpdateRequest = {
          name: workflowName,
          definition: backendFormat.definition,
          // Don't send updated_at - let backend handle it
        };

        if (workflowId) {
          await workflowApiService.updateWorkflow(workflowId, updateData);
        } else {
          const createData: WorkflowCreateRequest = {
            name: workflowName,
            definition: backendFormat.definition,
          };
          const response = await workflowApiService.createWorkflow(createData);
          const newWorkflowId = response.id; // Response is the workflow object directly
          set({ workflowId: newWorkflowId });
        }

        set({ saveStatus: "saved", isDirty: false });
      } catch (error) {
        set({ saveStatus: "error" });
        toast.error("Failed to save workflow. Please try again.");
        console.error("Save workflow error:", error);
      }
    },

    autosaveWorkflow: async () => {
      const { workflowId, workflowName, isDirty } = get();

      console.log("Autosave started:", { workflowId, workflowName, isDirty });

      if (!isDirty) {
        console.log("Autosave skipped - not dirty");
        return;
      }

      set({ saveStatus: "saving" });

      try {
        const backendFormat = get().toBackendFormat();
        console.log("Backend format for autosave:", backendFormat);

        const updateData: WorkflowUpdateRequest = {
          name: workflowName,
          definition: backendFormat.definition,
          // Don't send updated_at - let backend handle it
        };

        if (workflowId) {
          console.log("Updating existing workflow:", workflowId);
          await workflowApiService.updateWorkflow(workflowId, updateData);
        } else {
          console.log("Creating new workflow for autosave");
          const createData: WorkflowCreateRequest = {
            name: workflowName,
            definition: backendFormat.definition,
          };
          const response = await workflowApiService.createWorkflow(createData);
          const newWorkflowId = response.id; // Response is the workflow object directly
          set({ workflowId: newWorkflowId });
        }

        set({ saveStatus: "saved", isDirty: false });
        console.log("Autosave completed successfully");
      } catch (error) {
        console.error("Autosave failed:", error);
        set({ saveStatus: "error" });
        toast.error("Autosave failed. Please try again later.");
      }
    },

    updateWorkflow: async (data: WorkflowUpdateRequest) => {
      const { workflowId } = get();
      if (!workflowId) {
        throw new Error("No workflow ID available for update");
      }

      set({ saveStatus: "saving" });
      try {
        const response = await workflowApiService.updateWorkflow(
          workflowId,
          data
        );
        set({ saveStatus: "saved", isDirty: false });
        return response;
      } catch (error) {
        set({ saveStatus: "error" });
        throw error;
      }
    },

    deleteWorkflow: async (workflowId: string) => {
      try {
        await workflowApiService.deleteWorkflow(workflowId);
        if (get().workflowId === workflowId) {
          get().clearWorkflow();
        }
      } catch (error) {
        console.error("Failed to delete workflow:", error);
        throw error;
      }
    },

    listWorkflows: async (params = {}) => {
      set({ workflowsLoading: true, workflowsError: null });
      try {
        const response = await workflowApiService.listWorkflows(params);
        set({ workflows: response.workflows, workflowsLoading: false });
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to fetch workflows";
        set({ workflowsError: errorMessage, workflowsLoading: false });
      }
    },

    exportWorkflow: async (format: "python" | "yaml" = "python") => {
      const { workflowId } = get();
      if (!workflowId) {
        throw new Error("No workflow to export");
      }

      try {
        const response = await workflowApiService.exportWorkflow(
          workflowId,
          format
        );

        // Create a blob from the content and download it
        const blob = new Blob([response.content], {
          type: format === "python" ? "text/x-python" : "text/yaml",
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = response.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (error) {
        console.error("Failed to export workflow:", error);
        throw error;
      }
    },

    validateWorkflow: async () => {
      const { workflowId } = get();
      if (!workflowId) {
        throw new Error("No workflow to validate");
      }

      try {
        await workflowApiService.validateWorkflow(workflowId);
      } catch (error) {
        console.error("Failed to validate workflow:", error);
        throw error;
      }
    },

    createFromTemplate: async (
      templateId: string,
      name: string,
      description?: string
    ) => {
      try {
        const response = await workflowApiService.createFromTemplate(
          templateId,
          name,
          { description }
        );
        return response;
      } catch (error) {
        console.error("Failed to create workflow from template:", error);
        throw error;
      }
    },

    cloneWorkflow: async (
      workflowId: string,
      name: string,
      description?: string
    ) => {
      try {
        const response = await workflowApiService.cloneWorkflow(
          workflowId,
          name,
          { description }
        );
        return response;
      } catch (error) {
        console.error("Failed to clone workflow:", error);
        throw error;
      }
    },

    // Workflow state management
    setWorkflowId: (id: string) => set({ workflowId: id }),
    setWorkflowName: (name: string) => {
      set({ workflowName: name, isDirty: true, saveStatus: "edited" });
      // Trigger autosave for name changes
      debouncedAutosave();
    },
    setWorkflowDescription: (description: string) => {
      set({
        workflowDescription: description,
        isDirty: true,
        saveStatus: "edited",
      });
      debouncedAutosave();
    },
    setSaveStatus: (status: SaveStatus) => set({ saveStatus: status }),
    setWorkflowStatus: (status: WorkflowStatus) =>
      set({ workflowStatus: status }),

    clearWorkflow: () => {
      set({
        workflowId: "",
        workflowName: "Untitled Workflow",
        workflowDescription: "",
        workflowStatus: "draft",
        saveStatus: "saved",
        isDirty: false,
        nodes: [],
        edges: [],
        selectedNodeId: null,
        selectedEdgeId: null,
        currentExecution: null,
        undoHistory: [],
        undoIndex: 0,
      });
    },

    triggerAutosave: () => {
      get().autosaveWorkflow();
    },

    setSkipNextLoad: (skip: boolean) => set({ skipNextLoad: skip }),
  };
});
