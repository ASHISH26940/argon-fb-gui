use tauri::State;
use crate::AppState;
use crate::drivers::{DatabaseDriver, postgres::PostgresDriver, redis::RedisDriver, mongo::MongoDriver};
use serde::{Serialize, Deserialize};

// --- Data Models (Requested by User) ---

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(tag = "type", content = "details")]
pub enum ConnectionSource {
    Manual,
    LocalDocker {
        container_id: String,
        port_mapping: u16,
    },
    CloudMumbai {
        instance_id: String,
        private_ip: String,
        status: String,
    },
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ConnectionConfig {
    pub id: String,
    pub name: String,
    pub driver: String,
    pub connection_string: String,
    pub source: ConnectionSource,
}

#[derive(Deserialize, Debug)]
pub struct TestConnectionRequest {
    pub connection_string: String,
}

