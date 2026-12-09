import { Subject, BunkProjection } from '../types';

/**
 * Calculate current attendance percentage
 */
export function calculatePercentage(attended: number, total: number): number {
  if (total === 0) return 100;
  return (attended / total) * 100;
}

/**
 * Calculate safe bunks remaining
 * Formula: floor((attended - threshold * total) / threshold)
 * where threshold is 0.75 for 75%
 */
export function calculateSafeBunks(attended: number, total: number, threshold: number = 75): number {
  const thresholdRatio = threshold / 100;
  const numerator = attended - thresholdRatio * total;
  
  if (numerator <= 0) return 0;
  
  return Math.floor(numerator / thresholdRatio);
}

/**
 * Calculate classes needed to recover to threshold
 * Formula: ceil((threshold * total - attended) / (1 - threshold))
 */
export function calculateClassesToRecover(attended: number, total: number, threshold: number = 75): number {
  const thresholdRatio = threshold / 100;
  const numerator = thresholdRatio * total - attended;
  
  if (numerator <= 0) return 0;
  
  return Math.ceil(numerator / (1 - thresholdRatio));
}

/**
 * Get attendance status based on percentage and threshold
 */
export function getAttendanceStatus(percentage: number, threshold: number = 75): 'safe' | 'borderline' | 'shortage' {
  if (percentage >= threshold + 3) return 'safe';
  if (percentage >= threshold) return 'borderline';
  return 'shortage';
}

/**
 * Get projected percentage after bunking/attending
 */
export function getProjectedPercentage(
  attended: number, 
  total: number, 
  bunkDelta: number = 0, 
  attendDelta: number = 0
): number {
  const newAttended = attended + attendDelta;
  const newTotal = total + bunkDelta + attendDelta;
  
  if (newTotal === 0) return 100;
  return (newAttended / newTotal) * 100;
}

/**
 * Create a full bunk projection for a subject
 */
export function createBunkProjection(subject: Subject, threshold: number = 75): BunkProjection {
  const currentPercentage = calculatePercentage(subject.attendedClasses, subject.totalClasses);
  
  // Use projected values if available, otherwise current
  const projectedAttended = subject.projectedAttended ?? subject.attendedClasses;
  const projectedTotal = subject.projectedTotal ?? subject.totalClasses;
  const projectedPercentage = calculatePercentage(projectedAttended, projectedTotal);
  
  const safeBunksRemaining = calculateSafeBunks(subject.attendedClasses, subject.totalClasses, threshold);
  const classesToRecover = calculateClassesToRecover(subject.attendedClasses, subject.totalClasses, threshold);
  
  return {
    subjectId: subject.id,
    currentPercentage,
    projectedPercentage,
    safeBunksRemaining,
    classesToRecover,
    threshold,
  };
}

/**
 * Calculate overall attendance across all subjects
 */
export function calculateOverallAttendance(subjects: Subject[]): { 
  totalAttended: number; 
  totalClasses: number; 
  percentage: number;
  safeBunks: number;
  subjectsBelowThreshold: number;
} {
  const totalAttended = subjects.reduce((sum, s) => sum + s.attendedClasses, 0);
  const totalClasses = subjects.reduce((sum, s) => sum + s.totalClasses, 0);
  const percentage = calculatePercentage(totalAttended, totalClasses);
  const safeBunks = calculateSafeBunks(totalAttended, totalClasses, 75);
  const subjectsBelowThreshold = subjects.filter(s => 
    calculatePercentage(s.attendedClasses, s.totalClasses) < 75
  ).length;
  
  return {
    totalAttended,
    totalClasses,
    percentage,
    safeBunks,
    subjectsBelowThreshold,
  };
}

/**
 * Simulate bunking a full day
 */
export function simulateDayBunk(
  subjects: Subject[],
  daySubjectIds: string[],
  threshold: number = 75
): { projections: BunkProjection[]; allSafe: boolean; warnings: string[] } {
  const projections: BunkProjection[] = [];
  const warnings: string[] = [];
  let allSafe = true;
  
  for (const subject of subjects) {
    if (daySubjectIds.includes(subject.id)) {
      // Add 1 bunk to this subject
      const projected = createBunkProjection({
        ...subject,
        projectedTotal: subject.totalClasses + 1,
        projectedAttended: subject.attendedClasses,
      }, threshold);
      
      projections.push(projected);
      
      const currentPct = calculatePercentage(subject.attendedClasses, subject.totalClasses);
      
      if (projected.projectedPercentage < threshold && currentPct >= threshold) {
        allSafe = false;
        warnings.push(
          `${subject.name} will drop below ${threshold}% (from ${currentPct.toFixed(1)}% to ${projected.projectedPercentage.toFixed(1)}%)`
        );
      } else if (projected.projectedPercentage < threshold) {
        warnings.push(
          `${subject.name} remains below ${threshold}% (${projected.projectedPercentage.toFixed(1)}%)`
        );
      }
    }
  }
  
  if (warnings.length === 0 && projections.length > 0) {
    warnings.push('All subjects will stay above threshold');
  }
  
  return { projections, allSafe, warnings };
}

/**
 * Generate demo data for testing
 */
export function generateDemoData(): Subject[] {
  return [
    { id: '1', code: 'CSE101', name: 'Data Structures & Algorithms', totalClasses: 42, attendedClasses: 38 },
    { id: '2', code: 'CSE102', name: 'Database Management Systems', totalClasses: 38, attendedClasses: 32 },
    { id: '3', code: 'CSE103', name: 'Computer Networks', totalClasses: 36, attendedClasses: 24 },
    { id: '4', code: 'MTH101', name: 'Discrete Mathematics', totalClasses: 40, attendedClasses: 35 },
    { id: '5', code: 'PHY101', name: 'Engineering Physics', totalClasses: 34, attendedClasses: 28 },
    { id: '6', code: 'HUM101', name: 'Technical Communication', totalClasses: 30, attendedClasses: 27 },
    { id: '7', code: 'CSE104', name: 'Operating Systems', totalClasses: 36, attendedClasses: 22 },
    { id: '8', code: 'ECE101', name: 'Digital Logic Design', totalClasses: 32, attendedClasses: 30 },
  ];
}

/**
 * Format percentage for display
 */
export function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`;
}

/**
 * Format attended/total for display
 */
export function formatAttendance(attended: number, total: number): string {
  return `${attended} / ${total}`;
}