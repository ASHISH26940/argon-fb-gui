import { Search, Database, Trash2, AlertTriangle } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { useState } from "react";

export function Explorer() {
  const { tables, selectTable, selectedTable, deleteTable } = useWorkspace();
  const [tableToDelete, setTableToDelete] = useState<string | null>(null);
  const [filterText, setFilterText] = useState("");

  const filtered = filterText
    ? tables.filter((t) => t.name.toLowerCase().includes(filterText.toLowerCase()))
    : tables;

  const handleDeleteClick = (e: React.MouseEvent, tableName: string) => {
    e.stopPropagation();
    setTableToDelete(tableName);
  };

  const confirmDelete = async () => {
    if (tableToDelete) {
      await deleteTable(tableToDelete);
      setTableToDelete(null);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-cream border-r border-olive/10">
        <div className="px-5 pt-4 pb-1">
         <h2 className="text-xs font-extrabold text-olive/50 uppercase tracking-widest">
            Explorer
         </h2>
      </div>
      <div className="p-4 pb-2">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-olive/40" size={14} />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter tables..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-olive/10 rounded-lg focus:outline-none focus:border-olive/30 text-olive placeholder:text-olive/30 transition-all"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5">
        {filtered.length === 0 && filterText ? (
          <div className="px-2 py-8 text-xs text-olive/40 text-center">No tables match "{filterText}"</div>
        ) : null}
        {filtered.map((table) => (
          <div
            key={table.name}
            className={`group flex items-center justify-between w-full p-2 rounded-lg cursor-pointer transition-all select-none border text-left ${
              selectedTable === table.name
                ? "bg-white shadow-md border-olive/30 ring-1 ring-olive/10"
                : "border-transparent hover:bg-white hover:shadow-sm hover:border-olive/5"
            }`}
            onClick={() => selectTable(table.name)}
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              <Database
                size={14}
                className={`shrink-0 transition-colors ${
                  selectedTable === table.name
                    ? "text-copper fill-copper/10"
                    : "text-olive/40 group-hover:text-olive/60"
                }`}
              />
              <span
                className={`text-sm font-medium truncate ${
                  selectedTable === table.name
                    ? "text-olive"
                    : "text-olive/70 group-hover:text-olive"
                }`}
              >
                {table.name}
              </span>
            </div>

            {/* Delete Icon */}
            <button
              onClick={(e) => handleDeleteClick(e, table.name)}
              className={`p-1.5 rounded-md opacity-0 group-hover:opacity-100 transition-all hover:bg-red-50 text-olive/30 hover:text-red-500 ${
                selectedTable === table.name ? "opacity-100" : ""
              }`}
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>

      {/* Delete Confirmation Modal */}
      {tableToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
          <div className="w-[320px] bg-white rounded-xl shadow-2xl border border-olive/10 p-5 transform scale-100 animate-in fade-in zoom-in duration-200">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3 text-red-600">
                <div className="p-2 bg-red-50 rounded-full">
                  <AlertTriangle size={20} />
                </div>
                <h3 className="font-bold text-lg text-zinc-800">Delete Table?</h3>
              </div>

              <p className="text-sm text-zinc-600 leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-mono font-bold text-zinc-800 bg-zinc-100 px-1 py-0.5 rounded">
                  {tableToDelete}
                </span>
                ? This action cannot be undone.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={confirmDelete}
                  className="px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 shadow-sm shadow-red-200 rounded-lg transition-all active:scale-95"
                >
                  Delete
                </button>
                <button
                  onClick={() => setTableToDelete(null)}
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
