import React from "react";

interface HeaderButtonProps {
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  children?: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  title?: string;
}

export const HeaderButton: React.FC<HeaderButtonProps> = ({
  icon: Icon,
  children,
  onClick,
  disabled = false,
  size = "md",
  className = "",
  title,
}) => {
  const baseClasses = "header-btn";
  const sizeClasses = {
    sm: "header-btn-sm",
    md: "header-btn-md",
    lg: "header-btn-lg",
  };

  const buttonClasses = [
    baseClasses,
    "header-btn-primary", // Always use primary variant
    sizeClasses[size],
    disabled ? "header-btn-disabled" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      className={buttonClasses}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {Icon && <Icon className="header-btn-icon" />}
      {children && <span className="header-btn-text">{children}</span>}
    </button>
  );
};
