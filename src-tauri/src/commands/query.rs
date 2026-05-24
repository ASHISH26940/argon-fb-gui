use tauri::State;
use crate::AppState;
use crate::models::result::QueryResult;

#[tauri::command]
pub async fn execute_sql(
    state: State<'_, AppState>, 
    query: String
) -> Result<QueryResult, String> {
    let db_guard = state.db.lock().await;

    if let Some(driver) = db_guard.as_ref() {
        return driver.execute(&query).await;
    }

    Err("No active database connection. Please connect first.".to_string())
}