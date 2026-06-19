import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import {
  LayoutDashboard, CalendarDays, Map, User,
  LogOut, ChevronLeft, ChevronRight,
  Users, BarChart3, FileText, Sparkles, UserCheck, TrendingUp, ClipboardList, FolderKanban, Heart, Activity, ClipboardCheck
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const VOLUNTEER_NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard/volunteer?tab=dashboard', tab: 'dashboard' },
  { label: 'My Events', icon: CalendarDays, path: '/dashboard/volunteer?tab=events', tab: 'events' },
  { label: 'Event Map', icon: Map, path: '/dashboard/volunteer?tab=map', tab: 'map' },
  { label: 'My Tasks', icon: ClipboardCheck, path: '/dashboard/volunteer?tab=tasks', tab: 'tasks' },
  { label: 'Certificates', icon: FileText, path: '/dashboard/volunteer?tab=certificates', tab: 'certificates' },
  { label: 'Donations', icon: Heart, path: '/dashboard/volunteer?tab=donations', tab: 'donations' },
  { label: 'Profile', icon: User, path: '/dashboard/volunteer?tab=profile', tab: 'profile' },
];

const COORDINATOR_NAV = [
  { label: 'Overview', icon: LayoutDashboard, path: '/dashboard/coordinator?tab=overview', tab: 'overview' },
  { label: 'Assigned Events', icon: ClipboardList, path: '/dashboard/coordinator?tab=events', tab: 'events' },
  { label: 'Registrations', icon: Users, path: '/dashboard/coordinator?tab=registrations', tab: 'registrations' },
  { label: 'Recommendations', icon: TrendingUp, path: '/dashboard/coordinator?tab=recommendations', tab: 'recommendations' },
  { label: 'Attendance', icon: UserCheck, path: '/dashboard/coordinator?tab=attendance', tab: 'attendance' },
  { label: 'Reports', icon: FileText, path: '/dashboard/coordinator?tab=reports', tab: 'reports' },
  { label: 'Event Map', icon: Map, path: '/dashboard/coordinator?tab=map', tab: 'map' },
  { label: 'Live Event Map', icon: Activity, path: '/dashboard/coordinator?tab=live-map', tab: 'live-map' },
  { label: 'Task Pipeline', icon: ClipboardCheck, path: '/dashboard/coordinator?tab=tasks', tab: 'tasks' },
];

const NGO_NAV = [
  { label: 'Overview', icon: LayoutDashboard, path: '/dashboard/ngo?tab=overview', tab: 'overview' },
  { label: 'Events', icon: CalendarDays, path: '/dashboard/ngo?tab=events', tab: 'events' },
  { label: 'Event Map', icon: Map, path: '/dashboard/ngo?tab=map', tab: 'map' },
  { label: 'Registrations', icon: FolderKanban, path: '/dashboard/ngo?tab=registrations', tab: 'registrations' },
  { label: 'Coordinators', icon: Users, path: '/dashboard/ngo?tab=coordinators', tab: 'coordinators' },
  { label: 'Attendance', icon: UserCheck, path: '/dashboard/ngo?tab=attendance', tab: 'attendance' },
  { label: 'Reports', icon: BarChart3, path: '/dashboard/ngo?tab=reports', tab: 'reports' },
  { label: 'Donations', icon: Heart, path: '/dashboard/ngo?tab=donations', tab: 'donations' },
];

const ADMIN_NAV = [
  { label: 'Overview', icon: LayoutDashboard, path: '/dashboard/admin?tab=overview', tab: 'overview' },
  { label: 'Applications', icon: Sparkles, path: '/dashboard/admin?tab=applications', tab: 'applications' },
  { label: 'Users', icon: Users, path: '/dashboard/admin?tab=users', tab: 'users' },
  { label: 'Events', icon: CalendarDays, path: '/dashboard/admin?tab=events', tab: 'events' },
  { label: 'Events Map', icon: Map, path: '/dashboard/admin?tab=map', tab: 'map' },
  { label: 'Donations', icon: FileText, path: '/dashboard/admin?tab=donations', tab: 'donations' },
];

const NAV_MAP = {
  volunteer: VOLUNTEER_NAV,
  coordinator: COORDINATOR_NAV,
  ngo: NGO_NAV,
  admin: ADMIN_NAV,
};

const ROLE_COLORS = {
  volunteer: 'bg-emerald-100 text-emerald-700',
  coordinator: 'bg-blue-100 text-blue-700',
  ngo: 'bg-teal-100 text-teal-700',
  admin: 'bg-red-100 text-red-700',
};

export default function Sidebar({ mobileMenuOpen, setMobileMenuOpen, collapsed, setCollapsed }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const role = user?.role || 'volunteer';
  const navItems = NAV_MAP[role] || VOLUNTEER_NAV;
  const roleColor = ROLE_COLORS[role] || ROLE_COLORS.volunteer;
  const currentTab = new URLSearchParams(location.search).get('tab');

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-[990] sm:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      
      <aside
        className={`fixed left-0 top-0 h-screen bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 flex flex-col z-[1000] transition-transform duration-300 sm:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'sm:w-[72px]' : 'sm:w-[260px]'} w-[260px]`}
      >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-50 dark:border-slate-800">
        <img src="/img/logooo.png" alt="SevaSetu Logo" className="w-9 h-9 object-contain" />
        {!collapsed && (
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-slate-800 dark:text-white">SevaSetu</span>
          </div>
        )}
      </div>

      {/* User */}
      <div className={`px-5 py-4 border-b border-slate-50 dark:border-slate-800 ${collapsed ? 'flex justify-center' : ''}`}>
        <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center font-semibold text-sm shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-800 dark:text-white truncate">{user?.name || 'User'}</div>
              <span className={`inline-block mt-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${roleColor}`}>
                {role}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(`/dashboard/${role}`) && currentTab === item.tab;
          const Icon = item.icon;
          return (
              <Link
              key={item.label}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative
                ${isActive
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200 dark:shadow-none'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:text-emerald-700 dark:hover:text-emerald-400'
                }
                ${collapsed ? 'justify-center px-2' : ''}
              `}
              title={collapsed ? item.label : undefined}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'}`} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="px-3 py-4 border-t border-slate-50 dark:border-slate-800 space-y-2">
        <button
          onClick={logout}
          className={`flex items-center gap-2 w-full px-3 py-2.5 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl text-sm font-medium transition ${collapsed ? 'justify-center' : ''}`}
        >
          <LogOut className="w-5 h-5" />
          {!collapsed && 'Logout'}
        </button>
      </div>

      {/* Collapse button - Hidden on mobile */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="hidden sm:flex absolute -right-3 top-20 w-6 h-6 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm items-center justify-center text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 z-50"
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </aside>
    </>
  );
}
