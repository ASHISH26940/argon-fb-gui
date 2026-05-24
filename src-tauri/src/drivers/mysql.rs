use async_trait::async_trait;
use sqlx::{
    mysql::{MySqlPoolOptions, MySqlRow},
    Column, Row, TypeInfo, ValueRef,
};
use std::collections::HashMap;
use crate::models::result::QueryResult;
use super::DatabaseDriver;
use chrono::{NaiveDate, NaiveDateTime};
use serde_json::Value as JsonValue;

#[derive(Default)]
pub struct MysqlDriver {
    pool: Option<sqlx::Pool<sqlx::MySql>>,
}

impl MysqlDriver {
    pub fn new() -> Self {
        Self::default()
    }
}

#[async_trait]
impl DatabaseDriver for MysqlDriver {
    async fn connect(&mut self, connection_string: &str) -> Result<(), String> {
        let pool = MySqlPoolOptions::new()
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

fn get_value_as_string(row: &MySqlRow, col_name: &str) -> String {
    let raw_value = row.try_get_raw(col_name);
    if let Ok(val) = raw_value {
        if val.is_null() {
            return "NULL".to_string();
        }
    } else {
        return "NULL".to_string();
    }

    let col_type = row.column(col_name).type_info().name().to_uppercase();

    match col_type.as_str() {
        "TINYINT" => {
            row.try_get::<i8, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "SMALLINT" => {
            row.try_get::<i16, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "INT" | "INTEGER" => {
            row.try_get::<i32, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "BIGINT" => {
            row.try_get::<i64, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "FLOAT" => {
            row.try_get::<f32, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "DOUBLE" => {
            row.try_get::<f64, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "DECIMAL" | "NUMERIC" => {
            row.try_get::<rust_decimal::Decimal, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "VARCHAR" | "CHAR" | "TEXT" | "TINYTEXT" | "MEDIUMTEXT" | "LONGTEXT" | "ENUM" | "SET" => {
            row.try_get::<String, _>(col_name).unwrap_or("Error".to_string())
        }
        "DATE" => {
            row.try_get::<NaiveDate, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "DATETIME" | "TIMESTAMP" => {
            row.try_get::<NaiveDateTime, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "JSON" => {
            row.try_get::<JsonValue, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        _ => {
            if let Ok(s) = row.try_get::<String, _>(col_name) {
                s
            } else {
                format!("Unsupported Type: {}", col_type)
            }
        }
    }
}
