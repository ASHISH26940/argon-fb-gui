import { useRef, useState } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import { useClickOutside } from "../hooks/useClickOutside";

interface SavedConnectionsDropdownProps {
  savedConnections: string[];
  currentConnection: string;
  onSelect: (conn: string) => void;
  onRemove: (conn: string) => void;
}

export function SavedConnectionsDropdown({
  savedConnections,
  currentConnection,
  onSelect,
  onRemove,
}: SavedConnectionsDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useClickOutside(ref, () => setOpen(false));

  if (savedConnections.length === 0) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-olive/70 bg-white border border-olive/20 hover:bg-cream rounded-lg transition-all active:scale-95 uppercase tracking-wide"
      >
        Saved
        <ChevronDown size={12} />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-72 bg-white border border-olive/10 rounded-lg shadow-lg z-50 py-1 max-h-48 overflow-y-auto">
          {savedConnections.map((conn) => {
            const label = conn.length > 55 ? conn.slice(0, 52) + "..." : conn;
            const isCurrent = conn === currentConnection;
            return (
              <div
                key={conn}
                onClick={() => { onSelect(conn); setOpen(false); }}
                className={`flex items-center justify-between px-3 py-2 text-xs cursor-pointer hover:bg-cream transition-colors ${
                  isCurrent ? "bg-copper/10 font-semibold" : "text-olive"
                }`}
              >
                <span className="truncate">{label}</span>
                {isCurrent ? <span className="text-copper text-[10px] ml-1">(current)</span> : null}
                <button
                  onClick={(e) => { e.stopPropagation(); onRemove(conn); }}
                  className="p-1 rounded text-olive/30 hover:text-red-500 hover:bg-red-50 ml-1 shrink-0"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
