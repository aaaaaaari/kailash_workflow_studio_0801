// Kailash Auth API service
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
} from "../types/api";
import { get } from "lodash";

// Use the same base URL pattern as other services
const BASE_URL = "";

class AuthApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
    this.details = details;
  }
}

class AuthApiService {
  private async fetchWithErrorHandling<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
        redirect: "follow", // Important for POST endpoints
        ...options,
      });

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        let details: unknown = null;

        try {
          const errorData = await response.json();
          const detail = get(errorData, "detail");
          const message = get(errorData, "message");
          const nestedMessage = get(errorData, "error.message");

          if (detail || message || nestedMessage) {
            errorMessage = detail || message || nestedMessage;
            details = errorData;
          }
        } catch {
          // Could not parse error response, use default message
        }

        // Backend workaround: Handle 500 as validation error for registration
        if (response.status === 500 && endpoint.includes("/auth/register")) {
          errorMessage =
            "Registration validation failed. Please check username (min 3 chars) and password (min 6 chars) requirements.";
        }

        throw new AuthApiError(response.status, errorMessage, details);
      }

      return await response.json();
    } catch (error) {
      if (error instanceof AuthApiError) {
        throw error;
      }

      // Network or other errors
      throw new AuthApiError(
        0,
        `Network error: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Login user with username and password
   */
  async login(username: string, password: string): Promise<LoginResponse> {
    const request: LoginRequest = {
      username,
      password,
    };

    const endpoint = "/api/auth/login";

    const response = await this.fetchWithErrorHandling<LoginResponse>(
      endpoint,
      {
        method: "POST",
        body: JSON.stringify(request),
      }
    );

    return response;
  }

  /**
   * Register new user
   */
  async register(
    username: string,
    email: string,
    password: string,
    confirmPassword: string,
    firstName: string,
    lastName: string
  ): Promise<LoginResponse> {
    const request: RegisterRequest = {
      username,
      email,
      password,
      confirm_password: confirmPassword,
      first_name: firstName,
      last_name: lastName,
    };

    const endpoint = "/api/auth/register";

    const response = await this.fetchWithErrorHandling<RegisterResponse>(
      endpoint,
      {
        method: "POST",
        body: JSON.stringify(request),
      }
    );

    // Transform the register response to match LoginResponse format for auth store
    const loginResponse: LoginResponse = {
      session_id: response.session_id,
      access_token: response.access_token,
      refresh_token: response.refresh_token,
      token_type: null,
      expires_in: null,
      user_context: {
        user_id: response.user_id,
        username: response.username,
        tenant_id: "", // Default or derive from user_id if needed
        roles: ["user"], // Default role for new users
        permissions: [], // Default permissions for new users
      },
    };

    return loginResponse;
  }

  /**
   * Logout user (clear session on server if endpoint exists)
   */
  async logout(sessionId: string): Promise<void> {
    try {
      await this.fetchWithErrorHandling<void>("/api/auth/logout", {
        method: "POST",
        body: JSON.stringify({ session_id: sessionId }),
      });
    } catch (error) {
      // If logout endpoint doesn't exist or fails, we'll still clear local storage
      console.warn("Logout endpoint not available or failed:", error);
    }
  }

  /**
   * Get current user metadata
   */
  async getCurrentUser(): Promise<any> {
    const endpoint = "/api/auth/me";
    return await this.fetchWithErrorHandling<any>(endpoint, {
      method: "GET",
    });
  }

  /**
   * Get current session information
   */
  async getSession(): Promise<any> {
    const endpoint = "/api/auth/session";
    return await this.fetchWithErrorHandling<any>(endpoint, {
      method: "GET",
    });
  }
}

// Export singleton instance
export const authApiService = new AuthApiService();

// Export error class for error handling
export { AuthApiError };
