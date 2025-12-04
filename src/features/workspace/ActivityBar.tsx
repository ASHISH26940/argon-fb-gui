import { Server, Bookmark, Settings, LogOut } from "lucide-react";

interface ActivityBarProps {
  onDisconnect: () => void;
}

export function ActivityBar({ onDisconnect }: ActivityBarProps) {
  return (
    // CHANGE: border-olive/10 bg-cream
    <aside className="w-16 flex flex-col items-center justify-between py-6 border-r border-olive/10 bg-cream z-20">
      <div className="flex flex-col items-center space-y-6">
        <SidebarIcon icon={Server} active />
        <SidebarIcon icon={Bookmark} />
      </div>
      <div className="flex flex-col items-center space-y-6">
        <SidebarIcon icon={Settings} />
        {/* CHANGE: text-olive/70 hover:text-copper hover:bg-copper/10 */}
        <button 
          onClick={onDisconnect}
          className="p-2.5 rounded-xl text-olive/70 hover:text-copper hover:bg-copper/10 transition-colors"
          title="Disconnect"
        >
          <LogOut size={22} strokeWidth={2} />
        </button>
      </div>
    </aside>
  );
}

function SidebarIcon({ icon: Icon, active = false }: { icon: any; active?: boolean }) {
  return (
    <button
      // CHANGE: text-cream bg-olive (active) vs text-olive/70 (inactive)
      className={`p-2.5 rounded-xl transition-all duration-200 ${
        active
          ? "text-cream bg-olive shadow-sm shadow-olive/20"
          : "text-olive/70 hover:text-olive hover:bg-olive/10"
      }`}
    >
      <Icon size={22} strokeWidth={2} />
    </button>
  );
}
