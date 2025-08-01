import { useState, useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useUserMetadata } from "../../hooks/useUserMetadata";
import toast from "react-hot-toast";
import { useParams, useNavigate } from "react-router-dom";
import { User, Shield } from "lucide-react";
import { ROUTES } from "@/configs/routeConfig";

const AccountPage = () => {
  const { user, logout, isLoading } = useAuth();
  const {
    userMetadata,
    isLoading: metadataLoading,
    refetch,
  } = useUserMetadata();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { userId } = useParams();
  const navigate = useNavigate();

  // Redirect to the correct userId if the URL doesn't match the logged-in user
  useEffect(() => {
    if (user && userId && user.user_id !== userId) {
      navigate(ROUTES.ACCOUNT_BY_ID(user.user_id), { replace: true });
    }
  }, [user, userId, navigate]);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await logout();
      toast.success("Logged out successfully");
    } catch (error) {
      toast.error("Failed to logout. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleEdit = () => {
    toast.success("Edit functionality coming soon");
  };

  const handleRefreshMetadata = () => {
    refetch();
    toast.success("User metadata refreshed");
  };

  if (isLoading || metadataLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading account information...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">⚠️</div>
          <p className="text-gray-600">Unable to load user information</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        {/* Column 1: Avatar, Name, and Actions */}
        <div className="lg:col-span-1">
          <div className="bg-bg-secondary rounded-lg p-6 h-fit">
            <div className="text-center mb-6">
              <div className="bg-blue-900 w-20 h-20 bg-accent rounded-full flex items-center justify-center text-white text-3xl font-bold mx-auto mb-4">
                {user.username.charAt(0).toUpperCase()}
              </div>
              <h1 className="text-2xl font-bold text-primary mb-5">
                {user.username}
              </h1>
              <div className="space-y-2">
                {user.roles.length > 0 ? (
                  user.roles.map((role, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800 mr-2 mb-2"
                    >
                      {role.charAt(0).toUpperCase() + role.slice(1)}
                    </span>
                  ))
                ) : (
                  <span className="text-secondary text-sm">
                    No roles assigned
                  </span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-center gap-3">
              <button
                onClick={handleEdit}
                className="header-btn header-btn-primary header-btn-md"
              >
                Edit
              </button>
              <button
                onClick={handleRefreshMetadata}
                className="header-btn header-btn-primary header-btn-md"
                disabled={metadataLoading}
              >
                {metadataLoading ? "Refreshing..." : "Refresh"}
              </button>
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="header-btn header-btn-primary header-btn-md"
              >
                {isLoggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          </div>
        </div>

        {/* Column 2: User Information */}
        <div className="lg:col-span-1">
          <div className="bg-bg-secondary border border-gray-500 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-primary mb-4 flex items-center">
              <User className="w-5 h-5 mr-2" />
              User Information
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-secondary mb-1">
                  Username
                </label>
                <div className="input-base bg-bg-tertiary">{user.username}</div>
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary mb-1">
                  User ID
                </label>
                <div className="input-base bg-bg-tertiary text-xs font-mono">
                  {user.user_id}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary mb-1">
                  Tenant ID
                </label>
                <div className="input-base bg-bg-tertiary text-xs font-mono">
                  {user.tenant_id || "N/A"}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary mb-1">
                  Account Type
                </label>
                <div className="bg-bg-tertiary mt-2">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                    {user.roles.includes("admin") ? "Administrator" : "User"}
                  </span>
                </div>
              </div>

              {/* Additional metadata from API */}
              {userMetadata && (
                <>
                  {userMetadata.email && (
                    <div>
                      <label className="block text-sm font-medium text-secondary mb-1">
                        Email
                      </label>
                      <div className="input-base bg-bg-tertiary">
                        {userMetadata.email}
                      </div>
                    </div>
                  )}
                  {userMetadata.first_name && (
                    <div>
                      <label className="block text-sm font-medium text-secondary mb-1">
                        First Name
                      </label>
                      <div className="input-base bg-bg-tertiary">
                        {userMetadata.first_name}
                      </div>
                    </div>
                  )}
                  {userMetadata.last_name && (
                    <div>
                      <label className="block text-sm font-medium text-secondary mb-1">
                        Last Name
                      </label>
                      <div className="input-base bg-bg-tertiary">
                        {userMetadata.last_name}
                      </div>
                    </div>
                  )}
                  {userMetadata.created_at && (
                    <div>
                      <label className="block text-sm font-medium text-secondary mb-1">
                        Member Since
                      </label>
                      <div className="input-base bg-bg-tertiary text-xs">
                        {new Date(userMetadata.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Column 3: Roles & Permissions */}
        <div className="lg:col-span-1">
          <div className="bg-bg-secondary border border-gray-500 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-primary mb-4 flex items-center">
              <Shield className="w-5 h-5 mr-2" />
              Permissions
            </h2>
            <div className="space-y-4">
              {user.permissions.length > 0 ? (
                <>
                  {/* Workflow Permissions */}
                  {user.permissions.some((p) => p.startsWith("workflow:")) && (
                    <div>
                      <h3 className="text-sm font-medium text-secondary mb-2">
                        Workflow
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {user.permissions
                          .filter((p) => p.startsWith("workflow:"))
                          .map((permission, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800"
                            >
                              {permission.split(":")[1]}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Execution Permissions */}
                  {user.permissions.some((p) => p.startsWith("execution:")) && (
                    <div>
                      <h3 className="text-sm font-medium text-secondary mb-2">
                        Execution
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {user.permissions
                          .filter((p) => p.startsWith("execution:"))
                          .map((permission, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800"
                            >
                              {permission.split(":")[1]}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Template Permissions */}
                  {user.permissions.some((p) => p.startsWith("template:")) && (
                    <div>
                      <h3 className="text-sm font-medium text-secondary mb-2">
                        Template
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {user.permissions
                          .filter((p) => p.startsWith("template:"))
                          .map((permission, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800"
                            >
                              {permission.split(":")[1]}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Node Permissions */}
                  {user.permissions.some((p) => p.startsWith("node:")) && (
                    <div>
                      <h3 className="text-sm font-medium text-secondary mb-2">
                        Node
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {user.permissions
                          .filter((p) => p.startsWith("node:"))
                          .map((permission, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800"
                            >
                              {permission.split(":")[1]}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Other Permissions */}
                  {user.permissions.some((p) => !p.includes(":")) && (
                    <div>
                      <h3 className="text-sm font-medium text-secondary mb-2">
                        Other
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {user.permissions
                          .filter((p) => !p.includes(":"))
                          .map((permission, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800"
                            >
                              {permission}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <span className="text-secondary text-sm">
                  No permissions assigned
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccountPage;
