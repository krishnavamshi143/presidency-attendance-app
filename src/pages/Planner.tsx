import { useState } from 'react';
import { 
  AlertTriangle, 
  CheckCircle, 
  Target,
  AlertCircle,
  Minus,
  Plus,
  RotateCcw,
  Lightbulb
} from 'lucide-react';
import { clsx } from 'clsx';
import { formatPercentage } from '../utils/bunkCalculator';
import { useAttendance } from '../hooks/useAttendance';
import { useTimetable } from '../hooks/useTimetable';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressRing } from '../components/ui/ProgressRing';
import { DAY_NAMES, DAY_NAMES_SHORT } from '../types';

interface SimulationResult {
  day: number;
  dayName: string;
  affectedSubjects: Array<{
    subjectId: string;
    subjectName: string;
    currentPercentage: number;
    projectedPercentage: number;
    willDropBelowThreshold: boolean;
    threshold: number;
  }>;
  allSafe: boolean;
  warnings: string[];
}

export function Planner() {
  const { 
    subjects, 
    settings, 
    simulateBunkDay,
    bunkClass,
    attendClass,
    resetSubjectProjection,
  } = useAttendance();
  const { getSubjectIdsForDay, getEntriesForDay } = useTimetable(subjects);
  
  const [simulationResults, setSimulationResults] = useState<SimulationResult | null>(null);
  const [expandedDays, setExpandedDays] = useState<Set<number>>(new Set());
  const threshold = settings.attendanceThreshold + settings.personalBuffer;

  // Run simulation for a day
  const runSimulation = async (day: number) => {
    const result = await simulateBunkDay(day, []);
    if (result) {
      setSimulationResults(result);
      setExpandedDays(prev => new Set([...prev, day]));
    }
  };

  // Clear simulation
  const clearSimulation = () => {
    setSimulationResults(null);
  };

  // Get subjects for a specific day
  const getDaySubjects = (day: number) => {
    const subjectIds = getSubjectIdsForDay(day);
    return subjects.filter(s => subjectIds.includes(s.id));
  };

  // Check if day has classes
  const dayHasClasses = (day: number) => {
    return getEntriesForDay(day).length > 0;
  };

  // Get day status without simulation
  const getDayStatus = (day: number) => {
    const daySubjects = getDaySubjects(day);
    if (daySubjects.length === 0) return 'empty';
    
    const willDrop = daySubjects.some(s => {
      const currentPct = s.currentPercentage;
      const projectedPct = (s.attendedClasses / (s.totalClasses + 1)) * 100;
      return currentPct >= threshold && projectedPct < threshold;
    });
    
    const alreadyBelow = daySubjects.some(s => s.currentPercentage < threshold);
    
    if (willDrop) return 'danger';
    if (alreadyBelow) return 'warning';
    return 'safe';
  };

  return (
    <div className="pt-16 pb-24 lg:pb-8 px-4 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Bunk Planner</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Simulate bunking entire days to see impact on your attendance
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          <Target className="w-4 h-4" />
          <span>Threshold: {threshold}%</span>
          {settings.personalBuffer > 0 && (
            <Badge variant="primary" size="sm">+{settings.personalBuffer}% buffer</Badge>
          )}
        </div>
      </div>

      {/* Week Overview */}
      <Card>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-4">Weekly Overview</h3>
        <div className="grid grid-cols-7 gap-2">
          {DAY_NAMES.map((_, index) => {
            const status = getDayStatus(index);
            const hasClasses = dayHasClasses(index);
            const daySubjects = getDaySubjects(index);
            
            return (
              <button
                key={index}
                onClick={() => runSimulation(index)}
                disabled={!hasClasses}
                className={clsx(
                  'relative p-3 rounded-xl text-center transition-all',
                  'hover:scale-[1.02] active:scale-[0.98]',
                  !hasClasses && 'opacity-50 cursor-not-allowed',
                  status === 'danger' && 'bg-danger-50 dark:bg-danger-900/20 border-2 border-danger-300 dark:border-danger-700',
                  status === 'warning' && 'bg-warning-50 dark:bg-warning-900/20 border-2 border-warning-300 dark:border-warning-700',
                  status === 'safe' && 'bg-success-50 dark:bg-success-900/20 border-2 border-success-300 dark:border-success-700',
                  status === 'empty' && 'bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-600',
                  expandedDays.has(index) && 'ring-2 ring-primary-500'
                )}
              >
                <div className="font-medium text-sm text-slate-900 dark:text-slate-100">
                  {DAY_NAMES_SHORT[index]}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {daySubjects.length} class{daySubjects.length !== 1 ? 'es' : ''}
                </div>
                {!hasClasses && (
                  <div className="absolute top-2 right-2">
                    <Badge variant="neutral" size="sm">No classes</Badge>
                  </div>
                )}
                {status === 'danger' && (
                  <div className="absolute -top-1 -right-1">
                    <Badge variant="danger" size="sm" dot>Risk</Badge>
                  </div>
                )}
                {status === 'warning' && (
                  <div className="absolute -top-1 -right-1">
                    <Badge variant="warning" size="sm" dot>Below</Badge>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Simulation Results */}
      {simulationResults && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                {simulationResults.allSafe ? (
                  <CheckCircle className="w-5 h-5 text-success-500" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-danger-500" />
                )}
                Simulation: Bunking {simulationResults.dayName}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {simulationResults.allSafe 
                  ? 'All subjects will stay above threshold' 
                  : `${simulationResults.warnings.filter(w => w.includes('drop')).length} subject(s) will drop below ${threshold}%`}
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={clearSimulation}>
              <RotateCcw className="w-5 h-5" />
            </Button>
          </div>

          <div className="space-y-3">
            {simulationResults.affectedSubjects.map((subj, idx) => (
              <div 
                key={idx} 
                className={clsx('card p-4', subj.willDropBelowThreshold && 'border-l-4 border-danger-500')}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-slate-900 dark:text-slate-100">
                      {subj.subjectName}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="neutral" size="sm">
                        {formatPercentage(subj.currentPercentage)}
                      </Badge>
                      <span className="text-slate-400">→</span>
                      <Badge 
                        variant={subj.projectedPercentage < threshold ? 'danger' : 'success'} 
                        size="sm"
                      >
                        {formatPercentage(subj.projectedPercentage)}
                      </Badge>
                      {subj.willDropBelowThreshold && (
                        <Badge variant="danger" size="sm">
                          Drops below {threshold}%!
                        </Badge>
                      )}
                    </div>
                  </div>
                  <ProgressRing percentage={subj.projectedPercentage} size={50} strokeWidth={4} />
                </div>
              </div>
            ))}

            {simulationResults.warnings.length > 0 && !simulationResults.allSafe && (
              <div className="p-4 bg-danger-50 dark:bg-danger-900/20 rounded-lg border border-danger-200 dark:border-danger-800">
                <h4 className="font-medium text-danger-800 dark:text-danger-200 flex items-center gap-2 mb-2">
                  <AlertCircle className="w-4 h-4" />
                  Warnings
                </h4>
                <ul className="text-sm text-danger-700 dark:text-danger-300 space-y-1">
                  {simulationResults.warnings.map((warning, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="flex-shrink-0 mt-0.5">•</span>
                      {warning}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {simulationResults.allSafe && (
              <div className="p-4 bg-success-50 dark:bg-success-900/20 rounded-lg border border-success-200 dark:border-success-800">
                <div className="flex items-center gap-2 text-success-800 dark:text-success-200">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-medium">Safe to bunk {simulationResults.dayName}!</span>
                </div>
                <p className="text-sm text-success-700 dark:text-success-300 mt-1">
                  All subjects will maintain attendance above {threshold}%.
                </p>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Detailed Subject Projections */}
      <Card>
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-4">Subject Projections (What-If)</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
          Adjust attendance for individual subjects to see projected percentages
        </p>
        
        {subjects.length === 0 ? (
          <div className="text-center py-8 text-slate-500 dark:text-slate-400">
            <Lightbulb className="w-12 h-12 mx-auto mb-4 text-slate-300 dark:text-slate-600" />
            <p>No subjects loaded. Sync attendance to use the planner.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.map((subject) => {
              const currentPct = subject.currentPercentage;
              const projectedTotal = subject.projectedTotal ?? subject.totalClasses;
              const projectedAttended = subject.projectedAttended ?? subject.attendedClasses;
              const projectedPct = (projectedAttended / projectedTotal) * 100;
              const isProjected = subject.projectedTotal !== undefined || subject.projectedAttended !== undefined;
              const willDrop = currentPct >= threshold && projectedPct < threshold;

              return (
                <div 
                  key={subject.id} 
                  className={clsx('card p-4', willDrop && 'border-l-4 border-danger-500')}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                          {subject.code}
                        </span>
                        <Badge 
                          variant={subject.status === 'safe' ? 'success' : subject.status === 'borderline' ? 'warning' : 'danger'}
                          size="sm"
                        >
                          {subject.status}
                        </Badge>
                      </div>
                      <h4 className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {subject.name}
                      </h4>
                    </div>
                    <ProgressRing 
                      percentage={isProjected ? projectedPct : currentPct} 
                      size={48} 
                      strokeWidth={4}
                    />
                  </div>

                  <div className="mb-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-slate-600 dark:text-slate-400">Current</span>
                      <span className="font-mono font-medium">{formatPercentage(currentPct)}</span>
                    </div>
                    {isProjected && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-600 dark:text-slate-400">Projected</span>
                        <span className={clsx('font-mono font-medium', projectedPct < threshold ? 'text-danger-600 dark:text-danger-400' : 'text-success-600 dark:text-success-400')}>
                          {formatPercentage(projectedPct)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => bunkClass(subject.id)}
                      className="flex-1 min-w-[70px]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Bunk</span>
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => attendClass(subject.id)}
                      className="flex-1 min-w-[70px]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Attend</span>
                    </Button>
                    {isProjected && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => resetSubjectProjection(subject.id)}
                        className="flex-1 min-w-[70px]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Reset</span>
                      </Button>
                    )}
                  </div>

                  {willDrop && (
                    <div className="mt-3 p-2 bg-danger-50 dark:bg-danger-900/20 rounded-lg border border-danger-200 dark:border-danger-800">
                      <p className="text-xs text-danger-700 dark:text-danger-300 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Will drop below {threshold}%!
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Tips */}
      <Card className="bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800">
        <div className="flex items-start gap-3">
          <Lightbulb className="w-6 h-6 text-primary-600 dark:text-primary-400 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="font-semibold text-primary-900 dark:text-primary-100">Pro Tips</h4>
            <ul className="text-sm text-primary-800 dark:text-primary-200 mt-2 space-y-1">
              <li>• Map your timetable first to enable day-bunk simulation</li>
              <li>• Green = Safe to bunk, Amber = Careful, Red = Attend classes</li>
              <li>• Use what-if buttons to plan ahead without affecting real data</li>
              <li>• Personal buffer (78%/80%) gives extra safety margin</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}