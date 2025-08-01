import React, { Suspense, lazy } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useAuth } from "./hooks/useAuth";
import { ROUTES } from "@/configs/routeConfig";

// Lazy load components to reduce initial bundle size
const HomePage = lazy(() => import("./views/Index"));
const AccountPage = lazy(() => import("./views/account/Index"));
const WorkflowPage = lazy(() => import("./views/workflow/Index"));
const GatewayManagement = lazy(() => import("./views/gateway/Index").then(m => ({ default: m.GatewayManagement })));
const GatewayDetail = lazy(() => import("./views/gateway/Detail").then(m => ({ default: m.GatewayDetail })));
const Layout = lazy(() => import("./components/layout/Index"));
const FullWidthLayout = lazy(
  () => import("./components/layout/FullWidthLayout")
);
const Login = lazy(() => import("./views/account/Login"));
const Register = lazy(() => import("./views/account/Register"));

// Loading component for Suspense fallback
const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p className="text-gray-600">Loading...</p>
    </div>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
      retry: 2,
      retryDelay: 1000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 1,
      retryDelay: 1000,
    },
  },
});

function AuthenticatedRoutes() {
  const { isAuthenticated, isInitialized } = useAuth();

  // Show loading while auth state is being initialized
  if (!isInitialized) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Routes>
        <Route path={ROUTES.WORKFLOW_DETAIL} element={<Layout />}>
          <Route index element={<WorkflowPage />} />
        </Route>
        <Route element={<FullWidthLayout />}>
          <Route path={ROUTES.HOME} element={<HomePage />} />
          <Route path={ROUTES.ACCOUNT} element={<AccountPage />} />
          <Route path={ROUTES.GATEWAYS} element={<GatewayManagement />} />
          <Route path={ROUTES.GATEWAY_DETAIL} element={<GatewayDetail />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

function LoginRoute() {
  const { isAuthenticated, isInitialized } = useAuth();
  const [shouldRedirect, setShouldRedirect] = React.useState(false);

  React.useEffect(() => {
    // Add a small delay before redirecting to ensure auth state is propagated
    if (isAuthenticated && isInitialized) {
      const timer = setTimeout(() => {
        setShouldRedirect(true);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, isInitialized]);

  // Show loading while auth state is being initialized
  if (!isInitialized) {
    return <LoadingSpinner />;
  }

  if (shouldRedirect) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Login />
    </Suspense>
  );
}

function RegisterRoute() {
  const { isAuthenticated, isInitialized } = useAuth();
  const [shouldRedirect, setShouldRedirect] = React.useState(false);

  React.useEffect(() => {
    // Add a small delay before redirecting to ensure auth state is propagated
    if (isAuthenticated && isInitialized) {
      const timer = setTimeout(() => {
        setShouldRedirect(true);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, isInitialized]);

  // Show loading while auth state is being initialized
  if (!isInitialized) {
    return <LoadingSpinner />;
  }

  if (shouldRedirect) {
    return <Navigate to={ROUTES.HOME} replace />;
  }

  return (
    <Suspense fallback={<LoadingSpinner />}>
      <Register />
    </Suspense>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path={ROUTES.LOGIN} element={<LoginRoute />} />
          <Route path={ROUTES.REGISTER} element={<RegisterRoute />} />
          <Route path="/*" element={<AuthenticatedRoutes />} />
        </Routes>
        <Toaster
          position="bottom-left"
          toastOptions={{
            style: {
              background: "#333",
              color: "#fff",
            },
            success: {
              duration: 3000,
              iconTheme: {
                primary: "#0084ff",
                secondary: "#fff",
              },
            },
            error: {
              duration: 4000,
              iconTheme: {
                primary: "#e74c3c",
                secondary: "#fff",
              },
            },
          }}
        />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
