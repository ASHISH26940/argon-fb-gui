use std::fs;
use std::path::Path;

const FILE: &str = "/home/lockhead/Documents/argonDB/connections.txt";

#[tauri::command]
pub fn load_saved_connections() -> Result<Vec<String>, String> {
    let path = Path::new(FILE);
    if !path.exists() {
        return Ok(vec![]);
    }
    let content = fs::read_to_string(path).map_err(|e| e.to_string())?;
    Ok(content.lines().map(|l| l.to_string()).filter(|l| !l.is_empty()).collect())
}

#[tauri::command]
pub fn save_connection(connection_string: String) -> Result<(), String> {
    let path = Path::new(FILE);
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let mut content = if path.exists() {
        fs::read_to_string(path).map_err(|e| e.to_string())?
    } else {
        String::new()
    };
    if content.lines().any(|l| l.trim() == connection_string) {
        return Ok(());
    }
    content.push_str(&connection_string);
    content.push('\n');
    fs::write(path, content).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn remove_connection(connection_string: String) -> Result<(), String> {
    let path = Path::new(FILE);
    if !path.exists() {
        return Ok(());
    }
    let content = fs::read_to_string(path).map_err(|e| e.to_string())?;
    let lines: Vec<&str> = content.lines().filter(|l| l.trim() != connection_string).collect();
    let new_content = lines.join("\n");
    if new_content.is_empty() {
        fs::write(path, "").map_err(|e| e.to_string())?;
    } else {
        fs::write(path, &new_content).map_err(|e| e.to_string())?;
    }
    Ok(())
}
