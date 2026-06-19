import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Calendar,
  Users,
  TrendingUp,
  ChevronDown,
  Map,
  ArrowRight,
  Sparkles,
  SlidersHorizontal,
  X,
  Clock,
  Heart,
} from 'lucide-react';
import { getEvents } from '../../services/eventService';
import { formatEventDateRange, isEventCompleted, isEventUpcoming } from '../../utils/constants';
import Loader from '../../components/ui/Loader';

function getEventId(event) {
  return event?.id ?? event?._id;
}

function getEventMeta(event) {
  const registrationCount = event?.volunteersRegistered ?? event?.registrationCount ?? 0;
  const now = new Date();

  return {
    registrationCount,
    isPastEvent: isEventCompleted(event, now),
    isUpcomingEvent: isEventUpcoming(event, now),
  };
}

/* ─────────────── Event Card ─────────────── */
function EventCard({ event, index, activeCategory = 'all', trending = false }) {
  const volunteersRequired = event.volunteersRequired ?? 0;
  const volunteersRegistered = event.volunteersRegistered ?? 0;
  const spotsLeft = Math.max(0, volunteersRequired - volunteersRegistered);
  const isAlmostFull = spotsLeft <= 10 && spotsLeft > 0;
  const isFull = spotsLeft === 0 && volunteersRequired > 0;
  const skills = event.skills ?? [];
  const { isPastEvent, isUpcomingEvent, registrationCount } = getEventMeta(event);
  const eventId = getEventId(event);
  const isTrending = trending || Boolean(event.trending);

  const badges = [];
  if (activeCategory === 'trending') {
    badges.push({
      key: 'trending',
      label: 'Trending',
      className: 'bg-orange-500 text-white',
      icon: <TrendingUp className="h-4 w-4" />,
    });
  }
  if (activeCategory === 'past' || isPastEvent) {
    badges.push({
      key: 'past',
      label: 'Past Event',
      className: 'bg-slate-800/90 text-white',
    });
  } else if (activeCategory === 'upcoming' || isUpcomingEvent) {
    badges.push({
      key: 'upcoming',
      label: 'Upcoming',
      className: 'bg-emerald-600 text-white',
    });
  }

  const progressPercent =
    volunteersRequired > 0
      ? Math.min(100, Math.round((volunteersRegistered / volunteersRequired) * 100))
      : 0;

  // Mode badge colours
  const modeBadge = {
    Online: 'bg-blue-500/90 text-white',
    Offline: 'bg-slate-800/80 text-white',
    Hybrid: 'bg-violet-500/90 text-white',
  };

  return (
    <div
      className="group relative flex flex-col bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-2xl hover:shadow-emerald-100/60 transition-all duration-500 hover:-translate-y-1.5"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      {/* Image Section */}
      <div className="relative h-52 overflow-hidden">
        <img
          src={event.bannerImage || 'https://placehold.co/600x400/1a1a2e/eaeaea?text=Event'}
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = 'https://placehold.co/600x400/1a1a2e/eaeaea?text=Event';
          }}
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

        {/* Badges */}
        <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide backdrop-blur-md ${modeBadge[event.mode] || modeBadge.Offline
              }`}
          >
            {event.mode || 'Offline'}
          </span>
          {isTrending && badges.length === 0 && (
            <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold tracking-wide bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-lg shadow-orange-200/40">
              <TrendingUp className="h-3 w-3" />
              Trending
            </span>
          )}
          {badges.map((badge) => (
            <span key={badge.key} className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold tracking-wide ${badge.className}`}>
              {badge.icon ?? null}
              {badge.label}
            </span>
          ))}
        </div>

        {/* Spots badge on image */}
        {isFull ? (
          <div className="absolute bottom-3.5 right-3.5 px-3 py-1 rounded-full text-xs font-bold bg-red-500/90 text-white backdrop-blur-md">
            Fully Booked
          </div>
        ) : isAlmostFull ? (
          <div className="absolute bottom-3.5 right-3.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/90 text-white backdrop-blur-md animate-pulse">
            Almost Full!
          </div>
        ) : null}

        {/* Favourite icon */}
        <button className="absolute top-3.5 right-3.5 p-2 rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-white/40 transition-all opacity-0 group-hover:opacity-100 duration-300">
          <Heart className="h-4 w-4" />
        </button>
      </div>

      {/* Card Body — flex-1 makes all bodies equal height */}
      <div className="flex flex-col flex-1 p-5">
        {/* NGO Name */}
        <p className="text-xs font-bold tracking-widest uppercase text-emerald-600 mb-1.5">
          {event.ngoName || 'NGO'}
        </p>

        {/* Event Title */}
        <h3 className="text-lg font-bold text-gray-900 leading-snug line-clamp-2 mb-2 group-hover:text-emerald-700 transition-colors duration-300">
          {event.title}
        </h3>

        {/* Description */}
        <p className="text-sm text-gray-500 line-clamp-2 mb-4 leading-relaxed">
          {event.description || 'Join this exciting volunteer opportunity and make a difference in your community.'}
        </p>

        {/* Meta info */}
        <div className="space-y-2.5 mb-4">
          <div className="flex items-center gap-2.5 text-sm text-gray-600">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600">
              <MapPin className="h-3.5 w-3.5" />
            </div>
            <span className="truncate">{event.location || 'TBD'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-gray-600">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600">
              <Calendar className="h-3.5 w-3.5" />
            </div>
            <span>{formatEventDateRange(event.date, event.endDate)}</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs font-bold text-emerald-700 mb-1.5 uppercase tracking-wide">
            <span>Spots Filled</span>
            <span>{progressPercent}%</span>
          </div>
          <div className="h-2 w-full bg-emerald-50 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${isAlmostFull ? 'bg-amber-500' : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 mt-2 font-medium">
            {volunteersRegistered} / {volunteersRequired} volunteers secured
          </p>
        </div>

        {/* Skills */}
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-5">
            {skills.slice(0, 3).map((skill, i) => (
              <span
                key={i}
                className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[11px] font-semibold rounded-md tracking-wide"
              >
                {skill}
              </span>
            ))}
            {skills.length > 3 && (
              <span className="px-2.5 py-1 bg-gray-100 text-gray-500 text-[11px] font-semibold rounded-md">
                +{skills.length - 3}
              </span>
            )}
          </div>
        )}

        {/* Spacer pushes button to bottom */}
        <div className="mt-auto" />

        {/* CTA Button */}
        <Link
          to={`/events/${eventId}`}
          className="flex items-center justify-center gap-2 w-full py-3 px-5 bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-500 text-white text-sm font-bold rounded-xl hover:shadow-lg hover:shadow-emerald-200/50 transform hover:scale-[1.02] active:scale-[0.98] transition-all duration-300"
        >
          View Details
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}

/* ─────────────── Main Page ─────────────── */
export default function EventListingPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [skillFilter, setSkillFilter] = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  const hasActiveFilters =
    searchQuery !== '' ||
    locationFilter !== 'all' ||
    modeFilter !== 'all' ||
    skillFilter !== 'all';

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = activeCategory === 'all' ? {} : { filter: activeCategory };

    getEvents(params)
      .then((data) => {
        if (!cancelled) {
          const list = Array.isArray(data) ? data : (data?.events ?? []);
          setEvents(list);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Failed to load events');
          setEvents([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeCategory]);

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      !searchQuery ||
      (event.title && event.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (event.description && event.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesLocation =
      locationFilter === 'all' || (event.location && event.location.includes(locationFilter));
    const matchesMode = modeFilter === 'all' || event.mode === modeFilter;
    const matchesSkill =
      skillFilter === 'all' ||
      (event.skills && Array.isArray(event.skills) && event.skills.includes(skillFilter));

    return matchesSearch && matchesLocation && matchesMode && matchesSkill;
  });

  const trendingEvents = events.filter((event) => event.trending);
  const activeFilters = [locationFilter, modeFilter, skillFilter].filter((f) => f !== 'all').length;

  const clearFilters = () => {
    setLocationFilter('all');
    setModeFilter('all');
    setSkillFilter('all');
    setSearchQuery('');
  };

  const clearAllFilters = () => {
    clearFilters();
  };

  /* ─── Loading ─── */
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-emerald-50/30 flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  /* ─── Error ─── */
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-emerald-50/30 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-red-50 flex items-center justify-center">
            <X className="h-10 w-10 text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Something went wrong</h2>
          <p className="text-gray-500 mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-8 py-3 bg-gradient-to-r from-emerald-700 to-teal-500 text-white font-semibold rounded-xl hover:shadow-lg transition-all"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-emerald-50/30">
      {/* ════════════ Hero Section ════════════ */}
      <div className="relative overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-200/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-teal-200/20 rounded-full blur-3xl" />

        <div className="relative bg-gradient-to-r from-emerald-700 to-emerald-500 text-white">
          {/* Pattern overlay */}
          <div
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '32px 32px',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-12 md:pt-34 md:pb-16 lg:pt-32 lg:pb-20">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                <h1 className="text-3xl font-bold mb-1 flex items-center gap-2">
                  <Map className="h-8 w-8" />
                  Find Events That Matter to You
                </h1>
                <p className="text-lg text-emerald-100/70 max-w-lg leading-relaxed">
                  Browse volunteer opportunities, connect with NGOs, and create lasting impact in your community.
                </p>
              </div>

              <Link
                to="/events/map"
                className="inline-flex items-center gap-2.5 px-6 py-3 bg-white text-emerald-800 font-bold rounded-xl hover:shadow-xl hover:shadow-white/10 transition-all hover:scale-105 active:scale-100 self-start lg:self-auto"
              >
                <Map className="h-5 w-5" />
                Explore Map
              </Link>
            </div>

            {/* ─── Search & Filters Bar ─── */}
            <div className="bg-white/10 backdrop-Cblur-xl rounded-2xl border border-white/10 p-4 sm:p-5">
              <div className="flex flex-col lg:flex-row gap-3">
                {/* Search */}
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-300/60 h-5 w-5" />
                  <input
                    type="text"
                    placeholder="Search events, organizations, causes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white/10 text-white placeholder-white/40 border border-white/10 focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20 focus:outline-none transition-all text-sm"
                  />
                </div>

                {/* Desktop Filters */}
                <div className="hidden lg:flex items-center gap-3">
                  <FilterSelect
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    label="Location"
                  >
                    <option value="all">All Locations</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Bangalore">Bangalore</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Pune">Pune</option>
                  </FilterSelect>

                  <FilterSelect
                    value={modeFilter}
                    onChange={(e) => setModeFilter(e.target.value)}
                    label="Mode"
                  >
                    <option value="all">All Modes</option>
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                    <option value="Hybrid">Hybrid</option>
                  </FilterSelect>
                </div>

                {/* Mobile filter toggle */}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="lg:hidden flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white text-sm font-medium"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                  {activeFilters > 0 && (
                    <span className="ml-1 px-2 py-0.5 bg-emerald-500 text-white text-xs font-bold rounded-full">
                      {activeFilters}
                    </span>
                  )}
                </button>
              </div>

              {/* Mobile Filters Panel */}
              {showFilters && (
                <div className="lg:hidden mt-3 pt-3 border-t border-white/10 flex flex-col sm:flex-row gap-3">
                  <FilterSelect
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    label="Location"
                  >
                    <option value="all">All Locations</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Delhi">Delhi</option>
                    <option value="Bangalore">Bangalore</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Pune">Pune</option>
                  </FilterSelect>

                  <FilterSelect
                    value={modeFilter}
                    onChange={(e) => setModeFilter(e.target.value)}
                    label="Mode"
                  >
                    <option value="all">All Modes</option>
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                    <option value="Hybrid">Hybrid</option>
                  </FilterSelect>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="sticky top-16 sm:top-20 z-40 bg-white/80 backdrop-blur-xl border-b border-gray-100 shadow-sm transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search Input */}
            <div className="relative flex-1 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-emerald-500 transition-colors" />
              <input
                type="text"
                placeholder="Search events, skills, or locations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-transparent focus:border-emerald-200 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all font-medium"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-gray-200 text-gray-500 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-3">
              <FilterSelect
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                label="Location"
                dark
              >
                <option value="all">All Locations</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi">Delhi</option>
                <option value="Bangalore">Bangalore</option>
                <option value="Chennai">Chennai</option>
                <option value="Pune">Pune</option>
              </FilterSelect>

              <FilterSelect
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value)}
                label="Mode"
                dark
              >
                <option value="all">All Modes</option>
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
                <option value="Hybrid">Hybrid</option>
              </FilterSelect>

              <FilterSelect
                value={skillFilter}
                onChange={(e) => setSkillFilter(e.target.value)}
                label="Skill"
                dark
              >
                <option value="all">All Skills</option>
                <option value="Teaching">Teaching</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Environment">Environment</option>
                <option value="Animal Care">Animal Care</option>
                <option value="Event Management">Event Management</option>
              </FilterSelect>

              {hasActiveFilters && (
                <button
                  onClick={clearAllFilters}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-xl transition-colors"
                >
                  <X className="h-4 w-4" />
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ════════════ Content Section ════════════ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {/* Stats bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              {searchQuery || activeFilters > 0 ? 'Search Results' : 'All Events'}
            </h2>
            <p className="text-gray-500 mt-1">
              <span className="text-emerald-600 font-bold">{filteredEvents.length}</span>{' '}
              {filteredEvents.length === 1 ? 'opportunity' : 'opportunities'} found
            </p>
          </div>

          {activeFilters > 0 && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-colors self-start sm:self-auto"
            >
              <X className="h-4 w-4" />
              Clear all filters
            </button>
          )}
        </div>

        {/* ─── Trending Section ─── */}
        {trendingEvents.length > 0 && !searchQuery && activeFilters === 0 && (
          <div className="mb-14">
            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-lg shadow-orange-200/40">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">Trending Now</h2>
                <p className="text-sm text-gray-500">Most popular opportunities this week</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {trendingEvents.map((event, i) => (
                <EventCard key={getEventId(event)} event={event} index={i} activeCategory={activeCategory} trending />
              ))}
            </div>

            {/* Divider */}
            <div className="mt-12 flex items-center gap-4">
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
              <span className="text-xs font-medium text-gray-400 uppercase tracking-widest">
                All Opportunities
              </span>
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent" />
            </div>
          </div>
        )}

        {/* ─── Events Grid ─── */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 px-4">
            <Loader size="lg" />
            <p className="mt-4 text-gray-500 font-medium">Discovering opportunities...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Oops! Something went wrong</h3>
            <p className="text-gray-500 mb-6 max-w-md">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition"
            >
              Try Again
            </button>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center bg-white rounded-3xl border border-gray-100 shadow-sm max-w-3xl mx-auto">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-6">
              <Search className="h-10 w-10" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">No events match your criteria</h3>
            <p className="text-gray-500 mb-8 max-w-md text-lg">
              We couldn't find any events right now. Try adjusting your filters or search terms to see more opportunities.
            </p>
            <button
              onClick={clearAllFilters}
              className="px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-200 transition-all hover:-translate-y-0.5"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 xl:gap-8">
            {filteredEvents.map((event, i) => (
              <EventCard key={getEventId(event)} event={event} index={i} activeCategory={activeCategory} trending={Boolean(event.trending)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────── Filter Select Component ─────────────── */
function FilterSelect({ value, onChange, label, children }) {
  return (
    <div className="relative min-w-[160px]">
      <select
        value={value}
        onChange={onChange}
        className="w-full appearance-none pl-4 pr-10 py-3.5 rounded-xl bg-white/10 text-white border border-white/10 focus:outline-none focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20 backdrop-blur-sm text-sm cursor-pointer transition-all"
      >
        {children}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 h-4 w-4 pointer-events-none" />
    </div>
  );
}
