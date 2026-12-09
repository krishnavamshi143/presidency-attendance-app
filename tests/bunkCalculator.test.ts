import { describe, it, expect } from 'vitest';
import { 
  calculatePercentage, 
  calculateSafeBunks, 
  calculateClassesToRecover, 
  getAttendanceStatus,
  calculateOverallAttendance,
  formatPercentage,
  formatAttendance,
  generateDemoData
} from '../src/utils/bunkCalculator';

describe('Bunk Calculator', () => {
  describe('calculatePercentage', () => {
    it('should calculate correct percentage', () => {
      expect(calculatePercentage(30, 40)).toBe(75);
      expect(calculatePercentage(34, 42)).toBeCloseTo(80.95, 1);
      expect(calculatePercentage(0, 10)).toBe(0);
      expect(calculatePercentage(10, 10)).toBe(100);
    });

    it('should handle zero total', () => {
      expect(calculatePercentage(0, 0)).toBe(100);
      expect(calculatePercentage(5, 0)).toBe(100);
    });
  });

  describe('calculateSafeBunks', () => {
    it('should calculate safe bunks correctly at 75% threshold', () => {
      // At exactly 75%: 30/40 = 75%, can bunk 0 more
      expect(calculateSafeBunks(30, 40, 75)).toBe(0);
      
      // Above 75%: 34/42 ≈ 80.95%, can bunk 3 more
      // floor((34 - 0.75*42) / 0.75) = floor((34 - 31.5) / 0.75) = floor(2.5/0.75) = floor(3.33) = 3
      expect(calculateSafeBunks(34, 42, 75)).toBe(3);
      
      // Well above: 38/42 ≈ 90.47%, can bunk 11 more
      // floor((38 - 31.5) / 0.75) = floor(6.5/0.75) = floor(8.66) = 8
      expect(calculateSafeBunks(38, 42, 75)).toBe(8);
      
      // Below 75%: 24/40 = 60%, can bunk 0 (need to attend)
      expect(calculateSafeBunks(24, 40, 75)).toBe(0);
    });

    it('should work with different thresholds', () => {
      // At 80% threshold: 32/40 = 80%, can bunk 0
      expect(calculateSafeBunks(32, 40, 80)).toBe(0);
      
      // Above 80%: 35/40 = 87.5%, can bunk 3
      // floor((35 - 32) / 0.8) = floor(3/0.8) = floor(3.75) = 3
      expect(calculateSafeBunks(35, 40, 80)).toBe(3);
    });
  });

  describe('calculateClassesToRecover', () => {
    it('should calculate recovery classes correctly at 75% threshold', () => {
      // At exactly 75%: need 0
      expect(calculateClassesToRecover(30, 40, 75)).toBe(0);
      
      // Below 75%: 24/40 = 60%, need 16 classes
      // ceil((30 - 24) / 0.25) = ceil(6/0.25) = ceil(24) = 24
      expect(calculateClassesToRecover(24, 40, 75)).toBe(24);
      
      // Slightly below: 29/40 = 72.5%, need 2 classes
      // ceil((30 - 29) / 0.25) = ceil(1/0.25) = ceil(4) = 4
      expect(calculateClassesToRecover(29, 40, 75)).toBe(4);
    });

    it('should return 0 when already at or above threshold', () => {
      expect(calculateClassesToRecover(30, 40, 75)).toBe(0);
      expect(calculateClassesToRecover(35, 40, 75)).toBe(0);
    });
  });

  describe('getAttendanceStatus', () => {
    it('should return correct status at 75% threshold', () => {
      expect(getAttendanceStatus(78, 75)).toBe('safe');
      expect(getAttendanceStatus(77, 75)).toBe('borderline');
      expect(getAttendanceStatus(75, 75)).toBe('borderline');
      expect(getAttendanceStatus(74.9, 75)).toBe('shortage');
      expect(getAttendanceStatus(60, 75)).toBe('shortage');
    });

    it('should work with buffer thresholds', () => {
      expect(getAttendanceStatus(80, 78)).toBe('borderline'); // 78% with 3% buffer = 78% threshold
      expect(getAttendanceStatus(81, 78)).toBe('safe');
      expect(getAttendanceStatus(77, 78)).toBe('shortage');
    });
  });

  describe('calculateOverallAttendance', () => {
    it('should aggregate across all subjects', () => {
      const subjects = [
        { id: '1', code: 'CSE101', name: 'DSA', totalClasses: 40, attendedClasses: 35 },
        { id: '2', code: 'CSE102', name: 'DBMS', totalClasses: 30, attendedClasses: 25 },
        { id: '3', code: 'MTH101', name: 'Math', totalClasses: 20, attendedClasses: 18 },
      ];

      const result = calculateOverallAttendance(subjects);
      
      expect(result.totalAttended).toBe(78);
      expect(result.totalClasses).toBe(90);
      expect(result.percentage).toBeCloseTo(86.67, 1);
      expect(result.subjectsBelowThreshold).toBe(0); // All above 75%
    });

    it('should count subjects below threshold', () => {
      const subjects = [
        { id: '1', code: 'CSE101', name: 'DSA', totalClasses: 40, attendedClasses: 35 }, // 87.5%
        { id: '2', code: 'CSE102', name: 'DBMS', totalClasses: 30, attendedClasses: 20 }, // 66.7%
        { id: '3', code: 'MTH101', name: 'Math', totalClasses: 20, attendedClasses: 18 }, // 90%
      ];

      const result = calculateOverallAttendance(subjects);
      expect(result.subjectsBelowThreshold).toBe(1);
    });
  });

  describe('formatPercentage', () => {
    it('should format with one decimal place', () => {
      expect(formatPercentage(75)).toBe('75.0%');
      expect(formatPercentage(80.95)).toBe('81.0%');
      expect(formatPercentage(100)).toBe('100.0%');
    });
  });

  describe('formatAttendance', () => {
    it('should format as attended/total', () => {
      expect(formatAttendance(34, 42)).toBe('34 / 42');
      expect(formatAttendance(0, 10)).toBe('0 / 10');
    });
  });

  describe('generateDemoData', () => {
    it('should generate valid demo subjects', () => {
      const subjects = generateDemoData();
      
      expect(subjects.length).toBe(8);
      subjects.forEach(s => {
        expect(s.id).toBeDefined();
        expect(s.code).toBeDefined();
        expect(s.name).toBeDefined();
        expect(s.totalClasses).toBeGreaterThan(0);
        expect(s.attendedClasses).toBeGreaterThanOrEqual(0);
        expect(s.attendedClasses).toBeLessThanOrEqual(s.totalClasses);
      });
    });
  });
});

// Integration tests for the 75% bunk math formulas
describe('75% Bunk Math Integration', () => {
  it('should match manual calculation for safe bunks', () => {
    // Formula: floor((attended - 0.75 * total) / 0.75)
    const testCases = [
      { attended: 34, total: 42, expected: 3 },  // 34 - 31.5 = 2.5, /0.75 = 3.33, floor = 3
      { attended: 38, total: 42, expected: 8 },  // 38 - 31.5 = 6.5, /0.75 = 8.66, floor = 8
      { attended: 30, total: 40, expected: 0 },  // 30 - 30 = 0, /0.75 = 0
      { attended: 29, total: 40, expected: 0 },  // Below threshold
    ];

    testCases.forEach(({ attended, total, expected }) => {
      expect(calculateSafeBunks(attended, total, 75)).toBe(expected);
    });
  });

  it('should match manual calculation for recovery classes', () => {
    // Formula: ceil((0.75 * total - attended) / 0.25)
    const testCases = [
      { attended: 24, total: 40, expected: 24 }, // (30 - 24) / 0.25 = 6/0.25 = 24
      { attended: 29, total: 40, expected: 4 },  // (30 - 29) / 0.25 = 1/0.25 = 4
      { attended: 27, total: 36, expected: 0 },  // (27 - 27) / 0.25 = 0/0.25 = 0 (already at 75%)
    ];

    testCases.forEach(({ attended, total, expected }) => {
      expect(calculateClassesToRecover(attended, total, 75)).toBe(expected);
    });
  });

  it('should verify the reciprocal relationship', () => {
    // If you can bunk X more, then you need to attend Y to recover from (attended - X)
    const attended = 34;
    const total = 42;
    const threshold = 75;
    
    const safeBunks = calculateSafeBunks(attended, total, threshold);
    
    // If we bunk safeBunks times, we should be at exactly threshold
    const newAttended = attended;
    const newTotal = total + safeBunks;
    const newPercentage = (newAttended / newTotal) * 100;
    
    // Should be at or just above threshold
    expect(newPercentage).toBeGreaterThanOrEqual(threshold);
    expect(newPercentage).toBeLessThan(threshold + 1);
  });
});