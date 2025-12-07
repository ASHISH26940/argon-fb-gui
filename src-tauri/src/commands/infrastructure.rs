use tauri::{command, Window, Emitter};
use crate::infrastructure::docker;

#[command]
pub async fn spin_up_docker(window: Window, kind: String, password: Option<String>) -> Result<String, String> {
    // 1. Normalize the input (e.g. "Redis" -> "redis")
    let kind = kind.to_lowercase();
    
    // 2. Emit initial status
    window.emit("docker-status", format!("Checking Docker daemon for {}...", kind)).unwrap();

    if !docker::check_docker_status().await {
        return Err("Docker is not running. Please start Docker Desktop.".to_string());
    }

    window.emit("docker-status", format!("Pulling {} image...", kind)).unwrap();

    // 3. Call the dynamic spawn function with the optional password
    match docker::spawn_dev_container(&kind, password).await {
        Ok((name, port, final_password)) => {
            window.emit("docker-status", "Container started! Configuring...").unwrap();
            
            let result_msg = format!(
                "Created {} container '{}' on port {}. Password: {}", 
                kind, name, port, final_password
            );

            // Emit success event
            window.emit("docker-success", &result_msg).unwrap();
            Ok(result_msg)
        },
        Err(e) => {
            window.emit("docker-error", &e).unwrap();
            Err(format!("Failed to start Docker container: {}", e))
        }
    }
}
