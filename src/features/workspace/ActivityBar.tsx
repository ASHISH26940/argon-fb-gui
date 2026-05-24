import { Server, LogOut, Database } from "lucide-react";

interface ActivityBarProps {
  onDisconnect: () => void;
}

export function ActivityBar({ onDisconnect }: ActivityBarProps) {
  return (
    <div className="w-16 h-full flex flex-col items-center py-4 border-r border-olive/10 bg-cream justify-between">
      <div className="flex flex-col gap-4">
        <div className="w-10 h-10 bg-olive rounded-xl flex items-center justify-center shadow-sm shadow-olive/20 mb-4">
           <Database className="text-cream" size={20} />
        </div>
        <div className="w-10 h-10 flex items-center justify-center text-olive/40">
          <Server size={20} strokeWidth={1.5} />
        </div>
      </div>

      <div className="flex flex-col gap-4">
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
