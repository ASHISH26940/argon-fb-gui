// src/features/connections/types.ts
import { ConnectionConfig } from "../../types/database";

export type DbDriver = ConnectionConfig["driver"];

export type RecentConnection = {
  id: string;
  name: string;
  detail: string;
  connectionString: string;
  driver: DbDriver;
  color: string;
};

export const RECENTS_KEY = "argon_recent_connections_v1";

export const PALETTE = ["#606C38", "#BC6C25", "#283618"];

export function pickColor(i: number) {
  return PALETTE[i % PALETTE.length];
}

export function deriveFromConnString(connString: string) {
  try {
    // Basic heuristics for display names
    if (connString.startsWith("redis://")) {
        return { name: "Redis Instance", detail: connString };
    }
    const url = new URL(connString);
    const dbName = url.pathname.replace(/^\//, "") || "database";
    return {
      name: dbName,
      detail: `${url.username || "user"}@${url.hostname}:${url.port || "default"}`,
    };
  } catch {
    return { name: "Connection", detail: connString };
  }
}
