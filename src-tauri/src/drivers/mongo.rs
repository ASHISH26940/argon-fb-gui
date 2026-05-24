use async_trait::async_trait;
use mongodb::{Client, options::ClientOptions, bson::Document};
use crate::models::result::QueryResult;
use super::DatabaseDriver;
use std::collections::{HashMap, HashSet};

pub struct MongoDriver {
    client: Option<Client>,
    db_name: String,
}

#[allow(clippy::new_without_default)]
impl MongoDriver {
    pub fn new() -> Self {
        Self { client: None, db_name: "test".to_string() }
    }
}

#[async_trait]
impl DatabaseDriver for MongoDriver {
    async fn connect(&mut self, connection_string: &str) -> Result<(), String> {
        let options = ClientOptions::parse(connection_string).await.map_err(|e| e.to_string())?;
        self.db_name = options.default_database.clone().unwrap_or("test".to_string());
        let client = Client::with_options(options).map_err(|e| e.to_string())?;
        self.client = Some(client);
        Ok(())
    }

    async fn disconnect(&mut self) -> Result<(), String> {
        self.client = None;
        Ok(())
    }

    async fn execute(&self, query: &str) -> Result<QueryResult, String> {
        let client = self.client.as_ref().ok_or("Not connected")?;
        let db = client.database(&self.db_name);

        let command_doc: Document = serde_json::from_str::<serde_json::Value>(query)
            .map_err(|e| format!("Invalid JSON command. Use {{ \"find\": \"collection\" }}. Error: {}", e))
            .and_then(|v| mongodb::bson::to_document(&v).map_err(|e| e.to_string()))?;

        let result = db.run_command(command_doc).await.map_err(|e| e.to_string())?;

        let docs = if let Ok(cursor) = result.get_document("cursor") {
            cursor.get_array("firstBatch").ok().map(|arr| {
                arr.iter().filter_map(|b| b.as_document().cloned()).collect::<Vec<_>>()
            }).unwrap_or(vec![result])
        } else {
            vec![result]
        };

        if docs.is_empty() {
            return Ok(QueryResult::empty());
        }

        let mut columns_set = HashSet::new();
        for d in &docs {
            for k in d.keys() {
                columns_set.insert(k.clone());
            }
        }
        let mut columns: Vec<String> = columns_set.into_iter().collect();
        columns.sort();

        let mut rows = Vec::new();
        for d in docs {
            let mut row_map = HashMap::new();
            for col in &columns {
                let val_str = d.get(col).map(|v| v.to_string()).unwrap_or("".to_string());
                row_map.insert(col.clone(), val_str);
            }
            rows.push(row_map);
        }

        Ok(QueryResult {
            columns,
            rows,
            rows_affected: 0,
        })
    }

}
