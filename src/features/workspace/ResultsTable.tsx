import { useWorkspace } from "./WorkspaceContext";

export function ResultsTable() {
  const { columns, results } = useWorkspace();
  
  // Show header if we have columns, even if results are empty
  // Only "truly empty" if we have neither
  const isTrulyEmpty = columns.length === 0 && results.length === 0;

  return (
    <div className="h-full flex flex-col overflow-hidden bg-white">
      <div className="px-5 py-3 border-b border-olive/10 bg-white flex items-center justify-between">
        <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-tan"></span>
            <h3 className="font-bold text-xs text-olive uppercase tracking-wider">
            Results <span className="normal-case text-olive/60 ml-2">({results.length} rows)</span>
            </h3>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-white custom-scrollbar">
        {isTrulyEmpty ? (
          <div className="h-full flex flex-col items-center justify-center text-olive/40 space-y-3">
            <div className="w-12 h-12 rounded-full bg-cream flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-tan"></div>
            </div>
            <span className="text-sm font-medium">No results to display</span>
          </div>
        ) : (
          <table className="w-full text-sm text-left border-collapse">
            <thead className="sticky top-0 bg-white shadow-sm z-10">
              <tr>
                {columns.map((header) => (
                  <th
                    key={header}
                    className="py-3 px-5 font-bold text-xs text-olive uppercase tracking-wider border-b border-olive/10 select-none bg-white"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono text-xs divide-y divide-olive/5 bg-white">
              {results.length === 0 ? (
                 <tr>
                    <td colSpan={columns.length} className="py-8 text-center text-olive/40 italic">
                        0 rows returned
                    </td>
                 </tr>
              ) : (
                  results.map((row, i) => (
                    <tr key={i} className="hover:bg-cream/30 transition-colors">
                      {columns.map((col) => (
                        <td key={`${i}-${col}`} className="py-2.5 px-5 text-dark-green whitespace-nowrap">
                          {String(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
