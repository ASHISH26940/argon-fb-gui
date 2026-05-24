use tauri::State;
use crate::AppState;
use crate::drivers::mysql::MysqlDriver;
use crate::drivers::redis::RedisDriver;
use crate::drivers::sqlite::SqliteDriver;
use crate::drivers::{DatabaseDriver, postgres::PostgresDriver};

#[tauri::command]
pub async fn connect_db(
    state: State<'_, AppState>,
    connection_string: String,
    driver: String
) -> Result<String, String> {
    println!("Attempting to connect to {} with driver {}", connection_string, driver);

    let mut driver_instance: Box<dyn DatabaseDriver> = match driver.as_str() {
        "postgres" => Box::new(PostgresDriver::new()),
        "redis" => Box::new(RedisDriver::new()),
        "mysql" => Box::new(MysqlDriver::new()),
        "sqlite" => Box::new(SqliteDriver::new()),
        _ => return Err(format!("Unknown driver: {}", driver)),
    };

    driver_instance.connect(&connection_string).await?;

    let mut db_guard = state.db.lock().await;
    *db_guard = Some(driver_instance);

    Ok("Connected successfully".to_string())
}

#[tauri::command]
pub async fn disconnect_db(state: State<'_, AppState>) -> Result<(), String> {
    let mut db_guard = state.db.lock().await;
    
    if let Some(driver) = db_guard.as_mut() {
        driver.disconnect().await?;
    }

    *db_guard = None;
    Ok(())
}
