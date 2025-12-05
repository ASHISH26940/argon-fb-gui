import { createContext, useContext, useState, ReactNode } from "react";

interface RedisContextValue {
  query: string;
  setQuery: (q: string) => void;
  selectedKey: string | null;
  setSelectedKey: (k: string | null) => void;
  keys: { key: string; type: string }[];
  runQuery: () => void;
  prettify: boolean;
  setPrettify: (v: boolean) => void;
}

const RedisContext = createContext<RedisContextValue | null>(null);

export function RedisProvider({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState<string>("HGETALL user:1001"); // <--- ENSURE STRING
  const [selectedKey, setSelectedKey] = useState<string | null>("user:1001");
  const [prettify, setPrettify] = useState<boolean>(false); // <--- ENSURE BOOLEAN
  
  // Mock data for now
  const keys = [
    { key: "user:1001", type: "hash" },
    { key: "session:xyz", type: "string" },
    { key: "products:featured", type: "zset" },
    { key: "queue:jobs", type: "list" },
  ];

  const runQuery = () => {
    console.log("Running query:", query);
    // Logic to execute command via backend would go here
  };

  return (
    <RedisContext.Provider value={{ query, setQuery, selectedKey, setSelectedKey, keys, runQuery, prettify, setPrettify }}>
      {children}
    </RedisContext.Provider>
  );
}

export function useRedis() {
  const ctx = useContext(RedisContext);
  if (!ctx) throw new Error("useRedis must be used within RedisProvider");
  return ctx;
}
