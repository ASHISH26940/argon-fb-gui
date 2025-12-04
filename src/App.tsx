import { useState } from "react";
import { ConnectionLauncher } from "./features/connections/ConnectionLauncher";
import { Workspace } from "./features/workspace/Workspace";

function App() {
  const [isConnected, setIsConnected] = useState(false);

  // 1. Launcher View (Home)
  if (!isConnected) {
    return <ConnectionLauncher onConnected={() => setIsConnected(true)} />;
  }

  // 2. Workspace View (The new Dashboard)
  // FIX: Pass the onDisconnect prop to switch state back to false
  return <Workspace onDisconnect={() => setIsConnected(false)} />;
}

export default App;
