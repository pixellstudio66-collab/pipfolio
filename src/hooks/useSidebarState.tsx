import { createContext, useContext, useState, ReactNode } from "react";

interface SidebarStateContextType {
  isCollapsed: boolean;
  setIsCollapsed: (value: boolean) => void;
  toggle: () => void;
}

const SidebarStateContext = createContext<SidebarStateContextType>({
  isCollapsed: false,
  setIsCollapsed: () => {},
  toggle: () => {},
});

export const SidebarStateProvider = ({ children }: { children: ReactNode }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const toggle = () => setIsCollapsed((prev) => !prev);

  return (
    <SidebarStateContext.Provider value={{ isCollapsed, setIsCollapsed, toggle }}>
      {children}
    </SidebarStateContext.Provider>
  );
};

export const useSidebarState = () => useContext(SidebarStateContext);
