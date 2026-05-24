import { invoke } from "@tauri-apps/api/core";
import { QueryResult } from "../types/database";

export const connectDb = async (connectionString: string, driver: string): Promise<string> => {
  return await invoke("connect_db", { connectionString, driver });
}

export const executeSql = async (query: string): Promise<QueryResult> => {
  return await invoke("execute_sql", { query });
};

export const spinUpDocker = async (kind: string): Promise<string> => {
  return await invoke("spin_up_docker", { kind });
};

export interface DetectedContainer {
  driver: string;
  host: string;
  port: number;
  container_name: string;
}

export const detectContainers = async (): Promise<DetectedContainer[]> => {
  return await invoke("detect_containers");
};

export const loadSavedConnections = async (): Promise<string[]> => {
  return await invoke("load_saved_connections");
};

export const saveConnection = async (connectionString: string): Promise<void> => {
  return await invoke("save_connection", { connectionString });
};

export const removeConnection = async (connectionString: string): Promise<void> => {
  return await invoke("remove_connection", { connectionString });
};

export function connStringToDriver(conn: string): string {
  const scheme = conn.split("://")[0] || "";
  return scheme === "postgres" ? "postgres" : scheme === "redis" ? "redis" : scheme === "mysql" ? "mysql" : "sqlite";
}
