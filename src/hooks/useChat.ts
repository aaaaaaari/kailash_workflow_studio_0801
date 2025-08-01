/**
 * React hooks for AI chat operations
 */

import { useState, useCallback } from "react";
import { chatApiService } from "../services/chatApi";
import type { ChatResponse } from "../types/api";
import toast from "react-hot-toast";

interface ChatMessageParams {
  message: string;
  workflowId?: string;
  context?: Record<string, unknown>;
  sessionId?: string;
}

interface UseSendChatMessageReturn {
  sendMessage: (params: ChatMessageParams) => Promise<ChatResponse | null>;
  isLoading: boolean;
  error: Error | null;
}

/**
 * Hook to send chat messages with loading and error states
 */
export function useSendChatMessage(): UseSendChatMessageReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const sendMessage = useCallback(
    async ({
      message,
      workflowId,
      context,
      sessionId,
    }: ChatMessageParams): Promise<ChatResponse | null> => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await chatApiService.sendChatMessage(
          message,
          workflowId,
          context,
          sessionId
        );

        return response;
      } catch (err) {
        const error = err as Error;
        setError(error);

        // Show error toast
        toast.error(error.message || "Failed to send message");

        // Log error for debugging
        console.error("Chat API error:", error);

        return null;
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  return {
    sendMessage,
    isLoading,
    error,
  };
}

/**
 * Hook to get contextual suggestions
 */
export function useChatSuggestions(sessionId?: string, workflowId?: string) {
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchSuggestions = useCallback(async () => {
    if (!sessionId && !workflowId) return;

    setIsLoading(true);
    try {
      const response = await chatApiService.getSuggestions(
        sessionId,
        workflowId
      );
      setSuggestions(response.suggestions || []);
    } catch (error) {
      console.error("Failed to fetch suggestions:", error);
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId, workflowId]);

  return {
    suggestions,
    isLoading,
    fetchSuggestions,
  };
}
