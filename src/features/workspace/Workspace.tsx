import { Explorer } from "./Explorer";
import { QueryEditor } from "./QueryEditor";
import { ResultsTable } from "./ResultsTable";
import { WorkspaceProvider, useWorkspace } from "./WorkspaceContext";
import { useGlobalView } from "../../context/GlobalContext";
import { connectDb } from "../../api/commands";

interface WorkspaceProps {
  onDisconnect: () => void;
}

export function Workspace({ onDisconnect }: WorkspaceProps) {
  const { connectionString, driver, setConnectionString, setDriver } = useGlobalView();

  const onReconnect = async (conn: string) => {
    const scheme = conn.split("://")[0] || "";
    const drv = scheme === "postgres" ? "postgres" : scheme === "redis" ? "redis" : "mongo";
    await connectDb(conn, drv);
    setConnectionString(conn);
    setDriver(drv);
  };

  return (
    <WorkspaceProvider onDisconnect={onDisconnect} onReconnect={onReconnect} connectionString={connectionString} driver={driver}>
      <WorkspaceShell />
    </WorkspaceProvider>
  );
}

function WorkspaceShell() {
  const { 
    containerRef, 
    editorHeightPercent, 
    handleResizeMouseDown,
    sidebarWidth,
    handleSidebarResizeMouseDown 
  } = useWorkspace();

  return (
    <div className="flex h-dvh w-full font-sans bg-[#FEFAE0] text-[#283618] overflow-hidden">
      {/* Dynamic Sidebar Container */}
      <div style={{ width: sidebarWidth }} className="flex-shrink-0 flex">
         <Explorer />
      </div>

      {/* Sidebar Resize Handle */}
      <div 
        onMouseDown={handleSidebarResizeMouseDown}
        className="w-1.5 h-full bg-[#FEFAE0] border-x border-[#606C38]/10 cursor-col-resize hover:bg-[#DDA15E]/50 transition-colors z-20 flex flex-col justify-center items-center group shrink-0"
      >
        <div className="h-8 w-1 rounded-full bg-[#606C38]/20 group-hover:bg-[#606C38]/50 transition-colors"></div>
      </div>

      <main
        ref={containerRef}
        className="flex-1 flex flex-col min-w-0 bg-white shadow-xl shadow-[#606C38]/5 relative h-full"
      >
        {/* Top Pane */}
        <div style={{ height: `${editorHeightPercent}%` }} className="flex flex-col min-h-[20%]">
          <QueryEditor />
        </div>

        {/* Editor Resize Handle */}
        <div
          onMouseDown={handleResizeMouseDown}
          className="h-1.5 bg-[#FEFAE0] border-y border-[#606C38]/10 cursor-row-resize hover:bg-[#DDA15E]/50 transition-colors flex items-center justify-center group z-10 shrink-0"
        >
          <div className="w-8 h-1 rounded-full bg-[#606C38]/20 group-hover:bg-[#606C38]/50 transition-colors"></div>
        </div>

        {/* Bottom Pane */}
        <div style={{ height: `${100 - editorHeightPercent}%` }} className="flex flex-col min-h-[20%]">
          <ResultsTable />
        </div>
      </main>
    </div>
  );
}
