import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { listen } from "@tauri-apps/api/event";
import { connectDb, spinUpDocker } from "../../api/commands";
import { DbDriver, RECENTS_KEY, RecentConnection, deriveFromConnString, pickColor } from "./types";
import { useGlobalView } from "../../context/GlobalContext";

interface ConnectionContextValue {
  driver: DbDriver;
  setDriver: (driver: DbDriver) => void;
  pgConn: string;
  setPgConn: (val: string) => void;
  redisHost: string;
  setRedisHost: (val: string) => void;
  redisPort: string;
  setRedisPort: (val: string) => void;
  redisPassword: string;
  setRedisPassword: (val: string) => void;
  redisDbIndex: string;
  setRedisDbIndex: (val: string) => void;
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

  // --- INITIALIZE ALL WITH EMPTY STRINGS "" ---
  const [driver, setDriver] = useState<DbDriver>("postgres");
  const [pgConn, setPgConn] = useState(""); 

  // Redis
  const [redisHost, setRedisHost] = useState("");
  const [redisPort, setRedisPort] = useState("6379");
  const [redisPassword, setRedisPassword] = useState(""); // Fixed: Was likely undefined before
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

  useEffect(() => {
    const unlistenStatus = listen<string>("docker-status", (event) => setDockerStatus(event.payload));
    const unlistenSuccess = listen<string>("docker-success", (event) => {
        setDockerStatus("Container Ready!");
        const msg = event.payload || ""; // Guard against null payload
        const portMatch = msg.match(/port (\d+)/);
        const passMatch = msg.match(/Password: (\w+)/);
        
        if (portMatch && passMatch) {
            const port = portMatch[1];
            const pass = passMatch[2];
            
            if (msg.toLowerCase().includes("postgres")) {
                setPgConn(`postgres://admin:${pass}@localhost:${port}/main_db`);
                setDriver("postgres");
            } else if (msg.toLowerCase().includes("redis")) {
                setRedisHost("localhost");
                setRedisPort(port);
                setRedisPassword(pass);
                setDriver("redis");
            } else if (msg.toLowerCase().includes("mongo")) {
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
    // --- SAFE GUARDS FOR TRIM() ---
    if (driver === "postgres") {
        return { driver, connString: (pgConn || "").trim() };
    }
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
        alert(`Connection Failed: ${err}`); // Keep this until fixed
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
