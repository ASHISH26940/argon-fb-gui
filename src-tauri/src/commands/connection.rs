use tauri::State;
use crate::AppState;
use crate::drivers::mongo::MongoDriver;
use crate::drivers::redis::RedisDriver;
use crate::drivers::{DatabaseDriver, postgres::PostgresDriver};
use crate::models::connection::{ConnectionConfig, ConnectionSource}; // If you need to save configs later

// --- Tauri Commands ---

#[tauri::command]
pub async fn connect_db(
    state: State<'_, AppState>,
    connection_string: String,
    driver: String
) -> Result<String, String> {
    println!("Attempting to connect to {} with driver {}", connection_string, driver);

    // 1. Instantiate the correct driver based on the string
    // The "Box::new" puts it on the heap so we can store it as a generic "DatabaseDriver"
    let mut driver_instance: Box<dyn DatabaseDriver> = match driver.as_str() {
        "postgres" => Box::new(PostgresDriver::new()),
        "redis" => Box::new(RedisDriver::new()),
        "mongo" | "mongodb" => Box::new(MongoDriver::new()),
        _ => return Err(format!("Unknown driver: {}", driver)),
    };

    // 2. Perform the actual network handshake
    // If this fails (e.g., wrong password), we return the error string immediately to the UI
    driver_instance.connect(&connection_string).await?;

    // 3. Lock the AppState and store the active driver
    // We use .lock().await because it's an async Mutex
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

    // Remove the driver from state
    *db_guard = None;
    Ok(())
}
