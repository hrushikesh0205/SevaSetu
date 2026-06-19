import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown, LogOut } from 'lucide-react';
import NotificationDropdown from './NotificationDropdown';
import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { getDashboardPath } from '../../utils/constants';

export default function Navbar() {
  const location = useLocation();
  const { user, token, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const role = user?.role;
  const dashboardPath = role ? getDashboardPath(role) : '/login';

  const navLinkClass = (path) =>
    `relative text-sm font-semibold transition-all duration-300 ${location.pathname === path
      ? 'text-emerald-700 dark:text-emerald-400'
      : 'text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400'
    }`;

  return (
    <nav className="fixed top-0 left-0 w-full z-[1001] transition-all duration-300 pointer-events-none pt-3">
      <div className="mx-auto w-[94%] max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-row flex-nowrap justify-between items-center pointer-events-auto transition-all duration-300 bg-white/60 dark:bg-slate-900/80 backdrop-blur-2xl shadow-lg shadow-slate-200/30 dark:shadow-none border border-white/40 dark:border-slate-800/50 rounded-2xl py-3 relative">

        {/* Logo - Left side on all screens */}
        <Link to="/" className="flex items-center gap-2 group shrink-0">
          <img src="/img/logooo.png" alt="SevaSetu Logo" className="w-8 h-8 sm:w-10 sm:h-10 object-contain drop-shadow-md" />
          <span className="text-lg sm:text-lg font-bold text-slate-800 dark:text-white">SevaSetu</span>
        </Link>

        {/* Desktop nav links - centered */}
        <div className="hidden lg:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
          <Link to="/" className={navLinkClass('/')}>Home</Link>
          <Link to="/events" className={navLinkClass('/events')}>Explore Events</Link>
          <Link to="/events/map" className={navLinkClass('/events/map')}>Event Map</Link>
          <Link to="/donate" className={navLinkClass('/donate')}>Donate</Link>
          <Link to="/stories" className={navLinkClass('/stories')}>Impact Stories</Link>
          <Link to="/about" className={navLinkClass('/about')}>About</Link>
        </div>

        {/* Right side and Mobile Menu Toggle */}
        <div className="flex items-center gap-2 sm:gap-4">
          {token ? (
            <>
              <NotificationDropdown />
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 px-2 py-1 sm:px-3 sm:py-2 bg-white/90 dark:bg-slate-800 border border-emerald-100 dark:border-slate-700 shadow-sm rounded-xl hover:shadow-md transition"
                >
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center font-semibold text-sm">
                    {user?.name?.charAt(0)?.toUpperCase()}
                  </div>
                  <ChevronDown size={14} className="text-slate-400 dark:text-slate-500 hidden sm:block" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-3 w-52 bg-white dark:bg-slate-800 rounded-xl shadow-xl dark:shadow-2xl border border-slate-100 dark:border-slate-700 p-4 space-y-3">
                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">{user?.name}</div>
                    <Link to={role === 'ngo' ? '/profile/ngo' : '/volunteer/me'} className="block text-sm text-slate-600 dark:text-slate-300 hover:text-emerald-700 transition" onClick={() => setProfileOpen(false)}>
                      Profile
                    </Link>
                    <Link to={dashboardPath} className="block text-sm text-slate-600 dark:text-slate-300 hover:text-emerald-700 transition" onClick={() => setProfileOpen(false)}>
                      Dashboard
                    </Link>
                    <Link to={role === 'volunteer' ? '/dashboard/volunteer?tab=events' : dashboardPath} className="block text-sm text-slate-600 dark:text-slate-300 hover:text-emerald-700 transition" onClick={() => setProfileOpen(false)}>
                      My Events
                    </Link>
                    <button
                      onClick={() => { logout(); setProfileOpen(false); }}
                      className="flex items-center gap-2 text-sm text-red-500 hover:text-red-600 w-full transition"
                    >
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="hidden sm:inline-block text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 transition">
                Sign In
              </Link>
              <Link to="/login" className="sm:hidden text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-700 px-1">
                Log In
              </Link>
              <Link
                to="/signup"
                className="px-3 py-1.5 sm:px-5 sm:py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-full font-semibold text-xs sm:text-sm shadow-lg shadow-emerald-200/50 hover:shadow-xl hover:scale-105 transition-all duration-300 whitespace-nowrap"
              >
                Get Started
              </Link>
            </>
          )}

          {/* Mobile toggle */}
          <button className="lg:hidden text-slate-700 dark:text-slate-300 p-1 sm:p-2 shrink-0 z-50 ml-1" onClick={() => setIsOpen(!isOpen)} aria-label="Toggle menu">
            {isOpen ? <X className="h-6 w-6 sm:h-7 sm:w-7" /> : <Menu className="h-6 w-6 sm:h-7 sm:w-7" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <div className="md:hidden mx-auto w-[94%] mt-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-white/20 dark:border-slate-800 shadow-xl rounded-2xl overflow-hidden pointer-events-auto">
          <div className="px-4 py-4 space-y-1">
            <Link to="/" className="block py-3 text-slate-700 dark:text-slate-300 hover:text-emerald-700 font-medium" onClick={() => setIsOpen(false)}>Home</Link>
            <Link to="/events" className="block py-3 text-slate-700 dark:text-slate-300 hover:text-emerald-700 font-medium" onClick={() => setIsOpen(false)}>Explore Events</Link>
            <Link to="/events/map" className="block py-3 text-slate-700 dark:text-slate-300 hover:text-emerald-700 font-medium" onClick={() => setIsOpen(false)}>Event Map</Link>
            <Link to="/stories" className="block py-3 text-slate-700 dark:text-slate-300 hover:text-emerald-700 font-medium" onClick={() => setIsOpen(false)}>Impact Stories</Link>
            <Link to="/donate" className="block py-3 text-slate-700 dark:text-slate-300 hover:text-emerald-700 font-medium" onClick={() => setIsOpen(false)}>Donate</Link>
            <Link to="/about" className="block py-3 text-slate-700 dark:text-slate-300 hover:text-emerald-700 font-medium" onClick={() => setIsOpen(false)}>About</Link>

          </div>
        </div>
      )}
    </nav>
  );
}