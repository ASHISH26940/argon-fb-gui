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

  // Mongo State
  mongoUri: string;
  setMongoUri: (val: string) => void;
  mongoHost: string;
  setMongoHost: (val: string) => void;
  mongoPort: string;
  setMongoPort: (val: string) => void;
  mongoAuthDb: string;
  setMongoAuthDb: (val: string) => void;
  mongoUser: string;
  setMongoUser: (val: string) => void;
  mongoPassword: string;
  setMongoPassword: (val: string) => void;

  loading: boolean;
  dockerStatus: string;
  error: string;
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

  // Mongo
  const [mongoUri, setMongoUri] = useState("");
  const [mongoHost, setMongoHost] = useState("");
  const [mongoPort, setMongoPort] = useState("27017");
  const [mongoAuthDb, setMongoAuthDb] = useState("admin");
  const [mongoUser, setMongoUser] = useState("");
  const [mongoPassword, setMongoPassword] = useState("");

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

            } else if (msg.toLowerCase().includes("mongo")) {
                setMongoHost("localhost");
                setMongoPort(port);
                setMongoUser("admin");
                setMongoPassword(pass);
                setMongoAuthDb("main_db");
                
                setMongoUri(`mongodb://admin:${pass}@localhost:${port}/main_db`);
                setDriver("mongodb");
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

    const uri = (mongoUri || "").trim();
    if (uri) return { driver: "mongodb" as DbDriver, connString: uri };

    const user = (mongoUser || "");
    const pass = (mongoPassword || "");
    const cred = user && pass ? `${user}:${pass}@` : "";
    const host = (mongoHost || "localhost");
    const port = (mongoPort || "27017");
    const db = (mongoAuthDb || "admin");

    return {
      driver: "mongodb" as DbDriver,
      connString: `mongodb://${cred}${host}:${port}/${db}`,
    };
  };
  
  const handleConnect = async () => {
    console.log("Attempting to connect...");
    setLoading(true);
    setError("");

    try {
        const { driver: drv, connString } = buildConnectionForCurrentDriver();
        console.log(`Driver: ${drv}, String: ${connString}`);

        if (!connString) {
            throw new Error("Connection string is empty.");
        }

        const backendDriver = drv === "mongodb" ? "mongo" : drv;
        
        await connectDb(connString, backendDriver);
        setConnectionString(connString);
        setGlobalDriver(drv === "mongodb" ? "mongo" : drv);

        console.log(`Switching view to: ${drv}`);
        if (drv === "redis") {
            switchView("redis");
        } else if (drv === "mongodb" || drv === "mongo") {
            switchView("mongo");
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
    mongoUri, setMongoUri, mongoHost, setMongoHost, mongoPort, setMongoPort, mongoAuthDb, setMongoAuthDb, mongoUser, setMongoUser, mongoPassword, setMongoPassword,
    
    loading, dockerStatus, error,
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
