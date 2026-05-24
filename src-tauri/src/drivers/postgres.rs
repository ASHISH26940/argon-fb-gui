use async_trait::async_trait;
use sqlx::{
    postgres::{PgPoolOptions, PgRow},
    Column, Row, TypeInfo, ValueRef,
};
use std::collections::HashMap;
use crate::models::result::QueryResult;
use super::DatabaseDriver;
use chrono::{NaiveDate, NaiveDateTime, DateTime, Utc};
use serde_json::Value as JsonValue;

#[derive(Default)]
pub struct PostgresDriver {
    pool: Option<sqlx::Pool<sqlx::Postgres>>,
}

impl PostgresDriver {
    pub fn new() -> Self {
        Self::default()
    }
}

#[async_trait]
impl DatabaseDriver for PostgresDriver {
    async fn connect(&mut self, connection_string: &str) -> Result<(), String> {
        let pool = PgPoolOptions::new()
            .max_connections(5)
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

fn get_value_as_string(row: &PgRow, col_name: &str) -> String {
    let raw_value = row.try_get_raw(col_name);
    if let Ok(val) = raw_value {
        if val.is_null() {
            return "NULL".to_string();
        }
    } else {
        return "NULL".to_string();
    }

    let col_type = row.column(col_name).type_info().name();

    // 3. Match based on the Postgres Type Name
    match col_type {
        "BOOL" => {
            row.try_get::<bool, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "INT2" | "SMALLINT" => {
            row.try_get::<i16, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "INT4" | "INTEGER" => {
            row.try_get::<i32, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "INT8" | "BIGINT" => {
            row.try_get::<i64, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "FLOAT4" | "REAL" => {
            row.try_get::<f32, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "FLOAT8" | "DOUBLE PRECISION" => {
            row.try_get::<f64, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "NUMERIC" | "DECIMAL" => {
             row.try_get::<rust_decimal::Decimal, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "VARCHAR" | "TEXT" | "CHAR" | "BPCHAR" | "NAME" => {
             row.try_get::<String, _>(col_name).unwrap_or("Error".to_string())
        }
        "UUID" => {
             row.try_get::<uuid::Uuid, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "TIMESTAMP" => {
             row.try_get::<NaiveDateTime, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "TIMESTAMPTZ" => {
             row.try_get::<DateTime<Utc>, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "DATE" => {
             row.try_get::<NaiveDate, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "JSON" | "JSONB" => {
             row.try_get::<JsonValue, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        _ => {
            if col_type.starts_with("_") {
                 return format!("[Array: {}]", col_type);
            }
            if let Ok(s) = row.try_get::<String, _>(col_name) {
                s
            } else {
                 format!("Unsupported Type: {}", col_type)
            }
        }
    }
}
