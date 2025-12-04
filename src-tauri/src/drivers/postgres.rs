use async_trait::async_trait;
use sqlx::{postgres::{PgPoolOptions, PgRow, PgColumn}, Column, Row, TypeInfo, ValueRef};
use std::collections::HashMap;
use crate::models::result::QueryResult;
use super::DatabaseDriver;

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

        // Fetch all rows
        let rows = sqlx::query(query)
            .fetch_all(pool)
            .await
            .map_err(|e| e.to_string())?;

        if rows.is_empty() {
            // NOTE: In generic SQLx execution, getting columns from an empty result set 
            // is difficult without prepared statements. 
            // The frontend handles this by fetching schema columns if rows are empty.
            return Ok(QueryResult::empty());
        }

        // Get column names from the first row
        let columns: Vec<String> = rows[0]
            .columns()
            .iter()
            .map(|f| f.name().to_string())
            .collect();

        let mut results = Vec::new();

        for row in rows {
            let mut row_map = HashMap::new();
            for col in &columns {
                // Use a helper to extract string representation safely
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

// Helper function to handle different Postgres types safely
fn get_value_as_string(row: &PgRow, col_name: &str) -> String {
    // Try String
    if let Ok(val) = row.try_get::<String, _>(col_name) {
        return val;
    }
    // Try &str
    if let Ok(val) = row.try_get::<&str, _>(col_name) {
        return val.to_string();
    }
    // Try i32 (Integer)
    if let Ok(val) = row.try_get::<i32, _>(col_name) {
        return val.to_string();
    }
    // Try i64 (BigInt)
    if let Ok(val) = row.try_get::<i64, _>(col_name) {
        return val.to_string();
    }
    // Try bool
    if let Ok(val) = row.try_get::<bool, _>(col_name) {
        return val.to_string();
    }
    // Try specific Postgres types if needed (UUID, etc.)
    // If it's NULL or unsupported, return string "NULL" or empty
    
    // Last resort: check if it is actually SQL NULL
    // (We can check column type via row.column(col_name).type_info())
    
    "NULL".to_string()
}
