import { useState } from 'react';
import { 
  Plus, 
  Trash2, 
  Calendar,
  X,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAttendance } from '../hooks/useAttendance';
import { useTimetable } from '../hooks/useTimetable';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';

const PERIODS = 8;
const TIME_SLOTS = [
  '08:30-09:30',
  '09:30-10:30',
  '10:45-11:45',
  '11:45-12:45',
  '12:45-01:45',
  '02:00-03:00',
  '03:00-04:00',
  '04:00-05:00',
];

export function Timetable() {
  const { subjects } = useAttendance();
  const { 
    loading, 
    addEntry, 
    updateEntry, 
    deleteEntry, 
    getTimetableGrid,
    dayNames,
    dayNamesShort,
  } = useTimetable(subjects);
  
  const [showModal, setShowModal] = useState<{ day?: number; period?: number; entry?: any } | null>(null);
  const [formData, setFormData] = useState({
    subjectId: '',
    dayOfWeek: 0,
    period: 1,
    startTime: '',
    endTime: '',
  });

  if (loading) {
    return (
      <div className="pt-16 px-4 flex items-center justify-center h-[calc(100vh-4rem)]">
        <div className="text-center">
          <Calendar className="w-12 h-12 text-primary-500 animate-spin mx-auto mb-4" />
          <p className="text-slate-600 dark:text-slate-400">Loading timetable...</p>
        </div>
      </div>
    );
  }

  const grid = getTimetableGrid();

  const openModal = (day?: number, period?: number, entry?: any) => {
    if (entry) {
      setFormData({
        subjectId: entry.subjectId,
        dayOfWeek: entry.dayOfWeek,
        period: entry.period,
        startTime: entry.startTime,
        endTime: entry.endTime,
      });
    } else {
      const periodNum = period ?? 1;
      setFormData({
        subjectId: '',
        dayOfWeek: day || 0,
        period: periodNum,
        startTime: TIME_SLOTS[periodNum - 1]?.split('-')[0] || '',
        endTime: TIME_SLOTS[periodNum - 1]?.split('-')[1] || '',
      });
    }
    setShowModal({ day, period, entry });
  };

  const closeModal = () => {
    setShowModal(null);
    setFormData({
      subjectId: '',
      dayOfWeek: 0,
      period: 1,
      startTime: '',
      endTime: '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subjectId) return;

    if (showModal?.entry) {
      updateEntry(showModal.entry.id, formData);
    } else {
      addEntry(formData);
    }
    closeModal();
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this class from timetable?')) {
      deleteEntry(id);
    }
  };

  return (
    <div className="pt-16 pb-24 lg:pb-8 px-4 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Timetable</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Map your weekly classes to enable day-bunk simulation
          </p>
        </div>
        <Button variant="primary" onClick={() => openModal()} leftIcon={<Plus className="w-4 h-4" />}>
          Add Class
        </Button>
      </div>

      {/* Timetable Grid */}
      <Card className="overflow-x-auto">
        <div className="min-w-[800px]">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700">
                <th className="w-24 p-3 text-left font-medium text-slate-500 dark:text-slate-400 sticky left-0 bg-white dark:bg-slate-900 z-10">
                  Period / Time
                </th>
                {dayNames.map((day, index) => (
                  <th key={index} className={clsx('w-[120px] p-3 text-center font-medium text-slate-500 dark:text-slate-400', index >= 5 && 'bg-slate-50/50 dark:bg-slate-800/50')}>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{dayNamesShort[index]}</div>
                    <div className="text-xs text-slate-400">{day}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: PERIODS }, (_, i) => i + 1).map((period) => (
                <tr key={period} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="w-24 p-3 text-left font-mono text-sm text-slate-600 dark:text-slate-400 sticky left-0 bg-white dark:bg-slate-900 z-10">
                    <div className="font-medium">{period}</div>
                    <div className="text-xs text-slate-400">{TIME_SLOTS[period - 1]}</div>
                  </td>
                  {dayNames.map((_, dayIndex) => {
                    const cellEntry = grid[dayIndex]?.[period] || null;
                    
                    return (
                      <td key={dayIndex} className={clsx('w-[120px] p-2 relative', dayIndex >= 5 && 'bg-slate-50/50 dark:bg-slate-800/50')}>
                        {cellEntry ? (
                          <div 
                            className="card-hover card p-2 h-full cursor-pointer transition-all"
                            onClick={() => openModal(dayIndex, period, cellEntry)}
                          >
                            <div className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">
                              {subjects.find(s => s.id === cellEntry.subjectId)?.name || cellEntry.subjectId}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {subjects.find(s => s.id === cellEntry.subjectId)?.code || ''}
                            </div>
                            <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDelete(cellEntry.id);
                                }}
                                className="p-1 text-danger-500 hover:bg-danger-100 dark:hover:bg-danger-900/30 rounded"
                                aria-label="Delete class"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => openModal(dayIndex, period)}
                            className="w-full h-20 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg flex flex-col items-center justify-center gap-1 text-slate-400 hover:border-primary-300 dark:hover:border-primary-700 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
                          >
                            <Plus className="w-5 h-5" />
                            <span className="text-xs">Add</span>
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Subject Legend */}
      {subjects.length > 0 && (
        <Card>
          <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-4">Available Subjects</h3>
          <div className="flex flex-wrap gap-2">
            {subjects.map((subject) => (
              <Badge 
                key={subject.id} 
                variant={subject.status === 'shortage' ? 'danger' : subject.status === 'borderline' ? 'warning' : 'success'}
                dot
                className="cursor-default"
              >
                {subject.code}
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <Card className="w-full max-w-md animate-bounce-in" padding="lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                {showModal.entry ? 'Edit Class' : 'Add Class'}
              </h2>
              <Button variant="ghost" size="icon" onClick={closeModal}>
                <X className="w-5 h-5" />
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Subject"
                value={formData.subjectId}
                onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                required
                leftIcon={<Calendar className="w-5 h-5" />}
              >
                <select 
                  value={formData.subjectId} 
                  onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                  className="input pl-10"
                  required
                >
                  <option value="">Select a subject</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.code} - {subject.name}
                    </option>
                  ))}
                </select>
              </Input>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Day"
                  value={dayNames[formData.dayOfWeek]}
                  onChange={() => {}}
                  leftIcon={<Calendar className="w-5 h-5" />}
                >
                  <select 
                    value={formData.dayOfWeek} 
                    onChange={(e) => setFormData({ ...formData, dayOfWeek: parseInt(e.target.value) })}
                    className="input pl-10"
                    required
                  >
                    {dayNames.map((day, index) => (
                      <option key={index} value={index}>
                        {dayNamesShort[index]} - {day}
                      </option>
                    ))}
                  </select>
                </Input>

                <Input
                  label="Period"
                  value={formData.period}
                  onChange={(e) => setFormData({ ...formData, period: parseInt(e.target.value) })}
                  type="number"
                  min="1"
                  max={PERIODS}
                  leftIcon={<Calendar className="w-5 h-5" />}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Start Time"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  type="time"
                  required
                />
                <Input
                  label="End Time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  type="time"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="secondary" onClick={closeModal}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  {showModal.entry ? 'Save Changes' : 'Add Class'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}