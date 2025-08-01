// Centralized API client with automatic auth token handling
import { authStore } from "../store/authStore";
import get from "lodash/get";

export class ApiClient {
  private baseURL: string = "";

  constructor(baseURL: string = "") {
    this.baseURL = baseURL;
  }

  private getAuthHeaders(): Record<string, string> {
    const sessionId = authStore.getSessionId();

    if (sessionId) {
      return {
        "X-Session-ID": sessionId,
        Authorization: `Session ${sessionId}`,
      };
    }

    return {};
  }

  private addSessionIdToUrl(url: string): string {
    const sessionId = authStore.getSessionId();
    if (!sessionId) return url;

    let base = "";
    const isNode = typeof window === "undefined";
    if (isNode) {
      base = process.env.API_BASE_URL || "http://localhost:8000";
    } else {
      base = window.location.origin;
    }
    const urlObj = new URL(url, base);
    urlObj.searchParams.set("session_id", sessionId);

    // In Node.js, return the full URL; in browser, return path+query
    return isNode ? urlObj.toString() : urlObj.pathname + urlObj.search;
  }

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const baseUrl = `${this.baseURL}${endpoint}`;
    const urlWithSession = this.addSessionIdToUrl(baseUrl);

    const config: RequestInit = {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...this.getAuthHeaders(),
        ...options.headers,
      },
      // Always follow redirects to handle 307 redirects properly
      redirect: "follow",
    };

    const response = await fetch(urlWithSession, config);

    if (!response.ok) {
      if (response.status === 401) {
        authStore.clearAuth();
      }

      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;

      try {
        const errorData = await response.json();
        const detail = get(errorData, "detail");
        const message = get(errorData, "message");
        const nestedMessage = get(errorData, "error.message");

        if (detail || message || nestedMessage) {
          errorMessage = detail || message || nestedMessage;
        }
      } catch {
        // Could not parse error response
      }

      throw new Error(errorMessage);
    }

    // Handle 204 No Content responses (common for DELETE requests)
    if (response.status === 204) {
      return {} as T;
    }

    // Check if response has content before trying to parse JSON
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      return await response.json();
    }

    // For non-JSON responses or empty responses, return empty object
    return {} as T;
  }

  /**
   * Make an authenticated GET request
   */
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: "GET" });
  }

  /**
   * Make an authenticated POST request
   */
  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: "POST",
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * Make an authenticated PUT request
   */
  async put<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: "PUT",
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * Make an authenticated DELETE request
   */
  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: "DELETE" });
  }
}

// Export default instance
export const apiClient = new ApiClient();
