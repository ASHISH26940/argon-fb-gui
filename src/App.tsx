import { GlobalViewProvider, useGlobalView } from "./context/GlobalContext";
import { ConnectionLauncher } from "./features/connections/ConnectionLauncher";
import { Workspace } from "./features/workspace/Workspace"; 
import { RedisWorkspace } from "./features/redis_workspace/RedisWorkspace";
import { WorkspaceProvider } from "./features/workspace/WorkspaceContext"; // Postgres specific context

function AppContent() {
  const { activeView, disconnect } = useGlobalView();

  switch (activeView) {
    case "redis":
      return <RedisWorkspace />;
    case "postgres":
      // Workspace now provides its own context, so just render it directly
      return <Workspace onDisconnect={disconnect} />; 
    case "launcher":
    default:
      return <ConnectionLauncher />;
  }
}

export default function App() {
  return (
    <GlobalViewProvider>
      <AppContent />
    </GlobalViewProvider>
  );
}
