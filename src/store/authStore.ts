// Authentication store for managing user session
import type { AuthState, LoginResponse, UserContext } from "../types/api";

const AUTH_STORAGE_KEY = "kailash_auth";

class AuthStore {
  private state: AuthState = {
    isAuthenticated: false,
    session_id: null,
    user_context: null,
  };

  private listeners: Set<(state: AuthState) => void> = new Set();
  private _isInitialized = false;
  private initializationPromise: Promise<void> | null = null;

  constructor() {
    // Initialize auth state loading
    this.initializationPromise = this.initializeAuthState();
  }

  /**
   * Subscribe to auth state changes
   */
  subscribe(callback: (state: AuthState) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Get current auth state
   */
  getState(): AuthState {
    return { ...this.state };
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return this.state.isAuthenticated && !!this.state.session_id;
  }

  /**
   * Wait for authentication state to be initialized
   */
  async waitForInitialization(): Promise<void> {
    if (this.initializationPromise) {
      await this.initializationPromise;
    }
  }

  /**
   * Check if auth store has been initialized
   */
  isInitialized(): boolean {
    return this._isInitialized;
  }

  /**
   * Get session ID for API requests
   */
  getSessionId(): string | null {
    return this.isAuthenticated() ? this.state.session_id : null;
  }

  /**
   * Get user context
   */
  getUserContext(): UserContext | null {
    return this.isAuthenticated() ? this.state.user_context : null;
  }

  /**
   * Set authentication data after successful login
   */
  setAuth(loginResponse: LoginResponse): void {
    this.state = {
      isAuthenticated: true,
      session_id: loginResponse.session_id,
      user_context: loginResponse.user_context,
    };

    // Store auth data in localStorage
    this.storeAuthData(loginResponse);

    this.notifyListeners();
  }

  /**
   * Clear authentication data (logout)
   */
  clearAuth(): void {
    this.state = {
      isAuthenticated: false,
      session_id: null,
      user_context: null,
    };

    // Clear from localStorage
    this.clearAuthStorage();

    this.notifyListeners();
  }

  /**
   * Load auth state from localStorage
   */
  private loadFromStorage(): void {
    try {
      const authData = localStorage.getItem(AUTH_STORAGE_KEY);

      if (authData) {
        const parsedData = JSON.parse(authData);
        
        // Validate the stored data has required fields
        if (parsedData.session_id && parsedData.user_context) {
          this.state = {
            isAuthenticated: true,
            session_id: parsedData.session_id,
            user_context: parsedData.user_context,
          };

          // Notify listeners that auth state has been loaded
          this.notifyListeners();
        } else {
          this.clearAuthStorage();
        }
      }
    } catch (error) {
      console.error("Failed to load auth state from localStorage:", error);
      this.clearAuthStorage();
    }
  }

  /**
   * Initialize authentication state from storage
   */
  private async initializeAuthState(): Promise<void> {
    try {
      this.loadFromStorage();
      this._isInitialized = true;
    } catch (error) {
      console.error("Failed to initialize auth state:", error);
      this._isInitialized = true; // Set to true even on error to prevent infinite loading
    }
  }

  /**
   * Store auth data in localStorage
   */
  private storeAuthData(loginResponse: LoginResponse): void {
    try {
      const authData = {
        session_id: loginResponse.session_id,
        user_context: loginResponse.user_context,
      };
      
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authData));
      
    } catch (error) {
      console.error("Failed to store auth data:", error);
      throw new Error("Failed to store authentication data");
    }
  }

  /**
   * Clear auth storage
   */
  private clearAuthStorage(): void {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (error) {
      console.error("Failed to clear auth storage:", error);
    }
  }

  /**
   * Notify all listeners of state changes
   */
  private notifyListeners(): void {
    this.listeners.forEach(callback => callback(this.getState()));
  }
}

// Export singleton instance
export const authStore = new AuthStore(); 