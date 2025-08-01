// React hook for authentication
import { useState, useEffect } from "react";
import { authStore } from "../store/authStore";
import { authApiService, AuthApiError } from "../services/authApi";
import type { AuthState, UserContext } from "../types/api";

interface UseAuthReturn {
  // State
  isAuthenticated: boolean;
  user: UserContext | null;
  isLoading: boolean;
  error: string | null;
  isInitialized: boolean;

  // Actions
  login: (username: string, password: string) => Promise<void>;
  register: (
    username: string,
    email: string,
    password: string,
    confirmPassword: string,
    firstName: string,
    lastName: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuth = (): UseAuthReturn => {
  const [authState, setAuthState] = useState<AuthState>(authStore.getState());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(authStore.isInitialized());

  useEffect(() => {
    // Subscribe to auth state changes
    const unsubscribe = authStore.subscribe(setAuthState);
    
    // Wait for initialization if not already initialized
    if (!authStore.isInitialized()) {
      authStore.waitForInitialization().then(() => {
        setIsInitialized(true);
        setAuthState(authStore.getState());
      });
    }
    
    return unsubscribe;
  }, []);

  const login = async (username: string, password: string): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await authApiService.login(username, password);
      authStore.setAuth(response);
      
      // Wait a moment for state to propagate through React
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (err) {
      console.error("Login failed:", err);
      
      if (err instanceof AuthApiError) {
        setError(err.message);
      } else {
        setError("Login failed. Please try again.");
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    username: string,
    email: string,
    password: string,
    confirmPassword: string,
    firstName: string,
    lastName: string
  ): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);

      const loginResponse = await authApiService.register(
        username,
        email,
        password,
        confirmPassword,
        firstName,
        lastName
      );
      authStore.setAuth(loginResponse);
    } catch (err) {
      console.error("Registration failed:", err);
      
      if (err instanceof AuthApiError) {
        setError(err.message);
      } else {
        setError("Registration failed. Please try again.");
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);

      const sessionId = authState.session_id;
      if (sessionId) {
        await authApiService.logout(sessionId);
      }
    } catch (err) {
      console.error("Logout error:", err);
      // Don't set error for logout, just log it
    } finally {
      // Always clear local auth state regardless of API call result
      authStore.clearAuth();
      setIsLoading(false);
    }
  };

  const clearError = (): void => {
    setError(null);
  };

  return {
    isAuthenticated: authState.isAuthenticated,
    user: authState.user_context,
    isLoading,
    error,
    isInitialized,
    login,
    register,
    logout,
    clearError,
  };
}; 