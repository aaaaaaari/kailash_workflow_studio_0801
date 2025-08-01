import React, { useState, useCallback, useEffect, useMemo } from "react";
import { NODE_CATEGORIES, useWorkflowStore } from "../../store/workflowStore";
import NodeCard from "./NodeCard";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  useNodeTypesFull,
  useNodeCategories,
  useNodeSearch,
} from "@/hooks/useNodeApi";

type NodeCategory = {
  icon: string;
  nodes: Array<{
    nodeType: string;
    displayName: string;
    icon: string;
  }>;
};

type NodeCategories = {
  [key: string]: NodeCategory;
};

const MIN_WIDTH = 200;
const MAX_WIDTH = 500;

// Category name mapping from API format to display format
const CATEGORY_NAME_MAP: Record<string, string> = {
  ai_ml: "AI & Machine Learning",
  data_processing: "Data Processing",
  api_integration: "API Integration",
  logic_control: "Logic & Control",
  transform: "Transform",
  admin_security: "Admin & Security",
  enterprise: "Enterprise",
  testing: "Testing",
  code_execution: "Code Execution",
  basic: "Basic",
};

// Helper function to get display name for category
const getCategoryDisplayName = (apiCategory: string): string => {
  return CATEGORY_NAME_MAP[apiCategory] || apiCategory;
};

export function NodePalette() {
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(Object.keys(NODE_CATEGORIES))
  );

  const { sidebarWidth, setSidebarWidth, updateNodeTypesFromReactQuery } =
    useWorkflowStore();
  const [isResizing, setIsResizing] = useState(false);

  // Use React Query hooks for API calls
  const {
    data: nodeTypesData,
    isLoading: nodeTypesLoading,
    error: nodeTypesError,
  } = useNodeTypesFull();
  const {
    data: nodeCategoriesData,
    isLoading: nodeCategoriesLoading,
    error: nodeCategoriesError,
  } = useNodeCategories();
  const { data: searchResults, isLoading: searchLoading } = useNodeSearch(
    searchTerm,
    true
  );

  const hasError = nodeTypesError || nodeCategoriesError;
  const isApiAvailable = !hasError && (nodeTypesData || nodeCategoriesData);

  // Sync React Query data with Zustand store
  useEffect(() => {
    if (nodeTypesData) {
      updateNodeTypesFromReactQuery(nodeTypesData);
    }
  }, [nodeTypesData, updateNodeTypesFromReactQuery]);

  // Sync node categories data with Zustand store
  useEffect(() => {
    if (nodeCategoriesData) {
      const { updateNodeCategoriesFromReactQuery } =
        useWorkflowStore.getState();
      updateNodeCategoriesFromReactQuery(nodeCategoriesData);
    }
  }, [nodeCategoriesData]);

  const toggleCategory = (category: string) => {
    setExpandedCategories((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      return newSet;
    });
  };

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
        const newWidth = e.clientX;
        if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
          setSidebarWidth(newWidth);
        }
      }
    },
    [isResizing, setSidebarWidth]
  );

  // Set initial expanded categories from API data
  useEffect(() => {
    if (nodeCategoriesData) {
      const categoryNames = nodeCategoriesData.map((cat) =>
        getCategoryDisplayName(cat.category)
      );
      setExpandedCategories(new Set(categoryNames));
    }
  }, [nodeCategoriesData]);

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

  // Memoized categories data
  const categoriesData = useMemo(() => {
    // If we have search results, organize them by category
    if (searchResults && searchResults.length > 0) {
      const searchCategories: NodeCategories = {};

      searchResults.forEach((node) => {
        const categoryName = node.category || "Other";
        const displayCategoryName = getCategoryDisplayName(categoryName);

        if (!searchCategories[displayCategoryName]) {
          searchCategories[displayCategoryName] = {
            icon: "📦", // Default icon for search results
            nodes: [],
          };
        }
        searchCategories[displayCategoryName].nodes.push({
          nodeType: node.node_type,
          displayName: node.name,
          icon: node.icon, // Use individual node icon
        });
      });

      return searchCategories;
    }

    // Use API data if available - combine categories and nodes data
    if (
      nodeTypesData &&
      nodeCategoriesData &&
      !searchTerm &&
      nodeTypesData.nodes &&
      Array.isArray(nodeCategoriesData)
    ) {
      const apiCategories: NodeCategories = {};

      // First, create category structure from categories endpoint
      nodeCategoriesData.forEach((categoryData) => {
        const displayCategoryName = getCategoryDisplayName(
          categoryData.category
        );
        apiCategories[displayCategoryName] = {
          icon: categoryData.icon,
          nodes: [],
        };
      });

      // Then, populate nodes into their respective categories
      nodeTypesData.nodes.forEach((node) => {
        const displayCategoryName = getCategoryDisplayName(node.category);
        if (apiCategories[displayCategoryName]) {
          apiCategories[displayCategoryName].nodes.push({
            nodeType: node.node_type,
            displayName: node.name,
            icon: node.icon, // Use individual node icon
          });
        }
      });

      return apiCategories;
    }

    // Fallback to local search with hardcoded categories
    return Object.entries(NODE_CATEGORIES).reduce(
      (acc: NodeCategories, [category, data]) => {
        const filteredNodes = data.nodes
          .filter((node) =>
            node.toLowerCase().includes(searchTerm.toLowerCase())
          )
          .map((nodeType) => ({
            nodeType,
            displayName: nodeType.replace("Node", ""), // Fallback display name
            icon: data.icon, // Use category icon
          }));

        if (filteredNodes.length > 0) {
          acc[category] = { ...data, nodes: filteredNodes };
        }
        return acc;
      },
      {}
    );
  }, [nodeTypesData, nodeCategoriesData, searchResults, searchTerm]);

  return (
    <aside className="node-palette" style={{ width: `${sidebarWidth}px` }}>
      <div className="palette-header">
        <h3>Node Palette</h3>
        <div className="search-container">
          <input
            type="text"
            placeholder="Search nodes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="node-search"
          />
        </div>
      </div>

      <div className="node-categories">
        {/* Loading state */}
        {(nodeTypesLoading || nodeCategoriesLoading || searchLoading) && (
          <div className="loading-state" style={{ textAlign: "center" }}>
            <div>Loading nodes...</div>
          </div>
        )}

        {/* Error state */}
        {(nodeTypesError || nodeCategoriesError) && !isApiAvailable && (
          <div className="error-state" style={{ color: "#e74c3c" }}>
            <div>API unavailable, using cached data</div>
          </div>
        )}

        {/* Categories */}
        {Object.entries(categoriesData).map(([category, data]) => (
          <div key={category} className="node-category">
            <div
              className="category-header"
              onClick={() => toggleCategory(category)}
              style={{ cursor: "pointer" }}
            >
              <span className="category-icon">{data.icon}</span>
              <span className="category-name">{category}</span>
              <span className="category-count">({data.nodes.length})</span>
              <span className="category-toggle">
                {expandedCategories.has(category) ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </div>

            {expandedCategories.has(category) && (
              <div className="category-nodes">
                {data.nodes.map((node) => (
                  <NodeCard
                    key={node.nodeType}
                    nodeType={node.nodeType}
                    category={category}
                    icon={node.icon}
                    displayName={node.displayName}
                  />
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Empty state */}
        {Object.keys(categoriesData).length === 0 && !searchLoading && (
          <div
            className="empty-state"
            style={{ textAlign: "center", color: "#666" }}
          >
            {searchTerm
              ? "No nodes found matching your search."
              : "No nodes available."}
          </div>
        )}
      </div>
      <div
        className="resize-handle"
        onMouseDown={startResizing}
        style={{ cursor: "ew-resize" }}
      />
    </aside>
  );
}
