import { invoke } from '@tauri-apps/api/core';
import { AttendanceCache, Credentials, AppSettings, Subject, BunkProjection, SimulateDayResult, TimetableEntry } from '../types';

// Check if running in Tauri
export const isTauri = () => {
  return typeof window !== 'undefined' && '__TAURI__' in window;
};

// Attendance commands
export async function loginAndSync(rollNumber: string, password: string, remember: boolean): Promise<AttendanceCache> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('login_and_sync', { rollNumber, password, remember });
}

export async function loadCachedAttendance(): Promise<AttendanceCache> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('load_cached_attendance');
}

export async function saveAttendanceCache(cache: AttendanceCache): Promise<void> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('save_attendance_cache', { cache });
}

export async function clearCredentials(): Promise<void> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('clear_credentials');
}

export async function getSavedCredentials(): Promise<Credentials | null> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('get_saved_credentials');
}

export async function saveCredentials(creds: Credentials): Promise<void> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('save_credentials', { creds });
}

// Calculator commands
export async function calculateBunkProjection(subject: Subject, threshold: number): Promise<BunkProjection> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('calculate_bunk_projection', { subject, threshold });
}

export async function calculateRecoveryProjection(subject: Subject, threshold: number): Promise<BunkProjection> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('calculate_recovery_projection', { subject, threshold });
}

export async function simulateDayBunkTauri(
  subjects: Subject[], 
  day: number, 
  timetable: TimetableEntry[], 
  threshold: number
): Promise<SimulateDayResult> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('simulate_day_bunk', { subjects, day, timetable, threshold });
}

// Settings commands
export async function getAppSettings(): Promise<AppSettings> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('get_app_settings');
}

export async function saveAppSettings(settings: AppSettings): Promise<void> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('save_app_settings', { settings });
}

// Export/Import
export async function exportAttendanceData(): Promise<string> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('export_attendance_data');
}

export async function importAttendanceData(json: string): Promise<AttendanceCache> {
  if (!isTauri()) {
    throw new Error('Tauri not available');
  }
  return invoke('import_attendance_data', { json });
}

// Notification helpers
export async function showNotification(title: string, body: string): Promise<void> {
  if (!isTauri()) return;
  const { sendNotification } = await import('@tauri-apps/plugin-notification');
  await sendNotification({ title, body });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isTauri()) return false;
  const { requestPermission } = await import('@tauri-apps/plugin-notification');
  const permission = await requestPermission();
  return permission === 'granted';
}

// Dialog helpers
export async function openFileDialog(filters?: { name: string; extensions: string[] }[]): Promise<string | null> {
  if (!isTauri()) return null;
  const { open } = await import('@tauri-apps/plugin-dialog');
  return open({ filters, multiple: false, directory: false });
}

export async function saveFileDialog(filters?: { name: string; extensions: string[] }[]): Promise<string | null> {
  if (!isTauri()) return null;
  const { save } = await import('@tauri-apps/plugin-dialog');
  return save({ filters });
}