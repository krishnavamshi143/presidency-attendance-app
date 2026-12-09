use reqwest::{Client, ClientBuilder, cookie::Jar};
use scraper::{Html, Selector};
use std::sync::Arc;
use crate::models::{Subject, AttendanceCache, SyncStatus, Result, AttendanceError};

const LINWAYS_BASE_URL: &str = "https://presidencyuniversity.linways.com";
const LOGIN_URL: &str = "https://presidencyuniversity.linways.com/ams/student/login";
const ATTENDANCE_URL: &str = "https://presidencyuniversity.linways.com/ams/student/attendance";

pub struct LinwaysClient {
  client: Client,
  base_url: String,
}

impl LinwaysClient {
  pub fn new() -> Result<Self> {
    let cookie_store = Arc::new(Jar::default());
    let client = ClientBuilder::new()
      .cookie_provider(cookie_store.clone())
      .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
      .timeout(std::time::Duration::from_secs(30))
      .build()
      .map_err(|e| AttendanceError::Network(e.to_string()))?;

    Ok(Self {
      client,
      base_url: LINWAYS_BASE_URL.to_string(),
    })
  }

  async fn get_csrf_token(&self, html: &str) -> Result<String> {
    let document = Html::parse_document(html);
    
    // Try multiple common CSRF token field names
    let selectors = [
      "input[name=_token]",
      "input[name=csrf_token]", 
      "input[name=_csrf]",
      "input[name=authenticity_token]",
      "meta[name=csrf-token]",
    ];

    for selector_str in &selectors {
      let selector = Selector::parse(selector_str).unwrap();
      if let Some(element) = document.select(&selector).next() {
        let token = element.value().attr("value")
          .or_else(|| element.value().attr("content"))
          .unwrap_or("");
        if !token.is_empty() {
          return Ok(token.to_string());
        }
      }
    }

    // Try to find in script tags or meta
    let script_selector = Selector::parse("script").unwrap();
    for script in document.select(&script_selector) {
      let text = script.text().collect::<String>();
      if text.contains("csrf") || text.contains("_token") {
        // Try to extract token from JavaScript
        if let Some(start) = text.find("csrf") {
          let snippet = &text[start..start+100];
          if let Some(eq) = snippet.find('=') {
            let val = &snippet[eq+1..].trim();
            let token = val.trim_matches(|c| c == '"' || c == '\'' || c == ';' || c == ' ').split_whitespace().next().unwrap_or("");
            if token.len() > 10 {
              return Ok(token.to_string());
            }
          }
        }
      }
    }

    Err(AttendanceError::Parse("CSRF token not found in login page".to_string()))
  }

  pub async fn login(&self, roll_number: &str, password: &str) -> Result<()> {
    // Step 1: GET login page to retrieve CSRF token and establish session
    let login_page = self
      .client
      .get(LOGIN_URL)
      .send()
      .await
      .map_err(|e| AttendanceError::Network(e.to_string()))?;

    let login_html = login_page.text().await.map_err(|e| AttendanceError::Network(e.to_string()))?;
    
    // Extract CSRF token
    let csrf_token = self.get_csrf_token(&login_html).await?;

    // Step 2: POST login credentials
    let mut form_data = std::collections::HashMap::new();
    form_data.insert("username", roll_number);
    form_data.insert("password", password);
    form_data.insert("_token", &csrf_token);

    let login_response = self
      .client
      .post(LOGIN_URL)
      .form(&form_data)
      .send()
      .await
      .map_err(|e| AttendanceError::Network(e.to_string()))?;

    // Read URL before consuming response
    let final_url = login_response.url().as_str().to_string();
    let response_text = login_response.text().await.map_err(|e| AttendanceError::Network(e.to_string()))?;
    
    // Check if login was successful
    if response_text.contains("Invalid") 
      || response_text.contains("invalid")
      || response_text.contains("failed")
      || response_text.contains("error")
      || response_text.contains("Incorrect") {
      return Err(AttendanceError::Auth("Invalid credentials or login failed".to_string()));
    }

    // Check for redirect to dashboard or attendance page
    if !final_url.contains("login") {
      return Ok(());
    }

    // Some portals redirect back to login on failure
    if response_text.contains("Login") && response_text.contains("Password") {
      return Err(AttendanceError::Auth("Login failed - please check credentials".to_string()));
    }

    Ok(())
  }

  pub async fn fetch_attendance(&self) -> Result<Vec<Subject>> {
    // Navigate to attendance page
    let attendance_page = self
      .client
      .get(ATTENDANCE_URL)
      .send()
      .await
      .map_err(|e| AttendanceError::Network(e.to_string()))?;

    let html = attendance_page.text().await.map_err(|e| AttendanceError::Network(e.to_string()))?;
    
    // Check if we're redirected to login (session expired)
    if html.contains("Login") && html.contains("Password") {
      return Err(AttendanceError::Auth("Session expired, please login again".to_string()));
    }

    self.parse_attendance_table(&html)
  }

  fn parse_attendance_table(&self, html: &str) -> Result<Vec<Subject>> {
    let document = Html::parse_document(html);
    let mut subjects = Vec::new();

    // Try multiple table selectors for Linways attendance table
    let table_selectors = [
      "table.attendance-table",
      "table.table-attendance",
      "table#attendanceTable",
      "table.dataTable",
      "table.table-striped",
      "table",
    ];

    let table_selector = table_selectors.iter()
      .find_map(|s| Selector::parse(s).ok().and_then(|sel| document.select(&sel).next()))
      .ok_or_else(|| AttendanceError::Parse("Attendance table not found".to_string()))?;

    // Parse rows
    let row_selector = Selector::parse("tbody tr, tr").unwrap();
    let cell_selector = Selector::parse("td, th").unwrap();

    for row in table_selector.select(&row_selector).skip(1) { // Skip header
      let cells: Vec<_> = row.select(&cell_selector).collect();
      
      if cells.len() < 4 {
        continue;
      }

      // Typical Linways columns: Subject Code, Subject Name, Total Classes, Attended, Percentage
      // But structure may vary, so we try to be flexible
      let cell_texts: Vec<String> = cells.iter()
        .map(|c| c.text().collect::<String>().trim().to_string())
        .collect();

      // Try to identify columns by content patterns
      let mut code = String::new();
      let mut name = String::new();
      let mut total = 0u32;
      let mut attended = 0u32;

      for (_i, text) in cell_texts.iter().enumerate() {
        // Subject code usually alphanumeric with numbers
        if code.is_empty() && text.len() > 2 && text.len() < 20 && text.chars().any(|c| c.is_ascii_digit()) && text.chars().any(|c| c.is_ascii_alphabetic()) {
          code = text.clone();
        }
        // Subject name is usually longer text
        else if name.is_empty() && text.len() > 3 && text.len() < 100 && !text.chars().all(|c| c.is_ascii_digit()) {
          name = text.clone();
        }
        // Numeric columns for total and attended
        else if let Ok(num) = text.parse::<u32>() {
          if total == 0 && num > 0 {
            total = num;
          } else if attended == 0 && num <= total {
            attended = num;
          }
        }
      }

      // If we couldn't parse properly, try fixed positions
      if code.is_empty() && cell_texts.len() >= 5 {
        code = cell_texts[0].clone();
        name = cell_texts[1].clone();
        total = cell_texts[2].parse().unwrap_or(0);
        attended = cell_texts[3].parse().unwrap_or(0);
      } else if code.is_empty() && cell_texts.len() >= 4 {
        code = cell_texts[0].clone();
        name = cell_texts[1].clone();
        total = cell_texts[2].parse().unwrap_or(0);
        attended = cell_texts[3].parse().unwrap_or(0);
      }

      if !code.is_empty() && !name.is_empty() && total > 0 {
        subjects.push(Subject::new(code, name, total, attended));
      }
    }

    if subjects.is_empty() {
      return Err(AttendanceError::Parse("No subjects parsed from attendance table".to_string()));
    }

    Ok(subjects)
  }
}

pub async fn sync_attendance(roll_number: &str, password: &str) -> Result<AttendanceCache> {
  let client = LinwaysClient::new()?;
  
  // Login
  client.login(roll_number, password).await?;
  
  // Fetch attendance
  let subjects = client.fetch_attendance().await?;
  
  // Create cache
  let cache = AttendanceCache {
    subjects,
    last_synced: chrono::Utc::now(),
    roll_number: roll_number.to_string(),
    sync_status: SyncStatus::Success,
    error_message: None,
  };

  Ok(cache)
}

#[cfg(test)]
mod tests {
  use super::*;

  #[test]
  fn test_linways_client_creation() {
    let client = LinwaysClient::new();
    assert!(client.is_ok());
  }
}