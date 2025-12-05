import { invoke } from "@tauri-apps/api/core";
import { QueryResult } from "../types/database";

// 1. Connection Commands
export const connectDb = async (connectionString: string, driver: string): Promise<string> => {
  return await invoke("connect_db", { connectionString, driver });
}

export const disconnectDb = async (): Promise<void> => {
  return await invoke("disconnect_db");
};

// 2. Query Commands
export const executeSql = async (query: string): Promise<QueryResult> => {
  return await invoke("execute_sql", { query });
};

// 3. Docker Commands
export const spinUpDocker = async (kind: string): Promise<string> => {
  // kind should be "postgres", "redis", "mongo", or "mongodb"
  return await invoke("spin_up_docker", { kind });
};

// 4. Test/Debug
export const greet = async (name: string): Promise<string> => {
  return await invoke("greet", { name });
};
