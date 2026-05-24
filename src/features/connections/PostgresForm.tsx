import { Server, Database, Eye, EyeOff, XCircle } from "lucide-react";
import { useConnection } from "./ConnectionContext";
import { useState, useEffect } from "react";
import { listen } from "@tauri-apps/api/event";

export function PostgresForm() {
  const {
    postgresHost,
    setPostgresHost,
    postgresPort,
    setPostgresPort,
    postgresUser,
    setPostgresUser,
    postgresPassword,
    setPostgresPassword,
    postgresDatabase,
    setPostgresDatabase,
    loading,
    error,
    handleConnect,
    dockerStatus, // Make sure this is exposed in ConnectionContext if you want to show status
  } = useConnection();

  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const unlisten = listen<string>("docker-success", (event) => {
      const msg = event.payload;

      if (msg.toLowerCase().includes("postgres")) {
        
        const portMatch = msg.match(/port (\d+)/);
        const passMatch = msg.match(/Password: (\S+)/);

        if (portMatch && portMatch[1]) {
          setPostgresPort(portMatch[1]);
        }
        
        if (passMatch && passMatch[1]) {
          setPostgresPassword(passMatch[1]);
        }

        setPostgresHost("localhost");
        setPostgresUser("admin");
        setPostgresDatabase("main_db");
      }
    });

    return () => {
      unlisten.then((u) => u());
    };
  }, [setPostgresPort, setPostgresPassword, setPostgresHost, setPostgresUser, setPostgresDatabase]);

  // Auto-detect running Postgres containers and fill port
  useEffect(() => {
    import("../../api/commands").then(({ detectContainers }) => {
      detectContainers().then((containers) => {
        const pg = containers.find((c) => c.driver === "postgres");
        if (pg) {
          setPostgresHost(pg.host);
          setPostgresPort(String(pg.port));
        }
      }).catch(() => {});
    });
  }, [setPostgresHost, setPostgresPort]);

  return (
    <div className="space-y-6">
      {/* Connection Details */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-[#283618] uppercase tracking-wide">
          Postgres Connection Details
        </h3>

        <div className="grid grid-cols-2 gap-4">
          {/* Host */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-[#283618]">
              <Server className="w-4 h-4 inline mr-1" />
              Host
            </label>
            <input
              type="text"
              value={postgresHost}
              onChange={(e) => setPostgresHost(e.target.value)}
              placeholder="localhost"
              className="w-full px-3 py-2 bg-white border border-[#EBE5CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#DDA15E] focus:border-transparent text-[#283618]"
            />
          </div>

          {/* Port */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-[#283618]">Port</label>
            <input
              type="text"
              value={postgresPort}
              onChange={(e) => setPostgresPort(e.target.value)}
              placeholder="5432"
              className="w-full px-3 py-2 bg-white border border-[#EBE5CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#DDA15E] focus:border-transparent text-[#283618]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
            {/* User */}
            <div className="space-y-2">
                <label className="text-sm font-medium text-[#283618]">User</label>
                <input
                type="text"
                value={postgresUser}
                onChange={(e) => setPostgresUser(e.target.value)}
                placeholder="postgres"
                className="w-full px-3 py-2 bg-white border border-[#EBE5CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#DDA15E] focus:border-transparent text-[#283618]"
                />
            </div>

             {/* Database Name */}
             <div className="space-y-2">
                <label className="text-sm font-medium text-[#283618]">
                    <Database className="w-4 h-4 inline mr-1" />
                    Database Name
                </label>
                <input
                type="text"
                value={postgresDatabase}
                onChange={(e) => setPostgresDatabase(e.target.value)}
                placeholder="postgres"
                className="w-full px-3 py-2 bg-white border border-[#EBE5CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#DDA15E] focus:border-transparent text-[#283618]"
                />
            </div>
        </div>

        {/* Password */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-[#283618]">Password</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={postgresPassword}
              onChange={(e) => setPostgresPassword(e.target.value)}
              placeholder="password"
              className="w-full px-3 py-2 pr-10 bg-white border border-[#EBE5CE] rounded-md focus:outline-none focus:ring-2 focus:ring-[#DDA15E] focus:border-transparent text-[#283618]"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#606C38] hover:text-[#283618]"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Docker Status Message */}
      {dockerStatus && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-md flex items-center gap-2">
           <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
           <span className="text-sm text-blue-900">{dockerStatus}</span>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-semibold text-red-900">Connection Failed</h4>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Connect Button */}
      <button
        onClick={handleConnect}
        disabled={loading}
        className="w-full px-4 py-3 bg-[#BC6C25] text-white font-semibold rounded-md hover:bg-[#BC6C25]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Connecting...
          </span>
        ) : (
          "CONNECT"
        )}
      </button>
    </div>
  );
}
