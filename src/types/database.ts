export interface QueryResult {
  columns: string[];
  rows: Record<string, any>[];
  rows_affected: number;
}

export interface ConnectionConfig {
  id: string;
  name: string;
  driver: "postgres" | "redis" | "mysql" | "sqlite";
  connection_string: string;
}