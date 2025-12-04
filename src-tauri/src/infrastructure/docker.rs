use bollard::Docker;
use bollard::query_parameters::{CreateContainerOptions, CreateImageOptions};
use bollard::models::{ContainerCreateBody, HostConfig, PortBinding};
use futures_util::stream::StreamExt;
use rand::Rng;
use rand::distr::Alphanumeric; // Changed from distributions::Alphanumeric
use std::collections::HashMap;

type DockerResult<T> = Result<T, String>;

pub async fn check_docker_status() -> bool {
    let docker = match Docker::connect_with_local_defaults() {
        Ok(d) => d,
        Err(_) => return false,
    };
    docker.ping().await.is_ok()
}

pub async fn spawn_postgres_container() -> DockerResult<(String, u16, String)> {
    let docker = Docker::connect_with_local_defaults()
        .map_err(|e| format!("Failed to connect to Docker: {}", e))?;

    let password = generate_password();
    let port = find_free_port();
    let container_name = format!("argon_pg_{}", port);
    let image_tag = "postgres:16-alpine";

    // 1. Pull Image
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

    // 2. Configure Container Body
    let config = ContainerCreateBody {
        image: Some(image_tag.to_string()),
        env: Some(vec![
            "POSTGRES_USER=admin".to_string(),
            format!("POSTGRES_PASSWORD={}", password),
            "POSTGRES_DB=main_db".to_string()
        ]),
        host_config: Some(HostConfig {
            port_bindings: Some(HashMap::from([
                ("5432/tcp".to_string(), Some(vec![PortBinding {
                    host_ip: Some("127.0.0.1".to_string()),
                    host_port: Some(port.to_string()),
                }]))
            ])),
            ..Default::default()
        }),
        ..Default::default()
    };

    // 3. Create Container (With new Option<String> types)
    // platform: "" is required by the new API if not None, but "linux/amd64" is safer or try Default
    // Actually, checking your error log: pub platform: String (not Option). 
    // This is unusual for Bollard options. Let's try passing an empty string or default.
    let options = Some(CreateContainerOptions {
        name: Some(container_name.clone()),
        platform: "".to_string(), // Required field in new Bollard version?
        ..Default::default()
    });

    docker.create_container(options, config)
        .await
        .map_err(|e| format!("Failed to create container: {}", e))?;

    // 4. Start Container
    docker.start_container(&container_name, None::<bollard::query_parameters::StartContainerOptions>)
        .await
        .map_err(|e| format!("Failed to start container: {}", e))?;

    Ok((container_name, port, password))
}

fn generate_password() -> String {
    // Updated for Rand 0.9.0+
    let rng = rand::rng(); // Was thread_rng()
    rng.sample_iter(&Alphanumeric)
        .take(12)
        .map(char::from)
        .collect()
}

fn find_free_port() -> u16 {
    let mut rng = rand::rng();
    rng.random_range(10000..20000) // Was gen_range
}
