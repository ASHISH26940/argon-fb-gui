// src/features/workspace/redis_workspace/RedisContext.tsx

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  ReactNode,
} from "react";
// Using generic executeSql as placeholder based on your setup
import { executeSql } from "../../api/commands"; 

// If you don't have a specific redis command, we assume you route it via executeSql
// or you need to import the correct function.
// For now, we alias it to match your usage intent:
const executeRedisCommand = executeSql; 

interface RedisContextValue {
  command: string;
  setCommand: (cmd: string) => void;
  // Alias 'query' to 'command' for compatibility if needed
  query: string; 
  setQuery: (q: string) => void;
  
  history: string[];
  
  // Alias 'results' to 'output' for compatibility
  output: any;
  results: any; 
  
  keys: string[];
  selectedKey: string | null;
  selectKey: (key: string) => void;
  runCommand: (cmdOverride?: string) => Promise<void>;
  // Alias runQuery
  runQuery: (cmdOverride?: string) => Promise<void>;
  
  refreshKeys: () => Promise<void>;
  clearOutput: () => void;
  
  // --- UI State ---
  prettify: boolean;
  setPrettify: (val: boolean) => void;
  loading: boolean;
  error: string;

  // --- Resize State ---
  sidebarWidth: number;
  handleSidebarResizeMouseDown: () => void;
  commandPaneHeightPercent: number;
  handleCommandPaneResizeMouseDown: () => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const RedisContext = createContext<RedisContextValue | null>(null);

export function RedisProvider({ children }: { children: ReactNode }) {
  const [command, setCommand] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [output, setOutput] = useState<any>(null);
  const [keys, setKeys] = useState<string[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  
  // UI States
  const [prettify, setPrettify] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Resize States
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [commandPaneHeightPercent, setCommandPaneHeightPercent] = useState(50);
  const isDraggingSidebar = useRef(false);
  const isDraggingCommandPane = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const refreshKeys = async () => {
    try {
      const res = await executeRedisCommand("KEYS *");
      
      // FIX 1: Strict Array Check
      if (res && Array.isArray(res.rows)) {
         setKeys(res.rows.map((r:any) => {
             // Handle different row formats safely
             if (Array.isArray(r)) return r[0]; // ["keyname"]
             if (typeof r === 'object' && r !== null) return Object.values(r)[0]; // {Result: "keyname"}
             return r; // "keyname"
         }).sort());
      } else if (Array.isArray(res)) {
         setKeys(res.sort());
      } else {
         // Graceful fallback prevents crash
         console.warn("KEYS * returned non-array structure:", res);
         setKeys([]); 
      }
    } catch (err) {
      console.error("Failed to fetch keys:", err);
      // Optional: setError(String(err)); 
    }
  };

  useEffect(() => {
    refreshKeys();
  }, []);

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
      
      // FIX 2: Ensure output is strictly what UI expects (an object with rows)
      // If res is null/undefined, default to empty object to prevent UI crash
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
    // Auto-populate command
    setCommand(`GET ${key}`);
    // Optionally auto-run: await runCommand(`GET ${key}`);
  };

  const clearOutput = () => {
    setOutput(null);
    setCommand("");
    setError("");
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
      const newWidth = e.clientX - 64; 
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
        // FIX 3: Alias results safely. If output is null, provide valid empty array
        results: output?.rows || [], 
        
        keys, selectedKey, selectKey, 
        runCommand, 
        runQuery: runCommand, 
        
        refreshKeys, clearOutput,
        prettify, setPrettify,
        loading, error,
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
