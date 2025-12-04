use async_trait::async_trait;
use sqlx::{
    postgres::{PgPoolOptions, PgRow, PgColumn},
    Column, Row, TypeInfo, ValueRef,
};
use std::collections::HashMap;
use crate::models::result::QueryResult;
use super::DatabaseDriver;

// Add imports for handling specialized types
use chrono::{NaiveDate, NaiveDateTime, DateTime, Utc};
use serde_json::Value as JsonValue;

pub struct PostgresDriver {
    pool: Option<sqlx::Pool<sqlx::Postgres>>,
}

impl PostgresDriver {
    pub fn new() -> Self {
        Self { pool: None }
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

    async fn get_tables(&self) -> Result<Vec<String>, String> {
        let pool = self.pool.as_ref().ok_or("Not connected")?;
        let rows = sqlx::query("SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname='public'")
            .fetch_all(pool)
            .await
            .map_err(|e| e.to_string())?;

        let tables = rows.iter()
            .map(|row| row.get::<String, _>("tablename"))
            .collect();
        Ok(tables)
    }
}

// --- IMPROVED HELPER FUNCTION ---

fn get_value_as_string(row: &PgRow, col_name: &str) -> String {
    // 1. First, check if the value is actually NULL
    let raw_value = row.try_get_raw(col_name);
    if let Ok(val) = raw_value {
        if val.is_null() {
            return "NULL".to_string();
        }
    } else {
        // If we can't even get the raw value, return empty or error indicator
        return "NULL".to_string();
    }

    // 2. Get Type Information
    let col_type = row.column(col_name).type_info().name();

    // 3. Match based on the Postgres Type Name
    match col_type {
        // --- Booleans ---
        "BOOL" | "BOOLEAN" => {
            row.try_get::<bool, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }

        // --- Integers ---
        "INT2" | "SMALLINT" => {
            row.try_get::<i16, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "INT4" | "INTEGER" | "INT" => {
            row.try_get::<i32, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "INT8" | "BIGINT" => {
            row.try_get::<i64, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }

        // --- Floats ---
        "FLOAT4" | "REAL" => {
            row.try_get::<f32, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "FLOAT8" | "DOUBLE PRECISION" => {
            row.try_get::<f64, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "NUMERIC" | "DECIMAL" => {
            // Numeric is often best handled as a string to preserve precision
            row.try_get::<String, _>(col_name) // try direct string cast
                .or_else(|_| {
                    // Fallback: manually return Ok(...) so the chain continues
                    Ok::<String, sqlx::Error>("numeric_val".to_string()) 
                })
                .unwrap_or_else(|_: sqlx::Error| "NUMERIC".to_string()) // Explicitly type the error
        }

        // --- Text ---
        "VARCHAR" | "TEXT" | "CHAR" | "BPCHAR" | "NAME" => {
             row.try_get::<String, _>(col_name).unwrap_or("Error".to_string())
        }

        // --- UUID ---
        "UUID" => {
             row.try_get::<uuid::Uuid, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }

        // --- Dates & Times (Requires 'chrono' feature in sqlx) ---
        "TIMESTAMP" => {
             row.try_get::<NaiveDateTime, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "TIMESTAMPTZ" => {
             row.try_get::<DateTime<Utc>, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }
        "DATE" => {
             row.try_get::<NaiveDate, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }

        // --- JSON ---
        "JSON" | "JSONB" => {
             row.try_get::<JsonValue, _>(col_name).map(|v| v.to_string()).unwrap_or("Error".to_string())
        }

        // --- Fallback ---
        _ => {
            // For arrays or unknown types, try generic string conversion
            // Note: Arrays often appear as _int4, _text, etc.
            if col_type.starts_with("_") {
                // It's an array. Parsing arrays generically is hard without specific types.
                // We can try to cast to String (Postgres often allows generic string cast)
                // but SQLx strictly checks types.
                
                // HACK: If we can't determine type, return a placeholder or try best effort string
                 return format!("[Array: {}]", col_type);
            }
            
            // Try one last string cast
            if let Ok(s) = row.try_get::<String, _>(col_name) {
                s
            } else {
                 format!("Unsupported Type: {}", col_type)
            }
        }
    }
}
