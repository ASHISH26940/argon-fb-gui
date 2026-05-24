import { Database } from "lucide-react";
import { useConnection } from "./ConnectionContext";
import { useEffect } from "react";
import { detectContainers } from "../../api/commands";

export function MongoForm() {
  const { mongoUri, setMongoUri, setMongoHost, setMongoPort, loading, handleConnect } = useConnection();

  // Auto-detect running Mongo containers and fill port
  useEffect(() => {
    detectContainers().then((containers) => {
      const mongo = containers.find((c) => c.driver === "mongo");
      if (mongo) {
        setMongoHost(mongo.host);
        setMongoPort(String(mongo.port));
      }
    }).catch(() => {});
  }, [setMongoHost, setMongoPort]);

  return (
    <div data-db-form="mongodb">
      <label htmlFor="connection-string-mongodb" className="block text-sm font-bold text-[#283618] mb-2 uppercase tracking-wider">
        MongoDB Connection String
      </label>
      <div className="flex items-center gap-3">
        <div className="relative flex-grow">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Database className="h-4 w-4 text-[#DDA15E]" />
          </div>
          <input
            id="connection-string-mongodb"
            type="text"
            placeholder="mongodb+srv://user:password@cluster.mongodb.net/database"
            value={mongoUri}
            onChange={(e) => setMongoUri(e.target.value)}
            className="block w-full rounded-lg border-[#DDA15E]/30 bg-[#FEFAE0]/50 text-[#283618] shadow-sm focus:border-[#BC6C25] focus:ring-[#BC6C25] sm:text-sm pl-10 py-3 font-mono placeholder-[#606C38]/40"
          />
        </div>
        <button
          type="button"
          onClick={handleConnect}
          disabled={loading || !mongoUri}
          className="flex-shrink-0 inline-flex items-center justify-center px-6 py-3 border border-transparent text-sm font-bold rounded-lg shadow-sm text-[#FEFAE0] bg-[#BC6C25] hover:bg-[#DDA15E] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#BC6C25] disabled:opacity-60 disabled:cursor-not-allowed transition-all active:scale-95 uppercase tracking-wide"
        >
          {loading ? "..." : "Connect"}
        </button>
      </div>
      
      <div className="mt-2 text-center">
         <button type="button" className="text-xs text-[#606C38] hover:text-[#BC6C25] underline decoration-dotted">
            Configure manually (Host, Port, Auth)...
         </button>
      </div>
    </div>
  );
}
