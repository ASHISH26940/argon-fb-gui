import { Database, Loader2 } from "lucide-react";
import { useConnection } from "./ConnectionContext";

export function DevModeCard() {
  const { loading, dockerStatus, driver, handleDockerSpinUp } = useConnection();

  const config = {
    postgres: {
      label: "Postgres",
      desc: "Quickly start a local Postgres container.",
      btn: "Spin up Postgres",
    },
    redis: {
      label: "Redis",
      desc: "Quickly start a local Redis Stack container.",
      btn: "Spin up Redis",
    },
    mongodb: {
      label: "MongoDB",
      desc: "Quickly start a local MongoDB container.",
      btn: "Spin up MongoDB",
    },
    mongo: { // Alias
      label: "MongoDB",
      desc: "Quickly start a local MongoDB container.",
      btn: "Spin up MongoDB",
    },
  }[driver] || {
    label: "Database",
    desc: "Start a local database container.",
    btn: "Spin up Container",
  };

  return (
    <div className="bg-white border border-[#606C38]/20 rounded-xl shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h3 className="text-base font-bold text-[#283618] uppercase tracking-wide">
          {config.label} Dev Mode
        </h3>
        <p className="text-sm text-[#606C38]">
          {config.desc}
        </p>
      </div>

      <div className="flex-shrink-0">
        {!loading ? (
          <button
            type="button"
            onClick={handleDockerSpinUp}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 border border-[#606C38]/30 text-sm font-bold rounded-lg shadow-sm text-[#283618] bg-[#FEFAE0] hover:bg-white hover:text-[#BC6C25] hover:border-[#BC6C25] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#BC6C25] transition-all uppercase tracking-wide"
          >
            <Database className="w-4 h-4 mr-2" />
            {config.btn}
          </button>
        ) : (
          <div className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 border border-[#606C38]/20 text-sm font-medium rounded-lg text-[#606C38] bg-[#FEFAE0] cursor-wait">
            <Loader2 className="animate-spin w-4 h-4 text-[#BC6C25] mr-2" />
            {dockerStatus || "Processing..."}
          </div>
        )}
      </div>
    </div>
  );
}
