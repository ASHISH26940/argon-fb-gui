import { createContext, useContext, useState, ReactNode } from "react";

export type AppView = "launcher" | "postgres" | "redis" | "mongo";

interface GlobalViewContextType {
  activeView: AppView;
  switchView: (view: AppView) => void;
  disconnect: () => void;
}

const GlobalViewContext = createContext<GlobalViewContextType | null>(null);

export function GlobalViewProvider({ children }: { children: ReactNode }) {
  const [activeView, setActiveView] = useState<AppView>("launcher");

  const switchView = (view: AppView) => setActiveView(view);
  const disconnect = () => setActiveView("launcher");

  return (
    <GlobalViewContext.Provider value={{ activeView, switchView, disconnect }}>
      {children}
    </GlobalViewContext.Provider>
  );
}

export function useGlobalView() {
  const ctx = useContext(GlobalViewContext);
  if (!ctx) throw new Error("useGlobalView must be used within GlobalViewProvider");
  return ctx;
}
