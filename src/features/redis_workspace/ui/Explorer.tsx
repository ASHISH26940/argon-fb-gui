import { Search, Database, RefreshCw, Key } from "lucide-react";
import { useRedis } from "../RedisContext";
import { useState } from "react";

export function Explorer() {
  const { 
    keys, 
    selectedKey, 
    selectKey, 
    refreshKeys, 
    sidebarWidth,
    handleSidebarResizeMouseDown
  } = useRedis();
  const [filterText, setFilterText] = useState("");

  const filtered = filterText
    ? keys.filter((k) => k.toLowerCase().includes(filterText.toLowerCase()))
    : keys;

  return (
    <aside
      className="relative flex flex-col border-r border-[#EBE5CE] bg-[#F9F5D7]"
      style={{ width: `${sidebarWidth}px` }}
    >
      <div className="p-4 border-b border-[#EBE5CE] flex items-center justify-between">
        <div className="flex items-center gap-2 text-[#283618] font-semibold">
          <Database className="w-4 h-4" />
          <span>KEYS</span>
          <span className="bg-[#DDA15E]/20 text-[#BC6C25] text-xs px-1.5 py-0.5 rounded-full">
            {filtered.length}/{keys.length}
          </span>
        </div>
        <button onClick={refreshKeys} className="p-1 hover:bg-black/5 rounded text-[#606C38]">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="p-2 border-b border-[#EBE5CE]">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[#606C38]" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter keys..."
            className="w-full pl-8 pr-2 py-1 bg-white border border-[#EBE5CE] rounded text-sm focus:outline-none focus:ring-1 focus:ring-[#DDA15E] text-[#283618]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {filtered.length === 0 && filterText ? (
          <div className="px-2 py-8 text-xs text-[#606C38]/60 text-center">No keys match "{filterText}"</div>
        ) : null}
        {filtered.map((key) => (
          <button
            key={key}
            onClick={() => selectKey(key)}
            className={`w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded text-left transition-colors truncate ${
              selectedKey === key
                ? "bg-[#DDA15E]/20 text-[#BC6C25] font-medium"
                : "text-[#283618] hover:bg-[#EBE5CE]/50"
            }`}
          >
            <Key className="w-3.5 h-3.5 flex-shrink-0 opacity-50" />
            <span className="truncate">{key}</span>
          </button>
        ))}
      </div>

      {/* Drag Handle */}
      <div
        onMouseDown={handleSidebarResizeMouseDown}
        className="absolute right-0 top-0 w-1 h-full cursor-col-resize hover:bg-[#DDA15E] transition-colors z-20"
      />
    </aside>
  );
}
