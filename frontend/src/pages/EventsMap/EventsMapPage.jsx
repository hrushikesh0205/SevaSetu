import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Map, List, Filter } from 'lucide-react';
import { getEvents, registerForEvent } from '../../services/eventService';
import { useAuth } from '../../hooks/useAuth';
import EventsMapView from '../../components/map/EventsMapView';
import Loader from '../../components/ui/Loader';

export default function EventsMapPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [registering, setRegistering] = useState(null);
  const [registerError, setRegisterError] = useState('');
  const [registerSuccess, setRegisterSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getEvents()
      .then((data) => {
        if (!cancelled) {
          setEvents(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load events. Please try again.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const filtered = events.filter((ev) => {
    const matchSearch =
      !search.trim() ||
      ev.title?.toLowerCase().includes(search.trim().toLowerCase()) ||
      ev.location?.toLowerCase().includes(search.trim().toLowerCase());
    const matchMode = !modeFilter || ev.mode === modeFilter;
    return matchSearch && matchMode;
  });

  const handleRegister = async (event) => {
    if (!token || !user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'volunteer') {
      setRegisterError('Only volunteers can register for events.');
      return;
    }
    const id = event.id ?? event._id;
    setRegistering(id);
    setRegisterError('');
    setRegisterSuccess('');
    try {
      await registerForEvent(id);
      setRegisterSuccess(`Successfully registered for "${event.title}"!`);
    } catch (err) {
      setRegisterError(err?.response?.data?.message || err.message || 'Registration failed.');
    } finally {
      setRegistering(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 transition-colors duration-300">
      {/* ════════════ Hero Section ════════════ */}
      <div className="relative overflow-hidden mb-6">
        {/* Decorative blobs */}
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-200/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-teal-200/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative bg-gradient-to-r from-emerald-700 to-emerald-500 text-white pt-28 pb-12 px-4 sm:px-6 lg:px-8">
          <div
            className="absolute inset-0 opacity-5 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '32px 32px',
            }}
          />
          <div className="relative max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold mb-2 flex items-center gap-2">
                  <Map className="h-8 w-8 text-emerald-200" />
                  Events Map
                </h1>
                <p className="text-emerald-100 max-w-xl text-lg">Explore all events near you on the map and sign up directly. Find opportunities to make a difference in your community.</p>
              </div>
              <Link
                to="/events"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-emerald-800 font-bold rounded-xl hover:shadow-xl hover:shadow-white/10 transition-all hover:-translate-y-0.5"
              >
                <List className="h-5 w-5" />
                List View
              </Link>
            </div>

            {/* Search & Filter bar */}
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <div className="relative w-full max-w-lg group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
                <input
                  type="text"
                  placeholder="Search events or locations..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-slate-900 border-2 border-transparent focus:border-emerald-200 dark:focus:border-emerald-800 rounded-xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 shadow-lg shadow-emerald-900/5 dark:shadow-none transition-all font-medium"
                />
              </div>

              {/* Mode Filter */}
              <select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value)}
                className="w-full sm:w-48 px-4 py-3.5 bg-white dark:bg-slate-900 border-2 border-transparent focus:border-emerald-200 dark:focus:border-emerald-800 rounded-xl text-gray-700 dark:text-gray-300 font-semibold focus:outline-none focus:ring-4 focus:ring-emerald-500/10 shadow-lg shadow-emerald-900/5 dark:shadow-none appearance-none transition-all cursor-pointer"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M5 8l5 5 5-5'/%3e%3c/svg%3e")`,
                  backgroundPosition: 'right 1rem center',
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: '1.25em 1.25em',
                  paddingRight: '2.5rem'
                }}
              >
                <option value="">All Modes</option>
                <option value="Offline">Offline Only</option>
                <option value="Hybrid">Hybrid Included</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status messages */}
        {registerSuccess && (
          <div className="mb-4 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 flex items-center justify-between">
            <span>{registerSuccess}</span>
            <button onClick={() => setRegisterSuccess('')} className="text-emerald-600 hover:text-emerald-800 font-semibold">✕</button>
          </div>
        )}
        {registerError && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center justify-between">
            <span>{registerError}</span>
            <button onClick={() => setRegisterError('')} className="text-red-500 hover:text-red-700 font-semibold">✕</button>
          </div>
        )}

        {/* Info banner for guests / non-volunteers */}
        {!token && (
          <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 text-sm">
            <Link to="/login" className="font-semibold underline">Sign in</Link> or{' '}
            <Link to="/signup" className="font-semibold underline">register</Link> as a volunteer to join events directly from the map.
          </div>
        )}
        {token && user?.role !== 'volunteer' && (
          <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-sm">
            You are logged in as <span className="font-semibold capitalize">{user.role}</span>. Only volunteers can register for events.
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <Loader size="lg" />
          </div>
        ) : error ? (
          <div className="text-center py-20 text-red-600">
            <p className="text-lg mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="text-center py-20 text-gray-500">
            <Map className="h-14 w-14 mx-auto mb-3 text-gray-300" />
            <p className="text-lg">No events match your search.</p>
            {search || modeFilter ? (
              <button
                onClick={() => { setSearch(''); setModeFilter(''); }}
                className="mt-4 text-emerald-700 font-semibold hover:underline"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        )}

        {/* Map Area */}
        <div className="mt-6 bg-white dark:bg-slate-900 p-2 sm:p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 relative z-0 relative isolate">
          {filtered.length === 0 && !loading && !error && (
            <div className="absolute inset-x-0 top-8 z-10 flex justify-center pointer-events-none">
              <div className="bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-400 px-4 py-2 rounded-lg font-semibold shadow-lg text-sm border border-amber-200 dark:border-amber-800 backdrop-blur-md flex items-center gap-2">
                <Filter className="w-4 h-4" /> No events match your search. Map shows all active venues.
              </div>
            </div>
          )}
          
          <EventsMapView 
            events={filtered.length > 0 ? filtered : events} 
            role={user?.role || 'volunteer'}
            onRegister={handleRegister}
            onViewEvent={(id) => navigate(`/events/${id}`)}
          />
        </div>

        {/* Summary */}
        {!loading && !error && filtered.length > 0 && (
          <p className="mt-3 text-sm text-gray-500 text-center">
            Showing {filtered.length} event{filtered.length !== 1 ? 's' : ''} on map.
            Events without saved GPS coordinates are geocoded from their address (shown as approximate).
          </p>
        )}
      </div>
    </div>
  );
}
