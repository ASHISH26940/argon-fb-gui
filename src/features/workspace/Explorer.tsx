import { Search, Database } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";

export function Explorer() {
  const { tables, selectTable,selectedTable } = useWorkspace();

  return (
    // Removed w-72, added w-full h-full
    <div className="w-full h-full flex flex-col bg-cream/50 overflow-hidden">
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
            {tables.map((table) => {
              const isSelected = selectedTable === table.name;
              
              return (
                <li key={table.name}>
                  <button
                    onClick={() => {console.log("clicked");selectTable(table.name)
                    }}
                    className={`w-full flex items-center gap-2.5 p-2 rounded-lg cursor-pointer transition-all select-none group border text-left
                        ${isSelected 
                        ? "bg-white shadow-md border-olive/30 ring-1 ring-olive/10" // Stronger highlight
                        : "border-transparent hover:bg-white hover:shadow-sm hover:border-olive/5"
                        }
                    `}
                    >
                    <Database 
                        size={14} 
                        className={isSelected ? "text-copper fill-copper/10" : "text-olive"} 
                    />
                    <span className={`text-sm font-medium truncate ${isSelected ? "text-copper" : "text-dark-green"}`}>
                        {table.name}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
