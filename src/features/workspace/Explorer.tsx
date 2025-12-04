import { Search, Database } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";

export function Explorer() {
  const { tables, selectTable } = useWorkspace();

  return (
    <div className="w-72 flex-shrink-0 flex flex-col border-r border-olive/10 bg-cream/50">
      <div className="p-5 border-b border-olive/10">
        <h2 className="text-xs font-bold tracking-widest text-olive uppercase mb-3">Explorer</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-olive/40" size={14} />
          <input
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-olive/10 rounded-lg focus:ring-2 focus:ring-olive/20 focus:border-olive outline-none placeholder:text-olive/30 text-dark-green transition-all shadow-sm"
            placeholder="Filter tables..."
            type="text"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
        {tables.length === 0 ? (
          <div className="flex flex-col items-center justify-center mt-12 text-olive/40 space-y-2">
            <Database size={24} className="opacity-20" />
            <span className="text-xs">No tables found</span>
          </div>
        ) : (
          <ul className="space-y-1">
            {tables.map((table) => (
              <li key={table.name}>
                <button
                  onClick={() => selectTable(table.name)}
                  className="w-full flex items-center gap-2.5 p-2 rounded-lg cursor-pointer hover:bg-white hover:shadow-sm transition-all select-none group border border-transparent hover:border-olive/5 text-left"
                >
                  <Database size={14} className="text-olive" />
                  <span className="text-sm font-medium text-dark-green">{table.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
