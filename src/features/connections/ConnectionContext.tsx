import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { listen } from "@tauri-apps/api/event";
import { connectDb, spinUpDocker } from "../../api/commands";
import { DbDriver, RECENTS_KEY, RecentConnection, deriveFromConnString, pickColor } from "./types";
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
  const { switchView } = useGlobalView();

  // --- STATE DEFINITIONS ---
  const [driver, setDriver] = useState<DbDriver>("postgres");

  // Postgres
  const [pgConn, setPgConn] = useState("");
  const [postgresHost, setPostgresHost] = useState("");
  const [postgresPort, setPostgresPort] = useState("5432");
  const [postgresUser, setPostgresUser] = useState("postgres");
  const [postgresPassword, setPostgresPassword] = useState("");
  const [postgresDatabase, setPostgresDatabase] = useState("postgres");

  // Redis
  const [redisHost, setRedisHost] = useState("");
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
  const [recentConnections, setRecentConnections] = useState<RecentConnection[]>([]);

  // Load recents
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECENTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RecentConnection[];
        if (Array.isArray(parsed)) setRecentConnections(parsed);
      }
    } catch { /* ignore */ }
  }, []);

  const saveConnection = (driver: DbDriver, str: string) => {
    try {
      const { name, detail } = deriveFromConnString(str);
      const newEntry: RecentConnection = {
        id: crypto.randomUUID(),
        name,
        detail,
        connectionString: str,
        driver,
        color: pickColor(recentConnections.length),
      };
      setRecentConnections((prev) => {
        const others = prev.filter((p) => p.connectionString !== str || p.driver !== driver);
        const next = [newEntry, ...others].slice(0, 5);
        window.localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
        return next;
      });
    } catch (e) {
      console.error("Failed to save recent:", e);
    }
  };

  // --- DOCKER EVENT LISTENER ---
  useEffect(() => {
    const unlistenStatus = listen<string>("docker-status", (event) => setDockerStatus(event.payload));
    const unlistenSuccess = listen<string>("docker-success", (event) => {
        setDockerStatus("Container Ready!");
        const msg = event.payload || ""; // Guard against null payload
        
        // Regex to parse the success message
        // Expected format: "Created postgres container 'name' on port 12345. Password: xyz"
        const portMatch = msg.match(/port (\d+)/);
        const passMatch = msg.match(/Password: (\S+)/); // \S+ captures non-whitespace chars
        
        if (portMatch && passMatch) {
            const port = portMatch[1];
            const pass = passMatch[1];
            
            if (msg.toLowerCase().includes("postgres")) {
                // 1. Update Form Fields
                setPostgresHost("localhost");
                setPostgresPort(port);
                setPostgresUser("admin"); // Default user from your Rust backend
                setPostgresPassword(pass);
                setPostgresDatabase("main_db"); // Default DB from your Rust backend
                
                // 2. Update Connection String (Optional, if you use it for display)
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
    // Postgres
    if (driver === "postgres") {
        // Prefer building from individual fields if pgConn is empty or out of sync,
        // OR just trust the individual fields if that's what the form edits.
        // If you allow raw string editing, you need a toggle. 
        // Assuming Form Fields are primary:
        const pHost = postgresHost || "localhost";
        const pPort = postgresPort || "5432";
        const pUser = postgresUser || "postgres";
        const pPass = postgresPassword || "";
        const pDb   = postgresDatabase || "postgres";
        
        // If the user manually typed a full connection string into pgConn, use it.
        // Otherwise, build it.
        if (pgConn && pgConn.includes("postgres://")) {
             return { driver, connString: pgConn.trim() };
        }
        
        const encodedPass = encodeURIComponent(pPass);
        return { 
            driver, 
            connString: `postgres://${pUser}:${encodedPass}@${pHost}:${pPort}/${pDb}` 
        };
    }

    // Redis
    if (driver === "redis") {
      const pwd = (redisPassword || "");
      const auth = pwd.length > 0 ? `:${pwd}@` : "";
      const host = (redisHost || "localhost");
      const port = (redisPort || "6379");
      const idx = (redisDbIndex || "0");
      
      return { driver, connString: `redis://${auth}${host}:${port}/${idx}` };
    }
    
    // Mongo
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
        
        // 1. Call Backend
        await connectDb(connString, backendDriver);
        console.log("Backend connected successfully!");

        // 2. Save Recent
        saveConnection(drv, connString);
        
        // 3. SWITCH VIEW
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
        // alert(`Connection Failed: ${err}`); 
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
