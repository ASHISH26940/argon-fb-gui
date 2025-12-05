// src/features/workspace/ActivityBar.tsx

// 1. ADD 'Database' HERE
import { Server,  LogOut, Database } from "lucide-react";

interface ActivityBarProps {
  onDisconnect: () => void;
}

export function ActivityBar({ onDisconnect }: ActivityBarProps) {
  return (
    <div className="w-16 h-full flex flex-col items-center py-4 border-r border-olive/10 bg-cream justify-between">
      <div className="flex flex-col gap-4">
        {/* 2. Now this will work */}
        <div className="w-10 h-10 bg-olive rounded-xl flex items-center justify-center shadow-sm shadow-olive/20 mb-4">
           <Database className="text-cream" size={20} />
        </div>
        
        <SidebarIcon icon={Server} active />
        {/* <SidebarIcon icon={Bookmark} /> */}
      </div>

      <div className="flex flex-col gap-4">
        {/* <button 
            onClick={() => alert("Settings coming soon!")}
            className="w-10 h-10 flex items-center justify-center text-olive/60 hover:text-olive hover:bg-olive/5 rounded-xl transition-all"
        >
            <Settings size={20} strokeWidth={1.5} />
        </button> */}

        <button 
          onClick={onDisconnect}
          className="w-10 h-10 flex items-center justify-center text-olive/60 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
          title="Disconnect"
        >
          <LogOut size={20} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}

function SidebarIcon({ icon: Icon, active = false }: { icon: any, active?: boolean }) {
  return (
    <button className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all ${
      active 
        ? "bg-white text-olive shadow-sm ring-1 ring-olive/10" 
        : "text-olive/40 hover:text-olive/70 hover:bg-olive/5"
    }`}>
      <Icon size={20} strokeWidth={1.5} />
    </button>
  );
}
