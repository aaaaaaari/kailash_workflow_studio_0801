// Template-related TypeScript interfaces

export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  tags?: string[];
  preview_image?: string;
  created_at?: string;
  updated_at?: string;
}

export interface TemplateCategory {
  category: string;
  count: number;
}

export interface TemplateListParams {
  page?: number;
  limit?: number;
  category?: string;
  difficulty?: string;
  search?: string;
  tags?: string;
  tenant_id?: string;
  session_id?: string;
}

export interface TemplateListResponse {
  templates: Template[];
  total: number;
  page: number;
  pages: number;
}

export interface TemplateResponse {
  id: string;
  name: string;
  description: string;
  category: string;
  difficulty: string;
  tags?: string[];
  preview_image?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CreateWorkflowFromTemplateParams {
  template_id: string;
  name: string;
  description?: string;
  tenant_id?: string;
  session_id?: string;
  parameters?: Record<string, unknown>;
}
