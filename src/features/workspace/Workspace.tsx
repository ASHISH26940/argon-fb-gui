import { ActivityBar } from "./ActivityBar";
import { Explorer } from "./Explorer";
import { QueryEditor } from "./QueryEditor";
import { ResultsTable } from "./ResultsTable";
import { WorkspaceProvider, useWorkspace } from "./WorkspaceContext";

interface WorkspaceProps {
  onDisconnect: () => void;
}

// 1. The Main Export that wraps everything in the Provider
export function Workspace({ onDisconnect }: WorkspaceProps) {
  return (
    <WorkspaceProvider>
      <WorkspaceShell onDisconnect={onDisconnect} />
    </WorkspaceProvider>
  );
}

// 2. The Inner Shell that consumes the context
function WorkspaceShell({ onDisconnect }: WorkspaceProps) {
  // Get layout state from context
  const { 
    containerRef, 
    editorHeightPercent, 
    handleResizeMouseDown 
  } = useWorkspace();

  return (
    <div className="flex h-screen w-full font-sans bg-cream text-dark-green overflow-hidden">
      <ActivityBar onDisconnect={onDisconnect} />

      <Explorer />

      <main
        ref={containerRef}
        className="flex-1 flex flex-col min-w-0 bg-white border-l border-olive/10 shadow-xl shadow-olive/5 relative h-full"
      >
        {/* Top Pane: Editor */}
        <div style={{ height: `${editorHeightPercent}%` }} className="flex flex-col min-h-[20%]">
          <QueryEditor />
        </div>

        {/* Resize Handle */}
        <div
          onMouseDown={handleResizeMouseDown}
          className="h-1.5 bg-cream border-y border-olive/10 cursor-row-resize hover:bg-tan/50 transition-colors flex items-center justify-center group z-10 shrink-0"
        >
          <div className="w-8 h-1 rounded-full bg-olive/20 group-hover:bg-olive/50 transition-colors"></div>
        </div>

        {/* Bottom Pane: Results */}
        <div style={{ height: `${100 - editorHeightPercent}%` }} className="flex flex-col min-h-[20%]">
          <ResultsTable />
        </div>
      </main>
    </div>
  );
}
