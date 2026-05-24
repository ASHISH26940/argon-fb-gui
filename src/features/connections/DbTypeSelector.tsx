import { useConnection } from "./ConnectionContext";
import type { DbDriver } from "./types";

const baseBtn = "px-3 py-1.5 text-sm font-medium rounded-md transition-colors border";

export function DbTypeSelector() {
  const { driver, setDriver } = useConnection();
  
  const mkClass = (d: DbDriver) =>
    d === driver
      ? `${baseBtn} bg-[#BC6C25] text-white border-[#BC6C25]`
      : `${baseBtn} bg-[#FEFAE0] text-[#606C38] border-[#606C38] hover:bg-zinc-200`;

  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className={mkClass("postgres")} onClick={() => setDriver("postgres")}>
        Postgres
      </button>
      <button type="button" className={mkClass("redis")} onClick={() => setDriver("redis")}>
        Redis
      </button>
      <button type="button" className={mkClass("mysql")} onClick={() => setDriver("mysql")}>
        MySQL
      </button>
      <button type="button" className={mkClass("sqlite")} onClick={() => setDriver("sqlite")}>
        SQLite
      </button>
    </div>
  );
}
