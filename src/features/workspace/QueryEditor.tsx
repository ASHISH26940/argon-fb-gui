import { LogOut, Play, RefreshCw, Save } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { useState, useRef, useMemo } from "react";
import { useClickOutside } from "../../hooks/useClickOutside";
import { SavedConnectionsDropdown } from "../../ui/SavedConnectionsDropdown";

export function QueryEditor() {
  const { query, setQuery, runQuery, refreshTables, isRefreshing, disconnect, connectionString, isSaved, savedConnections, handleSaveConnection, handleSelectSaved, handleRemoveSaved } = useWorkspace();
  const [showRunConfirm, setShowRunConfirm] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useClickOutside(dropdownRef, () => {});

  const lineCount = useMemo(() => {
    if (!query || !query.trim()) return 1;
    return Math.max(1, query.split("\n").length);
  }, [query]);

  const textareaMinHeight = useMemo(() => {
    const rows = Math.min(Math.max(lineCount, 3), 20);
    return `${rows * 1.5 + 2}rem`;
  }, [lineCount]);

  const handleRunClick = () => {
    setShowRunConfirm(true);
  };

  const confirmRun = async () => {
    setShowRunConfirm(false);
    await runQuery();
  };

  return (
    <div className="h-full flex flex-col border-b border-olive/10 bg-white relative">
      <div className="flex items-center justify-between px-5 py-3 border-b border-olive/10 bg-white">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-olive/40"></span>
          <h3 className="font-bold text-xs text-olive uppercase tracking-wider">
            SQL Editor
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={disconnect}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-olive/70 bg-white border border-olive/20 hover:bg-red-50 hover:text-red-600 rounded-lg transition-all active:scale-95 uppercase tracking-wide"
            title="Disconnect"
          >
            <LogOut size={12} />
            Disconnect
          </button>

          <div className="w-px h-5 bg-olive/10" />

          {/* Save Button */}
          <button
            onClick={handleSaveConnection}
            disabled={!connectionString || isSaved}
            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold uppercase tracking-wide rounded-lg transition-all active:scale-95 ${
              isSaved
                ? "text-olive/30 bg-white border border-olive/10 cursor-not-allowed"
                : "text-olive/70 bg-white border border-olive/20 hover:bg-olive/5 hover:text-olive"
            }`}
            title={isSaved ? "Already saved" : "Save this connection"}
          >
            <Save size={12} />
            Save
          </button>

          {/* Saved Connections Dropdown */}
          <div ref={dropdownRef}>
            <SavedConnectionsDropdown
              savedConnections={savedConnections}
              currentConnection={connectionString}
              onSelect={(conn) => { handleSelectSaved(conn); }}
              onRemove={handleRemoveSaved}
            />
          </div>

          {/* Refresh Button */}
          <button
            onClick={refreshTables}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-olive/70 bg-white border border-olive/20 hover:bg-olive/5 hover:text-olive rounded-lg transition-all active:scale-95 uppercase tracking-wide"
          >
            <RefreshCw size={12} className={isRefreshing ? "animate-spin" : ""} />
            Refresh
          </button>

          {/* Run Button */}
          <button
            onClick={handleRunClick}
            className="flex items-center gap-2 px-4 py-1.5 text-xs font-bold text-white bg-copper hover:bg-[#A0581D] rounded-lg shadow-sm shadow-copper/20 transition-all active:scale-95 uppercase tracking-wide"
          >
            <Play size={12} fill="currentColor" />
            Run Query
          </button>
        </div>
      </div>

      <div className="flex-1 relative bg-white overflow-y-auto">
        <textarea
          className="w-full p-5 font-mono text-sm resize-none bg-transparent border-none outline-none focus:ring-0 text-dark-green placeholder:text-olive/30 leading-relaxed"
          style={{ minHeight: textareaMinHeight }}
          placeholder="SELECT * FROM table_name;"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
              e.preventDefault();
              runQuery();
            }
          }}
          spellCheck={false}
        />
      </div>

      {/* Run Confirmation Modal */}
      {showRunConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-[1px]">
          <div className="w-[400px] bg-white rounded-xl shadow-2xl border border-olive/10 p-5 transform scale-100 animate-in fade-in zoom-in duration-200">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3 text-copper">
                <div className="p-2 bg-orange-50 rounded-full">
                  <Play size={20} className="ml-0.5" fill="currentColor" />
                </div>
                <h3 className="font-bold text-lg text-zinc-800">
                  Execute Query?
                </h3>
              </div>

              <div className="max-h-32 overflow-y-auto bg-zinc-50 p-3 rounded border border-zinc-100">
                <code className="text-xs font-mono text-zinc-600 whitespace-pre-wrap break-all">
                  {query}
                </code>
              </div>

              <p className="text-sm text-zinc-500">
                This will execute the SQL command against the active database.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                {/* Confirm on left (Copper), Cancel on Right (White) as per pattern request */}
                 <button
                  onClick={confirmRun}
                  className="px-4 py-2 text-sm font-bold text-white bg-copper hover:bg-[#A0581D] shadow-sm shadow-copper/20 rounded-lg transition-all active:scale-95"
                >
                  Confirm Run
                </button>
                <button
                  onClick={() => setShowRunConfirm(false)}
                  className="px-4 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
