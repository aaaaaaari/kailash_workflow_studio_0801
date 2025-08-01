# Kailash Workflow Studio

A visual workflow builder for the Kailash Python SDK, providing an intuitive drag-and-drop or chat interface for creating, editing, and managing workflows.

## Overview

Kailash Workflow Studio is a React-based web application that allows users to:

- Chat with AI assistant to design workflows
- Visually design or edit workflows using drag-and-drop
- Configure nodes with intuitive forms
- Test workflows in real-time
- Export workflows as Python code or YAML
- Monitor workflow execution with live updates

## Directory Structure

```
kailash-fe/
├── public/
│   └── vite.svg
├── src/
│   ├── api/                     # API integration layer
│   ├── assets/                  # Static assets
│   ├── components/              # React components
│   │   ├── ui/                  # Shadcn/ui base components
│   │   │   └── button.tsx
│   │   ├── Layout.tsx           # Main application layout
│   │   ├── chatbot/             # AI chat interface
│   │   │   └── Chatbot.tsx
│   │   ├── node-palette/        # Draggable node palette
│   │   │   ├── NodeCard.tsx
│   │   │   └── index.tsx
│   │   ├── properties-panel/    # Node configuration panel
│   │   │   └── PropertiesPanel.tsx
│   │   └── workflow-canvas/     # React Flow canvas
│   │       └── index.tsx
│   ├── lib/                     # Utility functions
│   │   └── utils.ts
│   ├── store/                   # Zustand state management
│   │   └── workflowStore.ts     # Workflow state & logic
│   ├── styles/                  # Global styles
│   │   └── globals.css
│   ├── views/                   # Page components
│   │   ├── Index.tsx            # Home page
│   │   └── account/             # Account management
│   │       └── Index.tsx
│   ├── App.tsx                  # Main app component
│   ├── main.tsx                 # Entry point
│   └── vite-env.d.ts           # Vite type definitions
├── components.json              # Shadcn/ui configuration
├── package.json                 # Dependencies
├── tsconfig.json               # TypeScript configuration
├── vite.config.ts              # Vite configuration
└── README.md                   # Development guidelines
```

## User Journey

### Complete Workflow Creation Flow

1. **Landing Page**

   - User arrives at home page (`/`)
   - Interface shows: empty canvas, node palette (left), chat panel (bottom right), properties panel (top right)
   - Node palette displays categorized nodes (AI, Data, Logic, API, Code, Transform, MCP)

2. **AI-Assisted Workflow Design**

   - User types in chat: _"Create a workflow that reads a CSV file, processes the data with AI, and exports results"_
   - Frontend sends `POST /api/chat` with message
   - Backend returns chat response + generated workflow structure
   - Frontend automatically renders nodes and connections on canvas

3. **Visual Workflow Editing**

   - User can drag nodes to reposition them
   - User can add new nodes from palette via drag-and-drop
   - User can delete nodes/connections
   - User can continue chatting: _"Add a data validation step before AI processing"_
   - AI updates the workflow, changes reflect on canvas in real-time

4. **Node Configuration**

   - User clicks on a node (e.g., CSV Reader)
   - Properties panel shows configuration form (file path, delimiter, etc.)
   - User fills in required parameters
   - If user saves the configuration, the data should be saved in the backend

5. **Workflow Testing**

   - Once configured, user clicks "Execute" button
   - Frontend sends `POST /api/workflows/{id}/execute`
   - WebSocket connection established for live updates
   - Execution progress shown with node highlighting and status indicators
   - Results displayed in properties panel or overlay

6. **Results Review & Iteration**

   - User reviews execution results and any error messages
   - If needed, user can modify configuration or ask AI for improvements
   - User can re-execute until satisfied with results

7. **Export & Save**
   - User clicks export button, chooses format (Python/YAML)
   - Frontend sends `POST /api/workflows/{id}/export`
   - Generated code downloads automatically
   - Workflow automatically saved for future use

### Key Interaction Patterns

- **Chat-First Design**: Primary interaction through natural language
- **Visual Confirmation**: AI suggestions immediately visible on canvas
- **Seamless Editing**: Switch between chat and direct manipulation fluidly
- **Real-time Feedback**: Instant updates during execution
- **Export-Ready**: One-click conversion to production code

## Technology Stack

- **React 18** with TypeScript
- **Tanstack React Query** for API queries & server state management
- **Zustand** for local state management
- **React Flow** for workflow visualization
- **Shadcn/ui** for UI components
- **Tailwind CSS** for styling
- **Vite** for build tooling

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Kailash Python SDK backend running

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

### Building

```bash
npm run build
```

## Architecture

The application follows the guidelines in `README.md`:

- Component-based architecture with separation of concerns
- API integration through React Query
- Responsive design for mobile and desktop
- Comprehensive error handling and loading states

## Integration with Kailash SDK

The studio communicates with the Kailash Python SDK through:

- REST API for workflow management
- WebSocket for real-time execution updates
- Export functionality for Python/YAML code generation

For detailed frontend development guidelines, see `README.md`.
