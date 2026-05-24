import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  ReactNode,
} from "react";
import { executeSql, connectDb, loadSavedConnections, saveConnection, removeConnection } from "../../api/commands"; 
import { useGlobalView } from "../../context/GlobalContext";

const executeRedisCommand = executeSql; 

interface RedisContextValue {
  command: string;
  setCommand: (cmd: string) => void;
  query: string; 
  setQuery: (q: string) => void;
  
  history: string[];
  
  output: any;
  results: any; 
  
  keys: string[];
  selectedKey: string | null;
  selectKey: (key: string) => void;
  runCommand: (cmdOverride?: string) => Promise<void>;
  runQuery: (cmdOverride?: string) => Promise<void>;
  
  refreshKeys: () => Promise<void>;
  clearOutput: () => void;
  
  // --- UI State ---
  prettify: boolean;
  setPrettify: (val: boolean) => void;
  loading: boolean;
  error: string;

  // --- Saved Connections ---
  connectionString: string;
  savedConnections: string[];
  isSaved: boolean;
  handleSaveConnection: () => Promise<void>;
  handleSelectSaved: (conn: string) => Promise<void>;
  handleRemoveSaved: (conn: string) => Promise<void>;
  disconnect: () => void;

  // --- Resize State ---
  sidebarWidth: number;
  handleSidebarResizeMouseDown: () => void;
  commandPaneHeightPercent: number;
  handleCommandPaneResizeMouseDown: () => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const RedisContext = createContext<RedisContextValue | null>(null);

export function RedisProvider({ children }: { children: ReactNode }) {
  const { connectionString, setConnectionString, setDriver, disconnect: goToLauncher } = useGlobalView();
  const [command, setCommand] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [output, setOutput] = useState<any>(null);
  const [keys, setKeys] = useState<string[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  
  // UI States
  const [prettify, setPrettify] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Saved Connections
  const [savedConnections, setSavedConnections] = useState<string[]>([]);

  const isSaved = savedConnections.includes(connectionString);

  // Resize States
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [commandPaneHeightPercent, setCommandPaneHeightPercent] = useState(50);
  const isDraggingSidebar = useRef(false);
  const isDraggingCommandPane = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const refreshKeys = async () => {
    try {
      const res = await executeRedisCommand("KEYS *");
      
      if (res && Array.isArray(res.rows)) {
         setKeys(res.rows.map((r:any) => {
             if (Array.isArray(r)) return r[0];
             if (typeof r === 'object' && r !== null) return Object.values(r)[0];
             return r;
         }).sort());
      } else if (Array.isArray(res)) {
         setKeys(res.sort());
      } else {
         console.warn("KEYS * returned non-array structure:", res);
         setKeys([]); 
      }
    } catch (err) {
      console.error("Failed to fetch keys:", err);
    }
  };

  // Load saved connections on mount
  useEffect(() => {
    loadSavedConnections().then(setSavedConnections).catch(() => {});
  }, []);

  // Auto-refresh keys every 4 minutes
  useEffect(() => {
    const interval = setInterval(() => { refreshKeys(); }, 240000);
    return () => clearInterval(interval);
  }, []);

  // Health check via PING every 1 minute
  useEffect(() => {
    const check = async () => {
      try {
        await executeRedisCommand("PING");
      } catch {
        // silently track disconnection
      }
    };
    check();
    const interval = setInterval(check, 60000);
    return () => clearInterval(interval);
  }, []);

  // Initial key load
  useEffect(() => {
    if (connectionString) refreshKeys();
  }, [connectionString]);

  const runCommand = async (cmdOverride?: string) => {
    const cmdToRun = (cmdOverride || command).trim();
    if (!cmdToRun) return;

    setLoading(true);
    setError("");
    
    setHistory((prev) => {
      if (prev[prev.length - 1] !== cmdToRun) return [...prev, cmdToRun];
      return prev;
    });

    try {
      const res = await executeRedisCommand(cmdToRun);
      
      const safeOutput = res || { columns: [], rows: [] };
      setOutput(safeOutput); 

      const upper = cmdToRun.toUpperCase();
      if (upper.startsWith("SET") || upper.startsWith("DEL") || upper.startsWith("FLUSH")) {
        await refreshKeys();
      }
    } catch (err) {
      setError(String(err));
      setOutput(null);
    } finally {
      setLoading(false);
    }
  };

  const selectKey = async (key: string) => {
    setSelectedKey(key);
    setCommand(`GET ${key}`);
  };

  const clearOutput = () => {
    setOutput(null);
    setCommand("");
    setError("");
  };

  // Saved connections handlers
  const handleSaveConnection = async () => {
    try {
      await saveConnection(connectionString);
      setSavedConnections((prev) => prev.includes(connectionString) ? prev : [...prev, connectionString]);
    } catch (e) {
      console.error("Failed to save connection:", e);
    }
  };

  const handleSelectSaved = async (conn: string) => {
    try {
      const scheme = conn.split("://")[0] || "";
      const drv = scheme === "redis" ? "redis" : "mongo";
      await connectDb(conn, drv);
      setConnectionString(conn);
      setDriver(drv);
      await refreshKeys();
    } catch (e) {
      alert("Failed to reconnect: " + String(e));
    }
  };

  const handleRemoveSaved = async (conn: string) => {
    await removeConnection(conn);
    setSavedConnections((prev) => prev.filter((c) => c !== conn));
  };

  const disconnect = () => {
    goToLauncher();
  };

  // Resize Handlers
  const handleSidebarResizeMouseDown = () => {
    isDraggingSidebar.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const handleCommandPaneResizeMouseDown = () => {
    isDraggingCommandPane.current = true;
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDraggingSidebar.current) {
      const newWidth = e.clientX; 
      if (newWidth >= 150 && newWidth <= 600) setSidebarWidth(newWidth);
    }
    if (isDraggingCommandPane.current && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const newHeight = e.clientY - rect.top;
      const pct = (newHeight / rect.height) * 100;
      if (pct > 10 && pct < 90) setCommandPaneHeightPercent(pct);
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    isDraggingSidebar.current = false;
    isDraggingCommandPane.current = false;
    document.body.style.cursor = "default";
    document.body.style.userSelect = "auto";
  }, []);

  useEffect(() => {
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  return (
    <RedisContext.Provider
      value={{
        command, setCommand, 
        query: command, setQuery: setCommand, 
        
        history, 
        output, 
        results: output?.rows || [], 
        
        keys, selectedKey, selectKey, 
        runCommand, 
        runQuery: runCommand, 
        
        refreshKeys, clearOutput,
        prettify, setPrettify,
        loading, error,

        connectionString, savedConnections, isSaved,
        handleSaveConnection, handleSelectSaved, handleRemoveSaved,
        disconnect,

        sidebarWidth, handleSidebarResizeMouseDown,
        commandPaneHeightPercent, handleCommandPaneResizeMouseDown,
        containerRef
      }}
    >
      {children}
    </RedisContext.Provider>
  );
}

export function useRedis() {
  const context = useContext(RedisContext);
  if (!context) throw new Error("useRedis must be used within a RedisProvider");
  return context;
}
