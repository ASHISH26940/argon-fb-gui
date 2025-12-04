import { ActivityBar } from "./ActivityBar";
import { Explorer } from "./Explorer";
import { QueryEditor } from "./QueryEditor";
import { ResultsTable } from "./ResultsTable";
import { WorkspaceProvider, useWorkspace } from "./WorkspaceContext";

interface WorkspaceProps {
  onDisconnect: () => void;
}

export function Workspace({ onDisconnect }: WorkspaceProps) {
  return (
    <WorkspaceProvider>
      <WorkspaceShell onDisconnect={onDisconnect} />
    </WorkspaceProvider>
  );
}

function WorkspaceShell({ onDisconnect }: WorkspaceProps) {
  const { 
    containerRef, 
    editorHeightPercent, 
    handleResizeMouseDown,
    sidebarWidth,
    handleSidebarResizeMouseDown 
  } = useWorkspace();

  return (
    <div className="flex h-screen w-full font-sans bg-cream text-dark-green overflow-hidden">
      <ActivityBar onDisconnect={onDisconnect} />

      {/* Dynamic Sidebar Container */}
      <div style={{ width: sidebarWidth }} className="flex-shrink-0 flex">
         <Explorer />
      </div>

      {/* Sidebar Resize Handle */}
      <div 
        onMouseDown={handleSidebarResizeMouseDown}
        className="w-1.5 h-full bg-cream border-x border-olive/10 cursor-col-resize hover:bg-tan/50 transition-colors z-20 flex flex-col justify-center items-center group shrink-0"
      >
        <div className="h-8 w-1 rounded-full bg-olive/20 group-hover:bg-olive/50 transition-colors"></div>
      </div>

      <main
        ref={containerRef}
        className="flex-1 flex flex-col min-w-0 bg-white shadow-xl shadow-olive/5 relative h-full"
      >
        {/* Top Pane */}
        <div style={{ height: `${editorHeightPercent}%` }} className="flex flex-col min-h-[20%]">
          <QueryEditor />
        </div>

        {/* Editor Resize Handle */}
        <div
          onMouseDown={handleResizeMouseDown}
          className="h-1.5 bg-cream border-y border-olive/10 cursor-row-resize hover:bg-tan/50 transition-colors flex items-center justify-center group z-10 shrink-0"
        >
          <div className="w-8 h-1 rounded-full bg-olive/20 group-hover:bg-olive/50 transition-colors"></div>
        </div>

        {/* Bottom Pane */}
        <div style={{ height: `${100 - editorHeightPercent}%` }} className="flex flex-col min-h-[20%]">
          <ResultsTable />
        </div>
      </main>
    </div>
  );
}
