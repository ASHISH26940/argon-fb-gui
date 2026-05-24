use bollard::Docker;
use bollard::query_parameters::{CreateContainerOptions, CreateImageOptions};
use bollard::models::{ContainerCreateBody, HostConfig, PortBinding};
use futures_util::stream::StreamExt;
use rand::Rng;
use rand::distr::Alphanumeric;
use std::collections::HashMap;
use std::env;
use std::path::PathBuf;
use std::process::Command;
type DockerResult<T> = Result<T, String>;

pub async fn check_docker_status() -> bool {
    // Use the Docker CLI as the canonical check — it handles contexts,
    // DOCKER_HOST, and socket discovery correctly.
    let Ok(status) = Command::new("docker")
        .args(["info"])
        .output() else { return false };
    status.status.success()
}

async fn connect_docker() -> Result<Docker, bollard::errors::Error> {
    let mut candidates: Vec<String> = Vec::new();

    // Default Docker socket
    candidates.push("unix:///var/run/docker.sock".to_string());

    // Docker Desktop on Linux
    if let Ok(home) = env::var("HOME") {
        candidates.push(format!("unix://{}/.docker/desktop/docker.sock", home));
    }

    // Rootless Docker
    if let Ok(xdg) = env::var("XDG_RUNTIME_DIR") {
        candidates.push(format!("unix://{}/docker.sock", xdg));
    }

    // DOCKER_HOST env var
    if let Ok(host) = env::var("DOCKER_HOST") {
        candidates.push(host);
    }

    // Try to read the socket path from `docker context inspect`
    if let Ok(output) = Command::new("docker").args(["context", "inspect"]).output() {
        if output.status.success() {
            if let Ok(text) = String::from_utf8(output.stdout) {
                if let Ok(ctx) = serde_json::from_str::<serde_json::Value>(&text) {
                    if let Some(endpoint) = ctx[0]["Endpoints"]["docker"]["Host"]
                        .as_str()
                        .or_else(|| ctx.get("Endpoints").and_then(|e| e.get("docker")).and_then(|d| d.get("Host")).and_then(|h| h.as_str()))
                    {
                        // Docker context returns endpoints like "unix:///path/to/sock"
                        // or "docker-desktop://..." for Docker Desktop. Push it as the
                        // highest-priority candidate.
                        candidates.insert(0, endpoint.to_string());
                    }
                }
            }
        }
    }

    for host in candidates {
        if let Some(path) = host.strip_prefix("unix://") {
            if !PathBuf::from(path).exists() {
                continue;
            }
            if let Ok(d) = Docker::connect_with_unix(&host, 10, bollard::API_DEFAULT_VERSION) {
                return Ok(d);
            }
        }
    }

    Docker::connect_with_local_defaults()
}

pub async fn spawn_dev_container(kind: &str, password: Option<String>) -> DockerResult<(String, u16, String)> {
    match kind {
        "postgres" => spawn_postgres_container().await,
        "redis" => spawn_redis_container(password).await,
        "mysql" => spawn_mysql_container().await,
        other => Err(format!("Unsupported dev db kind: {}", other)),
    }
}

async fn pull_image(docker: &Docker, image: &str, tag: &str) -> DockerResult<()> {
    let options = Some(CreateImageOptions {
        from_image: Some(image.to_string()),
        tag: Some(tag.to_string()),
        ..Default::default()
    });
    let mut stream = docker.create_image(options, None, None);
    while let Some(result) = stream.next().await {
        result.map_err(|e| format!("Failed to pull {}:{} image: {}", image, tag, e))?;
    }
    Ok(())
}

async fn create_and_start_container(
    docker: &Docker,
    container_name: &str,
    image_tag: &str,
    container_port: &str,
    host_port: u16,
    env: Option<Vec<String>>,
    cmd: Option<Vec<String>>,
) -> DockerResult<()> {
    let config = ContainerCreateBody {
        image: Some(image_tag.to_string()),
        env,
        cmd,
        host_config: Some(HostConfig {
            port_bindings: Some(HashMap::from([(
                container_port.to_string(),
                Some(vec![PortBinding {
                    host_ip: Some("127.0.0.1".to_string()),
                    host_port: Some(host_port.to_string()),
                }]),
            )])),
            ..Default::default()
        }),
        ..Default::default()
    };

    let options = Some(CreateContainerOptions {
        name: Some(container_name.to_string()),
        platform: String::new(),
    });

    docker
        .create_container(options, config)
        .await
        .map_err(|e| format!("Failed to create container: {}", e))?;

    docker
        .start_container(container_name, None::<bollard::query_parameters::StartContainerOptions>)
        .await
        .map_err(|e| format!("Failed to start container: {}", e))?;

    Ok(())
}

pub async fn spawn_postgres_container() -> DockerResult<(String, u16, String)> {
    let docker = connect_docker().await
        .map_err(|e| format!("Failed to connect to Docker: {}", e))?;

    let password = generate_password();
    let port = find_free_port();
    let container_name = format!("argon_pg_{}", port);

    pull_image(&docker, "postgres", "16-alpine").await?;

    create_and_start_container(
        &docker,
        &container_name,
        "postgres:16-alpine",
        "5432/tcp",
        port,
        Some(vec![
            "POSTGRES_USER=admin".to_string(),
            format!("POSTGRES_PASSWORD={}", password),
            "POSTGRES_DB=main_db".to_string(),
        ]),
        None,
    ).await?;

    Ok((container_name, port, password))
}

pub async fn spawn_redis_container(password_opt: Option<String>) -> DockerResult<(String, u16, String)> {
    let docker = connect_docker().await
        .map_err(|e| format!("Failed to connect to Docker: {}", e))?;

    let (final_password, cmd) = match password_opt {
        Some(pwd) if !pwd.is_empty() => (
            pwd.clone(),
            vec!["redis-server".to_string(), "--requirepass".to_string(), pwd],
        ),
        _ => ("".to_string(), vec!["redis-server".to_string()]),
    };

    let port = find_free_port();
    let container_name = format!("argon_redis_{}", port);

    pull_image(&docker, "redis", "7-alpine").await?;

    create_and_start_container(
        &docker,
        &container_name,
        "redis:7-alpine",
        "6379/tcp",
        port,
        None,
        Some(cmd),
    ).await?;

    Ok((container_name, port, final_password))
}

pub async fn spawn_mysql_container() -> DockerResult<(String, u16, String)> {
    let docker = connect_docker().await
        .map_err(|e| format!("Failed to connect to Docker: {}", e))?;

    let password = generate_password();
    let port = find_free_port();
    let container_name = format!("argon_mysql_{}", port);

    pull_image(&docker, "mysql", "8.0").await?;

    create_and_start_container(
        &docker,
        &container_name,
        "mysql:8.0",
        "3306/tcp",
        port,
        Some(vec![
            "MYSQL_ROOT_PASSWORD=admin".to_string(),
            format!("MYSQL_PASSWORD={}", password),
            "MYSQL_USER=admin".to_string(),
            "MYSQL_DATABASE=main_db".to_string(),
        ]),
        None,
    ).await?;

    Ok((container_name, port, password))
}

fn generate_password() -> String {
    let rng = rand::rng();
    rng.sample_iter(&Alphanumeric)
        .take(12)
        .map(char::from)
        .collect()
}

fn find_free_port() -> u16 {
    let mut rng = rand::rng();
    rng.random_range(10000..20000)
}
