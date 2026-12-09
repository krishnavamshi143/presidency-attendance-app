import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, AlertCircle, GraduationCap, Shield, Zap } from 'lucide-react';
import { useAttendance } from '../hooks/useAttendance';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { Toggle } from '../components/ui/Toggle';

export function Login() {
  const navigate = useNavigate();
  const { syncAttendance, loadDemoData, savedCredentials, loading } = useAttendance();
  
  const [rollNumber, setRollNumber] = useState(savedCredentials?.rollNumber || '');
  const [password, setPassword] = useState(savedCredentials?.password || '');
  const [remember, setRemember] = useState(savedCredentials?.remember || false);
  const [errors, setErrors] = useState<{ rollNumber?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const validateForm = () => {
    const newErrors: { rollNumber?: string; password?: string } = {};
    if (!rollNumber.trim()) newErrors.rollNumber = 'Roll number is required';
    else if (!/^\d{4}[A-Z]{3}\d{4}$/.test(rollNumber.trim())) {
      newErrors.rollNumber = 'Format: 2024CSE0001 (Year + Branch + Number)';
    }
    if (!password) newErrors.password = 'Password is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await syncAttendance(rollNumber.trim().toUpperCase(), password, remember);
      navigate('/');
    } catch (err) {
      // Error handled by hook
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setSubmitting(true);
    try {
      await loadDemoData();
      navigate('/');
    } catch (err) {
      console.error('Demo load failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  if (!loading) {
    return null; // Will render after loading
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 mb-4">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            Presidency Attendance
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Bunk Manager & Attendance Tracker
          </p>
        </div>

        {/* Login Card */}
        <Card className="animate-slide-up" padding="lg">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Roll Number */}
            <Input
              label="Presidency Roll Number"
              placeholder="2024CSE0001"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
              error={errors.rollNumber}
              leftIcon={<GraduationCap className="w-5 h-5" />}
              autoComplete="username"
              required
              disabled={submitting}
            />

            {/* Password */}
            <Input
              label="Linways Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              leftIcon={<Shield className="w-5 h-5" />}
              showPasswordToggle
              autoComplete="current-password"
              required
              disabled={submitting}
            />

            {/* Remember me */}
            <div className="flex items-center justify-between">
              <Toggle
                checked={remember}
                onChange={setRemember}
                label="Remember my credentials locally on this device for 1-click sync"
                size="sm"
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              fullWidth
              size="lg"
              loading={submitting}
              leftIcon={<Zap className="w-5 h-5" />}
            >
              Login & Sync Attendance
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-700" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                Or
              </span>
            </div>
          </div>

          {/* Demo Button */}
          <Button
            type="button"
            variant="outline"
            fullWidth
            size="lg"
            onClick={handleDemo}
            disabled={submitting}
            leftIcon={<CheckCircle className="w-5 h-5" />}
          >
            Load Demo Data (Test Offline)
          </Button>

          {/* Features */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
              <div className="w-8 h-8 rounded-lg bg-success-100 dark:bg-success-900/30 flex items-center justify-center flex-shrink-0">
                <Shield className="w-4 h-4 text-success-600 dark:text-success-400" />
              </div>
              <span>Credentials stored securely in device local storage</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
              <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
                <Zap className="w-4 h-4 text-primary-600 dark:text-primary-400" />
              </div>
              <span>Native Rust sync engine - works offline after first sync</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
              <div className="w-8 h-8 rounded-lg bg-warning-100 dark:bg-warning-900/30 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-4 h-4 text-warning-600 dark:text-warning-400" />
              </div>
              <span>75% threshold with personal buffer (78%/80%)</span>
            </div>
          </div>
        </Card>

        {/* Footer */}
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Made for Presidency University students
        </p>
      </div>
    </div>
  );
}