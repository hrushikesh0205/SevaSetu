import { useAuth } from '../../hooks/useAuth';
import Sidebar from './Sidebar';
import { Link } from 'react-router-dom';
import { Search, Sun, Moon, Monitor, ChevronDown, LogOut, Menu } from 'lucide-react';
import { useState } from 'react';
import NotificationDropdown from './NotificationDropdown';
import { useTheme } from '../../context/ThemeContext';
import { getDashboardPath } from '../../utils/constants';

export default function DashboardLayout({ children, title }) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const role = user?.role;
  const dashboardPath = role ? getDashboardPath(role) : '/dashboard/volunteer';

  const profilePath =
    role === 'ngo'
      ? '/profile/ngo'
      : role === 'volunteer' || role === 'coordinator'
        ? '/volunteer/me'
        : null;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <Sidebar 
        mobileMenuOpen={mobileMenuOpen} 
        setMobileMenuOpen={setMobileMenuOpen} 
        collapsed={collapsed}
        setCollapsed={setCollapsed}
      />
      
      {/* Main content area — shifts right to account for sidebar */}
      <div className={`flex-1 w-full transition-all duration-300 min-w-0 ${collapsed ? "sm:ml-[72px]" : "sm:ml-[260px]"}`}>
        {/* Top header bar */}
        <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-100 dark:border-slate-800 transition-colors duration-300">
          <div className="flex items-center justify-between px-4 sm:px-8 py-4">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setMobileMenuOpen(true)}
                className="p-1.5 -ml-1.5 sm:hidden rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="w-6 h-6" />
              </button>
              <h1 className="text-xl font-bold text-slate-800 dark:text-white truncate">{title || 'Dashboard'}</h1>
            </div>
            <div className="flex items-center gap-4">
              {/* Search */}
              <div className="relative hidden lg:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-64 pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-sm text-slate-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-colors duration-300"
                />
              </div>
              

              {/* Theme switcher */}
              <div className="hidden sm:flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1">
                <button
                  onClick={() => setTheme('light')}
                  className={`p-2 rounded-full transition ${theme === 'light' ? 'bg-emerald-100 text-emerald-700' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
                  title="Light mode"
                  aria-label="Set light mode"
                >
                  <Sun className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setTheme('dark')}
                  className={`p-2 rounded-full transition ${theme === 'dark' ? 'bg-emerald-100 text-emerald-700' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
                  title="Dark mode"
                  aria-label="Set dark mode"
                >
                  <Moon className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setTheme('system')}
                  className={`p-2 rounded-full transition ${theme === 'system' ? 'bg-emerald-100 text-emerald-700' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
                  title="System theme"
                  aria-label="Set system mode"
                >
                  <Monitor className="w-4 h-4" />
                </button>
              </div>
              {/* Notifications */}
              <NotificationDropdown />
              
              {/* User avatar */}
              {/* Profile dropdown */}
              <div className="relative">
                <button
                  onClick={() => setProfileOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center font-semibold text-sm">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 shadow-xl">
                    <div className="px-2 py-1 text-sm font-semibold text-slate-800 dark:text-white truncate">
                      {user?.name || 'User'}
                    </div>
                    <div className="my-2 border-t border-slate-100 dark:border-slate-700" />
                    <Link
                      to={dashboardPath}
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-lg px-2 py-1.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                    >
                      Dashboard
                    </Link>
                    {profilePath && (
                      <Link
                        to={profilePath}
                        onClick={() => setProfileOpen(false)}
                        className="block rounded-lg px-2 py-1.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                      >
                        Profile
                      </Link>
                    )}
                    <Link
                      to="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="block rounded-lg px-2 py-1.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                    >
                      Settings
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        setProfileOpen(false);
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
