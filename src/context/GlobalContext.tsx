import { createContext, useContext, useState, ReactNode } from "react";

export type AppView = "launcher" | "postgres" | "redis" | "mysql" | "sqlite";

interface GlobalViewContextType {
  activeView: AppView;
  switchView: (view: AppView) => void;
  disconnect: () => void;
  connectionString: string;
  setConnectionString: (s: string) => void;
  driver: string;
  setDriver: (d: string) => void;
}

const GlobalViewContext = createContext<GlobalViewContextType | null>(null);

export function GlobalViewProvider({ children }: { children: ReactNode }) {
  const [activeView, setActiveView] = useState<AppView>("launcher");
  const [connectionString, setConnectionString] = useState("");
  const [driver, setDriver] = useState("");

  const switchView = (view: AppView) => setActiveView(view);
  const disconnect = () => setActiveView("launcher");

  return (
    <GlobalViewContext.Provider value={{ activeView, switchView, disconnect, connectionString, setConnectionString, driver, setDriver }}>
      {children}
    </GlobalViewContext.Provider>
  );
}

export function useGlobalView() {
  const ctx = useContext(GlobalViewContext);
  if (!ctx) throw new Error("useGlobalView must be used within GlobalViewProvider");
  return ctx;
}
