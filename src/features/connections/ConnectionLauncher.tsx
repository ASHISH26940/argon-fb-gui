import { useState, useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { connectDb, spinUpDocker } from "../../api/commands"; 
import { Database, ArrowRight, Loader2, AlertCircle, Server } from "lucide-react";

interface Props {
  onConnected: () => void;
}

export function ConnectionLauncher({ onConnected }: Props) {
  const [connString, setConnString] = useState("");
  const [loading, setLoading] = useState(false);
  const [dockerStatus, setDockerStatus] = useState(""); 
  const [error, setError] = useState("");

  useEffect(() => {
    const unlistenStatus = listen<string>("docker-status", (event) => {
      setDockerStatus(event.payload);
    });

    const unlistenSuccess = listen<string>("docker-success", (event) => {
      setDockerStatus("Container Ready!");
      const msg = event.payload;
      const portMatch = msg.match(/port (\d+)/);
      const passMatch = msg.match(/Password: (\w+)/);

      // In src/features/connections/ConnectionLauncher.tsx

      if (portMatch && passMatch) {
        const port = portMatch[1];
        const pass = passMatch[1];
        const newConnString = `postgres://admin:${pass}@localhost:${port}/main_db`;
        setConnString(newConnString);
        
        setDockerStatus("Waiting for DB startup (5s)...");
        
        // Wait 5 seconds for Postgres to initialize before letting the user connect
        setTimeout(() => {
            setDockerStatus(""); // Clear status so "Connect" button becomes enabled
            // Optionally auto-connect here if you want
        }, 5000);
      }

      setLoading(false);
    });

    return () => {
        unlistenStatus.then(f => f());
        unlistenSuccess.then(f => f());
    };
  }, []);

  const handleConnect = async () => {
    setLoading(true);
    setError("");
    try {
      await connectDb(connString, "postgres");
      onConnected();
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleDockerSpinUp = async () => {
    setLoading(true);
    setDockerStatus("Initializing...");
    try {
      await spinUpDocker();
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 sm:p-6 lg:p-8 bg-zinc-50 text-zinc-900 font-sans">
      <div className="w-full max-w-2xl mx-auto space-y-8 animate-in fade-in zoom-in duration-300">
        
        {/* Header */}
        <header className="text-center">
          <h1 className="text-5xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-indigo-600 to-violet-600 pb-1">
            Argon
          </h1>
          <p className="mt-2 text-zinc-500 text-lg font-medium">Database Connection Launcher</p>
        </header>

        <main className="space-y-6">
          
          {/* Connection Form Card */}
          <div className="bg-white border border-zinc-200 rounded-xl shadow-sm overflow-hidden">
            <div className="p-6">
              <label htmlFor="connection-string" className="block text-sm font-semibold text-zinc-700 mb-2">
                Postgres Connection String
              </label>
              <div className="flex items-center gap-3">
                <div className="relative flex-grow">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Server className="h-4 w-4 text-zinc-400" />
                    </div>
                    <input
                    id="connection-string"
                    type="text"
                    placeholder="postgres://user:password@host:port/database"
                    value={connString}
                    onChange={(e) => setConnString(e.target.value)}
                    className="block w-full rounded-lg border-zinc-300 bg-zinc-50 text-zinc-900 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm pl-10 py-3 font-mono"
                    />
                </div>
                <button
                  onClick={handleConnect}
                  disabled={loading}
                  className="flex-shrink-0 inline-flex items-center justify-center px-6 py-3 border border-transparent text-sm font-bold rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed transition-all active:scale-95"
                >
                  {loading && !dockerStatus ? "..." : "Connect"}
                </button>
              </div>
            </div>
          </div>

          {/* Dev Mode Card */}
          <div className="bg-white border border-zinc-200 rounded-xl shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-zinc-900">Dev Mode</h3>
              <p className="text-sm text-zinc-500">Quickly start a local Postgres container.</p>
            </div>
            
            <div className="flex-shrink-0">
                {!loading ? (
                  <button
                    onClick={handleDockerSpinUp}
                    className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 border border-zinc-300 text-sm font-semibold rounded-lg shadow-sm text-zinc-700 bg-white hover:bg-zinc-50 hover:text-indigo-600 hover:border-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all"
                  >
                    <Database className="w-4 h-4 mr-2" />
                    Spin up Container
                  </button>
                ) : (
                  <div className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 border border-zinc-200 text-sm font-medium rounded-lg text-zinc-600 bg-zinc-50 cursor-wait">
                    <Loader2 className="animate-spin w-4 h-4 text-indigo-600 mr-2" />
                    {dockerStatus || "Processing..."}
                  </div>
                )}
            </div>
          </div>

          {/* Error Banner */}
          {error && (
             <div className="rounded-lg bg-red-50 p-4 border border-red-200 flex items-start gap-3">
                <AlertCircle className="text-red-600 w-5 h-5 flex-shrink-0 mt-0.5" />
                <div>
                    <h3 className="text-sm font-bold text-red-800">Connection Failed</h3>
                    <p className="text-sm text-red-700 mt-1">{error}</p>
                </div>
             </div>
          )}

          {/* Recent Connections List */}
          <div>
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-3 px-1">Recent Connections</h2>
            <ul className="space-y-3">
              <RecentItem name="production_db_main" detail="user@aws-us-east-1.rds.amazonaws.com" color="bg-[#606C38]" />
              <RecentItem name="staging_api" detail="staging_user@192.168.1.10" color="bg-[#BC6C25]" />
              <RecentItem name="local_postgres" detail="postgres@localhost:5432" color="bg-[#283618]" />
            </ul>
          </div>

        </main>
      </div>
    </div>
  );
}

function RecentItem({ name, detail, color }: { name: string, detail: string, color: string }) {
  return (
    <li className="group block cursor-pointer">
      <div className="flex items-center px-4 py-3 bg-white border border-zinc-200 rounded-xl shadow-sm hover:border-indigo-300 hover:shadow-md hover:bg-indigo-50/30 transition-all duration-200">
        <div 
            className={`w-9 h-9 rounded-full flex-shrink-0 mr-4 flex items-center justify-center text-white text-xs font-bold shadow-sm`}
            style={{ backgroundColor: color }}
        >
            {name.substring(0,2).toUpperCase()}
        </div>
        <div className="flex-grow min-w-0">
          <p className="text-sm font-bold text-zinc-800 group-hover:text-indigo-700 truncate transition-colors">{name}</p>
          <p className="text-xs text-zinc-500 truncate">{detail}</p>
        </div>
        <div className="bg-zinc-100 p-1.5 rounded-full group-hover:bg-white group-hover:text-indigo-600 transition-colors">
             <ArrowRight className="text-zinc-400 w-4 h-4 group-hover:text-indigo-600" />
        </div>
      </div>
    </li>
  );
}
