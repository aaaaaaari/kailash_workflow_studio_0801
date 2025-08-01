# Claude Development Guide - Kailash Workflow Studio

This document serves as the central reference for Claude during development of the Kailash Workflow Studio frontend application.

## 📚 Documentation References

### Frontend Documentation (This Repository)
- **Implemented Docs**: `/docs/implemented/` - Current API specifications and PRD
  - `PRD.md` - Complete product specification and user journey
  - `auth_api.json` - Authentication endpoints
  - `chat_api.json` - AI chat interface endpoints
  - `workflows_api.json` - Workflow management endpoints
  - `execution_api.json` - Workflow execution endpoints
  - `export_api.json` - Export functionality endpoints
  - `templates_api.json` - Workflow template endpoints
  - `nodes_api.json` - Node types and categories
  - `websocket.json` - Real-time communication specs
  - `schema.json` - Data type definitions
- **To Implement Docs**: `/docs/to_implement/` - Planning and requirements
  - `implementation_summary.md` - Feature gap analysis
  - `consolidated_todos.md` - Prioritized task list
  - `requirements_analysis.md` - Technical requirements
- **Main Guide**: `/README.md` - Architecture patterns, coding standards, and project structure

### Backend Documentation (kailash_studio Repository)
- **Frontend Developer Docs**: `../kailash_studio/docs/frontend/developer/`
  - `nexus_gateway_guide.md` - Gateway platform documentation
  - `api_reference/` - Detailed endpoint documentation
  - `getting_started_*.md` - Integration guides
- **Backend README**: `../kailash_studio/README.md`
- **API Specifications**: `../kailash_studio/docs/api/`
- **Architecture Overview**: `../kailash_studio/docs/architecture/`

## 🚀 Current Implementation Status

### ✅ Completed Features
1. **Authentication System**
   - Login component at `/src/views/account/Login.tsx`
   - Register component at `/src/views/account/Register.tsx`
   - Session-based auth with `session_id` query parameter
   - Auth store at `/src/store/authStore.ts`
   - Auth hooks at `/src/hooks/useAuth.ts`
   - API client automatically adds `session_id` to all requests

2. **API Integration Infrastructure**
   - Base API client at `/src/lib/apiClient.ts` with automatic session handling
   - Auth service at `/src/services/authApi.ts`
   - Node service at `/src/services/nodeApi.ts`
   - Workflow service at `/src/services/workflowApi.ts`
   - Chat service at `/src/services/chatApi.ts`
   - Execution service at `/src/services/executionApi.ts`
   - Template service at `/src/services/templateApi.ts`

3. **State Management**
   - Zustand stores for auth, workflow, and chatbot state
   - Local storage persistence for auth state
   - Debounced auto-save in workflow store

4. **UI Components**
   - Complete component library in `/src/components/ui/`
   - Workflow editor components with React Flow
   - Chatbot interface (non-streaming)
   - Node library sidebar with drag-and-drop
   - Settings and export dialogs
   - Execution monitoring components

5. **Views/Pages**
   - Main workflow editor at `/src/views/workflow/Index.tsx`
   - Login page at `/src/views/account/Login.tsx`
   - Register page at `/src/views/account/Register.tsx`
   - Root view at `/src/views/Index.tsx`
   - Gateway management at `/src/views/gateway/index.tsx`

6. **Gateway Management System** ✅ **COMPLETED**
   - Gateway API service at `/src/services/gatewayApi.ts`
   - Gateway UI components at `/src/components/gateway/`
   - Gateway store at `/src/store/gatewayStore.ts`
   - Gateway types at `/src/types/gateway.ts`
   - Full CRUD operations for gateways
   - Modal-based create/edit forms matching template modal styling
   - List view with filtering and search
   - Enterprise deployment through API/CLI/MCP channels

### ⚠️ Known Issues & Workarounds

#### 1. Chat Endpoint Trailing Slash
- **Issue**: Frontend uses `/api/chat/` but backend expects `/api/chat`
- **Fix**: Remove trailing slash in `/src/services/chatApi.ts`

#### 2. Node Types Response Format
- **Issue**: Frontend expects object with categories, backend returns array
- **Fix**: Transform array response to categorized object in `/src/services/nodeApi.ts`

#### 3. Workflow Tags Validation
- **Issue**: Backend requires all tags to be strings
- **Workaround**: Convert all tags to strings before sending
```typescript
const data = {
  tags: tags.map(tag => String(tag))
};
```

#### 4. Registration Validation Errors
- **Issue**: Backend returns 500 instead of 422 for validation errors
- **Workaround**: Handle both 422 and 500 as validation errors
```typescript
catch (error) {
  if (error.status === 422 || error.status === 500) {
    // Treat as validation error
  }
}
```

## 🔧 Development Rules & Guidelines

### 1. Documentation-First Approach
- **ALWAYS** consult the relevant documentation before implementing any feature
- **CHECK** `/docs/*.json` API specifications before integrating endpoints
- **REFERENCE** `/docs/backend_intructions.md` for known issues and workarounds

### 2. Code Standards & Architecture
- **FOLLOW** the patterns established in `/README.md`
- **PRESERVE EXISTING UI**: Make minimal changes to existing UI components
- **REUSE COMPONENTS**: Maximize reuse of existing components
- **USE** TypeScript for all new code with proper type definitions
- **APPLY** React Query for all API interactions
- **UTILIZE** Zustand for state management
- **ENSURE** responsive design for all new features

### 3. API Integration Rules
- **SESSION-BASED AUTH**: All API calls must use `session_id` query parameter (already handled by apiClient)
- **ERROR HANDLING**: Implement comprehensive error handling for all endpoints
- **RESPONSE VALIDATION**: Validate API responses against documented schemas
- **DEBOUNCING**: Apply debouncing for auto-save and search functionalities
- **REDIRECTS**: Use `redirect: 'follow'` for POST endpoints

### 4. Testing & Validation
- **BACKEND URL**: Use `http://18.142.54.68:8000` for AWS production testing
- **WEBSOCKET URL**: Use `ws://18.142.54.68:8000` for WebSocket connections
- **VALIDATE**: Always test with actual backend before marking feature complete

### 5. UI/UX Principles
- **LOADING STATES**: Implement loading skeletons using Shadcn components
- **ERROR MESSAGES**: Provide user-friendly error messages
- **VALIDATION**: Add form validation for all user inputs
- **FEEDBACK**: Use toast notifications for user actions
- **ACCESSIBILITY**: Follow accessibility best practices

## 🚧 Missing Features (Not Yet Implemented)

### 1. **AI Chat Streaming** (High Priority) ✅ **COMPLETED**
- ~~Currently using request-response pattern only~~
- ~~Need Server-Sent Events (SSE) for real-time streaming~~
- ~~Progressive message rendering not implemented~~
- **Implemented Features:**
  - Full SSE streaming client at `/src/services/streamingApiClient.ts`
  - React hook for streaming chat at `/src/hooks/useStreamingChat.tsx`
  - Progressive message rendering with blinking cursor
  - Real-time tool execution status display
  - Streaming toggle button (Zap icon) in both Chatbot and ChatModal
  - Automatic reconnection with exponential backoff
  - Fallback to request-response when streaming unavailable

### 2. **Admin Dashboard** (Medium Priority)
- User role detection exists but no admin UI
- No user management interface
- No system monitoring views

### 3. **Dedicated Views** (Medium Priority)
- Template gallery view (API exists, UI missing)
- Execution monitoring view (API exists, UI missing)
- Workflow operations interface (start/stop/hot-reload)

## 📋 Implementation Priorities

### Phase 1: Critical Fixes (Partially Complete)
1. ✅ Fix auth system to use session-based approach
2. ✅ Update API client to add session_id automatically
3. ⏳ Fix chat endpoint trailing slash issue
4. ⏳ Transform node types response format
5. ⏳ Implement workflow tags string conversion
6. ⏳ Handle registration validation errors

### Phase 2: Core Missing Features (Current Focus)
1. ✅ **Implement Gateway Management UI** - **COMPLETED**
   - ✅ Create gateway service and types
   - ✅ Build gateway CRUD interface  
   - ✅ Add workflow registration to gateways
   - ✅ Implement health monitoring dashboard
2. ✅ **Add AI Chat Streaming** - **COMPLETED**
   - ✅ Implement SSE client
   - ✅ Update chat UI for progressive rendering
   - ✅ Add connection status indicators
3. **Create Admin Dashboard**
   - User management interface
   - System monitoring
   - Configuration management

### Phase 3: Enhancement Features
1. Add template gallery UI
2. Create dedicated execution monitoring view
3. Implement workflow lifecycle controls
4. Add collaboration features

## 🛠️ Quick Reference

### Environment Configuration
```javascript
const API_BASE = 'http://18.142.54.68:8000'; // AWS Production
const WS_BASE = 'ws://18.142.54.68:8000';    // WebSocket
```

### Common Patterns

#### Making API Calls
```typescript
// Session ID is automatically added by apiClient
const response = await apiClient.get('/api/workflows');
```

#### Error Handling
```typescript
try {
  const result = await apiCall();
} catch (error) {
  if (error.status === 422 || error.status === 500) {
    // Validation error
  } else {
    // Other error
  }
}
```

#### State Updates
```typescript
// Use Zustand stores
import { workflowStore } from '@/store/workflowStore';
workflowStore.updateWorkflow(workflowData);
```

### File Structure
```
/src
├── components/     # UI components
├── hooks/         # React hooks
├── lib/           # Core utilities (apiClient)
├── services/      # API services
├── store/         # Zustand stores
├── types/         # TypeScript types
└── views/         # Page components
```

## 🔍 Before Starting Any Task

1. **Check Implementation Status**: Verify if feature is already implemented
2. **Review API Docs**: Check `/docs/*.json` for endpoint specifications
3. **Check Known Issues**: Review workarounds in this document
4. **Test with Backend**: Always validate against live backend
5. **Follow Patterns**: Use existing code patterns and components

## 📝 Notes

- **AI Provider**: Backend uses OpenAI GPT-4.1 Mini (2025-04-14) as default, not Claude
- **No Registration Route**: Despite having register endpoint, some docs mention no registration support
- **Streaming Chat**: Chat supports streaming with Claude Code specific features (not yet implemented in frontend)
- **Auto-save**: Workflow auto-save is already implemented with debouncing
- **Gateway Platform**: Nexus Gateways use unified workflow endpoints (e.g., `/api/workflows/list_gateways`)
- **Enterprise Features**: Gateway system includes authentication, monitoring, compliance, and audit logging

---

This guide should be referenced throughout development to ensure consistency, quality, and alignment with the project's current state and requirements.