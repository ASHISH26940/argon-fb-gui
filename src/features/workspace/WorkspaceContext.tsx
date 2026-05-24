import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  ReactNode,
} from "react";
import { executeSql, loadSavedConnections, saveConnection as saveConn, removeConnection as removeConn } from "../../api/commands";

type Table = { name: string };

interface WorkspaceContextValue {
  query: string;
  setQuery: (q: string) => void;
  isRunning: boolean;
  columns: string[];
  results: any[];
  tables: Table[];
  runQuery: (sqlOverride?: string) => Promise<void>;
  selectTable: (tableName: string) => Promise<void>;
  deleteTable: (tableName: string) => Promise<void>;
  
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

  refreshTables: () => Promise<void>;
  isRefreshing: boolean;

  disconnect: () => void;

  connectionString: string;
  driver: string;
  savedConnections: string[];
  isSaved: boolean;
  handleSaveConnection: () => Promise<void>;
  handleSelectSaved: (conn: string) => Promise<void>;
  handleRemoveSaved: (conn: string) => Promise<void>;

  prepareCellUpdate: (rowIndex: number, column: string, newValue: string) => void;
  statusMessage: string | null;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  children,
  onDisconnect,
  onReconnect,
  connectionString,
  driver,
}: {
  children: ReactNode;
  onDisconnect: () => void;
  onReconnect: (conn: string) => Promise<void>;
  connectionString: string;
  driver: string;
}) {
  const [query, setQuery] = useState("SELECT 1;");
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [savedConnections, setSavedConnections] = useState<string[]>([]);

  const isSaved = connectionString ? savedConnections.includes(connectionString) : false;

  useEffect(() => {
    loadSavedConnections().then(setSavedConnections).catch(() => {});
  }, []);

  const handleSaveConnection = async () => {
    if (!connectionString) {
      setStatusMessage("No connection string to save");
      return;
    }
    if (isSaved) return;
    try {
      await saveConn(connectionString);
      setSavedConnections((prev) => [...prev, connectionString]);
      setStatusMessage("Connection saved");
    } catch (e) {
      setStatusMessage("Failed to save connection: " + String(e));
    }
  };

  const handleSelectSaved = async (conn: string) => {
    try {
      await onReconnect(conn);
      // If reconnecting to a different DB, refresh the table list
      await fetchTables();
    } catch (e) {
      setStatusMessage("Failed to connect: " + String(e));
    }
  };

  const handleRemoveSaved = async (conn: string) => {
    await removeConn(conn);
    setSavedConnections((prev) => prev.filter((c) => c !== conn));
  };

  // 1. Editor Vertical Resize State
  const [editorHeightPercent, setEditorHeightPercent] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingEditor = useRef(false);

  // 2. Sidebar Horizontal Resize State
  const [sidebarWidth, setSidebarWidth] = useState(288);
  const isDraggingSidebar = useRef(false);

  const prepareCellUpdate = (rowIndex: number, column: string, newValue: string) => {
  if (!selectedTable) {
    setStatusMessage("Select a table first before editing.");
    return;
  }

  if (column.toLowerCase() === "id") {
    setStatusMessage("Primary Key 'ID' cannot be edited.");
    return;
  }

  const row = results[rowIndex];
  if (!row) return;

  const idValue = row["id"] ?? row["ID"];
  if (!idValue) {
    setStatusMessage("Cannot generate UPDATE: this row has no 'id' column.");
    return;
  }

  const escaped = String(newValue).replace(/'/g, "''");
  const newSql = `UPDATE ${selectedTable} SET "${column}" = '${escaped}' WHERE id = '${idValue}';`;

  setQuery((prev) => {
    const cleanPrev = prev.trim();
    if (cleanPrev.startsWith("SELECT * FROM") && cleanPrev.includes("LIMIT 100")) {
        return newSql;
    }
    return cleanPrev ? `${cleanPrev}\n${newSql}` : newSql;
  });
};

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

  const refreshTables = async () => {
    setIsRefreshing(true);
    await fetchTables();
    setIsRefreshing(false);
  };

  useEffect(() => {
    fetchTables();
  }, []);

  useEffect(() => {
    const interval = setInterval(fetchTables, 240000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        await executeSql("SELECT 1;");
        setStatusMessage((prev) => prev === "Connection lost" ? null : prev);
      } catch {
        setStatusMessage("Connection lost");
      }
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const runQuery = async (sqlOverride?: string) => {
    const fullSql = (sqlOverride || query).trim();
    if (!fullSql) return;

    setIsRunning(true);
    setStatusMessage(null);

    const statements = fullSql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    if (statements.length === 0) return;

    try {
      let lastRes;
      
      for (const statement of statements) {
         const sqlToRun = statement + ";";
         lastRes = await executeSql(sqlToRun);
      }

      if (lastRes) {
          setColumns(lastRes.columns);
          setResults(lastRes.rows);

          if (lastRes.rows.length === 0) {
            const upperLast = statements[statements.length - 1].toUpperCase();
            if (upperLast.startsWith("CREATE")) {
              setStatusMessage("Table created successfully");
            } else if (upperLast.startsWith("DROP")) {
              setStatusMessage("Table dropped successfully");
            } else if (upperLast.startsWith("INSERT")) {
              setStatusMessage("Inserted successfully");
            } else if (upperLast.startsWith("UPDATE") || upperLast.startsWith("DELETE")) {
              setStatusMessage("Query executed successfully");
            } else if (lastRes.columns.length === 0) {
              setStatusMessage("Query executed successfully");
            }
          } else {
            setStatusMessage(null);
          }
      }

      const upper = fullSql.toUpperCase();
      if (upper.includes("CREATE") || upper.includes("DROP")) {
        await fetchTables();
      }

    } catch (err) {
      setStatusMessage("Query Failed: " + String(err));
    } finally {
      setIsRunning(false);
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
      throw err;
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

        const lineCount = Math.max(1, (query || "").split("\n").length);
        const rows = Math.min(Math.max(lineCount, 3), 20);
        const editorMinPx = rows * 24 + 84;
        const minPct = Math.min(100, (editorMinPx / rect.height) * 100);

        if (pct > minPct && pct < 80) setEditorHeightPercent(pct);
      }

      if (isDraggingSidebar.current) {
        const newWidth = e.clientX;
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
        isRunning,
        columns,
        results,
        tables,
        runQuery,
        selectTable,
        deleteTable,
        refreshTables,
        isRefreshing,
        disconnect: onDisconnect,
        connectionString,
        driver,
        savedConnections,
        isSaved,
        handleSaveConnection,
        handleSelectSaved,
        handleRemoveSaved,
        editorHeightPercent,
        setEditorHeightPercent,
        prepareCellUpdate,
        containerRef,
        handleResizeMouseDown,
        sidebarWidth,
        handleSidebarResizeMouseDown,
        selectedTable,
        statusMessage,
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
