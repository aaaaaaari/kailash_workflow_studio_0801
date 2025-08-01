import React, { useState, useCallback, useEffect, useMemo } from "react";
import { X, Search, Tag } from "lucide-react";
import {
  useTemplateList,
  useCreateWorkflowFromTemplate,
} from "@/hooks/useTemplateApi";
import type { Template } from "@/types/templateTypes";
import toast from "react-hot-toast";

interface TemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onWorkflowCreated: (workflowId: string) => Promise<void>;
}

interface TemplateCardProps {
  template: Template;
  onSelect: (template: Template) => void;
  isLoading?: boolean;
}

const TemplateCard: React.FC<TemplateCardProps> = ({
  template,
  onSelect,
  isLoading = false,
}) => {
  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case "beginner":
        return "text-green-400";
      case "intermediate":
        return "text-yellow-400";
      case "advanced":
        return "text-red-400";
      default:
        return "text-gray-400";
    }
  };

  return (
    <div
      className="template-card"
      onClick={() => !isLoading && onSelect(template)}
    >
      <div className="template-card-header">
        <div className="template-card-title">
          <h3 className="text-lg font-semibold text-white">{template.name}</h3>
          <div className="template-card-meta">
            <span className="category-badge">{template.category}</span>
            <span
              className={`difficulty-badge ${getDifficultyColor(
                template.difficulty
              )}`}
            >
              {template.difficulty}
            </span>
          </div>
        </div>
        {template.preview_image && (
          <div className="template-preview">
            <img
              src={template.preview_image}
              alt={template.name}
              className="w-full h-24 object-cover rounded-md"
            />
          </div>
        )}
      </div>

      <p className="template-description text-gray-300 text-sm mt-3">
        {template.description}
      </p>

      {template.tags && template.tags.length > 0 && (
        <div className="template-tags mt-3">
          {template.tags.map((tag, index) => (
            <span key={index} className="tag-chip">
              <Tag className="w-3 h-3" />
              {tag}
            </span>
          ))}
        </div>
      )}

      {isLoading && (
        <div className="template-loading-overlay">
          <div className="loading-spinner"></div>
          <span>Creating workflow...</span>
        </div>
      )}
    </div>
  );
};

// Debounce hook for search input
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export const TemplateModal: React.FC<TemplateModalProps> = ({
  isOpen,
  onClose,
  onWorkflowCreated,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("");
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(
    null
  );
  const [workflowName, setWorkflowName] = useState("");
  const [workflowDescription, setWorkflowDescription] = useState("");

  // Debounce search term to prevent excessive API calls
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // Track if search is in progress (when searchTerm differs from debouncedSearchTerm)
  const isSearching = searchTerm !== debouncedSearchTerm;

  // Reset dropdown selections when search term changes
  useEffect(() => {
    if (debouncedSearchTerm) {
      setSelectedCategory("");
      setSelectedDifficulty("");
    }
  }, [debouncedSearchTerm]);

  // API hooks - only fetch all templates initially and for debounced text search
  const { data: templatesData, isLoading: isLoadingTemplates } =
    useTemplateList({
      search: debouncedSearchTerm || undefined,
      limit: 100, // Get more templates for frontend filtering
    });

  const createWorkflowMutation = useCreateWorkflowFromTemplate();

  const allTemplates = templatesData?.templates || [];

  // Memoized frontend filtering for category and difficulty
  const filteredTemplates = useMemo(() => {
    return allTemplates.filter((template) => {
      const matchesCategory =
        !selectedCategory || template.category === selectedCategory;
      const matchesDifficulty =
        !selectedDifficulty || template.difficulty === selectedDifficulty;
      return matchesCategory && matchesDifficulty;
    });
  }, [allTemplates, selectedCategory, selectedDifficulty]);

  // Memoized categories and difficulties from templates
  const availableCategories = useMemo(() => {
    const categoryMap = new Map<string, number>();
    allTemplates.forEach((template) => {
      const count = categoryMap.get(template.category) || 0;
      categoryMap.set(template.category, count + 1);
    });
    return Array.from(categoryMap.entries()).map(([category, count]) => ({
      category,
      count,
    }));
  }, [allTemplates]);

  const availableDifficulties = useMemo(() => {
    const difficultyMap = new Map<string, number>();
    allTemplates.forEach((template) => {
      const count = difficultyMap.get(template.difficulty) || 0;
      difficultyMap.set(template.difficulty, count + 1);
    });
    return Array.from(difficultyMap.entries()).map(([difficulty, count]) => ({
      difficulty,
      count,
    }));
  }, [allTemplates]);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSearchTerm("");
      setSelectedCategory("");
      setSelectedDifficulty("");
      setSelectedTemplate(null);
      setWorkflowName("");
      setWorkflowDescription("");
    }
  }, [isOpen]);

  const handleTemplateSelect = useCallback((template: Template) => {
    setSelectedTemplate(template);
    setWorkflowName(`${template.name} Copy`);
    setWorkflowDescription(template.description);
  }, []);

  const handleCreateWorkflow = useCallback(async () => {
    if (!selectedTemplate || !workflowName.trim()) {
      toast.error("Please select a template and provide a workflow name");
      return;
    }

    try {
      const result = await createWorkflowMutation.mutateAsync({
        templateId: selectedTemplate.id,
        params: {
          template_id: selectedTemplate.id,
          name: workflowName.trim(),
          description: workflowDescription.trim() || undefined,
        },
      });

      toast.success(`Workflow "${workflowName}" created successfully!`);
      await onWorkflowCreated(result.id);
      onClose();
    } catch (error) {
      toast.error("Failed to create workflow from template");
      console.error("Create workflow error:", error);
    }
  }, [
    selectedTemplate,
    workflowName,
    workflowDescription,
    createWorkflowMutation,
    onWorkflowCreated,
    onClose,
  ]);

  const handleClose = useCallback(() => {
    if (!createWorkflowMutation.isPending) {
      onClose();
    }
  }, [createWorkflowMutation.isPending, onClose]);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearchTerm(e.target.value);
    },
    []
  );

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="template-modal">
        <div className="modal-header">
          <h2 className="modal-title">Create Workflow from Template</h2>
          <button
            onClick={handleClose}
            disabled={createWorkflowMutation.isPending}
            className="modal-close-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="modal-content">
          {/* Search and Filters */}
          <div className="search-filters-section">
            <div className="search-box">
              <Search
                className={`search-icon ${isSearching ? "animate-pulse" : ""}`}
              />
              <input
                type="text"
                placeholder={
                  isSearching ? "Searching..." : "Search templates..."
                }
                value={searchTerm}
                onChange={handleSearchChange}
                className="search-input"
                disabled={isLoadingTemplates}
              />
              {isSearching && (
                <div className="search-loading-indicator">
                  <div className="loading-spinner-sm"></div>
                </div>
              )}
            </div>

            <div className="filters-row">
              <div className="filter-group">
                <label className="filter-label">Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="filter-select"
                >
                  <option value="">All Categories</option>
                  {availableCategories.map(({ category, count }) => (
                    <option key={category} value={category}>
                      {category} {count > 0 ? `(${count})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label className="filter-label">Difficulty</label>
                <select
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value)}
                  className="filter-select"
                >
                  <option value="">All Difficulties</option>
                  {availableDifficulties.map(({ difficulty, count }) => (
                    <option key={difficulty} value={difficulty}>
                      {difficulty} {count > 0 ? `(${count})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Templates Grid */}
          <div className="templates-section">
            {isLoadingTemplates && !isSearching ? (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <span>Loading templates...</span>
              </div>
            ) : isSearching ? (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <span>Searching for "{searchTerm}"...</span>
              </div>
            ) : filteredTemplates.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <h3 className="empty-title">No templates found</h3>
                <p className="empty-description">
                  {searchTerm || selectedCategory || selectedDifficulty
                    ? "Try adjusting your search or filters"
                    : "No templates are available at the moment"}
                </p>
              </div>
            ) : (
              <>
                {/* Show filter summary */}
                {(selectedCategory || selectedDifficulty || searchTerm) && (
                  <div className="filter-summary mb-4 p-3 bg-gray-800 rounded-lg">
                    <p className="text-sm text-gray-300">
                      Showing {filteredTemplates.length} of{" "}
                      {allTemplates.length} templates
                      {searchTerm && ` matching "${searchTerm}"`}
                      {selectedCategory && ` in "${selectedCategory}"`}
                      {selectedDifficulty &&
                        ` with "${selectedDifficulty}" difficulty`}
                    </p>
                  </div>
                )}

                <div className="templates-grid">
                  {filteredTemplates.map((template) => (
                    <TemplateCard
                      key={template.id}
                      template={template}
                      onSelect={handleTemplateSelect}
                      isLoading={
                        createWorkflowMutation.isPending &&
                        selectedTemplate?.id === template.id
                      }
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Workflow Creation Form */}
          {selectedTemplate && (
            <div className="workflow-form-section">
              <h3 className="form-title">Create Workflow</h3>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Workflow Name *</label>
                  <input
                    type="text"
                    value={workflowName}
                    onChange={(e) => setWorkflowName(e.target.value)}
                    placeholder="Enter workflow name"
                    className="form-input"
                    disabled={createWorkflowMutation.isPending}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    value={workflowDescription}
                    onChange={(e) => setWorkflowDescription(e.target.value)}
                    placeholder="Enter workflow description"
                    className="form-textarea"
                    rows={3}
                    disabled={createWorkflowMutation.isPending}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button
                  onClick={handleCreateWorkflow}
                  disabled={
                    !workflowName.trim() || createWorkflowMutation.isPending
                  }
                  className="btn btn-primary"
                >
                  {createWorkflowMutation.isPending ? (
                    <>
                      <div className="loading-spinner-sm"></div>
                      Creating...
                    </>
                  ) : (
                    <>Create Workflow</>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
