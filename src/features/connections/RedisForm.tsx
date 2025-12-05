import { Server, Database } from "lucide-react";
import { useConnection } from "./ConnectionContext";

export function RedisForm() {
  const { 
    redisHost, setRedisHost,
    redisPort, setRedisPort,
    redisPassword, setRedisPassword,
    redisDbIndex, setRedisDbIndex,
    loading, handleConnect 
  } = useConnection();

  return (
    <div data-db-form="redis" className="space-y-4">
      <div>
        <label className="block text-sm font-bold text-[#283618] mb-2 uppercase tracking-wider">
          Redis Connection Details
        </label>
        <div className="flex items-center gap-3">
          {/* Host Input Group */}
          <div className="relative flex-grow-[2]">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Server className="h-4 w-4 text-[#DDA15E]" />
            </div>
            <input
              type="text"
              placeholder="Host (e.g. localhost)"
              value={redisHost}
              onChange={(e) => setRedisHost(e.target.value)}
              className="block w-full rounded-lg border-[#DDA15E]/30 bg-[#FEFAE0]/50 text-[#283618] shadow-sm focus:border-[#BC6C25] focus:ring-[#BC6C25] sm:text-sm pl-10 py-3 font-mono placeholder-[#606C38]/40"
            />
          </div>

          {/* Port Input Group */}
          <div className="relative flex-grow-[1] max-w-[120px]">
            <input
              type="text"
              placeholder="6379"
              value={redisPort}
              onChange={(e) => setRedisPort(e.target.value)}
              className="block w-full rounded-lg border-[#DDA15E]/30 bg-[#FEFAE0]/50 text-[#283618] shadow-sm focus:border-[#BC6C25] focus:ring-[#BC6C25] sm:text-sm px-3 py-3 font-mono placeholder-[#606C38]/40 text-center"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Password Input */}
        <div className="relative flex-grow">
           <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Database className="h-4 w-4 text-[#DDA15E]" /> 
           </div>
          <input
            type="password"
            placeholder="Password (Optional)"
            value={redisPassword}
            onChange={(e) => setRedisPassword(e.target.value)}
            className="block w-full rounded-lg border-[#DDA15E]/30 bg-[#FEFAE0]/50 text-[#283618] shadow-sm focus:border-[#BC6C25] focus:ring-[#BC6C25] sm:text-sm pl-10 py-3 font-mono placeholder-[#606C38]/40"
          />
        </div>

        {/* DB Index Input */}
        <div className="relative w-20">
          <input
            type="text"
            placeholder="DB 0"
            value={redisDbIndex}
            onChange={(e) => setRedisDbIndex(e.target.value)}
            className="block w-full rounded-lg border-[#DDA15E]/30 bg-[#FEFAE0]/50 text-[#283618] shadow-sm focus:border-[#BC6C25] focus:ring-[#BC6C25] sm:text-sm px-3 py-3 font-mono placeholder-[#606C38]/40 text-center"
            title="Database Index"
          />
        </div>

        <button
          type="button"
          onClick={handleConnect}
          disabled={loading || !redisHost}
          className="flex-shrink-0 inline-flex items-center justify-center px-6 py-3 border border-transparent text-sm font-bold rounded-lg shadow-sm text-[#FEFAE0] bg-[#BC6C25] hover:bg-[#DDA15E] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#BC6C25] disabled:opacity-60 disabled:cursor-not-allowed transition-all active:scale-95 uppercase tracking-wide"
        >
          {loading ? "..." : "Connect"}
        </button>
      </div>
    </div>
  );
}
