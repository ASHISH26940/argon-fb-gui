use async_trait::async_trait;
use sqlx::{
    sqlite::{SqlitePoolOptions, SqliteRow},
    Column, Row, ValueRef,
};
use std::collections::HashMap;
use crate::models::result::QueryResult;
use super::DatabaseDriver;

#[derive(Default)]
pub struct SqliteDriver {
    pool: Option<sqlx::Pool<sqlx::Sqlite>>,
}

impl SqliteDriver {
    pub fn new() -> Self {
        Self::default()
    }
}

#[async_trait]
impl DatabaseDriver for SqliteDriver {
    async fn connect(&mut self, connection_string: &str) -> Result<(), String> {
        let pool = SqlitePoolOptions::new()
            .max_connections(1)
            .connect(connection_string)
            .await
            .map_err(|e| e.to_string())?;
        self.pool = Some(pool);
        Ok(())
    }

    async fn disconnect(&mut self) -> Result<(), String> {
        if let Some(pool) = &self.pool {
            pool.close().await;
        }
        self.pool = None;
        Ok(())
    }

    async fn execute(&self, query: &str) -> Result<QueryResult, String> {
        let pool = self.pool.as_ref().ok_or("Not connected")?;

        let rows = sqlx::query(query)
            .fetch_all(pool)
            .await
            .map_err(|e| e.to_string())?;

        if rows.is_empty() {
            return Ok(QueryResult::empty());
        }

        let columns: Vec<String> = rows[0]
            .columns()
            .iter()
            .map(|f| f.name().to_string())
            .collect();

        let mut results = Vec::new();

        for row in rows {
            let mut row_map = HashMap::new();
            for col in &columns {
                let value_str = get_value_as_string(&row, col);
                row_map.insert(col.clone(), value_str);
            }
            results.push(row_map);
        }

        Ok(QueryResult {
            columns,
            rows: results,
            rows_affected: 0,
        })
    }
}

fn get_value_as_string(row: &SqliteRow, col_name: &str) -> String {
    let raw_value = row.try_get_raw(col_name);
    if let Ok(val) = raw_value {
        if val.is_null() {
            return "NULL".to_string();
        }
    } else {
        return "NULL".to_string();
    }

    if let Ok(s) = row.try_get::<String, _>(col_name) {
        return s;
    }

    if let Ok(i) = row.try_get::<i64, _>(col_name) {
        return i.to_string();
    }

    if let Ok(f) = row.try_get::<f64, _>(col_name) {
        return f.to_string();
    }

    "Error".to_string()
}
