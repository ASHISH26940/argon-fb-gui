import { Play } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";

export function QueryEditor() {
  // Consume context instead of props
  const { query, setQuery, runQuery } = useWorkspace();

  return (
    <div className="h-full flex flex-col border-b border-olive/10 bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-olive/10 bg-white">
        <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-olive/40"></span>
            <h3 className="font-bold text-xs text-olive uppercase tracking-wider">SQL Editor</h3>
        </div>
        <button
          onClick={() => runQuery()} 
          className="flex items-center gap-2 px-4 py-1.5 text-xs font-bold text-white bg-copper hover:bg-[#A0581D] rounded-lg shadow-sm shadow-copper/20 transition-all active:scale-95 uppercase tracking-wide"
        >
          <Play size={12} fill="currentColor" />
          Run Query
        </button>
      </div>
      
      {/* Editor Area */}
      <div className="flex-1 relative bg-white">
        <textarea
          className="w-full h-full p-5 font-mono text-sm resize-none bg-transparent border-none outline-none focus:ring-0 text-dark-green placeholder:text-olive/30 leading-relaxed"
          placeholder="SELECT * FROM table_name;"
          value={query} 
          onChange={(e) => setQuery(e.target.value)} 
          spellCheck={false}
        />
      </div>
    </div>
  );
}
