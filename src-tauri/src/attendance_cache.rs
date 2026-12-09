use tauri::{AppHandle, Manager};
use crate::models::{AttendanceCache, Result};

const CACHE_FILE: &str = "attendance_cache.json";
const CREDENTIALS_FILE: &str = "credentials.json";
const SETTINGS_FILE: &str = "settings.json";

pub async fn ensure_cache_dir(app: &AppHandle) -> Result<std::path::PathBuf> {
  let app_data_dir = app
    .path()
    .app_data_dir()
    .map_err(|e| crate::models::AttendanceError::Cache(e.to_string()))?;

  if !app_data_dir.exists() {
    std::fs::create_dir_all(&app_data_dir)
      .map_err(|e| crate::models::AttendanceError::Cache(e.to_string()))?;
  }

  Ok(app_data_dir)
}

pub async fn get_cache_path(app: &AppHandle) -> Result<std::path::PathBuf> {
  let dir = ensure_cache_dir(app).await?;
  Ok(dir.join(CACHE_FILE))
}

pub async fn get_credentials_path(app: &AppHandle) -> Result<std::path::PathBuf> {
  let dir = ensure_cache_dir(app).await?;
  Ok(dir.join(CREDENTIALS_FILE))
}

pub async fn get_settings_path(app: &AppHandle) -> Result<std::path::PathBuf> {
  let dir = ensure_cache_dir(app).await?;
  Ok(dir.join(SETTINGS_FILE))
}

pub async fn load_cache(app: &AppHandle) -> Result<AttendanceCache> {
  let path = get_cache_path(app).await?;
  
  if !path.exists() {
    return Ok(AttendanceCache::default());
  }

  let content = tokio::fs::read_to_string(&path).await?;
  let cache: AttendanceCache = serde_json::from_str(&content)?;
  Ok(cache)
}

pub async fn save_cache(app: &AppHandle, cache: &AttendanceCache) -> Result<()> {
  let path = get_cache_path(app).await?;
  let content = serde_json::to_string_pretty(cache)?;
  tokio::fs::write(&path, content).await?;
  Ok(())
}

pub async fn load_credentials(app: &AppHandle) -> Result<Option<crate::models::Credentials>> {
  let path = get_credentials_path(app).await?;
  
  if !path.exists() {
    return Ok(None);
  }

  let content = tokio::fs::read_to_string(&path).await?;
  let creds: crate::models::Credentials = serde_json::from_str(&content)?;
  Ok(Some(creds))
}

pub async fn save_credentials(app: &AppHandle, creds: &crate::models::Credentials) -> Result<()> {
  let path = get_credentials_path(app).await?;
  let content = serde_json::to_string_pretty(creds)?;
  tokio::fs::write(&path, content).await?;
  Ok(())
}

pub async fn clear_credentials(app: &AppHandle) -> Result<()> {
  let path = get_credentials_path(app).await?;
  if path.exists() {
    tokio::fs::remove_file(&path).await?;
  }
  Ok(())
}

pub async fn load_settings(app: &AppHandle) -> Result<crate::models::AppSettings> {
  let path = get_settings_path(app).await?;
  
  if !path.exists() {
    return Ok(crate::models::AppSettings::default());
  }

  let content = tokio::fs::read_to_string(&path).await?;
  let settings: crate::models::AppSettings = serde_json::from_str(&content)?;
  Ok(settings)
}

pub async fn save_settings(app: &AppHandle, settings: &crate::models::AppSettings) -> Result<()> {
  let path = get_settings_path(app).await?;
  let content = serde_json::to_string_pretty(settings)?;
  tokio::fs::write(&path, content).await?;
  Ok(())
}