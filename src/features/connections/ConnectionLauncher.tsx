import { ConnectionProvider, useConnection } from "./ConnectionContext";
import { DbTypeSelector } from "./DbTypeSelector";
import { PostgresForm } from "./PostgresForm";
import { RedisForm } from "./RedisForm";
import { MongoForm } from "./MongoForm";
import { DevModeCard } from "./DevModeCard";
import { AlertCircle } from "lucide-react";

// NOTE: removed 'onConnected' prop from here entirely as Context handles it
function ConnectionLauncherContent() {
    const { driver, error } = useConnection();
    
    return (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 sm:p-6 lg:p-8 bg-[#FEFAE0] text-[#283618] font-sans">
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
                    <div className="bg-white border border-[#606C38]/20 rounded-xl shadow-sm">
                        <div className="p-6 space-y-4">
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-[#283618] mb-2">Driver</label>
                                <DbTypeSelector />
                            </div>

                            {driver === "postgres" && <PostgresForm />}
                            {driver === "redis" && <RedisForm />}
                            {(driver === "mongodb" || driver === "mongo") && <MongoForm />}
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
