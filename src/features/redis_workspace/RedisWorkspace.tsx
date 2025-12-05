import { RedisProvider } from "./RedisContext";
import { Sidebar } from "./ui/Sidebar";
import { Explorer } from "./ui/Explorer";
import { CommandPane } from "./ui/CommandPane";

export function RedisWorkspace() {
  return (
    <RedisProvider>
      <div className="flex h-screen w-full font-sans text-[#283618] bg-[#FEFAE0]">
        <Sidebar />
        <Explorer />
        <CommandPane />
      </div>
    </RedisProvider>
  );
}
