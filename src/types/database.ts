export interface QueryResult {
  columns: string[];
  // FIX: It should be an ARRAY of Record<string, any>
  // Each item in the array is one row from the DB
  rows: Record<string, any>[]; 
  rows_affected: number;
}


export type ConnectionSource = 
  | { type: "Manual" }
  | { type: "LocalDocker"; details: { container_id: string; port_mapping: number } }
  | { type: "CloudMumbai"; details: { instance_id: string; private_ip: string; status: string } };


export interface ConnectionConfig {
  id: string;
  name: string;
  driver: "postgres" | "redis" | "mongo" | "mongodb";
  connection_string: string;
  source: ConnectionSource;
}