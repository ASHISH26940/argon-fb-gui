use async_trait::async_trait;
use redis::{Client, aio::MultiplexedConnection, Value};
use crate::models::result::QueryResult;
use super::DatabaseDriver;
use std::collections::HashMap;

pub struct RedisDriver {
    connection: Option<MultiplexedConnection>,
    client: Option<Client>,
}

impl RedisDriver {
    pub fn new() -> Self {
        Self { connection: None, client: None }
    }

    // Helper to convert any Redis Value leaf node to a String
    fn value_to_string(&self, val: &Value) -> String {
        match val {
            Value::Nil => "nil".to_string(),
            Value::Int(i) => i.to_string(),
            Value::BulkString(bytes) => String::from_utf8_lossy(bytes).to_string(),
            Value::SimpleString(s) => s.clone(),
            Value::Okay => "OK".to_string(),
            Value::Double(f) => f.to_string(),
            Value::Boolean(b) => b.to_string(),
            Value::BigNumber(n) => n.to_string(), // Requires generic BigInt handling usually, usually fmt::Display
            Value::ServerError(e) => format!("Error: {:?}", e),
            
            // Complex types - just describe them if they appear as a leaf
            Value::Array(arr) => format!("[Array: {} items]", arr.len()),
            Value::Map(items) => format!("[Map: {} items]", items.len()),
            Value::Set(items) => format!("[Set: {} items]", items.len()),
            Value::Attribute { data, .. } => self.value_to_string(data),
            Value::VerbatimString { text, .. } => text.clone(),
            Value::Push { .. } => "[Push Message]".to_string(),
        }
    }

    // Helper to transform a Redis Value into our tabular "Rows" format
    fn parse_redis_value(&self, val: Value) -> Vec<HashMap<String, String>> {
        match val {
            // 1. Scalar Values -> Single row, single "Result" column
            Value::Nil | Value::Int(_) | Value::BulkString(_) | Value::SimpleString(_) | 
            Value::Okay | Value::Double(_) | Value::Boolean(_) | Value::BigNumber(_) |
            Value::ServerError(_) | Value::VerbatimString{..} => {
                vec![self.single_col_row("Result", self.value_to_string(&val))]
            },

            // 2. Lists/Sets -> Multiple rows, "Index" and "Value" columns
            Value::Array(items) | Value::Set(items) | Value::Push { data: items, .. } => {
                items.iter().enumerate().map(|(i, item)| {
                    let mut map = HashMap::new();
                    map.insert("Index".to_string(), (i + 1).to_string());
                    map.insert("Value".to_string(), self.value_to_string(item));
                    map
                }).collect()
            },

            // 3. Maps -> Multiple rows, "Key" and "Value" columns
            Value::Map(items) => {
                items.into_iter().map(|(k, v)| {
                    let mut map = HashMap::new();
                    map.insert("Key".to_string(), self.value_to_string(&k));
                    map.insert("Value".to_string(), self.value_to_string(&v));
                    map
                }).collect()
            },
            
            // 4. Attributes -> Recurse on the actual data
            Value::Attribute { data, .. } => self.parse_redis_value(*data),
        }
    }

    fn single_col_row(&self, col: &str, val: String) -> HashMap<String, String> {
        let mut map = HashMap::new();
        map.insert(col.to_string(), val);
        map
    }
}

#[async_trait]
impl DatabaseDriver for RedisDriver {
    async fn connect(&mut self, connection_string: &str) -> Result<(), String> {
        // Connection string e.g. "redis://127.0.0.1:6379/"
        let client = Client::open(connection_string).map_err(|e| e.to_string())?;
        let conn = client.get_multiplexed_async_connection().await.map_err(|e| e.to_string())?;
        self.client = Some(client);
        self.connection = Some(conn);
        Ok(())
    }

    async fn disconnect(&mut self) -> Result<(), String> {
        self.connection = None;
        self.client = None;
        Ok(())
    }

    async fn execute(&self, query: &str) -> Result<QueryResult, String> {
        let mut conn = self.connection.clone().ok_or("Not connected")?;
        
        // Use shell-words to safely split string: SET k "value with spaces" -> ["SET", "k", "value with spaces"]
        let parts = shell_words::split(query).map_err(|e| format!("Parse error: {}", e))?;
        
        if parts.is_empty() { return Ok(QueryResult::empty()); }

        let cmd_name = &parts[0];
        let args = &parts[1..];

        let mut cmd = redis::cmd(cmd_name);
        for arg in args {
            cmd.arg(arg);
        }

        let value: Value = cmd.query_async(&mut conn).await.map_err(|e| e.to_string())?;
        
        // Dynamically determine column names based on the result structure
        let (columns, rows) = match &value {
             Value::Map(_) => (vec!["Key".to_string(), "Value".to_string()], self.parse_redis_value(value)),
             Value::Array(_) | Value::Set(_) | Value::Push{..} => (vec!["Index".to_string(), "Value".to_string()], self.parse_redis_value(value)),
             _ => (vec!["Result".to_string()], self.parse_redis_value(value)),
        };

        Ok(QueryResult {
            columns,
            rows,
            rows_affected: 0,
        })
    }

    async fn get_tables(&self) -> Result<Vec<String>, String> {
        // Redis has no tables. We could return "Keys" but querying all keys is dangerous.
        // Returning empty lets the frontend handle it (maybe showing a "Key Search" input instead).
        Ok(vec![]) 
    }
}
