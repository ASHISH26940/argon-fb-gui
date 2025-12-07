import { RedisProvider } from "./RedisContext";
import { Sidebar } from "./ui/Sidebar";
import { Explorer } from "./ui/Explorer";
import { CommandPane } from "./ui/CommandPane";

function RedisWorkspaceContent() {
  return (
    <div className="flex h-screen w-full bg-[#FEFAE0] overflow-hidden">
      {/* 1. Fixed Sidebar (Icon Bar) */}
      <Sidebar />

      {/* 2. Resizable Explorer (Keys List) */}
      <Explorer />

      {/* 3. Main Content Area (Command Pane takes full width/height) */}
      <div className="flex-1 flex flex-col h-full relative min-w-0">
        <CommandPane />
      </div>
    </div>
  );
}

export function RedisWorkspace() {
  return (
    <RedisProvider>
      <RedisWorkspaceContent />
    </RedisProvider>
  );
}
