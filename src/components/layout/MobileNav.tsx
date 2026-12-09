import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Calendar, 
  Target, 
  Settings,
} from 'lucide-react';
import { clsx } from 'clsx';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Timetable', href: '/timetable', icon: Calendar },
  { name: 'Planner', href: '/planner', icon: Target },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export function MobileNav() {
  const location = useLocation();

  return (
    <nav 
      className="mobile-nav flex justify-around px-2 py-2"
      role="navigation"
      aria-label="Mobile navigation"
    >
      {navigation.map((item) => {
        const isActive = location.pathname === item.href || 
          (item.href !== '/' && location.pathname.startsWith(item.href));
        
        return (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive: active }) => clsx(
              'mobile-nav-item',
              active && 'active'
            )}
            aria-current={isActive ? 'page' : undefined}
          >
            <item.icon className="w-6 h-6" aria-hidden="true" />
            <span className="text-xs font-medium">{item.name}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}