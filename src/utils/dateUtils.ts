import { format, parseISO, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns';

export function formatDate(date: Date | string, pattern: string = 'MMM d, yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, pattern);
}

export function formatTime(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'h:mm a');
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'MMM d, yyyy h:mm a');
}

export function getRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(d, 'MMM d, yyyy');
}

export function getWeekDays(startDate: Date = new Date()): Date[] {
  const start = startOfWeek(startDate, { weekStartsOn: 1 }); // Monday
  const end = endOfWeek(startDate, { weekStartsOn: 1 });
  return eachDayOfInterval({ start, end });
}

export function getDayName(dayIndex: number): string {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return days[dayIndex] || 'Unknown';
}

export function getDayNameShort(dayIndex: number): string {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return days[dayIndex] || 'Unk';
}

export function isWeekend(dayIndex: number): boolean {
  return dayIndex >= 5; // Saturday = 5, Sunday = 6
}

export function getCurrentDayIndex(): number {
  const day = new Date().getDay(); // 0 = Sunday
  return day === 0 ? 6 : day - 1; // Convert to 0 = Monday
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}