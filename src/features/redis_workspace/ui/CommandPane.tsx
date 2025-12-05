import { Play } from "lucide-react";
import { useRedis } from "../RedisContext";

export function CommandPane() {
  const { query, prettify, setPrettify } = useRedis();

  return (
    <main className="flex-1 flex flex-col bg-[#FEFAE0]">
      {/* Command Input Section */}
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-[#EBE5CE]">
          <h2 className="text-xs font-semibold tracking-wider uppercase text-[#606C38]">Redis Command</h2>
          <button className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#BC6C25] rounded-md hover:opacity-90 transition-opacity">
            <Play className="w-4 h-4 fill-current" />
            Run Query
          </button>
        </div>
        <div className="flex-1 p-4 font-mono text-sm">
          <div className="h-full w-full bg-[#F9F5D7] p-4 rounded-md border border-[#EBE5CE] overflow-auto">
             {/* Placeholder for syntax highlighted text */}
             <span className="text-[#DDA15E] font-bold">HGETALL</span> <span className="text-[#283618]">{query.split(' ').slice(1).join(' ')}</span>
          </div>
        </div>
      </div>

      {/* Results Section */}
      <div className="flex-[1.5] flex flex-col border-t border-[#EBE5CE]">
        <div className="flex items-center justify-between p-4 border-b border-[#EBE5CE]">
          <h2 className="text-xs font-semibold tracking-wider uppercase text-[#606C38]">Results (2 fields)</h2>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-[#606C38]">Prettify JSON</span>
              <button 
                role="switch" 
                aria-checked={prettify}
                onClick={() => setPrettify(!prettify)}
                className={`relative inline-flex h-6 w-10 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#BC6C25] focus:ring-offset-2 ${prettify ? 'bg-[#DDA15E]' : 'bg-[#EBE5CE]'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${prettify ? 'translate-x-5' : 'translate-x-1'}`} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 p-0 overflow-auto bg-[#F9F5D7]/30">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[#EBE5CE] bg-[#F9F5D7]">
              <tr>
                <th className="p-3 font-semibold text-[#606C38] w-1/3">Key</th>
                <th className="p-3 font-semibold text-[#606C38] w-2/3">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBE5CE]">
              <tr>
                <td className="p-3 font-mono text-[#283618] align-top bg-white/50">username</td>
                <td className="p-3 font-mono text-[#283618]">"jdoe"</td>
              </tr>
              <tr>
                <td className="p-3 font-mono text-[#283618] align-top bg-white/50">email</td>
                <td className="p-3 font-mono text-[#283618]">"john.doe@example.com"</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
