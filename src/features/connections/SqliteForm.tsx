import { File, XCircle } from "lucide-react";
import { useConnection } from "./ConnectionContext";

export function SqliteForm() {
  const {
    sqlitePath,
    setSqlitePath,
    loading,
    error,
    handleConnect,
  } = useConnection();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleConnect();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="sqlite-path" className="block text-xs font-bold text-[#606C38] mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
          <File size={12} />
          Database File
        </label>
        <input
          id="sqlite-path"
          type="text"
          value={sqlitePath}
          onChange={(e) => setSqlitePath(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-[#FEFAE0] border border-[#606C38]/30 rounded-lg focus:ring-2 focus:ring-[#BC6C25]/50 focus:border-[#BC6C25] outline-none text-[#283618] placeholder-[#606C38]/40 font-mono"
          placeholder="/path/to/database.sqlite"
        />
        <p className="mt-1.5 text-xs text-[#606C38]/60">
          Absolute path to a SQLite database file. Created if it doesn't exist.
        </p>
      </div>

      {error && (
        <div className="text-xs text-red-600 font-medium bg-red-50 px-3 py-2 rounded-lg border border-red-200 flex items-start gap-2">
          <XCircle size={14} className="shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !sqlitePath}
        className="w-full py-2.5 px-4 bg-[#BC6C25] hover:bg-[#BC6C25]/90 text-white text-sm font-bold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wide"
      >
        {loading ? "Connecting..." : "Connect"}
      </button>
    </form>
  );
}
