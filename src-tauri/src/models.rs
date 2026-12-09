use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Subject {
  pub id: String,
  pub code: String,
  pub name: String,
  pub total_classes: u32,
  pub attended_classes: u32,
  pub projected_total: Option<u32>,
  pub projected_attended: Option<u32>,
}

impl Subject {
  pub fn new(code: String, name: String, total: u32, attended: u32) -> Self {
    Self {
      id: Uuid::new_v4().to_string(),
      code,
      name,
      total_classes: total,
      attended_classes: attended,
      projected_total: None,
      projected_attended: None,
    }
  }

  pub fn current_percentage(&self) -> f64 {
    if self.total_classes == 0 {
      return 100.0;
    }
    (self.attended_classes as f64 / self.total_classes as f64) * 100.0
  }

  pub fn projected_percentage(&self) -> f64 {
    let total = self.projected_total.unwrap_or(self.total_classes);
    let attended = self.projected_attended.unwrap_or(self.attended_classes);
    if total == 0 {
      return 100.0;
    }
    (attended as f64 / total as f64) * 100.0
  }

  pub fn status(&self, threshold: f64) -> AttendanceStatus {
    let pct = self.current_percentage();
    if pct >= threshold + 3.0 {
      AttendanceStatus::Safe
    } else if pct >= threshold {
      AttendanceStatus::Borderline
    } else {
      AttendanceStatus::Shortage
    }
  }

  pub fn safe_bunks_remaining(&self, threshold: f64) -> i32 {
    // floor((attended - threshold * total) / threshold)
    let threshold_ratio = threshold / 100.0;
    let numerator = self.attended_classes as f64 - threshold_ratio * self.total_classes as f64;
    if numerator <= 0.0 {
      return 0;
    }
    (numerator / threshold_ratio).floor() as i32
  }

  pub fn classes_to_recover(&self, threshold: f64) -> u32 {
    // ceil((threshold * total - attended) / (1 - threshold))
    let threshold_ratio = threshold / 100.0;
    let numerator = threshold_ratio * self.total_classes as f64 - self.attended_classes as f64;
    if numerator <= 0.0 {
      return 0;
    }
    (numerator / (1.0 - threshold_ratio)).ceil() as u32
  }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum AttendanceStatus {
  Safe,
  Borderline,
  Shortage,
}

impl AttendanceStatus {
  pub fn color(&self) -> &'static str {
    match self {
      AttendanceStatus::Safe => "success",
      AttendanceStatus::Borderline => "warning",
      AttendanceStatus::Shortage => "danger",
    }
  }

  pub fn label(&self) -> &'static str {
    match self {
      AttendanceStatus::Safe => "Safe",
      AttendanceStatus::Borderline => "Borderline",
      AttendanceStatus::Shortage => "Shortage Warning",
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AttendanceCache {
  pub subjects: Vec<Subject>,
  pub last_synced: DateTime<Utc>,
  pub roll_number: String,
  pub sync_status: SyncStatus,
  pub error_message: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum SyncStatus {
  Never,
  Success,
  Failed,
  InProgress,
}

impl Default for AttendanceCache {
  fn default() -> Self {
    Self {
      subjects: Vec::new(),
      last_synced: Utc::now(),
      roll_number: String::new(),
      sync_status: SyncStatus::Never,
      error_message: None,
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Credentials {
  pub roll_number: String,
  pub password: String,
  pub remember: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
  pub attendance_threshold: f64,
  pub personal_buffer: f64,
  pub dark_mode: bool,
  pub notifications_enabled: bool,
  pub auto_sync_on_startup: bool,
  pub demo_mode: bool,
}

impl Default for AppSettings {
  fn default() -> Self {
    Self {
      attendance_threshold: 75.0,
      personal_buffer: 0.0,
      dark_mode: true,
      notifications_enabled: true,
      auto_sync_on_startup: false,
      demo_mode: false,
    }
  }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TimetableEntry {
  pub id: String,
  pub subject_id: String,
  pub day_of_week: u8, // 0 = Monday, 6 = Sunday
  pub period: u8,
  pub start_time: String,
  pub end_time: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SimulateDayResult {
  pub day: u8,
  pub day_name: String,
  pub affected_subjects: Vec<SubjectProjection>,
  pub all_safe: bool,
  pub warnings: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubjectProjection {
  pub subject_id: String,
  pub subject_name: String,
  pub current_percentage: f64,
  pub projected_percentage: f64,
  pub will_drop_below_threshold: bool,
  pub threshold: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BunkProjection {
  pub subject_id: String,
  pub current_percentage: f64,
  pub projected_percentage: f64,
  pub safe_bunks_remaining: i32,
  pub classes_to_recover: u32,
  pub threshold: f64,
}

#[derive(Debug, thiserror::Error, Serialize)]
#[serde(tag = "type", content = "message")]
pub enum AttendanceError {
  #[error("Network error: {0}")]
  Network(String),
  #[error("Parse error: {0}")]
  Parse(String),
  #[error("Authentication failed: {0}")]
  Auth(String),
  #[error("Cache error: {0}")]
  Cache(String),
  #[error("IO error: {0}")]
  Io(String),
  #[error("Serialization error: {0}")]
  Serde(String),
}

impl From<reqwest::Error> for AttendanceError {
  fn from(e: reqwest::Error) -> Self {
    AttendanceError::Network(e.to_string())
  }
}

impl From<std::io::Error> for AttendanceError {
  fn from(e: std::io::Error) -> Self {
    AttendanceError::Io(e.to_string())
  }
}

impl From<serde_json::Error> for AttendanceError {
  fn from(e: serde_json::Error) -> Self {
    AttendanceError::Serde(e.to_string())
  }
}

pub type Result<T> = std::result::Result<T, AttendanceError>;