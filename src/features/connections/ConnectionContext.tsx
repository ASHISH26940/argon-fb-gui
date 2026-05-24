import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { listen } from "@tauri-apps/api/event";
import { connectDb, spinUpDocker } from "../../api/commands";
import { DbDriver } from "./types";
import { useGlobalView } from "../../context/GlobalContext";

interface ConnectionContextValue {
  driver: DbDriver;
  setDriver: (driver: DbDriver) => void;

  // Postgres State
  pgConn: string;
  setPgConn: (val: string) => void;
  postgresHost: string;
  setPostgresHost: (val: string) => void;
  postgresPort: string;
  setPostgresPort: (val: string) => void;
  postgresUser: string;
  setPostgresUser: (val: string) => void;
  postgresPassword: string;
  setPostgresPassword: (val: string) => void;
  postgresDatabase: string;
  setPostgresDatabase: (val: string) => void;

  // Redis State
  redisHost: string;
  setRedisHost: (val: string) => void;
  redisPort: string;
  setRedisPort: (val: string) => void;
  redisPassword: string;
  setRedisPassword: (val: string) => void;
  redisDbIndex: string;
  setRedisDbIndex: (val: string) => void;

  // MySQL State
  mysqlHost: string;
  setMysqlHost: (val: string) => void;
  mysqlPort: string;
  setMysqlPort: (val: string) => void;
  mysqlUser: string;
  setMysqlUser: (val: string) => void;
  mysqlPassword: string;
  setMysqlPassword: (val: string) => void;
  mysqlDatabase: string;
  setMysqlDatabase: (val: string) => void;

  // SQLite State
  sqlitePath: string;
  setSqlitePath: (val: string) => void;

  loading: boolean;
  dockerStatus: string;
  error: string;
  setError: (err: string) => void;
  handleConnect: () => void;
  handleDockerSpinUp: () => void;
}

const ConnectionContext = createContext<ConnectionContextValue | null>(null);

export function ConnectionProvider({ children }: { children: ReactNode }) {
    const { switchView, setConnectionString, setDriver: setGlobalDriver } = useGlobalView();

  const [driver, setDriver] = useState<DbDriver>("postgres");

  // Postgres
  const [pgConn, setPgConn] = useState("");
  const [postgresHost, setPostgresHost] = useState("");
  const [postgresPort, setPostgresPort] = useState("5432");
  const [postgresUser, setPostgresUser] = useState("postgres");
  const [postgresPassword, setPostgresPassword] = useState("");
  const [postgresDatabase, setPostgresDatabase] = useState("postgres");

  // Redis
  const [redisHost, setRedisHost] = useState("localhost");
  const [redisPort, setRedisPort] = useState("6379");
  const [redisPassword, setRedisPassword] = useState("");
  const [redisDbIndex, setRedisDbIndex] = useState("0");

  // MySQL
  const [mysqlHost, setMysqlHost] = useState("");
  const [mysqlPort, setMysqlPort] = useState("3306");
  const [mysqlUser, setMysqlUser] = useState("root");
  const [mysqlPassword, setMysqlPassword] = useState("");
  const [mysqlDatabase, setMysqlDatabase] = useState("");

  // SQLite
  const [sqlitePath, setSqlitePath] = useState("");

  const [loading, setLoading] = useState(false);
  const [dockerStatus, setDockerStatus] = useState("");
  const [error, setError] = useState("");

  // --- DOCKER EVENT LISTENER ---
  useEffect(() => {
    const unlistenStatus = listen<string>("docker-status", (event) => setDockerStatus(event.payload));
    const unlistenSuccess = listen<string>("docker-success", (event) => {
        setDockerStatus("Container Ready!");
        const msg = event.payload || "";

        const portMatch = msg.match(/port (\d+)/);
        const passMatch = msg.match(/Password: (\S+)/);
        
        if (portMatch) {
            const port = portMatch[1];
            const pass = passMatch ? passMatch[1] : "";
            
            if (msg.toLowerCase().includes("postgres")) {
                setPostgresHost("localhost");
                setPostgresPort(port);
                setPostgresUser("admin");
                setPostgresPassword(pass);
                setPostgresDatabase("main_db");
                setPgConn(`postgres://admin:${pass}@localhost:${port}/main_db`);
                
                setDriver("postgres");

            } else if (msg.toLowerCase().includes("redis")) {
                setRedisHost("localhost");
                setRedisPort(port);
                setRedisPassword(pass);
                setDriver("redis");

            } else if (msg.toLowerCase().includes("mysql")) {
                setMysqlHost("localhost");
                setMysqlPort(port);
                setMysqlUser("admin");
                setMysqlPassword(pass);
                setMysqlDatabase("main_db");
                setDriver("mysql");
            }
        }
        
        setDockerStatus("Waiting for DB startup (5s)...");
        setTimeout(() => setDockerStatus(""), 5000);
        setLoading(false);
    });

    return () => {
        unlistenStatus.then((f) => f());
        unlistenSuccess.then((f) => f());
    };
  }, []);

  const buildConnectionForCurrentDriver = () => {
    if (driver === "postgres") {
        const pHost = postgresHost || "localhost";
        const pPort = postgresPort || "5432";
        const pUser = postgresUser || "postgres";
        const pPass = postgresPassword || "";
        const pDb   = postgresDatabase || "postgres";

        if (pgConn && pgConn.includes("postgres://")) {
             return { driver, connString: pgConn.trim() };
        }

        const encodedPass = encodeURIComponent(pPass);
        return {
            driver,
            connString: `postgres://${pUser}:${encodedPass}@${pHost}:${pPort}/${pDb}`
        };
    }

    if (driver === "redis") {
      const pwd = (redisPassword || "");
      const auth = pwd.length > 0 ? `:${pwd}@` : "";
      const host = (redisHost || "localhost");
      const port = (redisPort || "6379");
      const idx = (redisDbIndex || "0");

      return { driver, connString: `redis://${auth}${host}:${port}/${idx}` };
    }

    if (driver === "mysql") {
      const host = (mysqlHost || "localhost");
      const port = (mysqlPort || "3306");
      const user = (mysqlUser || "root");
      const pass = encodeURIComponent(mysqlPassword || "");
      const db = (mysqlDatabase || "");
      return { driver, connString: `mysql://${user}:${pass}@${host}:${port}/${db}` };
    }

    if (driver === "sqlite") {
      return { driver, connString: sqlitePath ? `sqlite:///${sqlitePath}` : "" };
    }

    return { driver, connString: "" };
  };
  
  const handleConnect = async () => {
    setLoading(true);
    setError("");

    try {
        const { driver: drv, connString } = buildConnectionForCurrentDriver();

        if (!connString) {
            throw new Error("Connection string is empty.");
        }

        const backendDriver = drv;
        
        await connectDb(connString, backendDriver);
        setConnectionString(connString);
        setGlobalDriver(drv);

        if (drv === "redis") {
            switchView("redis");
        } else if (drv === "sqlite") {
            switchView("sqlite");
        } else if (drv === "mysql") {
            switchView("mysql");
        } else {
            switchView("postgres");
        }

    } catch (err) {
        console.error("Connection error:", err);
        setError(String(err));
    } finally {
        setLoading(false);
    }
  };

  const handleDockerSpinUp = async () => {
    setLoading(true);
    setDockerStatus("Initializing...");
    setError("");
    try {
      await spinUpDocker(driver);
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  };

  const value = {
    driver, setDriver,
    
    pgConn, setPgConn,
    postgresHost, setPostgresHost,
    postgresPort, setPostgresPort,
    postgresUser, setPostgresUser,
    postgresPassword, setPostgresPassword,
    postgresDatabase, setPostgresDatabase,

    redisHost, setRedisHost, redisPort, setRedisPort, redisPassword, setRedisPassword, redisDbIndex, setRedisDbIndex,
    mysqlHost, setMysqlHost, mysqlPort, setMysqlPort, mysqlUser, setMysqlUser, mysqlPassword, setMysqlPassword, mysqlDatabase, setMysqlDatabase,
    sqlitePath, setSqlitePath,
    
    loading, dockerStatus, error, setError,
    handleConnect, handleDockerSpinUp
  };

  return <ConnectionContext.Provider value={value}>{children}</ConnectionContext.Provider>;
}

export function useConnection() {
  const context = useContext(ConnectionContext);
  if (!context) {
    throw new Error("useConnection must be used within a ConnectionProvider");
  }
  return context;
}
