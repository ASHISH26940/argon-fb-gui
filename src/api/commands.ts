import { invoke } from "@tauri-apps/api/core";
import { QueryResult } from "../types/database";

export const connectDb=async(connectionString:string,driver:string):Promise<string>=>{
    return await invoke("connect_db",{connectionString,driver});
}

export const disconnectDb = async (): Promise<void> => {
  return await invoke("disconnect_db");
};

// 2. Query Commands
export const executeSql = async (query: string): Promise<QueryResult> => {
  return await invoke("execute_sql", { query });
};

export const spinUpDocker = async (): Promise<string> => {
  // This will now trigger the background work.
  // The UI should NOT block heavily on this, but we can await the final result
  // if we want the return value, OR rely on the events below.
  return await invoke("spin_up_docker");
};

// 4. Test/Debug
export const greet = async (name: string): Promise<string> => {
  return await invoke("greet", { name });
};