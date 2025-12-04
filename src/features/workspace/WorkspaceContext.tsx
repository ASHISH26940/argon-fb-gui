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
  deleteTable: (tableName: string) => Promise<void>; // Added
  
  // Vertical Resize (Editor/Results)
  editorHeightPercent: number;
  setEditorHeightPercent: (v: number) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  handleResizeMouseDown: () => void;

  // Horizontal Resize (Sidebar)
  sidebarWidth: number;
  handleSidebarResizeMouseDown: () => void;

  // Selected Table
  selectedTable: string | null;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState("SELECT 1;");
  const [results, setResults] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);

  // 1. Editor Vertical Resize State
  const [editorHeightPercent, setEditorHeightPercent] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingEditor = useRef(false);

  // 2. Sidebar Horizontal Resize State
  const [sidebarWidth, setSidebarWidth] = useState(288);
  const isDraggingSidebar = useRef(false);

  const fetchTables = async () => {
    try {
      const res = await executeSql(
        "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';"
      );
      const formatted = res.rows.map((row: any) => ({ name: row.table_name }));
      setTables(formatted);
    } catch (err) {
      console.error("Failed to fetch tables:", err);
    }
  };

  useEffect(() => {
    fetchTables();
  }, []);

  const extractTableFromQuery = (sql: string): string | null => {
    const match = sql.match(/FROM\s+([a-zA-Z0-9_]+)/i);
    return match ? match[1] : null;
  };

  const runQuery = async (sqlOverride?: string) => {
    const sql = sqlOverride || query;
    console.log("Running query. Current Selection:", selectedTable);

    try {
      const res = await executeSql(sql);
      setColumns(res.columns);
      setResults(res.rows);

      const inferredTable = extractTableFromQuery(sql);
    
      if (inferredTable) {
        // If the query is about a specific table, select it
        if (tables.some(t => t.name === inferredTable)) {
            setSelectedTable(inferredTable);
        } else {
            // If it's about a table we don't know (or complex query), deselect
            setSelectedTable(null);
        }
        } else {
        // If we can't even find a "FROM table", it's probably a complex query or command
        // So we should probably deselect to avoid confusion
        setSelectedTable(null);
        }

      if (res.rows.length === 0) {
        console.log("Query executed. Rows affected:", res.rows_affected);
      }

      const upper = sql.toUpperCase();
      if (upper.includes("CREATE") || upper.includes("DROP")) {
        await fetchTables();
      }
    } catch (err) {
      console.error("Query Error:", err);
      alert("Query Failed: " + String(err));
    }
  };

  const selectTable = async (tableName: string) => {
    setSelectedTable(tableName);
    const sql = `SELECT * FROM ${tableName} LIMIT 100;`;
    setQuery(sql);

    try {
      const res = await executeSql(sql);
      if (res.rows.length === 0) {
        const colRes = await executeSql(
          `SELECT column_name FROM information_schema.columns WHERE table_name = '${tableName}' ORDER BY ordinal_position;`
        );
        const schemaColumns = colRes.rows.map((r: any) => r.column_name);
        setColumns(schemaColumns);
        setResults([]);
      } else {
        setColumns(res.columns);
        setResults(res.rows);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // New Delete Function
  const deleteTable = async (tableName: string) => {
    try {
      await executeSql(`DROP TABLE IF EXISTS ${tableName};`);
      await fetchTables();
      
      if (selectedTable === tableName) {
        setSelectedTable(null);
        setResults([]);
        setColumns([]);
        setQuery("");
      }
    } catch (err) {
      console.error("Failed to delete table:", err);
      throw err; // Re-throw so UI can handle or alert
    }
  };

  const handleResizeMouseDown = () => {
    isDraggingEditor.current = true;
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  };

  const handleSidebarResizeMouseDown = () => {
    isDraggingSidebar.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const minSidebarWidth = Math.max(
    200,
    ...tables.map((t) => t.name.length * 9 + 60)
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (isDraggingEditor.current && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const newHeight = e.clientY - rect.top;
        const pct = (newHeight / rect.height) * 100;
        if (pct > 20 && pct < 80) setEditorHeightPercent(pct);
      }

      if (isDraggingSidebar.current) {
        const newWidth = e.clientX - 64;
        if (newWidth >= minSidebarWidth && newWidth <= 800) {
          setSidebarWidth(newWidth);
        }
      }
    },
    [minSidebarWidth]
  );

  const handleMouseUp = useCallback(() => {
    isDraggingEditor.current = false;
    isDraggingSidebar.current = false;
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
        deleteTable, // Exported here
        editorHeightPercent,
        setEditorHeightPercent,
        containerRef,
        handleResizeMouseDown,
        sidebarWidth,
        handleSidebarResizeMouseDown,
        selectedTable,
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
