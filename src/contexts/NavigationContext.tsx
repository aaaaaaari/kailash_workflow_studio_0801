import React, { createContext, useContext } from "react";

interface NavigationContextType {
  safeNavigate: (
    to: string,
    options?: { replace?: boolean; state?: any }
  ) => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(
  undefined
);

export const useNavigationContext = () => {
  const context = useContext(NavigationContext);
  if (context === undefined) {
    throw new Error(
      "useNavigationContext must be used within a NavigationProvider"
    );
  }
  return context;
};

interface NavigationProviderProps {
  children: React.ReactNode;
  safeNavigate: (
    to: string,
    options?: { replace?: boolean; state?: any }
  ) => void;
}

export const NavigationProvider: React.FC<NavigationProviderProps> = ({
  children,
  safeNavigate,
}) => {
  return (
    <NavigationContext.Provider value={{ safeNavigate }}>
      {children}
    </NavigationContext.Provider>
  );
};
