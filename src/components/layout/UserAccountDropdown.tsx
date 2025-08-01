import { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { User, LogOut, FileText } from "lucide-react";
import { get } from "lodash";
import { useAuth } from "@/hooks/useAuth";
import toast from "react-hot-toast";
import { ROUTES } from "@/configs/routeConfig";

interface UserAccountDropdownProps {
  onNavigate?: (to: string) => void;
}

const UserAccountDropdown: React.FC<UserAccountDropdownProps> = ({
  onNavigate,
}) => {
  const navigate = useNavigate();
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const { logout, user } = useAuth();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleMyWorkflowsClick = useCallback(() => {
    if (onNavigate) {
      onNavigate(ROUTES.HOME);
    } else {
      navigate(ROUTES.HOME);
    }
    setShowUserDropdown(false);
  }, [navigate, onNavigate]);

  const handleAccountClick = useCallback(() => {
    if (user?.user_id) {
      if (onNavigate) {
        onNavigate(ROUTES.ACCOUNT_BY_ID(user.user_id));
      } else {
        navigate(ROUTES.ACCOUNT_BY_ID(user.user_id));
      }
    }
    setShowUserDropdown(false);
  }, [navigate, onNavigate, user]);

  const handleLogout = useCallback(async () => {
    try {
      await logout();
      if (onNavigate) {
        onNavigate(ROUTES.HOME);
      } else {
        navigate(ROUTES.HOME);
      }
      toast.success("Logged out successfully!");
    } catch (error) {
      toast.error("Failed to logout");
      console.error("Logout error:", error);
    }
    setShowUserDropdown(false);
  }, [logout, navigate, onNavigate]);

  const handleButtonClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setShowUserDropdown(!showUserDropdown);
    },
    [showUserDropdown]
  );

  const handleDropdownClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleClickOutside = useCallback((e: Event) => {
    if (
      dropdownRef.current &&
      !dropdownRef.current.contains(e.target as Node) &&
      buttonRef.current &&
      !buttonRef.current.contains(e.target as Node)
    ) {
      setShowUserDropdown(false);
    }
  }, []);

  useEffect(() => {
    if (showUserDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [showUserDropdown, handleClickOutside]);

  return (
    <div
      className="relative"
      ref={dropdownRef}
      style={{
        zIndex: 1001,
        position: "relative",
      }}
    >
      <button
        ref={buttonRef}
        className="btn-accent"
        onClick={handleButtonClick}
        title={get(user, "username", "User Account")}
        style={{
          position: "relative",
          zIndex: 1001,
        }}
      >
        <User className="w-4 h-4" />
      </button>

      {showUserDropdown && (
        <div
          style={{
            position: "absolute",
            top: "100%",
            right: 0,
            left: "auto",
            zIndex: 1002,
            marginTop: "4px",
            minWidth: "200px",
            backgroundColor: "#1a1a1a",
            border: "1px solid rgba(156, 39, 176, 0.3)",
            borderRadius: "8px",
            boxShadow:
              "0 4px 12px rgba(0, 0, 0, 0.3), 0 2px 4px rgba(156, 39, 176, 0.1)",
            backdropFilter: "blur(8px)",
            padding: "4px",
            transform: "translateX(0)",
            pointerEvents: "auto",
          }}
          onClick={handleDropdownClick}
        >
          <button
            onClick={handleMyWorkflowsClick}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 12px",
              color: "#e0e0e0",
              background: "transparent",
              border: "none",
              width: "100%",
              textAlign: "left",
              fontSize: "13px",
              cursor: "pointer",
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              borderRadius: "4px",
              margin: 0,
              pointerEvents: "auto",
              position: "relative",
              zIndex: 1003,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(156, 39, 176, 0.1)";
              e.currentTarget.style.color = "#bb86fc";
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.color = "#e0e0e0";
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            <FileText className="w-4 h-4" />
            My Workflows
          </button>
          <button
            onClick={handleAccountClick}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 12px",
              color: "#e0e0e0",
              background: "transparent",
              border: "none",
              width: "100%",
              textAlign: "left",
              fontSize: "13px",
              cursor: "pointer",
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              borderRadius: "4px",
              margin: 0,
              pointerEvents: "auto",
              position: "relative",
              zIndex: 1003,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(156, 39, 176, 0.1)";
              e.currentTarget.style.color = "#bb86fc";
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.color = "#e0e0e0";
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            <User className="w-4 h-4" />
            My Account
          </button>
          <button
            onClick={handleLogout}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 12px",
              color: "#e0e0e0",
              background: "transparent",
              border: "none",
              width: "100%",
              textAlign: "left",
              fontSize: "13px",
              cursor: "pointer",
              transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
              borderRadius: "4px",
              margin: 0,
              pointerEvents: "auto",
              position: "relative",
              zIndex: 1003,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(156, 39, 176, 0.1)";
              e.currentTarget.style.color = "#bb86fc";
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.color = "#e0e0e0";
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      )}
    </div>
  );
};

export default UserAccountDropdown;
