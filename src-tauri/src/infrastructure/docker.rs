use bollard::Docker;
use bollard::query_parameters::{CreateContainerOptions, CreateImageOptions};
use bollard::models::{ContainerCreateBody, HostConfig, PortBinding};
use futures_util::stream::StreamExt;
use rand::Rng;
use rand::distr::Alphanumeric;
use std::collections::HashMap;

type DockerResult<T> = Result<T, String>;

pub async fn check_docker_status() -> bool {
    let docker = match Docker::connect_with_local_defaults() {
        Ok(d) => d,
        Err(_) => return false,
    };
    docker.ping().await.is_ok()
}

/// Generic entry for dev containers
pub async fn spawn_dev_container(kind: &str,password:Option<String>) -> DockerResult<(String, u16, String)> {
    match kind {
        "postgres" => spawn_postgres_container().await,
        "redis" => spawn_redis_container(password).await,
        "mongo" | "mongodb" => spawn_mongo_container().await,
        other => Err(format!("Unsupported dev db kind: {}", other)),
    }
}




pub async fn spawn_postgres_container() -> DockerResult<(String, u16, String)> {
    let docker = Docker::connect_with_local_defaults()
        .map_err(|e| format!("Failed to connect to Docker: {}", e))?;

    let password = generate_password();
    let port = find_free_port();
    let container_name = format!("argon_pg_{}", port);
    let image_tag = "postgres:16-alpine";

    // 1. Pull image
    let create_image_options = Some(CreateImageOptions {
        from_image: Some("postgres".to_string()),
        tag: Some("16-alpine".to_string()),
        ..Default::default()
    });

    let mut stream = docker.create_image(create_image_options, None, None);
    while let Some(result) = stream.next().await {
        if let Err(e) = result {
            return Err(format!("Failed to pull image: {}", e));
        }
    }

    // 2. Create container
    let config = ContainerCreateBody {
        image: Some(image_tag.to_string()),
        env: Some(vec![
            "POSTGRES_USER=admin".to_string(),
            format!("POSTGRES_PASSWORD={}", password),
            "POSTGRES_DB=main_db".to_string(),
        ]),
        host_config: Some(HostConfig {
            port_bindings: Some(HashMap::from([(
                "5432/tcp".to_string(),
                Some(vec![PortBinding {
                    host_ip: Some("127.0.0.1".to_string()),
                    host_port: Some(port.to_string()),
                }]),
            )])),
            ..Default::default()
        }),
        ..Default::default()
    };

    let options = Some(CreateContainerOptions {
        name: Some(container_name.clone()),
        platform: "".to_string(),
        ..Default::default()
    });

    docker
        .create_container(options, config)
        .await
        .map_err(|e| format!("Failed to create container: {}", e))?;

    // 3. Start container
    docker
        .start_container(&container_name, None::<bollard::query_parameters::StartContainerOptions>)
        .await
        .map_err(|e| format!("Failed to start container: {}", e))?;

    Ok((container_name, port, password))
}

pub async fn spawn_redis_container(password_opt: Option<String>) -> DockerResult<(String, u16, String)> {
    let docker = Docker::connect_with_local_defaults()
        .map_err(|e| format!("Failed to connect to Docker: {}", e))?;

    // Determine password mode:
    // - If password provided: use it with --requirepass
    // - If no password: run without --requirepass (NO AUTH)
    let (final_password, cmd) = match password_opt {
        Some(pwd) if !pwd.is_empty() => (
            pwd.clone(),
            vec![
                "redis-server".to_string(),
                "--requirepass".to_string(),
                pwd,
            ]
        ),
        _ => (
            "".to_string(), 
            vec!["redis-server".to_string()]
        ),
    };

    let port = find_free_port();
    let container_name = format!("argon_redis_{}", port);
    let image_tag = "redis:7-alpine";

    // ... (image pulling logic) ...
    // Pull image (Copy-pasted for completeness or referenced)
    let create_image_options = Some(CreateImageOptions {
        from_image: Some("redis".to_string()),
        tag: Some("7-alpine".to_string()),
        ..Default::default()
    });

    let mut stream = docker.create_image(create_image_options, None, None);
    while let Some(result) = stream.next().await {
        if let Err(e) = result {
            return Err(format!("Failed to pull Redis image: {}", e));
        }
    }

    // ... (container creation) ...
    let config = ContainerCreateBody {
        image: Some(image_tag.to_string()),
        cmd: Some(cmd), // Use the dynamic command
        host_config: Some(HostConfig {
            port_bindings: Some(HashMap::from([(
                "6379/tcp".to_string(),
                Some(vec![PortBinding {
                    host_ip: Some("127.0.0.1".to_string()),
                    host_port: Some(port.to_string()),
                }]),
            )])),
            ..Default::default()
        }),
        ..Default::default()
    };

    // ... (rest is same) ...
    let options = Some(CreateContainerOptions {
        name: Some(container_name.clone()),
        platform: "".to_string(),
        ..Default::default()
    });

    docker
        .create_container(options, config)
        .await
        .map_err(|e| format!("Failed to create Redis container: {}", e))?;

    docker
        .start_container(&container_name, None::<bollard::query_parameters::StartContainerOptions>)
        .await
        .map_err(|e| format!("Failed to start Redis container: {}", e))?;

    Ok((container_name, port, final_password))
}

pub async fn spawn_mongo_container() -> DockerResult<(String, u16, String)> {
    let docker = Docker::connect_with_local_defaults()
        .map_err(|e| format!("Failed to connect to Docker: {}", e))?;

    let password = generate_password();
    let port = find_free_port();
    let container_name = format!("argon_mongo_{}", port);
    let image_tag = "mongo:7.0";

    // Pull image
    let create_image_options = Some(CreateImageOptions {
        from_image: Some("mongo".to_string()),
        tag: Some("7.0".to_string()),
        ..Default::default()
    });

    let mut stream = docker.create_image(create_image_options, None, None);
    while let Some(result) = stream.next().await {
        if let Err(e) = result {
            return Err(format!("Failed to pull Mongo image: {}", e));
        }
    }

    // Use official env vars to create root user
    let config = ContainerCreateBody {
        image: Some(image_tag.to_string()),
        env: Some(vec![
            "MONGO_INITDB_ROOT_USERNAME=admin".to_string(),
            format!("MONGO_INITDB_ROOT_PASSWORD={}", password),
            "MONGO_INITDB_DATABASE=main_db".to_string(),
        ]),
        host_config: Some(HostConfig {
            port_bindings: Some(HashMap::from([(
                "27017/tcp".to_string(),
                Some(vec![PortBinding {
                    host_ip: Some("127.0.0.1".to_string()),
                    host_port: Some(port.to_string()),
                }]),
            )])),
            ..Default::default()
        }),
        ..Default::default()
    };

    let options = Some(CreateContainerOptions {
        name: Some(container_name.clone()),
        platform: "".to_string(),
        ..Default::default()
    });

    docker
        .create_container(options, config)
        .await
        .map_err(|e| format!("Failed to create Mongo container: {}", e))?;

    docker
        .start_container(&container_name, None::<bollard::query_parameters::StartContainerOptions>)
        .await
        .map_err(|e| format!("Failed to start Mongo container: {}", e))?;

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
