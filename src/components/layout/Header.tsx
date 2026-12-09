import { Menu, ChevronDown, LogOut, User, RefreshCw } from 'lucide-react';
import { clsx } from 'clsx';
import { useState } from 'react';
import { useAttendance } from '../../hooks/useAttendance';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface HeaderProps {
  onMenuClick: () => void;
  sidebarCollapsed: boolean;
}

export function Header({ onMenuClick, sidebarCollapsed }: HeaderProps) {
  const { 
    cache, 
    syncing, 
    logout, 
    loadDemoData 
  } = useAttendance();
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <header className={clsx(
      'fixed top-0 right-0 h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-200/50 dark:border-slate-700/50 z-30 flex items-center justify-between px-4 transition-all duration-300',
      sidebarCollapsed ? 'left-16 lg:left-0' : 'left-64 lg:left-0'
    )}>
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick}
          className="lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="w-6 h-6" />
        </Button>
        
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
          <RefreshCw className={clsx('w-4 h-4', syncing && 'animate-spin')} />
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {cache?.rollNumber || 'Not synced'}
          </span>
          {cache && (
            <Badge 
              variant={cache.syncStatus === 'success' ? 'success' : cache.syncStatus === 'failed' ? 'danger' : 'neutral'}
              size="sm"
              dot
            >
              {cache.syncStatus === 'success' ? 'Synced' : cache.syncStatus === 'failed' ? 'Failed' : 'Never'}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowUserMenu(!showUserMenu)}
            aria-expanded={showUserMenu}
            aria-haspopup="true"
            className="flex items-center gap-2"
          >
            <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
              <User className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </div>
            <span className="hidden sm:block text-sm font-medium text-slate-700 dark:text-slate-300">
              {cache?.rollNumber || 'Guest'}
            </span>
            <ChevronDown className="w-4 h-4 hidden sm:block" />
          </Button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 card shadow-lg py-2 animate-slide-down">
              <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-700">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {cache?.rollNumber || 'Guest User'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {cache?.lastSynced ? `Last synced: ${new Date(cache.lastSynced).toLocaleString()}` : 'No sync yet'}
                </p>
              </div>
              
              <div className="py-1">
                <button
                  onClick={loadDemoData}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="w-4 h-4" />
                  Load Demo Data
                </button>
              </div>
              
              <div className="border-t border-slate-200 dark:border-slate-700 pt-1">
                <button
                  onClick={logout}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-danger-600 dark:text-danger-400 hover:bg-danger-50 dark:hover:bg-danger-900/20"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}