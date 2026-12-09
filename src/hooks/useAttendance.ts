import { useState, useEffect, useCallback } from 'react';
import { AttendanceCache, AppSettings, Credentials, TimetableEntry } from '../types';
import { 
  loginAndSync, 
  loadCachedAttendance, 
  saveAttendanceCache, 
  clearCredentials,
  getSavedCredentials,
  simulateDayBunkTauri,
  getAppSettings,
  saveAppSettings,
  exportAttendanceData,
  importAttendanceData,
  showNotification,
} from '../utils/tauri';
import { calculateSafeBunks, calculateClassesToRecover, getAttendanceStatus, calculateOverallAttendance, generateDemoData } from '../utils/bunkCalculator';
import { DEFAULT_THRESHOLD } from '../types';

export function useAttendance() {
  const [cache, setCache] = useState<AttendanceCache | null>(null);
  const [settings, setSettings] = useState<AppSettings>({
    attendanceThreshold: DEFAULT_THRESHOLD,
    personalBuffer: 0,
    darkMode: true,
    notificationsEnabled: true,
    autoSyncOnStartup: false,
    demoMode: false,
  });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedCredentials, setSavedCredentials] = useState<Credentials | null>(null);

  // Load initial data
  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      setLoading(true);
      
      // Load settings
      const savedSettings = await getAppSettings();
      setSettings(savedSettings);
      
      // Apply dark mode
      if (savedSettings.darkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }

      // Load saved credentials
      const creds = await getSavedCredentials();
      if (creds) {
        setSavedCredentials(creds);
      }

      // Load cached attendance
      const cached = await loadCachedAttendance();
      setCache(cached);
    } catch (err) {
      console.error('Failed to initialize app:', err);
      setError('Failed to load app data');
    } finally {
      setLoading(false);
    }
  };

  const syncAttendance = async (rollNumber: string, password: string, remember: boolean) => {
    setSyncing(true);
    setError(null);
    
    try {
      const newCache = await loginAndSync(rollNumber, password, remember);
      setCache(newCache);
      setSavedCredentials(remember ? { rollNumber, password, remember: true } : null);
      
      await showNotification('Sync Complete', `Attendance updated for ${newCache.subjects.length} subjects`);
      
      return newCache;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Sync failed';
      setError(errorMessage);
      throw err;
    } finally {
      setSyncing(false);
    }
  };

  const loadDemoData = async () => {
    setSyncing(true);
    try {
      const demoSubjects = generateDemoData();
      const demoCache: AttendanceCache = {
        subjects: demoSubjects,
        lastSynced: new Date().toISOString(),
        rollNumber: 'DEMO',
        syncStatus: 'success',
      };
      setCache(demoCache);
      await saveAttendanceCache(demoCache);
      await showNotification('Demo Loaded', 'Demo attendance data loaded for testing');
    } catch (err) {
      console.error('Failed to load demo data:', err);
    } finally {
      setSyncing(false);
    }
  };

  const updateSubjectProjection = (subjectId: string, projectedTotal?: number, projectedAttended?: number) => {
    setCache(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        subjects: prev.subjects.map(s => 
          s.id === subjectId 
            ? { ...s, projectedTotal, projectedAttended }
            : s
        ),
      };
    });
  };

  const resetSubjectProjection = (subjectId: string) => {
    updateSubjectProjection(subjectId, undefined, undefined);
  };

  const bunkClass = (subjectId: string) => {
    setCache(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        subjects: prev.subjects.map(s => {
          if (s.id !== subjectId) return s;
          const newTotal = (s.projectedTotal ?? s.totalClasses) + 1;
          const newAttended = s.projectedAttended ?? s.attendedClasses;
          return { ...s, projectedTotal: newTotal, projectedAttended: newAttended };
        }),
      };
    });
  };

  const attendClass = (subjectId: string) => {
    setCache(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        subjects: prev.subjects.map(s => {
          if (s.id !== subjectId) return s;
          const newTotal = (s.projectedTotal ?? s.totalClasses) + 1;
          const newAttended = (s.projectedAttended ?? s.attendedClasses) + 1;
          return { ...s, projectedTotal: newTotal, projectedAttended: newAttended };
        }),
      };
    });
  };

  const simulateBunkDay = useCallback(async (day: number, timetable: TimetableEntry[]) => {
    if (!cache) return null;
    
    const threshold = settings.attendanceThreshold + settings.personalBuffer;
    try {
      const result = await simulateDayBunkTauri(cache.subjects, day, timetable, threshold);
      return result;
    } catch (err) {
      console.error('Simulation failed:', err);
      return null;
    }
  }, [cache, settings]);

  const updateSettings = async (newSettings: Partial<AppSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    await saveAppSettings(updated);
    
    // Apply dark mode immediately
    if (newSettings.darkMode !== undefined) {
      if (newSettings.darkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  };

  const toggleDarkMode = async () => {
    await updateSettings({ darkMode: !settings.darkMode });
  };

  const logout = async () => {
    await clearCredentials();
    setSavedCredentials(null);
    setCache(null);
  };

  const exportData = async () => {
    try {
      const json = await exportAttendanceData();
      return json;
    } catch (err) {
      console.error('Export failed:', err);
      throw err;
    }
  };

  const importData = async (json: string) => {
    try {
      const newCache = await importAttendanceData(json);
      setCache(newCache);
      return newCache;
    } catch (err) {
      console.error('Import failed:', err);
      throw err;
    }
  };

  // Computed values
  const overall = cache ? calculateOverallAttendance(cache.subjects) : null;
  const subjectsWithStatus = cache?.subjects.map(subject => {
    const currentPct = subject.attendedClasses / subject.totalClasses * 100 || 100;
    const threshold = settings.attendanceThreshold + settings.personalBuffer;
    const status = getAttendanceStatus(currentPct, threshold);
    const safeBunks = calculateSafeBunks(subject.attendedClasses, subject.totalClasses, threshold);
    const classesToRecover = calculateClassesToRecover(subject.attendedClasses, subject.totalClasses, threshold);
    
    return {
      ...subject,
      currentPercentage: currentPct,
      status,
      safeBunks,
      classesToRecover,
    };
  }) || [];

  const subjectsBelowThreshold = subjectsWithStatus.filter(s => s.status === 'shortage').length;
  const subjectsBorderline = subjectsWithStatus.filter(s => s.status === 'borderline').length;
  const subjectsSafe = subjectsWithStatus.filter(s => s.status === 'safe').length;

  return {
    // State
    cache,
    settings,
    loading,
    syncing,
    error,
    savedCredentials,
    
    // Computed
    overall,
    subjects: subjectsWithStatus,
    subjectsBelowThreshold,
    subjectsBorderline,
    subjectsSafe,
    
    // Actions
    syncAttendance,
    loadDemoData,
    updateSubjectProjection,
    resetSubjectProjection,
    bunkClass,
    attendClass,
    simulateBunkDay,
    updateSettings,
    toggleDarkMode,
    logout,
    exportData,
    importData,
    initializeApp,
  };
}