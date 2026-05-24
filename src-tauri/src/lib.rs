pub mod models;
pub mod drivers;
pub mod commands;
pub mod infrastructure;

pub struct AppState {
    pub db: tokio::sync::Mutex<Option<Box<dyn drivers::DatabaseDriver + Send + Sync>>>,
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState {
            db: tokio::sync::Mutex::new(None),
        })
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            commands::connection::connect_db,
            commands::connection::disconnect_db,
            commands::query::execute_sql,
            commands::infrastructure::spin_up_docker,
            commands::infrastructure::detect_containers,
            commands::storage::load_saved_connections,
            commands::storage::save_connection,
            commands::storage::remove_connection,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
