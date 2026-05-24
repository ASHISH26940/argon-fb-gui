import { Server, Database, Eye, EyeOff, XCircle } from "lucide-react";
import { useConnection } from "./ConnectionContext";
import { useState, useEffect } from "react";
import { listen } from "@tauri-apps/api/event";

export function MysqlForm() {
  const {
    mysqlHost,
    setMysqlHost,
    mysqlPort,
    setMysqlPort,
    mysqlUser,
    setMysqlUser,
    mysqlPassword,
    setMysqlPassword,
    mysqlDatabase,
    setMysqlDatabase,
    loading,
    error,
    handleConnect,
    dockerStatus,
  } = useConnection();

  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const unlisten = listen<string>("docker-success", (event) => {
      const msg = event.payload;

      if (msg.toLowerCase().includes("mysql")) {
        
        const portMatch = msg.match(/port (\d+)/);
        const passMatch = msg.match(/Password: (\S+)/);

        if (portMatch && portMatch[1]) {
          setMysqlPort(portMatch[1]);
        }
        
        if (passMatch && passMatch[1]) {
          setMysqlPassword(passMatch[1]);
        }

        setMysqlHost("localhost");
        setMysqlUser("admin");
        setMysqlDatabase("main_db");
      }
    });

    return () => {
      unlisten.then((u) => u());
    };
  }, [setMysqlPort, setMysqlPassword, setMysqlHost, setMysqlUser, setMysqlDatabase]);

  // Auto-detect running MySQL containers and fill port
  useEffect(() => {
    import("../../api/commands").then(({ detectContainers }) => {
      detectContainers().then((containers) => {
        const my = containers.find((c) => c.driver === "mysql");
        if (my) {
          setMysqlHost(my.host);
          setMysqlPort(String(my.port));
        }
      });
    });
  }, [setMysqlHost, setMysqlPort]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleConnect();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="mysql-host" className="block text-xs font-bold text-[#606C38] mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
          <Server size={12} />
          Host
        </label>
        <input
          id="mysql-host"
          type="text"
          value={mysqlHost}
          onChange={(e) => setMysqlHost(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-[#FEFAE0] border border-[#606C38]/30 rounded-lg focus:ring-2 focus:ring-[#BC6C25]/50 focus:border-[#BC6C25] outline-none text-[#283618] placeholder-[#606C38]/40"
          placeholder="localhost"
        />
      </div>

      <div>
        <label htmlFor="mysql-port" className="block text-xs font-bold text-[#606C38] mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
          <Server size={12} />
          Port
        </label>
        <input
          id="mysql-port"
          type="text"
          value={mysqlPort}
          onChange={(e) => setMysqlPort(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-[#FEFAE0] border border-[#606C38]/30 rounded-lg focus:ring-2 focus:ring-[#BC6C25]/50 focus:border-[#BC6C25] outline-none text-[#283618] placeholder-[#606C38]/40"
          placeholder="3306"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="mysql-user" className="block text-xs font-bold text-[#606C38] mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
            <Database size={12} />
            Username
          </label>
          <input
            id="mysql-user"
            type="text"
            value={mysqlUser}
            onChange={(e) => setMysqlUser(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-[#FEFAE0] border border-[#606C38]/30 rounded-lg focus:ring-2 focus:ring-[#BC6C25]/50 focus:border-[#BC6C25] outline-none text-[#283618] placeholder-[#606C38]/40"
            placeholder="root"
          />
        </div>

        <div className="relative">
          <label htmlFor="mysql-password" className="block text-xs font-bold text-[#606C38] mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
            <Database size={12} />
            Password
          </label>
          <div className="relative">
            <input
              id="mysql-password"
              type={showPassword ? "text" : "password"}
              value={mysqlPassword}
              onChange={(e) => setMysqlPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FEFAE0] border border-[#606C38]/30 rounded-lg focus:ring-2 focus:ring-[#BC6C25]/50 focus:border-[#BC6C25] outline-none text-[#283618] placeholder-[#606C38]/40 pr-10"
              placeholder="password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#606C38]/50 hover:text-[#BC6C25] transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="mysql-database" className="block text-xs font-bold text-[#606C38] mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
          <Database size={12} />
          Database
        </label>
        <input
          id="mysql-database"
          type="text"
          value={mysqlDatabase}
          onChange={(e) => setMysqlDatabase(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-[#FEFAE0] border border-[#606C38]/30 rounded-lg focus:ring-2 focus:ring-[#BC6C25]/50 focus:border-[#BC6C25] outline-none text-[#283618] placeholder-[#606C38]/40"
          placeholder="database"
        />
      </div>

      {dockerStatus && (
        <div className="text-xs text-[#BC6C25] font-medium bg-[#BC6C25]/5 px-3 py-2 rounded-lg border border-[#BC6C25]/20">
          {dockerStatus}
        </div>
      )}

      {error && (
        <div className="text-xs text-red-600 font-medium bg-red-50 px-3 py-2 rounded-lg border border-red-200 flex items-start gap-2">
          <XCircle size={14} className="shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 px-4 bg-[#BC6C25] hover:bg-[#BC6C25]/90 text-white text-sm font-bold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wide"
      >
        {loading ? "Connecting..." : "Connect"}
      </button>
    </form>
  );
}
