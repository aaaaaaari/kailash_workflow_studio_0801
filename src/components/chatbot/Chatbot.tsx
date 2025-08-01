import React, { useState, useCallback, useRef, useEffect } from "react";
import { Send, Plus, Zap, ZapOff, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { get } from "lodash";
import { useWorkflowStore } from "@/store/workflowStore";
import { useSendChatMessage } from "@/hooks/useChat";
import { useChatHistory } from "@/hooks/useChatHistory";
import { useStreamingChat } from "@/hooks/useStreamingChat";
import { useCreateWorkflow } from "@/hooks/useWorkflowApi";
import { ROUTES } from "@/configs/routeConfig";
import toast from "react-hot-toast";
import type { ChatMessage, WorkflowUpdate } from "@/types/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const MIN_HEIGHT = 200;
const MAX_HEIGHT = 600;

interface ChatbotProps {
  onNavigate?: (to: string) => void;
}

export function Chatbot({ onNavigate }: ChatbotProps) {
  const [input, setInput] = useState("");
  const [isResizing, setIsResizing] = useState(false);
  const [chatbotHeight, setChatbotHeight] = useState(300);
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMode, setStreamingMode] = useState(true); // Default to streaming mode
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    setPropertiesHeight,
    workflowId,
    nodes,
    edges,
    createWorkflowIfNeeded,
    applyWorkflowUpdate,
    chatSessionId,
    setChatSessionId,
    toBackendFormat,
    setWorkflowId,
    setWorkflowName,
  } = useWorkflowStore();

  const { sendMessage, isLoading: isSending } = useSendChatMessage();
  const createWorkflowMutation = useCreateWorkflow();

  const { messages, addMessage, sessionId, createNewSession, clearMessages } =
    useChatHistory(workflowId || undefined);

  const navigate = useNavigate();

  // Handle workflow updates from chat responses - define before using in handleStreamingMessageComplete
  const handleWorkflowUpdate = useCallback(async (workflowUpdate: WorkflowUpdate) => {
    if (workflowUpdate.action === "created" && workflowUpdate.workflow_id) {
      const workflowConfig = workflowUpdate.config;

      try {
        // Step 1: Create a blank workflow to get our own workflow ID
        console.log("Creating blank workflow from chatbot...");
        const blankWorkflow = await createWorkflowMutation.mutateAsync({
          name: workflowConfig?.name || "Untitled Workflow",
          description: workflowConfig?.description || "A new workflow",
          definition: {
            nodes: [],
            connections: [],
          },
        });

        console.log("Blank workflow created:", blankWorkflow.id);

        // Step 2: Set basic workflow info
        setWorkflowId(blankWorkflow.id);
        setWorkflowName(blankWorkflow.name);

        // Step 3: Apply the chat's workflow definition directly to our blank workflow
        console.log("Applying chat workflow definition...");
        if (workflowConfig?.definition) {
          // Use the "created" action to apply the full workflow definition
          const update = {
            action: "created" as const,
            workflow_id: blankWorkflow.id,
            config: {
              name: workflowConfig.name,
              description: workflowConfig.description,
              definition: workflowConfig.definition,
            },
            modifications: undefined,
          };

          console.log("Created workflow update object:", update);
          applyWorkflowUpdate(update);
        }

        // Step 4: Navigate to the new workflow
        if (onNavigate) {
          onNavigate(ROUTES.WORKFLOW_DETAIL_BY_ID(blankWorkflow.id));
        } else {
          navigate(ROUTES.WORKFLOW_DETAIL_BY_ID(blankWorkflow.id));
        }

        console.log("Navigation triggered to /workflows/", blankWorkflow.id);
        toast.success("New workflow created! You've been taken to the workflow page.");
      } catch (workflowError) {
        console.error("Failed to create or update workflow:", workflowError);
        toast.error("Failed to create workflow from chat");
      }
    } else if (workflowUpdate) {
      // Handle other workflow updates (modifications to existing workflow)
      applyWorkflowUpdate(workflowUpdate);
    }
  }, [applyWorkflowUpdate, createWorkflowMutation, setWorkflowId, setWorkflowName, onNavigate, navigate]);

  // Streaming chat hook
  const handleStreamingMessageComplete = useCallback((
    message: ChatMessage,
    workflowUpdate?: WorkflowUpdate,
    suggestions?: string[]
  ) => {
    addMessage(message);
    
    // Handle workflow updates
    if (workflowUpdate) {
      handleWorkflowUpdate(workflowUpdate);
    }
  }, [addMessage, handleWorkflowUpdate]);

  const {
    sendStreamingMessage,
    isStreaming,
    currentMessage,
    activeTools,
    error: streamingError,
    cancelStream
  } = useStreamingChat(handleStreamingMessageComplete);

  // Sync session IDs
  useEffect(() => {
    if (sessionId && sessionId !== chatSessionId) {
      setChatSessionId(sessionId);
    }
  }, [sessionId, chatSessionId, setChatSessionId]);

  // Generate contextual suggestions based on workflow state
  const getContextualSuggestions = useCallback(() => {
    return [
      "Create a new workflow",
      "Optimize the workflow",
      "Add error handling",
    ];
  }, []);

  // Clear old session on mount
  useEffect(() => {
    const oldSessionId = localStorage.getItem("chat_session_id");

    // Only clear old session IDs, not chat history
    if (oldSessionId && oldSessionId.startsWith("session_")) {
      localStorage.removeItem("chat_session_id");
    }
  }, []);

  // Add welcome message on first load and create session
  const [hasInitialized, setHasInitialized] = useState(false);

  useEffect(() => {
    // Only add welcome message once when component first mounts and has no messages
    if (!hasInitialized && messages.length === 0) {
      const initializeChat = async () => {
        console.log("Initializing chat - attempting to create new session");

        // Try to create a new session, but don't fail if it's not available
        const newSessionId = await createNewSession();
        if (newSessionId) {
          console.log("Chat session created successfully:", newSessionId);
        } else {
          console.log(
            "Session creation not available, continuing without session"
          );
        }

        // Unified greeting message
        const welcomeMessage =
          "Hi! I'm your AI workflow assistant. How can I help you today?";

        addMessage({
          id: `welcome-${Date.now()}`,
          role: "assistant",
          content: welcomeMessage,
          timestamp: new Date().toISOString(),
        });
        setHasInitialized(true);
      };

      const timer = setTimeout(initializeChat, 500);
      return () => clearTimeout(timer);
    }
  }, [
    hasInitialized,
    messages.length,
    addMessage,
    sessionId,
    createNewSession,
  ]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Listen for focus chatbot input event from header
  useEffect(() => {
    const handleFocusChatbotInput = () => {
      inputRef.current?.focus();
    };

    window.addEventListener("focus-chatbot-input", handleFocusChatbotInput);

    return () => {
      window.removeEventListener(
        "focus-chatbot-input",
        handleFocusChatbotInput
      );
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || isSending || isStreaming) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input,
      timestamp: new Date().toISOString(),
    };

    addMessage(userMessage);
    const messageText = input;
    setInput("");

    // Ensure we have a workflow ID before sending the message
    const currentWorkflowId = await createWorkflowIfNeeded();

    // Session ID is optional - continue even if not available
    if (sessionId) {
      console.log("Using existing chat session:", sessionId);
    } else {
      console.log("No session ID available, sending message without session");
    }

    // Prepare context with current workflow state
    const context = {
      workflow: toBackendFormat(),
      node_count: nodes.length,
      edge_count: edges.length,
      has_workflow: nodes.length > 0,
      chat_history: messages,
      workflow_content: toBackendFormat(),
    };

    // Use streaming mode if enabled
    if (streamingMode) {
      try {
        await sendStreamingMessage({
          message: messageText,
          workflow_id: currentWorkflowId,
          context,
          use_claude_code: false,
          stream: true,
        });
      } catch (error) {
        console.error("Failed to send streaming message:", error);
        toast.error("Streaming failed. Please try again.");
      }
    } else {
      // Fallback to non-streaming mode
      setIsLoading(true);
      try {
        const response = await sendMessage({
          message: messageText,
          context,
          sessionId: sessionId || undefined,
          workflowId: currentWorkflowId,
        });

        if (response) {
          // Add assistant response
          const assistantMessage: ChatMessage = {
            id: `assistant-${Date.now()}`,
            role: "assistant",
            content: get(response, "response", ""),
            timestamp: new Date().toISOString(),
            suggested_actions:
              get(response, "suggested_actions", undefined) || undefined,
          };

          addMessage(assistantMessage);

          // Handle workflow updates
          if (response.workflow_update) {
            await handleWorkflowUpdate(response.workflow_update);
          }

          // Handle navigation if requested (existing logic)
          if (response.navigation) {
            const { newWorkflowId } = response.navigation;
            if (newWorkflowId && newWorkflowId !== workflowId) {
              if (onNavigate) {
                onNavigate(ROUTES.WORKFLOW_DETAIL_BY_ID(newWorkflowId));
              } else {
                navigate(ROUTES.WORKFLOW_DETAIL_BY_ID(newWorkflowId));
              }
              console.log("Navigation triggered to /workflows/", newWorkflowId);
              toast.success(
                "New workflow created! You've been taken to the workflow page."
              );
            }
          }
        }
      } catch (error) {
        console.error("Failed to send message:", error);

        // Add error message
        const errorMessage: ChatMessage = {
          id: `error-${Date.now()}`,
          role: "assistant",
          content:
            "I'm sorry, I encountered an error while processing your request. Please try again.",
          timestamp: new Date().toISOString(),
        };

        addMessage(errorMessage);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
    inputRef.current?.focus();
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
        const container = document.querySelector(".right-column");
        if (container) {
          const containerRect = container.getBoundingClientRect();
          const newHeight =
            containerRect.height - (e.clientY - containerRect.top);
          const clampedHeight = Math.min(
            Math.max(newHeight, MIN_HEIGHT),
            MAX_HEIGHT
          );
          setChatbotHeight(clampedHeight);
          setPropertiesHeight(containerRect.height - clampedHeight);
        }
      }
    },
    [isResizing, setPropertiesHeight]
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

  const suggestions = getContextualSuggestions();

  return (
    <div className="chatbot" style={{ height: `${chatbotHeight}px` }}>
      <div className="chatbot-resize-handle" onMouseDown={startResizing} />
      <div className="chatbot-container">
        <div className="panel-header">
          <div className="panel-header-content">
            <div className="panel-title">
              <h3>AI Workflow Assistant</h3>
            </div>
            <div className="panel-actions">
              {/* Streaming mode toggle */}
              <button
                onClick={() => setStreamingMode(!streamingMode)}
                className={`streaming-toggle ${streamingMode ? 'active' : ''}`}
                title={streamingMode ? "Streaming mode enabled" : "Streaming mode disabled"}
                disabled={false}
              >
                {streamingMode ? <Zap size={16} /> : <ZapOff size={16} />}
              </button>
              <button
                onClick={async () => {
                  // Ask for confirmation before clearing
                  if (
                    !confirm(
                      "Are you sure you want to clear the chat and start a new session?"
                    )
                  ) {
                    return;
                  }

                  // Cancel any active stream
                  if (isStreaming) {
                    cancelStream();
                  }

                  // Clear chat history
                  clearMessages();

                  // Try to create new session, but don't fail if not available
                  const newSessionId = await createNewSession();
                  if (newSessionId) {
                    setChatSessionId(newSessionId);
                    toast.success("Chat cleared and new session created");
                  } else {
                    toast.success(
                      "Chat cleared (session creation not available)"
                    );
                  }

                  // Reset initialization state
                  setHasInitialized(false);
                }}
                className="clear-chat-button"
                title="Clear chat and start new session"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>

        <div className="chat-messages">
          {messages.map((message, index) => (
            <div key={message.id}>
              <div className={`message ${message.role}`}>
                <div className="message-content">
                  {message.role === "assistant" ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {message.content}
                    </ReactMarkdown>
                  ) : (
                    message.content
                  )}
                </div>
                {message.suggested_actions &&
                  message.suggested_actions.length > 0 && (
                    <div className="suggested-actions">
                      {message.suggested_actions.map((action, index) => (
                        <button
                          key={index}
                          onClick={() => handleSuggestionClick(action)}
                          className="suggestion-chip"
                        >
                          {action}
                        </button>
                      ))}
                    </div>
                  )}
                {/* Show suggestions inside welcome message bubble until first user input */}
                {index === 0 &&
                  message.role === "assistant" &&
                  messages.filter((m) => m.role === "user").length === 0 &&
                  suggestions.length > 0 && (
                    <div className="suggested-actions">
                      {suggestions.map((suggestion, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSuggestionClick(suggestion)}
                          className="suggestion-chip"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            </div>
          ))}
          {/* Show streaming message */}
          {isStreaming && currentMessage && (
            <div className="message assistant streaming">
              <div className="message-content">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {currentMessage}
                </ReactMarkdown>
                <span className="streaming-cursor">▊</span>
              </div>
              {activeTools.length > 0 && (
                <div className="active-tools">
                  {activeTools.map(tool => (
                    <div key={tool} className="tool-indicator">
                      <Loader2 className="animate-spin" size={12} />
                      <span>{tool}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {/* Show typing indicator for non-streaming mode */}
          {(isLoading || isSending) && !isStreaming && (
            <div className="message assistant">
              <div className="message-content">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSubmit} className="chat-input-form">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isStreaming 
                ? "Streaming response..." 
                : streamingMode
                  ? "Describe your workflow (streaming enabled)..."
                  : "Describe your workflow..."
            }
            className="chat-input text-xs"
            disabled={isLoading || isSending || isStreaming}
          />
          <button 
            type="submit" 
            className="btn-accent text-xs"
            disabled={isLoading || isSending || isStreaming}
          >
            {isStreaming ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
