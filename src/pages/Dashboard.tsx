import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  TrendingUp, 
  AlertTriangle, 
  Target, 
  Calendar,
  RefreshCw,
  Plus,
  Minus,
  RotateCcw,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { clsx } from 'clsx';
import { formatPercentage, formatAttendance } from '../utils/bunkCalculator';
import { useAttendance } from '../hooks/useAttendance';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressRing } from '../components/ui/ProgressRing';
import { Subject } from '../types';

interface SubjectCardProps {
  subject: Subject & { 
    currentPercentage: number; 
    status: 'safe' | 'borderline' | 'shortage';
    safeBunks: number;
    classesToRecover: number;
  };
  onBunk: () => void;
  onAttend: () => void;
  onReset: () => void;
  threshold: number;
}

function SubjectCard({ subject, onBunk, onAttend, onReset, threshold }: SubjectCardProps) {
  const { projectedTotal, projectedAttended } = subject;
  const isProjected = projectedTotal !== undefined || projectedAttended !== undefined;
  const currentPct = subject.currentPercentage;
  const projectedPct = isProjected 
    ? (projectedAttended! / projectedTotal!) * 100 
    : currentPct;
  const showProjected = isProjected && Math.abs(projectedPct - currentPct) > 0.1;

  const getGuidance = () => {
    const pct = showProjected ? projectedPct : currentPct;
    if (pct >= threshold) {
      const bunks = Math.floor((subject.attendedClasses - (threshold/100) * subject.totalClasses) / (threshold/100));
      return { 
        text: `You can safely bunk ${bunks} more class${bunks !== 1 ? 'es' : ''}`, 
        icon: CheckCircle,
        variant: 'success' as const
      };
    } else {
      const needed = Math.ceil(((threshold/100) * subject.totalClasses - subject.attendedClasses) / (1 - threshold/100));
      return { 
        text: `Attend the next ${needed} class${needed !== 1 ? 'es' : ''} continuously to reach ${threshold}%`, 
        icon: AlertCircle,
        variant: 'danger' as const
      };
    }
  };

  const guidance = getGuidance();
  const GuidanceIcon = guidance.icon;

  return (
    <Card 
      className={clsx('subject-card', subject.status)}
      padding="none"
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="font-mono text-sm bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                {subject.code}
              </span>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {subject.name}
              </h3>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-mono">
              {formatAttendance(subject.attendedClasses, subject.totalClasses)}
              {showProjected && (
                <span className="ml-2 text-primary-600 dark:text-primary-400">
                  → {formatAttendance(projectedAttended!, projectedTotal!)}
                </span>
              )}
            </p>
          </div>
          <div className="flex-shrink-0">
            <ProgressRing 
              percentage={showProjected ? projectedPct : currentPct} 
              size={56} 
              strokeWidth={5}
            />
          </div>
        </div>

        {/* Status & Guidance */}
        <div className="mb-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant={subject.status === 'safe' ? 'success' : subject.status === 'borderline' ? 'warning' : 'danger'} dot>
              {subject.status === 'safe' ? 'Safe' : subject.status === 'borderline' ? 'Borderline' : 'Shortage Warning'}
            </Badge>
            <Badge variant="neutral" size="sm">
              {formatPercentage(currentPct)}
            </Badge>
            {showProjected && (
              <Badge variant="primary" size="sm">
                Projected: {formatPercentage(projectedPct)}
              </Badge>
            )}
          </div>
          <p className={clsx('text-sm flex items-center gap-1.5', guidance.variant === 'success' ? 'text-success-700 dark:text-success-400' : 'text-danger-700 dark:text-danger-400')}>
            <GuidanceIcon className="w-4 h-4 flex-shrink-0" />
            {guidance.text}
          </p>
        </div>

        {/* What-If Controls */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onBunk}
            disabled={showProjected && projectedAttended! === 0}
            className="flex-1 min-w-[80px]"
          >
            <Minus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">-1 Bunk</span>
            <span className="sm:hidden">Bunk</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onAttend}
            className="flex-1 min-w-[80px]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">+1 Attend</span>
            <span className="sm:hidden">Attend</span>
          </Button>
          {showProjected && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="flex-1 min-w-[80px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}

export function Dashboard() {
  const { 
    cache, 
    settings, 
    syncing, 
    subjects, 
    overall, 
    subjectsBelowThreshold,
    syncAttendance,
    loadDemoData,
    bunkClass,
    attendClass,
    resetSubjectProjection,
    savedCredentials,
  } = useAttendance();

  const threshold = settings.attendanceThreshold + settings.personalBuffer;

  if (!cache) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)] px-4">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 text-primary-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-600 dark:text-slate-400">Loading attendance data...</p>
        </div>
      </div>
    );
  }

  // KPI Cards
  const kpiCards = useMemo(() => [
    {
      title: 'Overall Attendance',
      value: overall?.percentage ? formatPercentage(overall.percentage) : '0%',
      icon: TrendingUp,
      color: 'primary',
      trend: overall && overall.percentage >= threshold ? 'up' : 'down',
      subtitle: `${overall?.totalAttended || 0} / ${overall?.totalClasses || 0} classes`,
    },
    {
      title: 'Safe Bunks Remaining',
      value: overall?.safeBunks?.toString() || '0',
      icon: Target,
      color: overall?.safeBunks && overall.safeBunks > 0 ? 'success' : 'warning',
      subtitle: 'Across all subjects',
    },
    {
      title: 'Below 75% Alert',
      value: subjectsBelowThreshold.toString(),
      icon: AlertTriangle,
      color: subjectsBelowThreshold > 0 ? 'danger' : 'success',
      subtitle: subjectsBelowThreshold > 0 ? 'Action needed' : 'All clear',
    },
    {
      title: 'Target Threshold',
      value: `${threshold}%`,
      icon: Target,
      color: 'primary',
      subtitle: settings.personalBuffer > 0 ? `+${settings.personalBuffer}% buffer` : 'Presidency default',
    },
  ], [overall, subjectsBelowThreshold, threshold, settings.personalBuffer]);

  return (
    <div className="pt-16 pb-24 lg:pb-8 px-4 space-y-6 animate-fade-in">
      {/* Header with sync status */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            {cache.lastSynced ? `Last synced: ${new Date(cache.lastSynced).toLocaleString()}` : 'No sync yet'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadDemoData} leftIcon={<RotateCcw className="w-4 h-4" />}>
            Demo
          </Button>
          <Button 
            variant="primary" 
            size="sm" 
            onClick={() => savedCredentials && syncAttendance(savedCredentials.rollNumber, savedCredentials.password, true)}
            loading={syncing}
            leftIcon={<RefreshCw className="w-4 h-4" />}
          >
            Sync Now
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi, index) => (
          <Card key={kpi.title} className="kpi-card stagger-1" style={{ animationDelay: `${index * 50}ms` }}>
            <div className="flex items-start justify-between">
              <div>
                <p className="kpi-label">{kpi.title}</p>
                <p className={clsx('kpi-value', kpi.color === 'success' && 'text-success-600 dark:text-success-400', kpi.color === 'danger' && 'text-danger-600 dark:text-danger-400', kpi.color === 'warning' && 'text-warning-600 dark:text-warning-400')}>
                  {kpi.value}
                </p>
                <p className="kpi-label">{kpi.subtitle}</p>
              </div>
              <div className={clsx('w-12 h-12 rounded-xl flex items-center justify-center', {
                'bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400': kpi.color === 'primary',
                'bg-success-100 dark:bg-success-900/30 text-success-600 dark:text-success-400': kpi.color === 'success',
                'bg-warning-100 dark:bg-warning-900/30 text-warning-600 dark:text-warning-400': kpi.color === 'warning',
                'bg-danger-100 dark:bg-danger-900/30 text-danger-600 dark:text-danger-400': kpi.color === 'danger',
              })}>
                <kpi.icon className="w-6 h-6" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Subjects Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Subjects ({subjects.length})
          </h2>
          <div className="flex items-center gap-2">
            <Badge variant={subjectsBelowThreshold > 0 ? 'danger' : 'success'} dot>
              {subjectsBelowThreshold > 0 ? `${subjectsBelowThreshold} below ${threshold}%` : 'All subjects safe'}
            </Badge>
          </div>
        </div>

        {subjects.length === 0 ? (
          <Card className="text-center py-12">
            <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">No subjects found</h3>
            <p className="text-slate-500 dark:text-slate-400 mb-4">
              Sync your attendance from Linways to see your subjects here.
            </p>
            <Button variant="primary" onClick={() => savedCredentials && syncAttendance(savedCredentials.rollNumber, savedCredentials.password, true)} leftIcon={<RefreshCw className="w-4 h-4" />} disabled={!savedCredentials}>
              Sync Attendance
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {subjects.map((subject) => (
              <SubjectCard
                key={subject.id}
                subject={subject}
                onBunk={() => bunkClass(subject.id)}
                onAttend={() => attendClass(subject.id)}
                onReset={() => resetSubjectProjection(subject.id)}
                threshold={threshold}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/timetable" className="card-hover card p-5 group">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Calendar className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">Timetable</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Map your weekly schedule</p>
            </div>
          </div>
        </Link>
        <Link to="/planner" className="card-hover card p-5 group">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-success-100 dark:bg-success-900/30 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Target className="w-6 h-6 text-success-600 dark:text-success-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">Bunk Planner</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Simulate day bunks safely</p>
            </div>
          </div>
        </Link>
        <Link to="/settings" className="card-hover card p-5 group">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-warning-100 dark:bg-warning-900/30 flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertTriangle className="w-6 h-6 text-warning-600 dark:text-warning-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">Settings</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Threshold, buffer, notifications</p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}