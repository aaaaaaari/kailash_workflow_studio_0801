// Kailash Chat API service
import { apiClient } from "../lib/apiClient";
import { streamingApiClient } from "./streamingApiClient";

// Define StreamingOptions type inline to avoid import issues
type StreamingOptions = {
  onMessage?: (event: any) => void;
  onError?: (error: Error) => void;
  onComplete?: () => void;
  onReconnect?: (attempt: number) => void;
  maxReconnectAttempts?: number;
  reconnectDelay?: number;
};
import type {
  ChatRequest,
  ChatResponse,
  ChatSessionResponse,
  ChatHistoryResponse,
  StreamingChatRequest,
  SSEMessage,
} from "../types/api";

class ChatApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ChatApiError";
    this.status = status;
    this.details = details;
  }
}

class ChatApiService {
  /**
   * Send a chat message to the AI assistant
   */
  async sendChatMessage(
    message: string,
    workflowId?: string,
    context?: Record<string, unknown>,
    sessionId?: string
  ): Promise<ChatResponse> {
    console.log("Sending chat message:", { message, workflowId, sessionId });

    const request: ChatRequest = {
      message,
      workflow_id: workflowId,
      context,
      language: "en",
      intent_hint: "",
    };

    const endpoint = "/api/chat";

    console.log("Chat API endpoint:", endpoint);

    try {
      return await apiClient.post<ChatResponse>(endpoint, request);
    } catch (error) {
      if (error instanceof Error) {
        const errorMessage = error.message;

        // Try to extract status from error message if it's an HTTP error
        const httpMatch = errorMessage.match(/HTTP (\d+):/);
        const status = httpMatch ? parseInt(httpMatch[1]) : 0;

        throw new ChatApiError(
          status,
          `Failed to send chat message: ${errorMessage}`,
          error
        );
      }

      throw new ChatApiError(
        0,
        `Failed to send chat message: Unknown error`,
        error
      );
    }
  }

  /**
   * Send a streaming chat message to the AI assistant
   * Returns an EventSource for real-time message streaming
   */
  async sendStreamingMessage(
    message: string,
    workflowId?: string,
    context?: Record<string, unknown>,
    options?: StreamingOptions
  ): Promise<EventSource> {
    console.log("Sending streaming chat message:", { message, workflowId });

    const request: ChatRequest = {
      message,
      workflow_id: workflowId,
      context,
      language: "en",
      intent_hint: "",
      streaming: true, // Add streaming flag
    };

    // First, send the message to initiate the chat
    const response = await apiClient.post<ChatResponse>("/api/chat", request);
    
    // Then connect to the streaming endpoint
    const streamEndpoint = `/api/chat/stream/${response.message_id || response.id}`;
    
    return streamingApiClient.createEventSource(streamEndpoint, options);
  }

  /**
   * Create a new chat session
   * Returns null if session creation is not supported by backend
   */
  async createChatSession(
    userId?: string
  ): Promise<ChatSessionResponse | null> {
    try {
      const queryParams = userId ? `?user_id=${userId}` : "";
      const endpoint = `/api/chat/sessions${queryParams}`;

      console.log("Creating chat session at endpoint:", endpoint);

      const response = await apiClient.post<ChatSessionResponse>(endpoint);

      console.log("Chat session created:", response);
      return response;
    } catch (error) {
      // If session creation fails (e.g., endpoint not available), return null
      console.warn(
        "Session creation not available, continuing without session:",
        error
      );
      return null;
    }
  }

  /**
   * Get chat history for a session
   */
  async getChatHistory(
    sessionId: string,
    includeAnalytics: boolean = true
  ): Promise<ChatHistoryResponse> {
    const queryParams = `?include_analytics=${includeAnalytics}`;

    return apiClient.get<ChatHistoryResponse>(
      `/api/chat/history/${sessionId}${queryParams}`
    );
  }

  /**
   * Submit feedback for a chat message
   */
  async submitFeedback(
    sessionId: string,
    messageId: string,
    rating: number,
    feedback?: string
  ): Promise<void> {
    const queryParams = new URLSearchParams({
      session_id: sessionId,
      message_id: messageId,
      rating: rating.toString(),
      ...(feedback && { feedback }),
    });

    await apiClient.post<void>(`/api/chat/feedback?${queryParams}`);
  }

  /**
   * Get contextual suggestions
   */
  async getSuggestions(
    sessionId?: string,
    workflowId?: string
  ): Promise<{ suggestions: string[] }> {
    const queryParams = new URLSearchParams();
    if (sessionId) queryParams.append("session_id", sessionId);
    if (workflowId) queryParams.append("workflow_id", workflowId);

    const query = queryParams.toString();
    return apiClient.get<{ suggestions: string[] }>(
      `/api/chat/suggestions${query ? `?${query}` : ""}`
    );
  }

}

// Export singleton instance
export const chatApiService = new ChatApiService();

// Export error class for error handling
export { ChatApiError };
