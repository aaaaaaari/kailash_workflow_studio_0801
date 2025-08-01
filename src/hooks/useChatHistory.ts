/**
 * Hook for managing chat history and sessions
 */

import { useState, useCallback, useEffect } from "react";
import { chatApiService } from "../services/chatApi";
import type { ChatMessage } from "../types/api";

interface UseChatHistoryReturn {
  messages: ChatMessage[];
  sessionId: string | null;
  isLoading: boolean;
  error: Error | null;
  addMessage: (message: ChatMessage) => void;
  clearMessages: () => void;
  createNewSession: (userId?: string) => Promise<string | null>;
  exportHistory: () => string;
}

/**
 * Hook to manage chat history with local storage persistence
 */
export function useChatHistory(workflowId?: string): UseChatHistoryReturn {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Load messages from local storage on mount
  useEffect(() => {
    console.log("useChatHistory: Initializing, workflowId:", workflowId);
    const storageKey = workflowId
      ? `chat_history_${workflowId}`
      : "chat_history_default";
    const storedMessages = localStorage.getItem(storageKey);

    if (storedMessages) {
      try {
        const parsed = JSON.parse(storedMessages);
        setMessages(parsed.messages || []);
        // Don't load old session IDs - we want fresh sessions
        console.log(
          "Loaded messages but ignoring old sessionId:",
          parsed.sessionId
        );
      } catch (err) {
        console.error("Failed to parse stored messages:", err);
      }
    }

    // Don't load any old session IDs - force new session creation
    const storedSessionId = localStorage.getItem("chat_session_id");
    if (storedSessionId) {
      console.log("Ignoring stored session ID:", storedSessionId);
    }

    // Ensure sessionId starts as null
    setSessionId(null);
  }, [workflowId]);

  // Save messages to local storage whenever they change
  useEffect(() => {
    const storageKey = workflowId
      ? `chat_history_${workflowId}`
      : "chat_history_default";

    if (messages.length > 0) {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          messages,
          sessionId,
          lastUpdated: new Date().toISOString(),
        })
      );
    }
  }, [messages, sessionId, workflowId]);

  const addMessage = useCallback((message: ChatMessage) => {
    console.log("Adding message to chat history:", message);
    setMessages((prev) => {
      const newMessages = [
        ...prev,
        {
          ...message,
          timestamp: message.timestamp || new Date().toISOString(),
        },
      ];
      console.log("Total messages after adding:", newMessages.length);
      return newMessages;
    });
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    const storageKey = workflowId
      ? `chat_history_${workflowId}`
      : "chat_history_default";
    localStorage.removeItem(storageKey);
  }, [workflowId]);

  const createNewSession = useCallback(
    async (userId?: string): Promise<string | null> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await chatApiService.createChatSession(userId);

        if (response) {
          setSessionId(response.session_id);
          localStorage.setItem("chat_session_id", response.session_id);
          console.log(
            "Chat session created successfully:",
            response.session_id
          );
          return response.session_id;
        } else {
          // Session creation not available, continue without session
          console.log(
            "Session creation not available, continuing without session ID"
          );
          setSessionId(null);
          return null;
        }
      } catch (err) {
        setError(err as Error);
        console.error("Failed to create chat session:", err);
        // Don't throw error - just continue without session
        setSessionId(null);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const exportHistory = useCallback(() => {
    const exportData = {
      sessionId,
      workflowId,
      messages,
      exportedAt: new Date().toISOString(),
    };

    return JSON.stringify(exportData, null, 2);
  }, [messages, sessionId, workflowId]);

  return {
    messages,
    sessionId,
    isLoading,
    error,
    addMessage,
    clearMessages,
    createNewSession,
    exportHistory,
  };
}
