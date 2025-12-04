import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  ReactNode,
} from "react";
import { executeSql } from "../../api/commands";

type Table = { name: string };

interface WorkspaceContextValue {
  query: string;
  setQuery: (q: string) => void;
  columns: string[];
  results: any[];
  tables: Table[];
  runQuery: (sqlOverride?: string) => Promise<void>;
  selectTable: (tableName: string) => Promise<void>;
  editorHeightPercent: number;
  setEditorHeightPercent: (v: number) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  handleResizeMouseDown: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState("SELECT 1;");
  const [results, setResults] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [tables, setTables] = useState<Table[]>([]);

  // resizable state
  const [editorHeightPercent, setEditorHeightPercent] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  // fetch tables
  const fetchTables = async () => {
    const res = await executeSql(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';"
    );
    const formatted = res.rows.map((row: any) => ({ name: row.table_name }));
    setTables(formatted);
  };

  useEffect(() => {
    fetchTables().catch(console.error);
  }, []);

  const runQuery = async (sqlOverride?: string) => {
    const sql = sqlOverride || query;
    const res = await executeSql(sql);
    setColumns(res.columns);
    setResults(res.rows);

    const upper = sql.toUpperCase();
    if (upper.includes("CREATE") || upper.includes("DROP")) {
      await fetchTables();
    }
  };

    const selectTable = async (tableName: string) => {
    const sql = `SELECT * FROM ${tableName} LIMIT 100;`;
    setQuery(sql);
    
    // Run the main query
    const res = await executeSql(sql);
    
    // FIX: If no rows returned, fetch columns from schema so headers show up
    if (res.rows.length === 0) {
        try {
            const colRes = await executeSql(
                `SELECT column_name FROM information_schema.columns WHERE table_name = '${tableName}' ORDER BY ordinal_position;`
            );
            const schemaColumns = colRes.rows.map((r: any) => r.column_name);
            
            setColumns(schemaColumns);
            setResults([]);
        } catch (e) {
            console.error("Failed to fetch schema columns", e);
            setColumns([]);
            setResults([]);
        }
    } else {
        setColumns(res.columns);
        setResults(res.rows);
    }
  };


  // resize logic
  const handleResizeMouseDown = () => {
    isDragging.current = true;
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const newHeight = e.clientY - rect.top;
    const pct = (newHeight / rect.height) * 100;
    if (pct > 20 && pct < 80) setEditorHeightPercent(pct);
  }, []);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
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
    <WorkspaceContext.Provider
      value={{
        query,
        setQuery,
        columns,
        results,
        tables,
        runQuery,
        selectTable,
        editorHeightPercent,
        setEditorHeightPercent,
        containerRef,
        handleResizeMouseDown,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}
