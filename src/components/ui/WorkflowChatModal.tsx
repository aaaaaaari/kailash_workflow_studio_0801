import React, { useState, useCallback } from "react";
import { X, Send, RefreshCw } from "lucide-react";
import { chatApiService } from "@/services/chatApi";
import { useWorkflowStore } from "@/store/workflowStore";
import { useCreateWorkflow } from "@/hooks/useWorkflowApi";
import { authStore } from "@/store/authStore";
import toast from "react-hot-toast";
import type { ChatMessage } from "@/types/api";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface WorkflowChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onWorkflowCreated: (workflowId: string) => Promise<void>;
}

interface LocalChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export const WorkflowChatModal: React.FC<WorkflowChatModalProps> = ({
  isOpen,
  onClose,
  onWorkflowCreated,
}) => {
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [chatHistory, setChatHistory] = useState<LocalChatMessage[]>([]);

  const { applyWorkflowUpdate, setSkipNextLoad } = useWorkflowStore();

  const createWorkflowMutation = useCreateWorkflow();

  // Save chat history to localStorage for the new workflow
  const saveChatHistoryToWorkflow = useCallback(
    (workflowId: string, history: LocalChatMessage[]) => {
      const storageKey = `chat_history_${workflowId}`;
      const messagesToSave: ChatMessage[] = history.map((msg, index) => ({
        id: `workflow-chat-modal-${index}`,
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
    if (!message.trim() || isSubmitting) return;

    const userMessage = message.trim();
    setMessage("");
    setIsSubmitting(true);

    // Add user message to chat history
    const newUserMessage: LocalChatMessage = {
      role: "user",
      content: userMessage,
      timestamp: new Date(),
    };
    setChatHistory((prev) => [...prev, newUserMessage]);

    try {
      // Get current session ID from auth store
      const sessionId = authStore.getSessionId();
      console.log("Using session ID for workflow chat:", sessionId);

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

      // Debug: Log the full chat response
      console.log("Workflow Chat API response:", response);
      console.log("Workflow update:", response.workflow_update);
      console.log("Workflow config:", response.workflow_update?.config);
      console.log(
        "Workflow definition:",
        response.workflow_update?.config?.definition
      );

      // Check if workflow was created
      if (
        response.workflow_update?.action === "created" &&
        response.workflow_update.workflow_id
      ) {
        const workflowConfig = response.workflow_update.config;

        try {
          // Step 1: Set skipNextLoad flag BEFORE creating the workflow
          // This prevents the Layout's useEffect from interfering
          setSkipNextLoad(true);

          // Step 2: Create the workflow with the chat definition directly
          console.log("Creating workflow with chat definition...");
          const workflowWithDefinition =
            await createWorkflowMutation.mutateAsync({
              name: workflowConfig?.name || "Untitled Workflow",
              description: workflowConfig?.description || "A new workflow",
              definition: workflowConfig?.definition || {
                nodes: [],
                connections: [],
              },
            });

          console.log(
            "Workflow created with definition:",
            workflowWithDefinition.id
          );

          // Step 3: Apply the chat's workflow definition to ensure it's properly set in the store
          console.log("Applying chat workflow definition to store...");
          if (workflowConfig?.definition) {
            // Use the "created" action to apply the full workflow definition
            const workflowUpdate = {
              action: "created" as const,
              workflow_id: workflowWithDefinition.id,
              config: {
                name: workflowConfig.name,
                description: workflowConfig.description,
                definition: workflowConfig.definition,
              },
              modifications: undefined,
            };

            console.log("Created workflow update object:", workflowUpdate);
            console.log(
              "Workflow update definition:",
              workflowUpdate.config.definition
            );
            console.log(
              "Workflow update nodes count:",
              workflowUpdate.config.definition.nodes?.length
            );
            console.log(
              "Workflow update connections count:",
              workflowUpdate.config.definition.connections?.length
            );

            applyWorkflowUpdate(workflowUpdate);
          }

          // Step 4: Save chat history to localStorage for the new workflow
          const updatedHistory = [...chatHistory, newUserMessage, aiMessage];
          saveChatHistoryToWorkflow(workflowWithDefinition.id, updatedHistory);

          // Step 5: Call the callback to let the layout handle navigation and workflow ID setting
          await onWorkflowCreated(workflowWithDefinition.id);

          toast.success("Workflow created from chat!");
          onClose();
        } catch (workflowError) {
          console.error("Failed to create or update workflow:", workflowError);
          toast.error("Failed to create workflow from chat");
          // Reset skipNextLoad flag on error
          setSkipNextLoad(false);
        }
      }
      // Note: If no workflow is created, that's normal - the chat might be asking for clarifications
    } catch (error) {
      console.error("Workflow chat error:", error);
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
  }, [
    message,
    isSubmitting,
    chatHistory,
    saveChatHistoryToWorkflow,
    applyWorkflowUpdate,
    createWorkflowMutation,
    setSkipNextLoad,
    onWorkflowCreated,
    onClose,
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

            {isSubmitting && (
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
                placeholder="Describe the workflow you want to create..."
                className="flex-1 bg-[#1a1a1a] border border-gray-600 rounded-lg p-4 text-white placeholder-gray-400 resize-none focus:outline-none focus:border-blue-500"
                rows={3}
                disabled={isSubmitting}
              />
              <button
                onClick={handleSubmit}
                disabled={!message.trim() || isSubmitting}
                className="btn-accent text-xs"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
