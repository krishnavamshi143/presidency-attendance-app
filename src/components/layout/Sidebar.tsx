import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Calendar, 
  Target, 
  Settings, 
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sun
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAttendance } from '../../hooks/useAttendance';
import { Button } from '../ui/Button';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Timetable', href: '/timetable', icon: Calendar },
  { name: 'Planner', href: '/planner', icon: Target },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar({ collapsed = false, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const location = useLocation();
  const { settings, toggleDarkMode } = useAttendance();

  return (
    <aside
      className={clsx(
        'sidebar flex flex-col',
        collapsed && 'w-16',
        !collapsed && 'w-64'
      )}
      aria-label="Main navigation"
    >
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200/50 dark:border-slate-700/50">
        {!collapsed && (
          <NavLink to="/" className="flex items-center gap-2" aria-label="Presidency Attendance">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
              <LayoutDashboard className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold text-slate-900 dark:text-slate-100">Presidency Attendance</span>
          </NavLink>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={clsx(collapsed && 'mx-auto')}
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </Button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navigation">
        {navigation.map((item) => {
          const isActive = location.pathname === item.href || 
            (item.href !== '/' && location.pathname.startsWith(item.href));
          
          return (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive: active }) => clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                'text-slate-600 dark:text-slate-400',
                'hover:bg-slate-100 dark:hover:bg-slate-800',
                'hover:text-slate-900 dark:hover:text-slate-100',
                active && 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300',
                collapsed && 'justify-center'
              )}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed ? item.name : undefined}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              {!collapsed && <span>{item.name}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200/50 dark:border-slate-700/50">
        {!collapsed ? (
          <div className="space-y-3">
            <Button
              variant="ghost"
              className="w-full justify-start gap-3"
              onClick={toggleDarkMode}
            >
              <Moon className="w-5 h-5 hidden dark:block" />
              <Sun className="w-5 h-5 block dark:hidden" />
              <span>{settings.darkMode ? 'Light Mode' : 'Dark Mode'}</span>
            </Button>
            
            <NavLink to="/settings" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100">
              <HelpCircle className="w-5 h-5" />
              <span>Help & About</span>
            </NavLink>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleDarkMode}
              aria-label={settings.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {settings.darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
            <NavLink
              to="/settings"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </NavLink>
          </div>
        )}
      </div>
    </aside>
  );
}