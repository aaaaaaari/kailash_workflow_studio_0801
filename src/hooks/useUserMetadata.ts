import { useQuery } from "@tanstack/react-query";
import { authApiService } from "../services/authApi";
import { useAuth } from "./useAuth";

interface UseUserMetadataReturn {
  userMetadata: any | null;
  sessionInfo: any | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export const useUserMetadata = (): UseUserMetadataReturn => {
  const { isAuthenticated, user } = useAuth();

  // Query for user metadata
  const {
    data: userMetadata,
    isLoading: metadataLoading,
    error: metadataError,
    refetch: refetchMetadata,
  } = useQuery({
    queryKey: ["userMetadata"],
    queryFn: () => authApiService.getCurrentUser(),
    enabled: isAuthenticated && !!user?.user_id,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  // Query for session information
  const {
    data: sessionInfo,
    isLoading: sessionLoading,
    error: sessionError,
    refetch: refetchSession,
  } = useQuery({
    queryKey: ["sessionInfo"],
    queryFn: () => authApiService.getSession(),
    enabled: isAuthenticated && !!user?.user_id,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  const refetch = () => {
    refetchMetadata();
    refetchSession();
  };

  return {
    userMetadata,
    sessionInfo,
    isLoading: metadataLoading || sessionLoading,
    error: metadataError || sessionError,
    refetch,
  };
};
