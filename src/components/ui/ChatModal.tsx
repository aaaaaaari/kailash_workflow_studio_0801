import React, { useState, useCallback } from "react";
import { X, Send, RefreshCw, Zap, ZapOff, Loader2 } from "lucide-react";
import { chatApiService } from "@/services/chatApi";
import { useWorkflowStore } from "@/store/workflowStore";
import { useCreateWorkflow } from "@/hooks/useWorkflowApi";
import { authStore } from "@/store/authStore";
import { useStreamingChat } from "@/hooks/useStreamingChat";
import toast from "react-hot-toast";
import type { ChatMessage, WorkflowUpdate } from "@/types/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onWorkflowCreated: (workflowId: string) => Promise<void>;
}

interface LocalChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export const ChatModal: React.FC<ChatModalProps> = ({
  isOpen,
  onClose,
  onWorkflowCreated,
}) => {
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [chatHistory, setChatHistory] = useState<LocalChatMessage[]>([]);
  const [streamingMode, setStreamingMode] = useState(true); // Default to streaming

  const { applyWorkflowUpdate } = useWorkflowStore();
  const createWorkflowMutation = useCreateWorkflow();

  // Handle workflow creation from streaming responses
  const handleWorkflowCreation = useCallback(async (workflowUpdate: WorkflowUpdate) => {
    if (workflowUpdate.action === "created" && workflowUpdate.workflow_id) {
      const workflowConfig = workflowUpdate.config;

      try {
        // Create the workflow with the chat definition directly
        console.log("Creating workflow with chat definition...");
        const workflowWithDefinition = await createWorkflowMutation.mutateAsync({
          name: workflowConfig?.name || "Untitled Workflow",
          description: workflowConfig?.description || "A new workflow",
          definition: workflowConfig?.definition || {
            nodes: [],
            connections: [],
          },
        });

        console.log("Workflow created with definition:", workflowWithDefinition.id);

        // Apply the chat's workflow definition to ensure it's properly set in the store
        if (workflowConfig?.definition) {
          const update = {
            action: "created" as const,
            workflow_id: workflowWithDefinition.id,
            config: {
              name: workflowConfig.name,
              description: workflowConfig.description,
              definition: workflowConfig.definition,
            },
            modifications: undefined,
          };

          applyWorkflowUpdate(update);
        }

        // Save chat history
        const updatedHistory = [...chatHistory];
        const storageKey = `chat_history_${workflowWithDefinition.id}`;
        const messagesToSave: ChatMessage[] = updatedHistory.map((msg, index) => ({
          id: `chat-modal-${index}`,
          role: msg.role,
          content: msg.content,
          timestamp: msg.timestamp.toISOString(),
        }));

        localStorage.setItem(
          storageKey,
          JSON.stringify({
            messages: messagesToSave,
            sessionId: null,
            lastUpdated: new Date().toISOString(),
          })
        );

        // Navigate to the new workflow
        await onWorkflowCreated(workflowWithDefinition.id);
        toast.success("Workflow created from chat!");
        onClose();
      } catch (error) {
        console.error("Failed to create workflow:", error);
        toast.error("Failed to create workflow from chat");
      }
    }
  }, [applyWorkflowUpdate, createWorkflowMutation, chatHistory, onWorkflowCreated, onClose]);

  // Streaming chat hook
  const {
    sendStreamingMessage,
    isStreaming,
    currentMessage,
    activeTools,
    cancelStream
  } = useStreamingChat({
    onMessageComplete: (message, workflowUpdate) => {
      setChatHistory(prev => [...prev, message]);
      if (workflowUpdate) {
        handleWorkflowCreation(workflowUpdate);
      }
    },
    onError: (error) => {
      console.error("Streaming error:", error);
      toast.error("Streaming failed. Please try again.");
    }
  });

  // Save chat history to localStorage for the new workflow
  const saveChatHistoryToWorkflow = useCallback(
    (workflowId: string, history: LocalChatMessage[]) => {
      const storageKey = `chat_history_${workflowId}`;
      const messagesToSave: ChatMessage[] = history.map((msg, index) => ({
        id: `chat-modal-${index}`,
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp.toISOString(),
      }));

      localStorage.setItem(
        storageKey,
        JSON.stringify({
          messages: messagesToSave,
          sessionId: null,
          lastUpdated: new Date().toISOString(),
        })
      );
    },
    []
  );

  const handleSubmit = useCallback(async () => {
    if (!message.trim() || isSubmitting || isStreaming) return;

    const userMessage = message.trim();
    setMessage("");

    // Add user message to chat history
    const newUserMessage: LocalChatMessage = {
      role: "user",
      content: userMessage,
      timestamp: new Date(),
    };
    setChatHistory((prev) => [...prev, newUserMessage]);

    // Get current session ID from auth store
    const sessionId = authStore.getSessionId();
    console.log("Using session ID for chat:", sessionId);

    if (streamingMode) {
      // Use streaming mode
      try {
        await sendStreamingMessage({
          message: userMessage,
          workflow_id: undefined,
          context: undefined,
          use_claude_code: false,
          stream: true,
        });
      } catch (error) {
        console.error("Failed to send streaming message:", error);
        toast.error("Streaming failed. Please try again.");
      }
    } else {
      // Fallback to non-streaming mode
      setIsSubmitting(true);
      try {
        // Send chat message to create workflow (no workflow_id, but with session_id)
        const response = await chatApiService.sendChatMessage(
          userMessage,
          undefined, // no workflow_id
          undefined, // no context
          sessionId || undefined // session_id
        );

        // Add AI response to chat history
        const aiMessage: LocalChatMessage = {
          role: "assistant",
          content: response.response,
          timestamp: new Date(),
        };
        setChatHistory((prev) => [...prev, aiMessage]);

        // Check if workflow was created
        if (
          response.workflow_update?.action === "created" &&
          response.workflow_update.workflow_id
        ) {
          await handleWorkflowCreation(response.workflow_update);
        }
        // Note: If no workflow is created, that's normal - the chat might be asking for clarifications
      } catch (error) {
        console.error("Chat error:", error);
        toast.error("Failed to send chat message");

        // Add error message to chat history
        const errorMessage: LocalChatMessage = {
          role: "assistant",
          content:
            "Sorry, I encountered an error while processing your request. Please try again.",
          timestamp: new Date(),
        };
        setChatHistory((prev) => [...prev, errorMessage]);
      } finally {
        setIsSubmitting(false);
      }
    }
  }, [
    message,
    isSubmitting,
    isStreaming,
    streamingMode,
    sendStreamingMessage,
    handleWorkflowCreation,
    chatHistory,
  ]);

  const handleKeyPress = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit]
  );

  const resetChat = useCallback(() => {
    setChatHistory([]);
    setMessage("");
  }, []);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="template-modal">
        {/* Header */}
        <div className="modal-header">
          <h2 className="modal-title">Create Workflow from Chat</h2>
          <div className="flex items-center space-x-2">
            {/* Streaming mode toggle */}
            <button
              onClick={() => setStreamingMode(!streamingMode)}
              className={`streaming-toggle ${streamingMode ? 'active' : ''}`}
              title={streamingMode ? "Streaming mode enabled" : "Streaming mode disabled"}
              disabled={false}
            >
              {streamingMode ? <Zap size={16} /> : <ZapOff size={16} />}
            </button>
            {chatHistory.length > 0 && (
              <button
                onClick={resetChat}
                className="text-gray-400 hover:text-white transition-colors p-1"
                title="Clear chat"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button onClick={onClose} className="modal-close-btn">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="modal-content">
          <div className="flex-1 overflow-y-auto space-y-4 pt-4">
            {chatHistory.length === 0 ? (
              <div className="text-center text-gray-400 py-8">
                <p className="text-lg font-medium mb-2">Start a conversation</p>
                <p className="text-sm">
                  Describe the workflow you want to create and I'll help you
                  build it.
                </p>
              </div>
            ) : (
              chatHistory.map((msg, index) => (
                <div key={index} className={`message ${msg.role}`}>
                  {msg.role === "assistant" ? (
                    <div className="message-content">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <div className="message-content">{msg.content}</div>
                  )}
                </div>
              ))
            )}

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

            {isSubmitting && !isStreaming && (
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
          </div>

          {/* Input Area */}
          <div className="border-t border-gray-700 pt-4 mt-4">
            <div className="flex space-x-2 items-center">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={
                  isStreaming 
                    ? "Streaming response..." 
                    : streamingMode
                      ? "Describe the workflow you want to create (streaming enabled)..."
                      : "Describe the workflow you want to create..."
                }
                className="flex-1 bg-[#1a1a1a] border border-gray-600 rounded-lg p-4 text-white placeholder-gray-400 resize-none focus:outline-none focus:border-blue-500"
                rows={3}
                disabled={isSubmitting || isStreaming}
              />
              <button
                onClick={handleSubmit}
                disabled={!message.trim() || isSubmitting || isStreaming}
                className="btn-accent text-xs"
              >
                {isStreaming ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
