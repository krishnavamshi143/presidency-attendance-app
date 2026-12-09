import { useState, useEffect, useCallback } from 'react';
import { TimetableEntry, Subject } from '../types';
import { DAY_NAMES, DAY_NAMES_SHORT } from '../types';

const TIMETABLE_STORAGE_KEY = 'timetable_entries';

export function useTimetable(subjects: Subject[] = []) {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Load timetable from localStorage on init
  useEffect(() => {
    loadTimetable();
  }, []);

  const loadTimetable = () => {
    try {
      const stored = localStorage.getItem(TIMETABLE_STORAGE_KEY);
      if (stored) {
        setEntries(JSON.parse(stored));
      }
    } catch (err) {
      console.error('Failed to load timetable:', err);
    } finally {
      setLoading(false);
    }
  };

  const addEntry = useCallback((entry: Omit<TimetableEntry, 'id'>) => {
    const newEntry: TimetableEntry = {
      ...entry,
      id: crypto.randomUUID(),
    };
    setEntries(prev => {
      const updated = [...prev, newEntry];
      localStorage.setItem(TIMETABLE_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
    return newEntry;
  }, []);

  const updateEntry = useCallback((id: string, updates: Partial<TimetableEntry>) => {
    setEntries(prev => {
      const updated = prev.map(e => e.id === id ? { ...e, ...updates } : e);
      localStorage.setItem(TIMETABLE_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const deleteEntry = useCallback((id: string) => {
    setEntries(prev => {
      const updated = prev.filter(e => e.id !== id);
      localStorage.setItem(TIMETABLE_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const getEntriesForDay = useCallback((day: number) => {
    return entries.filter(e => e.dayOfWeek === day).sort((a, b) => a.period - b.period);
  }, [entries]);

  const getSubjectIdsForDay = useCallback((day: number) => {
    return getEntriesForDay(day).map(e => e.subjectId);
  }, [entries]);

  const getSubjectsForDay = useCallback((day: number) => {
    const subjectIds = getSubjectIdsForDay(day);
    return subjects.filter(s => subjectIds.includes(s.id));
  }, [entries, subjects]);

  const clearTimetable = useCallback(() => {
    setEntries([]);
    localStorage.removeItem(TIMETABLE_STORAGE_KEY);
  }, []);

  const getPeriodsForDay = useCallback((day: number) => {
    const dayEntries = getEntriesForDay(day);
    const periods = new Set(dayEntries.map(e => e.period));
    return Array.from(periods).sort((a, b) => a - b);
  }, [entries]);

  // Generate empty timetable grid for UI
  const getTimetableGrid = useCallback(() => {
    const grid: Record<number, Record<number, TimetableEntry | null>> = {};
    
    for (let day = 0; day < 6; day++) { // Monday to Saturday
      grid[day] = {};
      const maxPeriod = Math.max(...entries.filter(e => e.dayOfWeek === day).map(e => e.period), 8);
      for (let period = 1; period <= maxPeriod; period++) {
        const entry = entries.find(e => e.dayOfWeek === day && e.period === period);
        grid[day][period] = entry || null;
      }
    }
    return grid;
  }, [entries]);

  return {
    entries,
    loading,
    addEntry,
    updateEntry,
    deleteEntry,
    getEntriesForDay,
    getSubjectIdsForDay,
    getSubjectsForDay,
    getPeriodsForDay,
    getTimetableGrid,
    clearTimetable,
    dayNames: DAY_NAMES,
    dayNamesShort: DAY_NAMES_SHORT,
  };
}