// Streaming API Client for Server-Sent Events (SSE)
import { authStore } from "@/store/authStore";

export interface StreamingEvent {
  type: 'chat_chunk' | 'chat_complete' | 'tool_start' | 'tool_result' | 'workflow_update' | 'error' | 'done';
  data: any;
}

export interface StreamingOptions {
  onMessage?: (event: StreamingEvent) => void;
  onError?: (error: Error) => void;
  onComplete?: () => void;
  onReconnect?: (attempt: number) => void;
  maxReconnectAttempts?: number;
  reconnectDelay?: number;
}

export class StreamingApiClient {
  private baseURL: string;
  private reconnectAttempts: Map<string, number> = new Map();
  private activeConnections: Map<string, EventSource> = new Map();

  constructor(baseURL: string = "") {
    this.baseURL = baseURL;
  }

  private addSessionIdToUrl(url: string): string {
    const sessionId = authStore.getSessionId();
    if (!sessionId) return url;

    const fullUrl = `${this.baseURL}${url}`;
    const urlObj = new URL(fullUrl, window.location.origin);
    urlObj.searchParams.set("session_id", sessionId);
    return urlObj.toString();
  }

  private calculateReconnectDelay(attempt: number, baseDelay: number = 1000): number {
    // Exponential backoff with jitter: 1s, 2s, 4s, 8s, 16s (max)
    const exponentialDelay = Math.min(baseDelay * Math.pow(2, attempt), 16000);
    const jitter = Math.random() * 1000; // 0-1s jitter
    return exponentialDelay + jitter;
  }

  createEventSource(
    endpoint: string,
    options: StreamingOptions = {}
  ): EventSource {
    const {
      onMessage,
      onError,
      onComplete,
      onReconnect,
      maxReconnectAttempts = 5,
      reconnectDelay = 1000,
    } = options;

    // Close existing connection if any
    this.close(endpoint);

    const url = this.addSessionIdToUrl(endpoint);
    const eventSource = new EventSource(url);
    this.activeConnections.set(endpoint, eventSource);
    this.reconnectAttempts.set(endpoint, 0);

    // Handle incoming messages
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("SSE message received:", data);

        // Reset reconnect attempts on successful message
        this.reconnectAttempts.set(endpoint, 0);

        if (onMessage) {
          onMessage(data);
        }

        // Handle completion
        if (data.type === 'done' || data.type === 'chat_complete') {
          if (onComplete) {
            onComplete();
          }
          this.close(endpoint);
        }
      } catch (error) {
        console.error("Error parsing SSE message:", error, event.data);
      }
    };

    // Handle specific event types
    eventSource.addEventListener('chat_chunk', (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (onMessage) {
          onMessage({ type: 'chat_chunk', data });
        }
      } catch (error) {
        console.error("Error parsing chat_chunk event:", error);
      }
    });

    eventSource.addEventListener('tool_start', (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (onMessage) {
          onMessage({ type: 'tool_start', data });
        }
      } catch (error) {
        console.error("Error parsing tool_start event:", error);
      }
    });

    eventSource.addEventListener('tool_result', (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (onMessage) {
          onMessage({ type: 'tool_result', data });
        }
      } catch (error) {
        console.error("Error parsing tool_result event:", error);
      }
    });

    eventSource.addEventListener('workflow_update', (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (onMessage) {
          onMessage({ type: 'workflow_update', data });
        }
      } catch (error) {
        console.error("Error parsing workflow_update event:", error);
      }
    });

    // Handle errors and reconnection
    eventSource.onerror = (error) => {
      console.error("SSE connection error:", error);
      
      const attempts = this.reconnectAttempts.get(endpoint) || 0;
      
      if (eventSource.readyState === EventSource.CLOSED) {
        if (attempts < maxReconnectAttempts) {
          const nextAttempt = attempts + 1;
          this.reconnectAttempts.set(endpoint, nextAttempt);
          
          const delay = this.calculateReconnectDelay(attempts, reconnectDelay);
          console.log(`Reconnecting SSE in ${delay}ms (attempt ${nextAttempt}/${maxReconnectAttempts})`);
          
          if (onReconnect) {
            onReconnect(nextAttempt);
          }
          
          setTimeout(() => {
            this.createEventSource(endpoint, options);
          }, delay);
        } else {
          console.error("Max reconnection attempts reached");
          if (onError) {
            onError(new Error("Failed to establish SSE connection after maximum attempts"));
          }
          this.close(endpoint);
        }
      }
    };

    return eventSource;
  }

  close(endpoint: string) {
    const connection = this.activeConnections.get(endpoint);
    if (connection) {
      connection.close();
      this.activeConnections.delete(endpoint);
      this.reconnectAttempts.delete(endpoint);
    }
  }

  closeAll() {
    this.activeConnections.forEach((connection, endpoint) => {
      connection.close();
    });
    this.activeConnections.clear();
    this.reconnectAttempts.clear();
  }

  isConnected(endpoint: string): boolean {
    const connection = this.activeConnections.get(endpoint);
    return connection ? connection.readyState === EventSource.OPEN : false;
  }
}

// Export singleton instance
export const streamingApiClient = new StreamingApiClient();