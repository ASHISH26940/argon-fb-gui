import { ConnectionProvider, useConnection } from "./ConnectionContext";
import { DbTypeSelector } from "./DbTypeSelector";
import { PostgresForm } from "./PostgresForm";
import { RedisForm } from "./RedisForm";
import { MysqlForm } from "./MysqlForm";
import { SqliteForm } from "./SqliteForm";
import { DevModeCard } from "./DevModeCard";
import { AlertCircle, Database, Trash2, Bookmark } from "lucide-react";
import { useEffect, useState } from "react";
import { loadSavedConnections, removeConnection, connectDb, connStringToDriver } from "../../api/commands";
import { useGlobalView } from "../../context/GlobalContext";

function SavedConnectionsList() {
  const { switchView, setConnectionString, setDriver: setGlobalDriver } = useGlobalView();
  const { setDriver, setPostgresHost, setPostgresPort, setPostgresUser, setPostgresPassword, setPostgresDatabase, setRedisHost, setRedisPort, setRedisPassword, setRedisDbIndex, setMysqlHost, setMysqlPort, setMysqlUser, setMysqlPassword, setMysqlDatabase, setSqlitePath, setError } = useConnection();
  const [connections, setConnections] = useState<string[]>([]);

  useEffect(() => {
    loadSavedConnections().then(setConnections).catch(() => {});
  }, []);

  const handleConnect = async (conn: string) => {
    const drv = connStringToDriver(conn);

    const url = new URL(conn);
    if (drv === "postgres") {
      setDriver("postgres");
      setPostgresHost(url.hostname);
      setPostgresPort(url.port || "5432");
      setPostgresUser(decodeURIComponent(url.username));
      setPostgresPassword(decodeURIComponent(url.password || ""));
      setPostgresDatabase(url.pathname.replace(/^\//, "") || "postgres");
    } else if (drv === "redis") {
      setDriver("redis");
      setRedisHost(url.hostname);
      setRedisPort(url.port || "6379");
      setRedisPassword(decodeURIComponent(url.password || ""));
      setRedisDbIndex(url.pathname.replace(/^\//, "") || "0");
    } else if (drv === "mysql") {
      setDriver("mysql");
      setMysqlHost(url.hostname);
      setMysqlPort(url.port || "3306");
      setMysqlUser(decodeURIComponent(url.username));
      setMysqlPassword(decodeURIComponent(url.password || ""));
      setMysqlDatabase(url.pathname.replace(/^\//, "") || "");
    } else if (drv === "sqlite") {
      setDriver("sqlite");
      setSqlitePath(url.pathname.replace(/^\//, ""));
    }

    try {
      await connectDb(conn, drv);
      setConnectionString(conn);
      setGlobalDriver(drv);

      switchView(drv === "postgres" ? "postgres" : drv === "redis" ? "redis" : drv === "sqlite" ? "sqlite" : "mysql");
    } catch (e) {
      setError("Failed to connect: " + String(e));
    }
  };

  const handleRemove = async (conn: string) => {
    await removeConnection(conn);
    setConnections((prev) => prev.filter((c) => c !== conn));
  };

  if (connections.length === 0) return null;

  return (
    <div className="bg-white border border-[#606C38]/20 rounded-xl shadow-sm">
      <div className="p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#283618] uppercase tracking-wide flex items-center gap-2">
          <Bookmark size={14} />
          Saved Connections
        </h3>
        <div className="space-y-2">
          {connections.map((conn) => {
            const scheme = conn.split("://")[0];
            const label = conn.length > 60 ? conn.slice(0, 57) + "..." : conn;
            return (
              <div
                key={conn}
                className="flex items-center gap-3 px-4 py-3 rounded-lg border border-[#EBE5CE] hover:border-[#DDA15E] hover:bg-[#FEFAE0] transition-all cursor-pointer group"
                onClick={() => handleConnect(conn)}
              >
                <Database size={16} className="text-[#606C38] shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-[#283618] truncate">{label}</div>
                  <div className="text-xs text-[#606C38]/60 uppercase">{scheme || "unknown"}</div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); handleRemove(conn); }}
                  className="p-1.5 rounded-md text-[#606C38]/30 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all shrink-0"
                  title="Remove"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ConnectionLauncherContent() {
    const { driver, error } = useConnection();
    
    return (
        <div className="flex flex-col items-center justify-center min-h-dvh p-4 sm:p-6 lg:p-8 bg-[#FEFAE0] text-[#283618] font-sans">
            <div className="w-full max-w-2xl mx-auto space-y-8">
                <header className="flex flex-col items-center text-center">
                  <div className="w-28 h-28 bg-white p-2 rounded-3xl shadow-md shadow-[#606C38]/10 border border-[#606C38]/20 mb-6 overflow-hidden">
                    <img src="/logo.jpg" alt="Argon Logo" className="w-full h-full object-cover rounded-2xl" />
                  </div>
                  <h1 className="text-6xl font-black tracking-tighter text-[#283618] pb-1 uppercase">
                    Argon
                  </h1>
                  <p className="mt-2 text-[#606C38] text-lg font-medium tracking-wide">
                    Database Connection Launcher
                  </p>
                </header>

                <main className="space-y-6">
                    <SavedConnectionsList />

                    <div className="bg-white border border-[#606C38]/20 rounded-xl shadow-sm">
                        <div className="p-6 space-y-4">
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-[#283618] mb-2">Driver</label>
                                <DbTypeSelector />
                            </div>

                            {driver === "postgres" && <PostgresForm />}
                            {driver === "redis" && <RedisForm />}
                            {driver === "mysql" && <MysqlForm />}
                            {driver === "sqlite" && <SqliteForm />}
                        </div>
                    </div>

                    <DevModeCard />

                    {error && (
                        <div className="rounded-lg bg-red-50 p-4 border border-red-200 flex items-start gap-3">
                            <AlertCircle className="text-red-600 w-5 h-5 flex-shrink-0 mt-0.5" />
                            <div>
                                <h3 className="text-sm font-bold text-red-800">Connection Failed</h3>
                                <p className="text-sm text-red-700 mt-1">{error}</p>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}

export function ConnectionLauncher() {
  return (
    <ConnectionProvider>
      <ConnectionLauncherContent />
    </ConnectionProvider>
  );
}
