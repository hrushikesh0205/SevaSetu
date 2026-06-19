import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Users,
  Eye,
  ChevronDown,
  ChevronUp,
  Map,
  BarChart3,
  ClipboardList,
  UserCheck,
  FileText,
  Sparkles,
  Clock,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Percent,
  UserX,
  Activity,
  Download,
} from 'lucide-react';
import {
  getCoordinatorEvents,
  getCoordinatorEventVolunteers,
  getCoordinatorVolunteerRecommendations,
  updateEventCoordinates,
} from '../../services/eventService';
import Loader from '../../components/ui/Loader';
import EventAttendancePanel from './EventAttendancePanel';
import EventReportForm from './EventReportForm';
import SendNotificationPanel from './SendNotificationPanel';
import EventsMapView from '../../components/map/EventsMapView';
import LiveEventMapTab from './LiveEventMapTab';
import { formatEventDateRange, isEventCompleted, isEventUpcoming } from '../../utils/constants';
import CoordinatorTasksTab from './CoordinatorTasksTab';
import { useAuth } from '../../hooks/useAuth';

function getEventId(event) {
  return event?.id ?? event?._id;
}

export default function CoordinatorDashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedEventId, setExpandedEventId] = useState(null);
  const [expandedView, setExpandedView] = useState('volunteers');

  // Volunteer data for registrations tab
  const [allVolunteers, setAllVolunteers] = useState({});
  const [volunteersLoading, setVolunteersLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getCoordinatorEvents()
      .then((data) => {
        if (!cancelled) {
          setEvents(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Failed to load events');
          setEvents([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  // Load volunteers for all events when registrations tab is active
  useEffect(() => {
    if (activeTab === 'registrations' && events.length > 0) {
      setVolunteersLoading(true);
      Promise.all(
        events.map(async (ev) => {
          const vols = await getCoordinatorEventVolunteers(ev.id ?? ev._id);
          return { eventId: ev.id ?? ev._id, volunteers: vols };
        })
      )
        .then((results) => {
          const map = {};
          results.forEach((r) => { map[r.eventId] = r.volunteers; });
          setAllVolunteers(map);
        })
        .catch(() => { })
        .finally(() => setVolunteersLoading(false));
    }
  }, [activeTab, events]);

  useEffect(() => {
    const requestedTab = searchParams.get('tab');
    const allowedTabs = ['overview', 'events', 'registrations', 'recommendations', 'attendance', 'reports', 'map', 'live-map', 'tasks'];
    const nextTab = allowedTabs.includes(requestedTab) ? requestedTab : 'overview';
    if (requestedTab !== nextTab) {
      setSearchParams({ tab: nextTab }, { replace: true });
    }
    setActiveTab(nextTab);
  }, [searchParams, setSearchParams]);

  const toggleExpand = (eventId, view = 'volunteers') => {
    if (expandedEventId === eventId && expandedView === view) {
      setExpandedEventId(null);
    } else {
      setExpandedEventId(eventId);
      setExpandedView(view);
    }
  };

  // ─── Stats ───
  const totalEvents = events.length;
  const upcomingEvents = events.filter((e) => isEventUpcoming(e)).length;
  const totalVolunteers = events.reduce((s, e) => s + (e.volunteersRegistered ?? 0), 0);
  const pastEvents = events.filter((e) => isEventCompleted(e)).length;

  if (loading) {
    return (
      <>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader size="lg" />
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-400" />
            <p className="text-red-600 text-lg mb-4">{error}</p>
            <button onClick={() => window.location.reload()} className="px-6 py-2 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800">
              Retry
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 border border-emerald-700 shadow-xl shadow-emerald-900/20 text-white rounded-[24px] p-8 mb-8 flex flex-col md:flex-row items-center justify-between gap-6 transition-all w-full">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-900/50 border border-emerald-500/30 text-emerald-100 rounded-full text-xs font-bold mb-3">
            <Sparkles className="h-3 w-3" />
            Coordinator Dashboard
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 flex items-center gap-2">
            Welcome back, {user?.name?.split(' ')[0] || 'Coordinator'}
          </h2>
          <p className="text-emerald-100 text-sm sm:text-base">Manage events, track volunteers, and generate reports.</p>
        </div>
        {events.length > 0 && <SendNotificationPanel events={events} />}
      </div>

      {/* Hero Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
        <HeroStatCard icon={<ClipboardList className="h-5 w-5" />} label="Assigned Events" value={totalEvents} accent="from-emerald-400 to-emerald-500" />
        <HeroStatCard icon={<Calendar className="h-5 w-5" />} label="Upcoming" value={upcomingEvents} accent="from-blue-400 to-blue-500" />
        <HeroStatCard icon={<Users className="h-5 w-5" />} label="Total Volunteers" value={totalVolunteers} accent="from-purple-400 to-purple-500" />
        <HeroStatCard icon={<CheckCircle className="h-5 w-5" />} label="Completed" value={pastEvents} accent="from-amber-400 to-amber-500" />
      </div>

      <div className="max-w-7xl mx-auto">
        {/* ─── Overview Tab ─── */}
        {activeTab === 'overview' && (
          <OverviewTab
            events={events}
            totalVolunteers={totalVolunteers}
            upcomingEvents={upcomingEvents}
            pastEvents={pastEvents}
            onNavigate={(tab) => setSearchParams({ tab }, { replace: true })}
          />
        )}

        {/* ─── Assigned Events Tab ─── */}
        {activeTab === 'events' && (
          <AssignedEventsTab events={events} expandedEventId={expandedEventId} expandedView={expandedView} toggleExpand={toggleExpand} />
        )}

        {/* ─── Volunteer Registrations Tab ─── */}
        {activeTab === 'registrations' && (
          <RegistrationsTab events={events} allVolunteers={allVolunteers} loading={volunteersLoading} />
        )}

        {activeTab === 'recommendations' && (
          <RecommendationsTab events={events} />
        )}

        {/* ─── Attendance Tab ─── */}
        {activeTab === 'attendance' && (
          <AttendanceTab events={events} expandedEventId={expandedEventId} toggleExpand={toggleExpand} />
        )}

        {/* ─── Reports Tab ─── */}
        {activeTab === 'reports' && (
          <ReportsTab events={events} />
        )}

        {/* ─── Map Tab ─── */}
        {activeTab === 'map' && (
          <CoordinatorMapView events={events} navigate={navigate} />
        )}

        {/* ─── Live Map Tab ─── */}
        {activeTab === 'live-map' && (
          <LiveEventMapTab events={events} />
        )}

        {/* ─── Tasks Tab ─── */}
        {activeTab === 'tasks' && (
          <CoordinatorTasksTab events={events} />
        )}
      </div>
    </>
  );
}

function RecommendationsTab({ events }) {
  const [selectedEventId, setSelectedEventId] = useState(events?.[0]?.id ?? events?.[0]?._id ?? null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState({ recommendations: [] });

  useEffect(() => {
    if (!selectedEventId) return;
    let cancelled = false;
    setLoading(true);
    getCoordinatorVolunteerRecommendations(selectedEventId)
      .then((data) => {
        if (!cancelled) setResult(data || { recommendations: [] });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [selectedEventId]);

  if (!events.length) {
    return <EmptyState message="No assigned events yet. ML recommendations will appear here when volunteers register." />;
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-gray-900">Best Volunteer Recommendations</h2>
        <p className="text-sm text-gray-500 mt-1">Scores are generated from attendance, certifications, feedback, event-type fit, and participation history (dummy-augmented for testing).</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {events.map((ev) => {
          const evId = ev.id ?? ev._id;
          const active = evId === selectedEventId;
          return (
            <button
              key={evId}
              type="button"
              onClick={() => setSelectedEventId(evId)}
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${active
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
            >
              {ev.title}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-700">Ranked Volunteers</span>
          {loading ? <span className="text-xs text-gray-400">Loading...</span> : <span className="text-xs text-gray-400">{result?.recommendations?.length || 0} volunteers scored</span>}
        </div>

        {loading ? (
          <div className="p-8 text-center"><Loader size="md" /></div>
        ) : (result?.recommendations?.length || 0) > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-[800px] divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Rank</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Volunteer</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">ML Score</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Attendance</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Certifications</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Feedback</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {result.recommendations.map((v, idx) => (
                  <tr key={v.volunteerId ?? v.email ?? idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-bold text-emerald-700">#{idx + 1}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{v.name}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-900">{v.mlScore}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{v.metrics?.attendanceRate ?? 0}%</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{v.metrics?.certifications ?? 0}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{v.metrics?.avgRating ?? 0}/10</td>
                    <td className="px-4 py-3 text-xs text-gray-600 max-w-sm">{v.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center text-gray-500">No recommendation data available yet for this event.</div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SUB-COMPONENTS
   ═══════════════════════════════════════════════════════════════ */

// ─── Hero Stat Card ───
function HeroStatCard({ icon, label, value, accent }) {
  return (
    <div className="bg-white/10 hover:bg-white/20 hover:-translate-y-1 backdrop-blur-sm rounded-xl border border-white/10 p-4 sm:p-5 transition-all duration-300">
      <div className="flex items-center gap-2 mb-2">
        <div className={`p-2 rounded-lg bg-gradient-to-br ${accent} text-white`}>{icon}</div>
        <span className="text-sm font-medium text-black">{label}</span>
      </div>
      <p className="text-3xl font-extrabold text-black">{value}</p>
    </div>
  );
}

// ═══════════ OVERVIEW TAB ═══════════
function OverviewTab({ events, totalVolunteers, upcomingEvents, pastEvents, onNavigate }) {
  const now = new Date();
  const upcoming = events
    .filter((e) => isEventUpcoming(e, now))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  return (
    <div className="space-y-8">
      {/* Upcoming Events */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Upcoming Events</h3>
          <span className="text-sm text-gray-500">{upcoming.length} event{upcoming.length !== 1 ? 's' : ''}</span>
        </div>
        <div className="divide-y divide-gray-50">
          {upcoming.length > 0 ? upcoming.slice(0, 5).map((event) => (
            <div key={event.id ?? event._id} className="flex items-center gap-4 p-4 sm:p-5 hover:bg-gray-50/50 transition-colors">
              <img
                src={event.bannerImage || 'https://placehold.co/80x80/1a1a2e/eaeaea?text=Ev'}
                alt={event.title}
                className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/80x80/1a1a2e/eaeaea?text=Ev'; }}
              />
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-gray-900 text-sm truncate">{event.title}</h4>
                <p className="text-xs text-gray-500 mt-0.5">
                  {formatEventDateRange(event.date, event.endDate)}
                  {event.location ? ` · ${event.location}` : ''}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-bold text-emerald-700">{event.volunteersRegistered ?? 0}/{event.volunteersRequired ?? 0}</p>
                <p className="text-xs text-gray-500">volunteers</p>
              </div>
              <Link
                to={`/events/${event.id ?? event._id}`}
                className="p-2 text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors flex-shrink-0"
              >
                <Eye className="h-5 w-5" />
              </Link>
            </div>
          )) : (
            <div className="p-8 text-center text-gray-400">
              <Calendar className="h-10 w-10 mx-auto mb-2 text-gray-200" />
              <p>No upcoming events</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <QuickAction icon={<UserCheck className="h-5 w-5" />} label="Manage Volunteers" color="emerald" onClick={() => onNavigate('registrations')} />
          <QuickAction icon={<BarChart3 className="h-5 w-5" />} label="Mark Attendance" color="blue" onClick={() => onNavigate('attendance')} />
          <QuickAction icon={<FileText className="h-5 w-5" />} label="Write Reports" color="purple" onClick={() => onNavigate('reports')} />
          <QuickAction icon={<Map className="h-5 w-5" />} label="View Map" color="amber" onClick={() => onNavigate('map')} />
        </div>
      </div>
    </div>
  );
}

function OverviewStatCard({ icon, label, value, color }) {
  const colors = {
    emerald: 'border-emerald-200 bg-emerald-50',
    blue: 'border-blue-200 bg-blue-50',
    purple: 'border-purple-200 bg-purple-50',
    amber: 'border-amber-200 bg-amber-50',
  };
  const iconColors = {
    emerald: 'text-emerald-600',
    blue: 'text-blue-600',
    purple: 'text-purple-600',
    amber: 'text-amber-600',
  };
  return (
    <div className={`rounded-2xl border p-5 sm:p-6 hover:-translate-y-1 hover:shadow-lg transition-all duration-300 ${colors[color]}`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-black">{label}</span>
        <span className={iconColors[color]}>{icon}</span>
      </div>
      <p className="text-3xl font-extrabold text-black">{value}</p>
    </div>
  );
}

function QuickAction({ icon, label, color, onClick }) {
  const bg = { emerald: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100', blue: 'bg-blue-50 text-blue-700 hover:bg-blue-100', purple: 'bg-purple-50 text-purple-700 hover:bg-purple-100', amber: 'bg-amber-50 text-amber-700 hover:bg-amber-100' };
  return (
    <button type="button" onClick={onClick} className={`flex flex-col items-center gap-2 p-4 rounded-xl transition-colors ${bg[color]}`}>
      {icon}
      <span className="text-xs font-bold">{label}</span>
    </button>
  );
}

// ═══════════ ASSIGNED EVENTS TAB ═══════════
function AssignedEventsTab({ events, expandedEventId, expandedView, toggleExpand }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-extrabold text-gray-900">Assigned Events</h2>
        <span className="text-sm text-gray-500">{events.length} event{events.length !== 1 ? 's' : ''}</span>
      </div>

      {events.length > 0 ? (
        <div className="space-y-5">
          {events.map((event) => {
            const eventId = getEventId(event);
            const isExpanded = expandedEventId === eventId;
            const isPast = isEventCompleted(event);
            return (
              <div key={eventId} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300">
                {/* Assignment Banner */}
                <div className="px-5 py-2.5 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-100 flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-emerald-600" />
                  <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">
                    You are assigned as Coordinator for this event
                  </span>
                  {isPast ? (
                    <span className="ml-auto px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-bold rounded-full">Completed</span>
                  ) : (
                    <span className="ml-auto px-2 py-0.5 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full">Active</span>
                  )}
                </div>

                <div className="flex flex-col md:flex-row">
                  <img
                    src={event.bannerImage || 'https://placehold.co/400x200/1a1a2e/eaeaea?text=Event'}
                    alt={event.title}
                    className="w-full md:w-56 h-48 md:h-auto object-cover"
                    onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/400x200/1a1a2e/eaeaea?text=Event'; }}
                  />
                  <div className="flex-1 p-5 sm:p-6">
                    <div className="mb-3">
                      <h3 className="text-xl font-bold text-gray-900 mb-1">{event.title}</h3>
                      <p className="text-sm text-gray-500">{event.ngoName || 'NGO'} · {event.location || 'TBD'} · {event.mode || 'Offline'}</p>
                    </div>

                    {event.description && <p className="text-sm text-gray-600 mb-4 line-clamp-2">{event.description}</p>}

                    <div className="flex flex-wrap gap-4 text-sm mb-4">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        {formatEventDateRange(event.date, event.endDate)}
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Users className="h-4 w-4 text-gray-400" />
                        {event.volunteersRegistered ?? 0} / {event.volunteersRequired ?? 0} volunteers
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="h-4 w-4 text-gray-400" />
                        {event.location || 'TBD'}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/events/${eventId}`} className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-50 transition-colors">
                        <Eye className="h-4 w-4" /> View Details
                      </Link>
                      <button type="button" onClick={() => toggleExpand(eventId, 'volunteers')}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${isExpanded && expandedView === 'volunteers' ? 'bg-emerald-700 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}>
                        <UserCheck className="h-4 w-4" /> Manage Event
                        {isExpanded && expandedView === 'volunteers' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>
                      <Link to={`/events/${eventId}?markAttendance=true`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-50 text-blue-700 text-sm font-semibold rounded-lg hover:bg-blue-100 transition-colors">
                        <BarChart3 className="h-4 w-4" /> Attendance
                      </Link>
                      {isPast && (
                        <button type="button" onClick={() => toggleExpand(eventId, 'report')}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${isExpanded && expandedView === 'report' ? 'bg-purple-700 text-white' : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
                            }`}>
                          <FileText className="h-4 w-4" /> Event Report
                          {isExpanded && expandedView === 'report' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Panel */}
                {isExpanded && (
                  <div className="border-t border-gray-100">
                    {expandedView === 'volunteers' ? (
                      <EventAttendancePanel event={event} />
                    ) : expandedView === 'report' ? (
                      <div className="p-4 sm:p-6 bg-gray-50/50">
                        <EventReportForm event={event} />
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState />
      )}
    </div>
  );
}

// ═══════════ VOLUNTEER REGISTRATIONS TAB ═══════════
function RegistrationsTab({ events, allVolunteers, loading }) {
  const [selectedEventId, setSelectedEventId] = useState(null);

  if (events.length === 0) {
    return (
      <EmptyState message="No events assigned yet. Volunteer registrations will appear here once events are assigned to you." />
    );
  }

  const selectedVolunteers = selectedEventId ? (allVolunteers[selectedEventId] || []) : [];
  const selectedEvent = events.find((e) => (e.id ?? e._id) === selectedEventId);

  // Aggregate stats
  const allVols = Object.values(allVolunteers).flat();
  const totalRegistered = allVols.length;
  const totalApproved = allVols.filter((v) => ['approved', 'confirmed', 'attended'].includes(v.status)).length;
  const totalPending = allVols.filter((v) => v.status === 'pending').length;
  const totalRejected = allVols.filter((v) => ['rejected', 'declined'].includes(v.status)).length;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-gray-900">Volunteer Registrations</h2>

      {/* Aggregate Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MiniStatCard label="Total Registered" value={totalRegistered} icon={<Users className="h-4 w-4" />} color="emerald" />
        <MiniStatCard label="Approved" value={totalApproved} icon={<CheckCircle className="h-4 w-4" />} color="blue" />
        <MiniStatCard label="Pending" value={totalPending} icon={<Clock className="h-4 w-4" />} color="amber" />
        <MiniStatCard label="Rejected" value={totalRejected} icon={<UserX className="h-4 w-4" />} color="red" />
      </div>

      {/* Event Selector */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedEventId(null)}
          className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${!selectedEventId ? 'bg-emerald-700 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
        >
          All Events
        </button>
        {events.map((ev) => (
          <button
            key={ev.id ?? ev._id}
            type="button"
            onClick={() => setSelectedEventId(ev.id ?? ev._id)}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${selectedEventId === (ev.id ?? ev._id) ? 'bg-emerald-700 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
          >
            {ev.title}
          </button>
        ))}
      </div>

      {/* Volunteers Table */}
      {loading ? (
        <div className="p-8 text-center"><Loader size="md" /></div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-[800px] divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-600 uppercase">Volunteer</th>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-600 uppercase">Email</th>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-600 uppercase">Skills</th>
                  {!selectedEventId && <th className="px-5 py-3 text-left text-xs font-bold text-gray-600 uppercase">Event</th>}
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-600 uppercase">Applied Role</th>
                  <th className="px-5 py-3 text-left text-xs font-bold text-gray-600 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(selectedEventId ? selectedVolunteers : allVols).length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-12 text-center text-gray-400">No registrations found</td></tr>
                ) : (selectedEventId ? selectedVolunteers : allVols).map((v, idx) => {
                  const eventName = selectedEventId ? selectedEvent?.title : events.find((e) => {
                    const vols = allVolunteers[e.id ?? e._id] || [];
                    return vols.includes(v);
                  })?.title || 'Event';
                  return (
                    <tr key={v.id || idx} className="hover:bg-gray-50/50">
                      <td className="px-5 py-3 whitespace-nowrap">
                        <Link to={`/volunteer/${v.volunteerId}`} className="text-sm font-semibold text-emerald-700 hover:underline">
                          {v.name || 'N/A'}
                        </Link>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-sm text-gray-600">{v.email || '—'}</td>
                      <td className="px-5 py-3 text-sm text-gray-600">
                        {Array.isArray(v.skills) && v.skills.length > 0 ? v.skills.slice(0, 3).join(', ') : '—'}
                      </td>
                      {!selectedEventId && <td className="px-5 py-3 whitespace-nowrap text-sm text-gray-600">{eventName}</td>}
                      <td className="px-5 py-3 whitespace-nowrap text-sm text-gray-600">{v.appliedRole || '—'}</td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <StatusBadge status={v.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════ ATTENDANCE TAB ═══════════
function AttendanceTab({ events, expandedEventId, toggleExpand }) {
  if (events.length === 0) {
    return <EmptyState message="No events assigned. Attendance management will be available once you have assigned events." />;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-gray-900">Attendance Management</h2>
      <p className="text-gray-500 -mt-4">Select an event to mark attendance, view stats, and export attendance data.</p>

      <div className="space-y-4">
        {events.map((event) => {
          const eventId = getEventId(event);
          const isExpanded = expandedEventId === eventId;
          const isPast = isEventCompleted(event);
          return (
            <div key={eventId} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() => toggleExpand(eventId, 'volunteers')}
                className="w-full flex items-center gap-4 p-5 text-left hover:bg-gray-50/50 transition-colors"
              >
                <img
                  src={event.bannerImage || 'https://placehold.co/60x60/1a1a2e/eaeaea?text=Ev'}
                  alt={event.title}
                  className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                  onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/60x60/1a1a2e/eaeaea?text=Ev'; }}
                />
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 text-sm truncate">{event.title}</h3>
                  <p className="text-xs text-gray-500">
                    {formatEventDateRange(event.date, event.endDate)}
                    {' · '}{event.volunteersRegistered ?? 0} registered
                  </p>
                </div>
                {isPast && (
                  <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-bold rounded-full flex-shrink-0">Completed</span>
                )}
                {isExpanded ? <ChevronUp className="h-5 w-5 text-gray-400 flex-shrink-0" /> : <ChevronDown className="h-5 w-5 text-gray-400 flex-shrink-0" />}
              </button>

              {isExpanded && (
                <div className="border-t border-gray-100">
                  <EventAttendancePanel event={event} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════ REPORTS TAB ═══════════
function ReportsTab({ events }) {
  const pastEvents = events
    .filter((e) => isEventCompleted(e))
    .sort((a, b) => new Date(b.endDate || b.date) - new Date(a.endDate || a.date));

  const [selectedEventId, setSelectedEventId] = useState(null);
  const selectedEvent = events.find((e) => (e.id ?? e._id) === selectedEventId);

  if (pastEvents.length === 0) {
    return (
      <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
        <FileText className="h-16 w-16 mx-auto mb-4 text-gray-200" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">No Completed Events</h3>
        <p className="text-gray-500 max-w-md mx-auto">Event reports can be generated after an event is completed. Check back after your events finish.</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Event Reports</h2>
      <p className="text-gray-500 mb-6">Generate and submit post-event reports for completed events.</p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-3">
          {pastEvents.map((event) => {
            const isSelected = selectedEventId === (event.id ?? event._id);
            return (
              <button
                key={event.id ?? event._id}
                type="button"
                onClick={() => setSelectedEventId(event.id ?? event._id)}
                className={`w-full text-left p-4 rounded-xl border transition-all ${isSelected ? 'bg-emerald-50 border-emerald-300 shadow-sm' : 'bg-white border-gray-200 hover:border-emerald-200 hover:shadow-sm'
                  }`}
              >
                <h4 className="font-bold text-gray-900 text-sm mb-1 truncate">{event.title}</h4>
                <p className="text-xs text-gray-500">
                  {formatEventDateRange(event.date, event.endDate)}
                  {' · '}{event.volunteersRegistered ?? 0} volunteers
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-2">
          {selectedEvent ? (
            <EventReportForm event={selectedEvent} />
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500">Select a completed event to generate or view its report.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═══════════ MAP VIEW ═══════════
function CoordinatorMapView({ events, navigate }) {
  const [localEvents, setLocalEvents] = useState(events);
  useEffect(() => { setLocalEvents(events); }, [events]);

  const handleUpdateCoords = async (eventId, lat, lng) => {
    await updateEventCoordinates(eventId, lat, lng);
    setLocalEvents((prev) =>
      prev.map((ev) => (
        (ev.id ?? ev._id) === eventId
          ? {
            ...ev,
            coordinates: { lat, lng },
            geofence: {
              ...(ev.geofence || {}),
              center: { lat, lng },
            },
          }
          : ev
      ))
    );
  };

  if (localEvents.length === 0) {
    return <EmptyState message="No events to show on the map." />;
  }

  return (
    <div>
      <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Event Map</h2>
      <p className="text-sm text-gray-500 mb-4">Showing {localEvents.length} assigned event{localEvents.length !== 1 ? 's' : ''}. Click a marker to view details.</p>
      <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-sm">
        <EventsMapView events={localEvents} height="520px" role="coordinator" onUpdateCoords={handleUpdateCoords} onViewEvent={(id) => navigate(`/events/${id}`)} />
      </div>
    </div>
  );
}

// ═══════════ SHARED COMPONENTS ═══════════
function EmptyState({ message }) {
  return (
    <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
      <ClipboardList className="h-16 w-16 mx-auto mb-4 text-gray-200" />
      <h3 className="text-xl font-bold text-gray-900 mb-2">No Events Assigned Yet</h3>
      <p className="text-gray-500 mb-6 max-w-md mx-auto">{message || 'Events will appear here when an NGO assigns you as coordinator.'}</p>
      <Link to="/events" className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-700 text-white font-semibold rounded-xl hover:bg-emerald-800 transition-colors">
        Explore Events
      </Link>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    attended: 'bg-emerald-100 text-emerald-800',
    confirmed: 'bg-emerald-100 text-emerald-800',
    approved: 'bg-blue-100 text-blue-800',
    pending: 'bg-amber-100 text-amber-800',
    role_offered: 'bg-purple-100 text-purple-800',
    rejected: 'bg-red-100 text-red-800',
    declined: 'bg-gray-100 text-gray-600',
  };
  const labels = {
    attended: 'Attended', confirmed: 'Confirmed', approved: 'Approved', pending: 'Pending',
    role_offered: 'Role Offered', rejected: 'Rejected', declined: 'Declined',
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${styles[status] || styles.pending}`}>
      {labels[status] || status || 'Unknown'}
    </span>
  );
}

function MiniStatCard({ icon, label, value, color }) {
  const colors = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
  };
  return (
    <div className={`rounded-xl border p-4 ${colors[color] || colors.emerald}`}>
      <div className="flex items-center gap-2 mb-1 opacity-70">{icon}<span className="text-xs font-medium">{label}</span></div>
      <div className="text-2xl font-extrabold">{value}</div>
    </div>
  );
}
