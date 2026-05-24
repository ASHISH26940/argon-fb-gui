use tauri::{command, Window, Emitter};
use serde::Serialize;
use crate::infrastructure::docker;

#[derive(Serialize)]
pub struct DetectedContainer {
    pub driver: String,
    pub host: String,
    pub port: u16,
    pub container_name: String,
}

#[command]
pub async fn detect_containers() -> Vec<DetectedContainer> {
    if !docker::check_docker_status().await {
        return vec![];
    }

    let output = match std::process::Command::new("docker")
        .args(["ps", "--filter", "name=argon_", "--format", "{{.Names}}"])
        .output()
    {
        Ok(o) if o.status.success() => o,
        _ => return vec![],
    };

    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut containers = Vec::new();

    for name in stdout.lines() {
        let name = name.trim();
        if name.is_empty() { continue; }

        if let Some(port_str) = name.strip_prefix("argon_pg_") {
            if let Ok(port) = port_str.parse::<u16>() {
                containers.push(DetectedContainer {
                    driver: "postgres".into(),
                    host: "localhost".into(),
                    port,
                    container_name: name.into(),
                });
            }
        } else if let Some(port_str) = name.strip_prefix("argon_redis_") {
            if let Ok(port) = port_str.parse::<u16>() {
                containers.push(DetectedContainer {
                    driver: "redis".into(),
                    host: "localhost".into(),
                    port,
                    container_name: name.into(),
                });
            }
        } else if let Some(port_str) = name.strip_prefix("argon_mysql_") {
            if let Ok(port) = port_str.parse::<u16>() {
                containers.push(DetectedContainer {
                    driver: "mysql".into(),
                    host: "localhost".into(),
                    port,
                    container_name: name.into(),
                });
            }
        }
    }

    containers
}

#[command]
pub async fn spin_up_docker(window: Window, kind: String, password: Option<String>) -> Result<String, String> {
    let kind = kind.to_lowercase();
    
    window.emit("docker-status", format!("Checking Docker daemon for {}...", kind)).unwrap();

    if !docker::check_docker_status().await {
        return Err("Docker is not running. Please start Docker Desktop and try again.".to_string());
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
