use tauri::AppHandle;
use crate::models::{Subject, AttendanceCache, AppSettings, Credentials, BunkProjection, SimulateDayResult, TimetableEntry, Result};
use crate::attendance_cache::{load_cache, save_cache, load_credentials as cache_load_credentials, save_credentials as cache_save_credentials, clear_credentials as cache_clear_credentials, load_settings, save_settings};
use crate::linways_sync::sync_attendance;

#[tauri::command]
pub async fn login_and_sync(app: AppHandle, roll_number: String, password: String, remember: bool) -> Result<AttendanceCache> {
  // Validate inputs
  if roll_number.trim().is_empty() {
    return Err(crate::models::AttendanceError::Auth("Roll number is required".to_string()));
  }
  if password.is_empty() {
    return Err(crate::models::AttendanceError::Auth("Password is required".to_string()));
  }

  // Save credentials if remember is checked
  if remember {
    let creds = Credentials {
      roll_number: roll_number.clone(),
      password: password.clone(),
      remember: true,
    };
    cache_save_credentials(&app, &creds).await?;
  } else {
    cache_clear_credentials(&app).await?;
  }

  // Perform sync
  match sync_attendance(&roll_number, &password).await {
    Ok(cache) => {
      // Save cache
      save_cache(&app, &cache).await?;
      Ok(cache)
    }
    Err(e) => {
      // Try to load cached data as fallback
      let cached = load_cache(&app).await.unwrap_or_default();
      let failed_cache = AttendanceCache {
        sync_status: crate::models::SyncStatus::Failed,
        error_message: Some(e.to_string()),
        ..cached
      };
      save_cache(&app, &failed_cache).await?;
      Err(e)
    }
  }
}

#[tauri::command]
pub async fn load_cached_attendance(app: AppHandle) -> Result<AttendanceCache> {
  load_cache(&app).await
}

#[tauri::command]
pub async fn save_attendance_cache(app: AppHandle, cache: AttendanceCache) -> Result<()> {
  save_cache(&app, &cache).await
}

#[tauri::command]
pub async fn clear_credentials(app: AppHandle) -> Result<()> {
  cache_clear_credentials(&app).await
}

#[tauri::command]
pub async fn get_saved_credentials(app: AppHandle) -> Result<Option<Credentials>> {
  cache_load_credentials(&app).await
}

#[tauri::command]
pub async fn save_credentials(app: AppHandle, creds: Credentials) -> Result<()> {
  cache_save_credentials(&app, &creds).await
}

#[tauri::command]
pub async fn calculate_bunk_projection(subject: Subject, threshold: f64) -> Result<BunkProjection> {
  let current_pct = subject.current_percentage();
  let projected_pct = if subject.projected_total.is_some() || subject.projected_attended.is_some() {
    subject.projected_percentage()
  } else {
    current_pct
  };
  
  let safe_bunks = subject.safe_bunks_remaining(threshold);
  let classes_to_recover = subject.classes_to_recover(threshold);

  Ok(BunkProjection {
    subject_id: subject.id,
    current_percentage: current_pct,
    projected_percentage: projected_pct,
    safe_bunks_remaining: safe_bunks,
    classes_to_recover,
    threshold,
  })
}

#[tauri::command]
pub async fn calculate_recovery_projection(subject: Subject, threshold: f64) -> Result<BunkProjection> {
  calculate_bunk_projection(subject, threshold).await
}

#[tauri::command]
pub async fn simulate_day_bunk(
  subjects: Vec<Subject>, 
  day: u8, 
  timetable: Vec<TimetableEntry>,
  threshold: f64
) -> Result<SimulateDayResult> {
  let day_names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  let day_name = day_names.get(day as usize).unwrap_or(&"Unknown").to_string();

  // Get subjects that have classes on this day
  let subject_ids_on_day: std::collections::HashSet<String> = timetable
    .iter()
    .filter(|e| e.day_of_week == day)
    .map(|e| e.subject_id.clone())
    .collect();

  let mut affected_subjects = Vec::new();
  let mut all_safe = true;
  let mut warnings = Vec::new();

  for subject in subjects {
    if subject_ids_on_day.contains(&subject.id) {
      // Simulate adding 1 bunk (total +1, attended unchanged)
      let mut projected_subject = subject.clone();
      projected_subject.projected_total = Some(subject.total_classes + 1);
      projected_subject.projected_attended = Some(subject.attended_classes);

      let projected_pct = projected_subject.projected_percentage();
      let current_pct = subject.current_percentage();
      let will_drop = projected_pct < threshold && current_pct >= threshold;

      if will_drop {
        all_safe = false;
        warnings.push(format!(
          "{} will drop below {:.1}% (from {:.1}% to {:.1}%)",
          subject.name, threshold, current_pct, projected_pct
        ));
      } else if projected_pct < threshold {
        warnings.push(format!(
          "{} remains below {:.1}% ({:.1}%)",
          subject.name, threshold, projected_pct
        ));
      }

      affected_subjects.push(crate::models::SubjectProjection {
        subject_id: subject.id,
        subject_name: subject.name,
        current_percentage: current_pct,
        projected_percentage: projected_pct,
        will_drop_below_threshold: will_drop,
        threshold,
      });
    }
  }

  if warnings.is_empty() && !affected_subjects.is_empty() {
    warnings.push("All subjects will stay above threshold".to_string());
  }

  Ok(SimulateDayResult {
    day,
    day_name,
    affected_subjects,
    all_safe,
    warnings,
  })
}

#[tauri::command]
pub async fn get_app_settings(app: AppHandle) -> Result<AppSettings> {
  load_settings(&app).await
}

#[tauri::command]
pub async fn save_app_settings(app: AppHandle, settings: AppSettings) -> Result<()> {
  save_settings(&app, &settings).await
}

#[tauri::command]
pub async fn export_attendance_data(app: AppHandle) -> Result<String> {
  let cache = load_cache(&app).await?;
  let json = serde_json::to_string_pretty(&cache)?;
  Ok(json)
}

#[tauri::command]
pub async fn import_attendance_data(app: AppHandle, json: String) -> Result<AttendanceCache> {
  let cache: AttendanceCache = serde_json::from_str(&json)?;
  save_cache(&app, &cache).await?;
  Ok(cache)
}