import { Search } from "lucide-react";
import { useRedis } from "../RedisContext";
import { useState } from "react"; // <--- ADD THIS

export function Explorer() {
  const { keys, selectedKey, setSelectedKey } = useRedis();
  const [filter, setFilter] = useState<string>(""); // <--- ADD STATE FOR FILTER

  return (
    <aside className="w-64 flex-shrink-0 border-r border-[#EBE5CE] flex flex-col bg-[#F9F5D7]">
      <div className="p-4 border-b border-[#EBE5CE]">
        <h2 className="text-xs font-semibold tracking-wider uppercase text-[#606C38]">Explorer</h2>
      </div>
      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#606C38] w-4 h-4" />
          <input 
            type="text" 
            value={filter} // <--- CONTROLLED
            onChange={(e) => setFilter(e.target.value)} // <--- HANDLER
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#FEFAE0] border border-[#EBE5CE] rounded-md focus:ring-2 focus:ring-[#DDA15E] focus:border-[#DDA15E] placeholder-[#606C38]/70 text-[#283618]" 
            placeholder="Filter keys" 
          />
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 space-y-1">
        {keys
          .filter((k) => k.key.toLowerCase().includes(filter.toLowerCase())) // <--- USE FILTER
          .map((k) => (
            <button
              key={k.key}
              onClick={() => setSelectedKey(k.key)}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-md font-medium transition-colors ${
                selectedKey === k.key 
                  ? "bg-[#DDA15E]/20 text-[#283618]" 
                  : "hover:bg-black/5 text-[#283618]"
              }`}
            >
              <span className="truncate">{k.key}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#606C38]/20 text-[#606C38]">
                {k.type}
              </span>
            </button>
          ))}
      </nav>
    </aside>
  );
}
