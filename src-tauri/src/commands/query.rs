use tauri::State;
use crate::AppState; // This requires AppState to be 'pub' in lib.rs
use crate::models::result::QueryResult;

#[tauri::command]
pub async fn execute_sql(
    state: State<'_, AppState>, 
    query: String
) -> Result<QueryResult, String> {
    // 1. Lock the state to get access to the driver
    let db_guard = state.db.lock().await;

    // 2. Check if we have an active connection
    if let Some(driver) = db_guard.as_ref() {
        // 3. Run the query
        // Note: We return QueryResult directly. Tauri handles JSON serialization automatically.
        return driver.execute(&query).await;
    }

    // 4. Handle "No Connection" error
    Err("No active database connection. Please connect first.".to_string())
}


#[tauri::command]
pub async fn execute_redis(
    state: State<'_, AppState>,
    command: String,
) -> Result<QueryResult, String> {
    let db_guard = state.db.lock().await;
    if let Some(driver) = db_guard.as_ref() {
        // This calls RedisDriver::execute because 'driver' is the active trait object
        return driver.execute(&command).await;
    }
    Err("No active Redis connection. Please connect first.".to_string())
}