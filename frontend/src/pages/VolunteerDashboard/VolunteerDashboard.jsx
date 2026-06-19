import { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Calendar, Clock, Award, TrendingUp, MapPin, Download, Camera, User, Gift, Building2, Map } from 'lucide-react';
import {
  getVolunteerStats,
  getVolunteerEvents,
  getVolunteerCertificates,
  downloadVolunteerCertificate,
  acceptOffer,
  declineOffer,
  getEvents,
} from '../../services/eventService';
import { getDonationFeed, getVolunteerDonationHub, createDonationOffer } from '../../services/donationService';
import EventsMapView from '../../components/map/EventsMapView';
import Loader from '../../components/ui/Loader';
import VolunteerTasksTab from './VolunteerTasksTab';
import { formatEventDateRange } from '../../utils/constants';

function getEventId(event) {
  return event?.id ?? event?._id;
}

export default function VolunteerDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [registeredEvents, setRegisteredEvents] = useState([]);
  const [completedEvents, setCompletedEvents] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      getVolunteerStats(),
      getVolunteerEvents(),
      getVolunteerCertificates(),
    ])
      .then(([statsData, eventsData, certsData]) => {
        if (cancelled) return;
        setStats(statsData);
        const registered = eventsData?.registered ?? (Array.isArray(eventsData) ? eventsData : []);
        const completed = eventsData?.completed ?? [];
        setRegisteredEvents(Array.isArray(registered) ? registered : []);
        setCompletedEvents(Array.isArray(completed) ? completed : []);
        setCertificates(Array.isArray(certsData) ? certsData : (certsData?.certificates ?? []));
        setError(null);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Failed to load dashboard data');
          setStats(null);
          setRegisteredEvents([]);
          setCompletedEvents([]);
          setCertificates([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const requestedTab = searchParams.get('tab');
    const allowedTabs = ['dashboard', 'events', 'map', 'tasks', 'certificates', 'profile', 'donations'];
    const nextTab = allowedTabs.includes(requestedTab) ? requestedTab : 'dashboard';
    if (requestedTab !== nextTab) {
      setSearchParams({ tab: nextTab }, { replace: true });
    }
    setActiveTab(nextTab);
  }, [searchParams, setSearchParams]);

  if (loading) {
    return (
      <div className="bg-white flex items-center justify-center min-h-[60vh]">
        <Loader size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <p className="text-red-600 text-lg mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-all font-semibold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const statValues = {
    totalEvents: stats?.totalEventsJoined ?? 0,
    totalHours: stats?.totalHoursVolunteered ?? 0,
    upcoming: stats?.upcomingEvents ?? 0,
    completed: stats?.completedEvents ?? 0,
  };

  return (
    <>
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 border border-emerald-700 shadow-xl shadow-emerald-900/20 rounded-[24px] p-8 mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all w-full">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Welcome back! 👋</h2>
          <p className="text-emerald-100 text-sm sm:text-base">Track your impact and manage your volunteering journey.</p>
        </div>
      </div>

        {activeTab === 'dashboard' && (
          <DashboardTab
            stats={statValues}
            registeredEvents={registeredEvents}
          />
        )}
        {activeTab === 'events' && (
          <EventsTab
            registeredEvents={registeredEvents}
            completedEvents={completedEvents}
            onRefresh={() =>
              getVolunteerEvents().then((data) => {
                const reg = data?.registered ?? [];
                const comp = data?.completed ?? [];
                setRegisteredEvents(Array.isArray(reg) ? reg : []);
                setCompletedEvents(Array.isArray(comp) ? comp : []);
              })
            }
          />
        )}
        {activeTab === 'map' && <VolunteerMapTab />}
        {activeTab === 'tasks' && <VolunteerTasksTab />}
        {activeTab === 'certificates' && <CertificatesTab certificates={certificates} />}
        {activeTab === 'profile' && <ProfileTab />}
        {activeTab === 'donations' && <VolunteerDonationsTab />}
    </>
  );
}

function DashboardTab({ stats, registeredEvents }) {
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <div className="theme-stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Total Events</span>
            <Calendar className="h-6 w-6 text-emerald-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats.totalEvents}</div>
          <div className="text-sm text-gray-500 mt-1">Joined events</div>
        </div>
        <div className="theme-stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Hours Volunteered</span>
            <Clock className="h-6 w-6 text-emerald-600" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats.totalHours}</div>
          <div className="text-sm text-gray-500 mt-1">Total hours</div>
        </div>
        <div className="theme-stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Upcoming</span>
            <TrendingUp className="h-6 w-6 text-purple-500" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats.upcoming}</div>
          <div className="text-sm text-gray-500 mt-1">Scheduled events</div>
        </div>
        <div className="theme-stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600">Completed</span>
            <Award className="h-6 w-6 text-orange-500" />
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats.completed}</div>
          <div className="text-sm text-gray-500 mt-1">Events completed</div>
        </div>
      </div>

      <div className="theme-section-card p-4 sm:p-8 mb-8">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6">Upcoming Events</h2>
        {registeredEvents.length > 0 ? (
          <div className="space-y-4">
            {registeredEvents.map((event) => (
              <Link
                key={getEventId(event)}
                to={`/events/${getEventId(event)}`}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 transition-all hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md sm:gap-4 sm:p-4"
              >
                <img
                  src={event.bannerImage || 'https://placehold.co/80x80?text=Event'}
                  alt={event.title}
                  className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 mb-1">{event.title}</h3>
                  <p className="text-sm text-gray-600 mb-2">{event.ngoName || 'NGO'}</p>
                  <div className="flex items-center text-sm text-gray-500">
                    <Calendar className="h-4 w-4 mr-1" />
                    {formatEventDateRange(event.date, event.endDate)}
                    <MapPin className="h-4 w-4 ml-3 mr-1" />
                    {event.location || 'TBD'}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <p className="text-lg">No upcoming events. Browse and register for events to get started.</p>
            <Link to="/events" className="mt-4 inline-block text-emerald-700 font-semibold hover:underline">
              Explore Events
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function EventsTab({ registeredEvents, completedEvents, onRefresh }) {
  const [eventTab, setEventTab] = useState('registered');
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const handleAcceptOffer = async (registrationId) => {
    if (actionLoadingId) return;
    setActionLoadingId(registrationId);
    try {
      await acceptOffer(registrationId);
      onRefresh?.();
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeclineOffer = async (registrationId) => {
    if (actionLoadingId) return;
    setActionLoadingId(registrationId);
    try {
      await declineOffer(registrationId);
      onRefresh?.();
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 sm:gap-4 mb-6">
        <button
          onClick={() => setEventTab('registered')}
          className={`px-4 sm:px-6 py-2 rounded-lg font-semibold transition-colors text-sm sm:text-base ${
            eventTab === 'registered'
              ? 'bg-emerald-700 text-white'
              : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Registered ({registeredEvents.length})
        </button>
        <button
          onClick={() => setEventTab('completed')}
          className={`px-4 sm:px-6 py-2 rounded-lg font-semibold transition-colors text-sm sm:text-base ${
            eventTab === 'completed'
              ? 'bg-emerald-700 text-white'
              : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          Completed ({completedEvents.length})
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {eventTab === 'registered' &&
          (registeredEvents.length > 0 ? (
            registeredEvents.map((event) => {
              const status = event.registrationStatus || event.status;
              const regId = event.registrationId;
              const isRoleOffered = status === 'role_offered';
              const isApprovedOrConfirmed = ['approved', 'confirmed'].includes(status);
              const confirmedRole = event.offeredRole || event.appliedRole;
              const acting = actionLoadingId === regId;
              return (
                <div
                  key={getEventId(event)}
                  className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-shadow"
                >
                  <img
                    src={event.bannerImage || 'https://placehold.co/600x240?text=Event'}
                    alt={event.title}
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-sm text-emerald-700 font-semibold">{event.ngoName || 'NGO'}</div>
                      {isApprovedOrConfirmed && confirmedRole && (
                        <span className="px-2 py-1 text-xs font-semibold bg-emerald-100 text-emerald-800 rounded-full">
                          Role: {confirmedRole}
                        </span>
                      )}
                      {isRoleOffered && (
                        <span className="px-2 py-1 text-xs font-semibold bg-purple-100 text-purple-800 rounded-full">
                          Role Offered
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{event.title}</h3>
                    <div className="flex items-center text-sm text-gray-600 mb-2">
                      <Calendar className="h-4 w-4 mr-2" />
                      {formatEventDateRange(event.date, event.endDate)}
                    </div>
                    <div className="flex items-center text-sm text-gray-600 mb-4">
                      <MapPin className="h-4 w-4 mr-2" />
                      {event.location || 'TBD'}
                    </div>
                    {isRoleOffered && regId && (
                      <div className="flex gap-2 mb-4">
                        <button
                          onClick={() => handleAcceptOffer(regId)}
                          disabled={acting}
                          className="flex-1 px-4 py-2 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-50"
                        >
                          {acting ? '...' : 'Accept Role'}
                        </button>
                        <button
                          onClick={() => handleDeclineOffer(regId)}
                          disabled={acting}
                          className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-50 disabled:opacity-50"
                        >
                          Decline Role
                        </button>
                      </div>
                    )}
                    <Link
                      to={`/events/${event.id ?? event._id}`}
                      className="block w-full text-center px-4 py-2 bg-emerald-700 text-white font-semibold rounded-lg hover:bg-emerald-800 transition-colors"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-2 theme-section-card text-center py-12 text-gray-500">
              No registered events yet. <Link to="/events" className="text-emerald-700 hover:underline">Browse events</Link>
            </div>
          ))}

        {eventTab === 'completed' &&
          (completedEvents.length > 0 ? (
            completedEvents.map((event) => (
              <div key={getEventId(event)} className="theme-section-card overflow-hidden">
                <img
                  src={event.bannerImage || 'https://placehold.co/600x240?text=Event'}
                  alt={event.title}
                  className="w-full h-48 object-cover grayscale"
                />
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm text-gray-600 font-semibold">{event.ngoName || 'NGO'}</div>
                    <div className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-semibold">
                      Completed
                    </div>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{event.title}</h3>
                  <div className="flex items-center text-sm text-gray-600 mb-4">
                    <Calendar className="h-4 w-4 mr-2" />
                    {formatEventDateRange(event.date, event.endDate)}
                  </div>
                  <button className="w-full px-4 py-2 bg-gray-100 text-gray-700 font-semibold rounded-lg hover:bg-gray-200 transition-colors">
                    View Certificate
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-2 theme-section-card text-center py-12 text-gray-500">
              No completed events yet.
            </div>
          ))}
      </div>
    </div>
  );
}

function CertificatesTab({ certificates }) {
  const [downloadingId, setDownloadingId] = useState(null);
  const [downloadError, setDownloadError] = useState(null);

  const handleDownload = async (cert) => {
    if (downloadingId) return;
    setDownloadingId(cert.id);
    setDownloadError(null);
    try {
      const safeName = (cert.eventName || 'Event').replace(/[^a-z0-9]/gi, '_').slice(0, 40);
      await downloadVolunteerCertificate(cert.id, `Certificate_${safeName}.pdf`);
    } catch (err) {
      let msg = 'Failed to download certificate';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const json = JSON.parse(text);
          msg = json.message || msg;
        } catch {
          // keep default msg
        }
      } else if (err.response?.data?.message) {
        msg = err.response.data.message;
      } else if (err.message) {
        msg = err.message;
      }
      setDownloadError(msg);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">My Certificates</h2>
        <p className="text-gray-600">Download and share your volunteer achievements</p>
      </div>

      {downloadError && (
        <div className="mb-4 p-4 bg-red-50 text-red-700 rounded-lg text-sm">{downloadError}</div>
      )}

      {certificates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {certificates.map((cert) => (
            <div key={cert.id} className="theme-section-card p-6">
              <div className="flex items-center justify-between mb-4">
                <Award className="h-12 w-12 text-emerald-700" />
                <span className="text-sm text-gray-500">{cert.hours ?? 0} hours</span>
              </div>
              <h3 className="font-bold text-gray-900 mb-1">{cert.eventName || 'Event'}</h3>
              <p className="text-sm text-gray-600 mb-2">{cert.ngoName || 'NGO'}</p>
              <p className="text-sm text-gray-500 mb-4">
                {cert.date
                  ? new Date(cert.date).toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : ''}
              </p>
              <button
                type="button"
                onClick={() => handleDownload(cert)}
                disabled={downloadingId === cert.id}
                className="w-full flex items-center justify-center px-4 py-2 bg-emerald-700 text-white font-semibold rounded-lg hover:bg-emerald-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {downloadingId === cert.id ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="theme-section-card text-center py-12 text-gray-500">
          <p className="text-lg">No certificates yet. Complete events to earn certificates.</p>
        </div>
      )}
    </div>
  );
}

function ProfileTab() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [skillsInput, setSkillsInput] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let cancelled = false;
    import('../../services/userService')
      .then(({ getProfile }) => getProfile())
      .then((data) => {
        if (!cancelled && data) {
          setProfile(data);
          setSkillsInput(Array.isArray(data.skills) ? data.skills.join(', ') : '');
          setExperienceLevel(data.experienceLevel || '');
        }
      })
      .catch(() => {
        if (!cancelled) setProfile(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const handleSave = async () => {
    if (!profile || saving) return;
    setSaving(true);
    setMessage(null);
    try {
      const skills = skillsInput
        .split(/[,/\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const data = await import('../../services/userService').then(({ updateProfile }) =>
        updateProfile({ skills, experienceLevel: experienceLevel || undefined })
      );
      if (data) {
        setProfile(data);
        setSkillsInput(Array.isArray(data.skills) ? data.skills.join(', ') : '');
        setExperienceLevel(data.experienceLevel || '');
        setMessage({ type: 'success', text: 'Profile updated successfully' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || photoUploading) return;
    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Please select an image file (JPEG, PNG, or WebP)' });
      return;
    }
    setPhotoUploading(true);
    setMessage(null);
    try {
      const { uploadProfilePhoto } = await import('../../services/userService');
      const data = await uploadProfilePhoto(file);
      if (data) {
        setProfile(data);
        setMessage({ type: 'success', text: 'Profile photo updated' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to upload photo' });
    } finally {
      setPhotoUploading(false);
      e.target.value = '';
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl">
        <div className="theme-section-card p-8 flex justify-center">
          <Loader size="md" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl w-full">
      <div className="mb-4 flex justify-end">
        <Link
          to="/volunteer/me"
          className="inline-flex items-center gap-2 px-4 py-2 text-emerald-700 font-semibold rounded-lg border border-emerald-700 hover:bg-emerald-50 transition-colors"
        >
          View Full Profile
        </Link>
      </div>
      <div className="theme-section-card p-4 sm:p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Profile Settings</h2>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Profile Photo</label>
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 border-2 border-gray-200 flex items-center justify-center">
                  {profile?.profileImage ? (
                    <img
                      src={profile.profileImage}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="h-12 w-12 text-gray-400" />
                  )}
                </div>
                <label
                  className={`absolute inset-0 flex items-center justify-center rounded-full bg-black/40 cursor-pointer transition-opacity hover:bg-black/50 ${photoUploading ? 'pointer-events-none opacity-70' : ''}`}
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                  {photoUploading ? (
                    <span className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Camera className="h-8 w-8 text-white" />
                  )}
                </label>
              </div>
              <div className="text-sm text-gray-500">
                <p>Click to upload a new photo</p>
                <p>Optional · JPEG, PNG, or WebP · Max 2MB</p>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
            <input
              type="text"
              value={profile?.name ?? ''}
              readOnly
            className="theme-input bg-slate-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
            <input
              type="email"
              value={profile?.email ?? ''}
              readOnly
            className="theme-input bg-slate-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Skills</label>
            <input
              type="text"
              placeholder="e.g., Teaching, Communication, Leadership"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              className="theme-input"
            />
            <p className="text-xs text-gray-500 mt-1">Separate skills with commas</p>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Experience Level</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="theme-input"
            >
              <option value="">Select level</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          {message && (
            <div
              className={`p-3 rounded-lg text-sm ${
                message.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              }`}
            >
              {message.text}
            </div>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            className="theme-button-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

function VolunteerMapTab() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getEvents()
      .then((data) => { if (!cancelled) setEvents(Array.isArray(data) ? data : []); })
      .catch((err) => { if (!cancelled) setError(err.message || 'Failed to load events'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Loader size="lg" /></div>;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Events Near You</h2>
          <p className="text-slate-500 text-sm mt-1">
            Explore all upcoming events on the map. Click a pin to view details and register.
          </p>
        </div>
      </div>
      {error && (
        <div className="rounded-xl bg-red-50 text-red-700 px-5 py-4 mb-4 border border-red-100">
          {error}
        </div>
      )}
      {events.length === 0 && !error ? (
        <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-slate-200 text-slate-500">
          <Map className="h-12 w-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No events with location data yet.</p>
          <p className="text-sm mt-1">Check back soon for events near you.</p>
        </div>
      ) : (
        <EventsMapView
          events={events}
          height="540px"
          role="volunteer"
          onViewEvent={(id) => navigate(`/events/${id}`)}
        />
      )}
    </div>
  );
}

const emptyOfferForm = {
  title: '', category: '', quantity: 1, unit: 'items',
  description: '', condition: 'Good', location: '',
};

function VolunteerDonationsTab() {
  const [feed, setFeed] = useState({ offers: [], needs: [] });
  const [myHub, setMyHub] = useState({ offers: [], requests: [] });
  const [form, setForm] = useState(emptyOfferForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [feedData, hubData] = await Promise.all([getDonationFeed(), getVolunteerDonationHub()]);
      setFeed(feedData || { offers: [], needs: [] });
      setMyHub(hubData || { offers: [], requests: [] });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load donations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true); setError(''); setSuccess('');
    try {
      await createDonationOffer({ ...form, quantity: Number(form.quantity) });
      setForm(emptyOfferForm);
      setSuccess('Donation offer posted successfully!');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to post offer');
    } finally {
      setSubmitting(false);
    }
  };

  const field = (label, key, type = 'text', placeholder = '') => (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-1">{label}</label>
      <input
        type={type}
        value={form[key]}
        onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
      />
    </div>
  );

  if (loading) return <div className="flex justify-center py-16"><Loader size="lg" /></div>;

  return (
    <div className="space-y-6">
      {error && <div className="rounded-xl bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 px-5 py-4 border border-red-100 dark:border-red-800">{error}</div>}
      {success && <div className="rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 px-5 py-4 border border-emerald-100 dark:border-emerald-800">{success}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Post a donation offer */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
              <Gift className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Post a Donation Offer</h2>
          </div>
          <div className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {field('Donation item *', 'title', 'text', 'Clothes, books, blankets…')}
                {field('Category *', 'category', 'text', 'Clothing, Food, Books…')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {field('Quantity', 'quantity', 'number')}
                {field('Unit', 'unit', 'text', 'bags, boxes, pcs')}
              </div>
              {field('Location / Pickup area', 'location', 'text', 'City or area')}
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Condition</label>
                <select
                  value={form.condition}
                  onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {['New', 'Like New', 'Good', 'Fair', 'Poor'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Brief description of what you're donating"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting || !form.title || !form.category}
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                {submitting ? 'Posting…' : 'Post Donation Offer'}
              </button>
            </form>
          </div>
        </div>

        {/* What NGOs Need */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 flex items-center gap-3">
            <div className="w-9 h-9 flex-shrink-0 rounded-xl bg-teal-100 dark:bg-teal-900/40 flex items-center justify-center">
              <Building2 className="h-5 w-5 text-teal-700 dark:text-teal-400" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">What NGOs Need</h2>
          </div>
          <div className="p-6 space-y-3 max-h-[420px] overflow-y-auto">
            {feed.needs.length === 0 ? (
              <p className="text-slate-500 dark:text-slate-400 text-sm text-center py-8">No NGO needs posted yet.</p>
            ) : feed.needs.map((need) => (
              <div key={need._id} className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 border border-slate-100 dark:border-slate-700">
                <div className="font-semibold text-slate-900 dark:text-white">{need.title}</div>
                <div className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                  {need.ngoId?.organization || need.ngoId?.name || 'NGO'}
                </div>
                <div className="flex items-center gap-3 mt-2 text-xs text-slate-500 dark:text-slate-500">
                  <span>{need.quantity} {need.unit}</span>
                  <span className={`px-2 py-0.5 rounded-full font-semibold ${need.urgency === 'high' ? 'bg-red-100 text-red-700' : need.urgency === 'low' ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-700'}`}>
                    {need.urgency || 'medium'} urgency
                  </span>
                  {need.location && <span>{need.location}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* My active offers */}
      {myHub.offers?.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">My Donation Offers</h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {myHub.offers.map((offer) => (
              <div key={offer._id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{offer.title}</div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">{offer.quantity} {offer.unit} · {offer.category}</div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  offer.status === 'available' ? 'bg-emerald-100 text-emerald-700' :
                  offer.status === 'fulfilled' ? 'bg-blue-100 text-blue-700' :
                  'bg-amber-100 text-amber-700'
                }`}>
                  {offer.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

