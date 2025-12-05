import { useGlobalView } from "../../../context/GlobalContext";
import { LayoutGrid, TableProperties, LogOut } from "lucide-react";

export function Sidebar() {
  const { disconnect } = useGlobalView();

  return (
    <aside className="flex flex-col items-center justify-between w-16 p-2 border-r border-[#EBE5CE] bg-[#F9F5D7]">
      <div className="flex flex-col items-center space-y-4">
        <div className="p-2 text-[#606C38]">
           {/* Logo SVG */}
           <svg width="24" height="24" viewBox="0 0 44 54" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.0001 0.666626L0.666748 13.6666V40.3333L22.0001 53.3333L43.3334 40.3333V13.6666L22.0001 0.666626Z" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M0.666748 13.6666L22.0001 27.3333L43.3334 13.6666" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M22 53.3333V27.3333" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M32.6667 8.33337L11.3334 21.6667" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
           </svg>
        </div>
        <button className="w-10 h-10 flex items-center justify-center rounded bg-[#DDA15E]/20 text-[#DDA15E] transition-colors">
           <LayoutGrid className="w-6 h-6" />
        </button>
        <button className="w-10 h-10 flex items-center justify-center rounded hover:bg-black/5 text-[#606C38] transition-colors">
           <TableProperties className="w-6 h-6" />
        </button>
      </div>
      <div className="flex flex-col items-center space-y-4">
        <button 
            onClick={disconnect}
            className="w-10 h-10 flex items-center justify-center rounded hover:bg-black/5 text-[#606C38] transition-colors"
            title="Disconnect"
        >
           <LogOut className="w-6 h-6" />
        </button>
      </div>
    </aside>
  );
}
