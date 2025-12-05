import { useState} from "react";
import { useWorkspace } from "./WorkspaceContext";

export function ResultsTable() {
  const { columns, results, prepareCellUpdate } = useWorkspace();

  const [editingCell, setEditingCell] = useState<{
    rowIndex: number;
    col: string;
    originalValue: any; // Track original to detect type
  } | null>(null);
  
  const [tempValue, setTempValue] = useState<string>("");

  const isTrulyEmpty = columns.length === 0 && results.length === 0;

  const startEdit = (rowIndex: number, col: string) => {
    // Prevent editing ID
    if (col.toLowerCase() === "id") return;

    const row = results[rowIndex] || {};
    const val = row[col];

    setEditingCell({ 
        rowIndex, 
        col, 
        originalValue: val 
    });
    
    // Initialize temp value
    setTempValue(val === null ? "" : String(val));
  };

  const commitEdit = () => {
    if (!editingCell) return;
    prepareCellUpdate(editingCell.rowIndex, editingCell.col, tempValue);
    setEditingCell(null);
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLInputElement | HTMLSelectElement> = (e) => {
    if (e.key === "Enter") {
      commitEdit();
    } else if (e.key === "Escape") {
      setEditingCell(null);
    }
  };

  // Helper to determine input type based on value
  // (Since we receive everything as strings/json from backend mostly, we try to infer)
  const renderInput = () => {
    if (!editingCell) return null;
    
    const val = editingCell.originalValue;
    
    // 1. BOOLEAN (True/False/1/0)
    if (typeof val === 'boolean' || val === "true" || val === "false") {
        return (
            <select
                autoFocus
                value={tempValue}
                onChange={(e) => {
                    setTempValue(e.target.value);
                    // Auto-commit dropdowns for better UX? Or require Enter. 
                    // Let's keep it manual (Enter/Blur) to be safe, or just focus input.
                }}
                onBlur={commitEdit}
                onKeyDown={handleKeyDown}
                className="w-full -ml-1 -my-1 px-1 py-0.5 text-sm font-mono bg-white border border-copper rounded shadow-sm outline-none text-olive h-7"
            >
                <option value="true">true</option>
                <option value="false">false</option>
            </select>
        );
    }

    // 2. NUMERIC (Check if it parses as number and isn't empty string)
    // We use type="number" to enforce numeric input
    // Simple check: !isNaN and not boolean
    const isNumeric = !isNaN(Number(val)) && typeof val !== 'boolean' && val !== "" && val !== "true" && val !== "false";
    
    if (isNumeric) {
        return (
             <input
                autoFocus
                type="number"
                step="any" // Allow decimals
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                onBlur={commitEdit}
                onKeyDown={handleKeyDown}
                className="w-full -ml-1 -my-1 px-1 py-0.5 text-sm font-mono bg-white border border-copper rounded shadow-sm outline-none text-olive"
            />
        );
    }

    // 3. DEFAULT (Text)
    return (
        <input
            autoFocus
            type="text"
            value={tempValue}
            onChange={(e) => setTempValue(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={handleKeyDown}
            className="w-full -ml-1 -my-1 px-1 py-0.5 text-sm font-mono bg-white border border-copper rounded shadow-sm outline-none text-olive"
        />
    );
  };


  if (isTrulyEmpty) {
      // ... (Existing Empty State Code) ...
      return (
      <div className="h-full w-full flex flex-col bg-cream/30">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-olive/10">
          <span className="w-2 h-2 rounded-full bg-orange-400"></span>
          <h3 className="font-bold text-xs text-olive uppercase tracking-wider">
            RESULTS <span className="text-olive/50 ml-1">(0 rows)</span>
          </h3>
        </div>
        <div className="flex-1 flex items-center justify-center text-sm text-olive/40 italic font-mono">
          0 rows returned
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col bg-white">
      {/* Header */}
      <div className="flex items-center gap-2 px-5 py-3 border-b border-olive/10 bg-cream/30 shrink-0">
        <span className="w-2 h-2 rounded-full bg-orange-400"></span>
        <h3 className="font-bold text-xs text-olive uppercase tracking-wider">
          RESULTS <span className="text-olive/50 ml-1">({results.length} rows)</span>
        </h3>
      </div>

      {/* Table Container */}
      <div className="flex-1 overflow-auto">
        <table className="min-w-full text-left border-collapse">
          <thead className="bg-white sticky top-0 z-10 shadow-sm">
            <tr>
              {columns.map((header) => (
                <th
                  key={header}
                  className="px-5 py-3 text-xs font-bold text-olive/60 uppercase tracking-wider border-b-2 border-olive/5 whitespace-nowrap bg-white"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-olive/5 font-mono text-sm">
            {results.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length || 1}
                  className="px-5 py-10 text-center text-olive/40 italic"
                >
                  0 rows returned
                </td>
              </tr>
            ) : (
              results.map((row: any, rowIndex: number) => (
                <tr 
                  key={rowIndex} 
                  className="group hover:bg-olive/[0.02] transition-colors"
                >
                  {columns.map((col) => {
                    const isEditing =
                      editingCell &&
                      editingCell.rowIndex === rowIndex &&
                      editingCell.col === col;
                    
                    const cellValue = row[col];
                    const displayValue = cellValue === null ? "NULL" : String(cellValue);
                    const isNull = cellValue === null;

                    return (
                      <td
                        key={col}
                        onDoubleClick={() => startEdit(rowIndex, col)}
                        className={`px-5 py-2.5 text-olive/80 whitespace-nowrap max-w-xs truncate cursor-text ${
                          isNull ? "text-olive/40 italic" : ""
                        }`}
                        title={displayValue}
                      >
                        {isEditing ? renderInput() : displayValue}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
