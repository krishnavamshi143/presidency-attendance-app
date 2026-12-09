import { useState } from 'react';
import { 
  Moon, 
  Sun, 
  Bell, 
  Shield, 
  Target,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Info,
  AlertCircle,
  CheckCircle,
  Github,
  ExternalLink,
  X
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAttendance } from '../hooks/useAttendance';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Toggle } from '../components/ui/Toggle';
import { Badge } from '../components/ui/Badge';

export function Settings() {
  const { 
    settings, 
    updateSettings, 
    toggleDarkMode, 
    logout, 
    exportData, 
    importData,
    cache,
    savedCredentials,
  } = useAttendance();
  
  const [showExportDialog, setShowExportDialog] = useState(false);

  const handleExport = async () => {
    try {
      const json = await exportData();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `presidency-attendance-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      await importData(text);
      setShowExportDialog(false);
    } catch (err) {
      console.error('Import failed:', err);
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImport(file);
  };

  const handleClearAllData = async () => {
    if (confirm('This will delete ALL local data including credentials, attendance cache, and timetable. Are you sure?')) {
      if (confirm('This action cannot be undone. Click OK to confirm.')) {
        await logout();
        localStorage.clear();
        window.location.reload();
      }
    }
  };

  return (
    <div className="pt-16 pb-24 lg:pb-8 px-4 space-y-6 animate-fade-in max-w-3xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Customize your attendance tracking experience
        </p>
      </div>

      {/* Appearance */}
      <Card>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
            <Moon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Appearance</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Choose your preferred theme</p>
          </div>
        </div>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Sun className="w-5 h-5 text-slate-400" />
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">Dark Mode</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Use dark theme (default)</p>
              </div>
            </div>
            <Toggle
              checked={settings.darkMode}
              onChange={toggleDarkMode}
              aria-label="Toggle dark mode"
            />
          </div>
        </div>
      </Card>

      {/* Attendance Threshold */}
      <Card>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-warning-100 dark:bg-warning-900/30 flex items-center justify-center">
            <Target className="w-5 h-5 text-warning-600 dark:text-warning-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Attendance Threshold</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Configure your minimum attendance requirements</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">University Minimum (Fixed)</label>
            <div className="flex items-center gap-3">
              <Badge variant="danger" size="lg">75.0%</Badge>
              <span className="text-sm text-slate-500 dark:text-slate-400">Presidency University requirement</span>
            </div>
          </div>

          <div>
            <label className="label">Personal Buffer</label>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
              Add extra safety margin above the university minimum
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { value: 0, label: 'None (75%)', desc: 'University minimum only' },
                { value: 3, label: '+3% (78%)', desc: 'Recommended buffer' },
                { value: 5, label: '+5% (80%)', desc: 'Conservative buffer' },
              ].map((option) => (
                <button
                  key={option.value}
                  onClick={() => updateSettings({ personalBuffer: option.value })}
                  className={clsx(
                    'px-4 py-2 rounded-lg text-sm font-medium border-2 transition-all',
                    settings.personalBuffer === option.value
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  )}
                >
                  <div className="font-semibold">{option.label}</div>
                  <div className="text-xs opacity-75">{option.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2 text-sm">
              <Info className="w-4 h-4 text-primary-500" />
              <span className="text-slate-700 dark:text-slate-300">
                Effective threshold: <strong>{settings.attendanceThreshold + settings.personalBuffer}%</strong>
                (75% + {settings.personalBuffer}% buffer)
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Notifications */}
      <Card>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-success-100 dark:bg-success-900/30 flex items-center justify-center">
            <Bell className="w-5 h-5 text-success-600 dark:text-success-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Notifications</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Receive alerts for attendance changes</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-slate-400" />
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">Enable Notifications</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Get alerts when attendance drops below threshold</p>
              </div>
            </div>
            <Toggle
              checked={settings.notificationsEnabled}
              onChange={(checked) => updateSettings({ notificationsEnabled: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <RotateCcw className="w-5 h-5 text-slate-400" />
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">Auto-sync on Startup</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Automatically sync attendance when app opens</p>
              </div>
            </div>
            <Toggle
              checked={settings.autoSyncOnStartup}
              onChange={(checked) => updateSettings({ autoSyncOnStartup: checked })}
            />
          </div>
        </div>
      </Card>

      {/* Data Management */}
      <Card>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <Shield className="w-5 h-5 text-slate-600 dark:text-slate-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Data Management</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Backup, restore, and manage your data</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button 
              variant="outline" 
              onClick={handleExport}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Export Data (JSON)
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setShowExportDialog(true)}
              leftIcon={<Upload className="w-4 h-4" />}
            >
              Import Data (JSON)
            </Button>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2 text-sm">
              <Info className="w-4 h-4 text-primary-500" />
              <span className="text-slate-700 dark:text-slate-300">
                Data is stored locally on your device. Export regularly for backup.
              </span>
            </div>
          </div>

          {cache && (
            <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
              <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-3">Current Data Status</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Subjects</p>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">{cache.subjects.length}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Last Sync</p>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {cache.lastSynced ? new Date(cache.lastSynced).toLocaleDateString() : 'Never'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Roll Number</p>
                  <p className="font-semibold text-slate-900 dark:text-slate-100 font-mono">{cache.rollNumber}</p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Status</p>
                  <Badge variant={cache.syncStatus === 'success' ? 'success' : 'danger'}>
                    {cache.syncStatus}
                  </Badge>
                </div>
              </div>
            </div>
          )}

          {savedCredentials && (
            <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">Saved Credentials</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {savedCredentials.rollNumber} (auto-login enabled)
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={logout} leftIcon={<RotateCcw className="w-4 h-4" />}>
                  Clear
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Danger Zone */}
      <Card className="border-danger-200 dark:border-danger-800 bg-danger-50 dark:bg-danger-900/10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-danger-100 dark:bg-danger-900/30 flex items-center justify-center">
            <AlertCircle className="w-5 h-5 text-danger-600 dark:text-danger-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Danger Zone</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Irreversible actions</p>
          </div>
        </div>

        <Button 
          variant="danger" 
          onClick={handleClearAllData}
          leftIcon={<Trash2 className="w-4 h-4" />}
          className="w-full"
        >
          Clear All Local Data
        </Button>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 text-center">
          This will delete credentials, attendance cache, timetable, and all settings.
        </p>
      </Card>

      {/* About */}
      <Card>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
            <Info className="w-5 h-5 text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">About</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">App information and links</p>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-success-500" />
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">Version 1.0.0</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">Tauri v2 + React + TypeScript</p>
              </div>
            </div>
            <Badge variant="primary">Cross-platform</Badge>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <Github className="w-5 h-5 text-slate-500" />
            <span className="text-sm text-slate-700 dark:text-slate-300">Open source on GitHub</span>
            <ExternalLink className="w-4 h-4 text-slate-400 ml-auto" />
          </div>

          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <Shield className="w-5 h-5 text-slate-500" />
            <span className="text-sm text-slate-700 dark:text-slate-300">No data sent to external servers</span>
            <CheckCircle className="w-4 h-4 text-success-500 ml-auto" />
          </div>

          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <Target className="w-5 h-5 text-slate-500" />
            <span className="text-sm text-slate-700 dark:text-slate-300">Built for Presidency University students</span>
          </div>
        </div>
      </Card>

      {/* Import/Export Modal */}
      {showExportDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <Card className="w-full max-w-md animate-bounce-in" padding="lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Import / Export Data</h2>
              <Button variant="ghost" size="icon" onClick={() => setShowExportDialog(false)}>
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="space-y-4">
              <Button 
                variant="outline" 
                onClick={handleExport}
                leftIcon={<Download className="w-4 h-4" />}
                className="w-full justify-start"
              >
                Export Data (JSON)
              </Button>
              <label className="w-full cursor-pointer">
                <Button 
                  variant="outline" 
                  leftIcon={<Upload className="w-4 h-4" />}
                  className="w-full justify-start"
                >
                  Import Data (JSON)
                  <input
                    type="file"
                    accept=".json"
                    className="sr-only"
                    onChange={handleImportFile}
                  />
                </Button>
              </label>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}