use async_trait::async_trait;
use redis::{Client, aio::MultiplexedConnection, Value};
use crate::models::result::QueryResult;
use super::DatabaseDriver;
use std::collections::HashMap;

#[derive(Default)]
pub struct RedisDriver {
    connection: Option<MultiplexedConnection>,
    client: Option<Client>,
}

impl RedisDriver {
    pub fn new() -> Self {
        Self::default()
    }

    fn value_to_string(&self, val: &Value) -> String {
        match val {
            Value::Nil => "nil".to_string(),
            Value::Int(i) => i.to_string(),
            Value::BulkString(bytes) => String::from_utf8_lossy(bytes).to_string(),
            Value::SimpleString(s) => s.clone(),
            Value::Okay => "OK".to_string(),
            Value::Double(f) => f.to_string(),
            Value::Boolean(b) => b.to_string(),
            Value::BigNumber(n) => n.to_string(),
            Value::ServerError(e) => format!("Error: {:?}", e),
            Value::Array(arr) => format!("[Array: {} items]", arr.len()),
            Value::Map(items) => format!("[Map: {} items]", items.len()),
            Value::Set(items) => format!("[Set: {} items]", items.len()),
            Value::Attribute { data, .. } => self.value_to_string(data),
            Value::VerbatimString { text, .. } => text.clone(),
            Value::Push { .. } => "[Push Message]".to_string(),
        }
    }

    fn parse_redis_value(&self, val: Value) -> Vec<HashMap<String, String>> {
        match val {
            Value::Nil | Value::Int(_) | Value::BulkString(_) | Value::SimpleString(_) | 
            Value::Okay | Value::Double(_) | Value::Boolean(_) | Value::BigNumber(_) |
            Value::ServerError(_) | Value::VerbatimString{..} => {
                vec![self.single_col_row("Result", self.value_to_string(&val))]
            },
            Value::Array(items) | Value::Set(items) | Value::Push { data: items, .. } => {
                items.iter().enumerate().map(|(i, item)| {
                    let mut map = HashMap::new();
                    map.insert("Index".to_string(), (i + 1).to_string());
                    map.insert("Value".to_string(), self.value_to_string(item));
                    map
                }).collect()
            },
            Value::Map(items) => {
                items.into_iter().map(|(k, v)| {
                    let mut map = HashMap::new();
                    map.insert("Key".to_string(), self.value_to_string(&k));
                    map.insert("Value".to_string(), self.value_to_string(&v));
                    map
                }).collect()
            },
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
        let parts = shell_words::split(query).map_err(|e| format!("Parse error: {}", e))?;
        
        if parts.is_empty() { return Ok(QueryResult::empty()); }

        let cmd_name = &parts[0];
        let args = &parts[1..];

        let mut cmd = redis::cmd(cmd_name);
        for arg in args {
            cmd.arg(arg);
        }

        let value: Value = cmd.query_async(&mut conn).await.map_err(|e| e.to_string())?;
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

}
