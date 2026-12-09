export interface Subject {
  id: string;
  code: string;
  name: string;
  totalClasses: number;
  attendedClasses: number;
  projectedTotal?: number;
  projectedAttended?: number;
}

export interface AttendanceCache {
  subjects: Subject[];
  lastSynced: string;
  rollNumber: string;
  syncStatus: 'never' | 'success' | 'failed' | 'in_progress';
  errorMessage?: string;
}

export interface Credentials {
  rollNumber: string;
  password: string;
  remember: boolean;
}

export interface AppSettings {
  attendanceThreshold: number;
  personalBuffer: number;
  darkMode: boolean;
  notificationsEnabled: boolean;
  autoSyncOnStartup: boolean;
  demoMode: boolean;
}

export interface TimetableEntry {
  id: string;
  subjectId: string;
  dayOfWeek: number; // 0 = Monday, 6 = Sunday
  period: number;
  startTime: string;
  endTime: string;
}

export interface BunkProjection {
  subjectId: string;
  currentPercentage: number;
  projectedPercentage: number;
  safeBunksRemaining: number;
  classesToRecover: number;
  threshold: number;
}

export interface SubjectProjection {
  subjectId: string;
  subjectName: string;
  currentPercentage: number;
  projectedPercentage: number;
  willDropBelowThreshold: boolean;
  threshold: number;
}

export interface SimulateDayResult {
  day: number;
  dayName: string;
  affectedSubjects: SubjectProjection[];
  allSafe: boolean;
  warnings: string[];
}

export interface AttendanceStatus {
  status: 'safe' | 'borderline' | 'shortage';
  color: 'success' | 'warning' | 'danger';
  label: string;
}

export interface SyncResult {
  success: boolean;
  cache?: AttendanceCache;
  error?: string;
}

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const DAY_NAMES_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const DEFAULT_THRESHOLD = 75.0;
export const BUFFER_OPTIONS = [0, 3, 5]; // 75%, 78%, 80%