import { Play, LogOut, Save, ChevronDown, Trash2, RefreshCw } from "lucide-react";
import { useRedis } from "../RedisContext";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useMemo, useState, useRef, useCallback, useEffect } from "react";

type ResultRow = Record<string, any>;

export function CommandPane() {
  const {
    query,
    setQuery,
    prettify,
    setPrettify,
    runQuery,
    results,
    loading,
    error,
    connectionString,
    savedConnections,
    isSaved,
    handleSaveConnection,
    handleSelectSaved,
    handleRemoveSaved,
    disconnect,
    refreshKeys,
  } = useRedis();

  const [showSavedDropdown, setShowSavedDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowSavedDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // --- RESIZE LOGIC ---
  const [topPaneHeight, setTopPaneHeight] = useState(250);
  const isResizing = useRef(false);

  const minTopPaneHeight = useMemo(() => {
    const lineCount = Math.max(1, (query || "").split("\n").length);
    const rows = Math.min(Math.max(lineCount, 3), 20);
    // 24px line height (1.5rem) + fixed header/padding/borders (~100px)
    return rows * 24 + 100;
  }, [query]);

  const startResizing = useCallback(() => {
    isResizing.current = true;
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  }, []);

  const stopResizing = useCallback(() => {
    isResizing.current = false;
    document.body.style.cursor = "default";
    document.body.style.userSelect = "auto";
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isResizing.current) {
      setTopPaneHeight((prev) => {
        const newHeight = prev + e.movementY;
        if (newHeight < minTopPaneHeight) return minTopPaneHeight;
        if (newHeight > 800) return 800;
        return newHeight;
      });
    }
  }, [minTopPaneHeight]);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", stopResizing);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", stopResizing);
    };
  }, [handleMouseMove, stopResizing]);

  // --- TANSTACK TABLE LOGIC ---
  const data: ResultRow[] = useMemo(() => {
    if (!results) return [];
    
    // Case 1: Array of Objects (e.g. SQL rows or JSON objects)
    if (Array.isArray(results) && results.length > 0 && typeof results[0] === 'object' && results[0] !== null) {
      return results;
    }
    
    // Case 2: Single Object (e.g. HGETALL result) -> Convert to Key/Value pairs
    if (typeof results === 'object' && !Array.isArray(results) && results !== null) {
      return Object.entries(results).map(([key, value]) => ({
        Key: key,
        Value: value // Keep value raw here, let cell renderer handle stringify
      }));
    }
    
    // Case 3: Array of Primitives (e.g. List/Set) -> Map to single column "Value"
    if (Array.isArray(results)) {
      return results.map((val, idx) => ({ 
        Index: idx + 1, 
        Value: val 
      }));
    }
    
    // Fallback: Single primitive result
    return results ? [{ Result: results }] : [];
  }, [results]);

  const columns = useMemo(() => {
    if (data.length === 0) return [];
    const keys = Object.keys(data[0]);
    const helper = createColumnHelper<ResultRow>();
    
    return keys.map(key => 
      helper.accessor(key, {
        header: key,
        // SAFETY FIX: Ensure we never render an object directly
        cell: info => {
          const val = info.getValue();
          if (val === null || val === undefined) return String(val);
          if (typeof val === 'object') return JSON.stringify(val);
          return String(val); // Safely convert numbers/booleans to string
        }
      })
    );
  }, [data]);

  const table = useReactTable({ 
    data, 
    columns, 
    getCoreRowModel: getCoreRowModel() 
  });

  const hasResults = data.length > 0;
  const displayCount = hasResults ? data.length : 0;
  const displayLabel = hasResults && Object.keys(data[0]).includes('Key') ? 'fields' : 'items';

  return (
    <main className="flex-1 flex flex-col bg-[#FEFAE0] h-full min-h-0 font-sans text-[#283618]">
      
      {/* --- SECTION 1: COMMAND INPUT --- */}
      <div 
        className="flex-none flex flex-col border-b border-[#EBE5CE] bg-[#FEFAE0]"
        style={{ height: topPaneHeight }}
      >
        <div className="flex-none flex items-center justify-between p-4 border-b border-[#EBE5CE]">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold tracking-wider uppercase text-[#606C38]">
              Redis Command
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={disconnect}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-[#606C38] bg-white border border-[#EBE5CE] hover:bg-red-50 hover:text-red-600 rounded-md transition-all active:scale-95 uppercase tracking-wide"
              title="Disconnect"
            >
              <LogOut size={12} />
              Disconnect
            </button>

            <button
              onClick={refreshKeys}
              className="p-1.5 text-[#606C38] hover:bg-black/5 rounded-md transition-colors"
              title="Refresh keys"
            >
              <RefreshCw size={14} />
            </button>

            <button
              onClick={handleSaveConnection}
              disabled={isSaved}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wide rounded-md transition-all active:scale-95 ${
                isSaved
                  ? "text-[#606C38]/40 bg-[#EBE5CE]/50 cursor-default"
                  : "text-[#606C38] bg-white border border-[#EBE5CE] hover:bg-[#F9F5D7]"
              }`}
              title={isSaved ? "Already saved" : "Save connection"}
            >
              <Save size={12} />
              Save
            </button>

            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowSavedDropdown(!showSavedDropdown)}
                disabled={savedConnections.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#606C38] bg-white border border-[#EBE5CE] hover:bg-[#F9F5D7] rounded-md transition-all active:scale-95 uppercase tracking-wide disabled:opacity-40 disabled:cursor-default"
              >
                Saved
                <ChevronDown size={12} />
              </button>
              {showSavedDropdown && savedConnections.length > 0 && (
                <div className="absolute right-0 top-full mt-1 w-72 bg-white border border-[#EBE5CE] rounded-lg shadow-lg z-50 py-1 max-h-48 overflow-y-auto">
                  {savedConnections.map((conn) => {
                    const label = conn.length > 55 ? conn.slice(0, 52) + "..." : conn;
                    const isCurrent = conn === connectionString;
                    return (
                      <div
                        key={conn}
                        onClick={() => { handleSelectSaved(conn); setShowSavedDropdown(false); }}
                        className={`flex items-center justify-between px-3 py-2 text-xs cursor-pointer hover:bg-[#F9F5D7] transition-colors ${
                          isCurrent ? "bg-[#DDA15E]/10 font-semibold" : ""
                        }`}
                      >
                        <span className="truncate">{label}</span>
                        {isCurrent ? <span className="text-[#DDA15E] text-[10px] ml-1">(current)</span> : null}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleRemoveSaved(conn); }}
                          className="p-1 rounded text-[#606C38]/30 hover:text-red-500 hover:bg-red-50 ml-1 shrink-0"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              onClick={() => runQuery()}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#BC6C25] rounded-md hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Running..." : <><Play className="w-4 h-4 fill-white" /> Run Query</>}
            </button>
          </div>
        </div>

        <div className="flex-1 p-4 font-mono text-sm min-h-0">
          <div className="h-full w-full bg-[#F9F5D7] p-4 rounded-md border border-[#EBE5CE] flex items-center relative">
             {!query && (
                <div className="absolute pointer-events-none flex gap-2">
                  <span className="text-[#DDA15E]">HGETALL</span>
                  <span className="text-[#283618]">user:1001</span>
                </div>
              )}
              <textarea
                value={query || ""}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { 
                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !loading) { 
                        e.preventDefault(); 
                        runQuery(); 
                    } 
                }}
                className="flex-1 h-full w-full bg-transparent border-none outline-none text-[#283618] resize-none relative z-10 font-mono"
                spellCheck={false}
              />
          </div>
        </div>
      </div>

      {/* --- DRAG HANDLE --- */}
      <div
        onMouseDown={startResizing}
        className="flex-none h-2 bg-[#FEFAE0] hover:bg-[#EBE5CE] cursor-row-resize flex items-center justify-center transition-colors border-b border-[#EBE5CE]"
      >
         <div className="w-12 h-1 bg-[#EBE5CE] rounded-full" />
      </div>

      {/* --- SECTION 2: RESULTS --- */}
      <div className="flex-1 flex flex-col min-h-0 bg-[#FEFAE0]">
        <div className="flex-none flex items-center justify-between p-4 border-b border-[#EBE5CE]">
          <h2 className="text-sm font-semibold tracking-wider uppercase text-[#606C38]">
            Results {hasResults && `(${displayCount} ${displayLabel})`}
          </h2>
          <div className="flex items-center space-x-2">
             <span className="text-sm text-[#606C38]">Prettify JSON</span>
             <label className="flex items-center cursor-pointer relative htmlFor='prettify-toggle'">
                <input 
                  className="sr-only peer" id="prettify-toggle" type="checkbox" 
                  checked={prettify} onChange={(e) => setPrettify(e.target.checked)}
                />
                <div className="block w-10 h-6 rounded-full bg-[#EBE5CE] peer-checked:bg-[#DDA15E] transition-colors"></div>
                <div className="dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform peer-checked:translate-x-full"></div>
             </label>
          </div>
        </div>

        <div className="flex-1 p-4 overflow-auto">
          {error && <div className="text-red-600 p-4 border border-red-200 bg-red-50 rounded-md">Error: {error}</div>}
          {!hasResults && !error && <div className="text-center text-[#606C38]/60 py-10 text-sm">No results yet.</div>}
          
          {hasResults && !error && (
            prettify ? (
              <pre className="text-[#283618] font-mono text-sm bg-[#F9F5D7] p-4 rounded-md border border-[#EBE5CE]">
                {JSON.stringify(results, null, 2)}
              </pre>
            ) : (
              <table className="w-full text-sm text-left border-collapse">
                <thead className="border-b border-[#EBE5CE] sticky top-0 bg-[#FEFAE0] z-10">
                  {table.getHeaderGroups().map(headerGroup => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map(header => (
                        <th key={header.id} className="p-2 font-semibold text-[#606C38] text-left bg-[#FEFAE0]">
                          {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                        </th>
                      ))}
                    </tr>
                  ))}
                </thead>
                <tbody>
                  {table.getRowModel().rows.map(row => (
                    <tr key={row.id} className="border-b border-[#EBE5CE] last:border-none hover:bg-black/5 transition-colors">
                      {row.getVisibleCells().map(cell => (
                        <td key={cell.id} className="p-2 font-mono align-top text-[#283618]">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}
        </div>
      </div>
    </main>
  );
}
