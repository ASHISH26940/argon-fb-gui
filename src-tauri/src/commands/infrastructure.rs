// infrastructure.rs
use tauri::{command, Window, Emitter}; // Add Emitter and Window
use crate::infrastructure::docker;

#[command]
pub async fn spin_up_docker(window: Window) -> Result<String, String> {
    // 1. Check Docker
    window.emit("docker-status", "Checking Docker daemon...").unwrap();
    if !docker::check_docker_status().await {
        return Err("Docker is not running. Please start Docker Desktop.".to_string());
    }

    // 2. Start Process
    window.emit("docker-status", "Pulling Postgres image (this may take a while)...").unwrap();
    
    // You might need to refactor spawn_postgres_container to accept a callback 
    // if you want progress on the actual download, but for now, simple steps work:
    
    match docker::spawn_postgres_container().await {
        Ok((name, port, password)) => {
            window.emit("docker-status", "Container started! Configuring...").unwrap();
            
            let result_msg = format!("Created container '{}' on port {}. Password: {}", name, port, password);
            
            // Send final success event with data
            window.emit("docker-success", &result_msg).unwrap();
            
            Ok(result_msg)
        },
        Err(e) => {
            window.emit("docker-error", &e).unwrap();
            Err(format!("Failed to start Docker container: {}", e))
        }
    }
}
