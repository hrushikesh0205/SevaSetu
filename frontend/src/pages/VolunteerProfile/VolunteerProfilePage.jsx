import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  User,
  Mail,
  Award,
  Calendar,
  ArrowLeft,
  CheckCircle2,
  Gift,
  PackageCheck,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getVolunteerProfileByCoordinator } from '../../services/eventService';
import { getProfile, updateProfile } from '../../services/userService';
import { getVolunteerStats, getVolunteerEvents } from '../../services/eventService';
import {
  getVolunteerDonationHub,
  approveDonationRequest,
  declineDonationRequest,
} from '../../services/donationService';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Loader from '../../components/ui/Loader';

const STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  confirmed: 'Confirmed',
  role_offered: 'Role Offered',
  attended: 'Attended',
};

export default function VolunteerProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [donationHub, setDonationHub] = useState({ offers: [], requests: [] });
  const [donationLoading, setDonationLoading] = useState(false);
  const [donationError, setDonationError] = useState('');
  const [demographics, setDemographics] = useState({ age: '', gender: 'prefer_not_to_say' });
  const [savingDemographics, setSavingDemographics] = useState(false);
  const [demographicsSuccess, setDemographicsSuccess] = useState('');

  const isOwnProfile =
    user?.role === 'volunteer' && (id === 'me' || String(id) === String(user?._id ?? user?.id));

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    if (isOwnProfile) {
      Promise.all([getProfile(), getVolunteerStats(), getVolunteerEvents(), getVolunteerDonationHub().catch(() => ({ offers: [], requests: [] }))])
        .then(([profileData, statsData, eventsData, donationData]) => {
          if (cancelled) return;
          const registered = eventsData?.registered ?? [];
          const completed = eventsData?.completed ?? [];
          const participationHistory = [...registered, ...completed].map((ev) => ({
            id: ev.id ?? ev._id,
            eventId: ev.id ?? ev._id,
            eventTitle: ev.title,
            ngoName: ev.ngoName || 'NGO',
            date: ev.date,
            status: ev.registrationStatus ?? ev.status,
            appliedRole: ev.appliedRole,
            offeredRole: ev.offeredRole,
            attendedAt: ev.status === 'attended' ? ev.date : null,
          }));
          setDonationHub(donationData || { offers: [], requests: [] });
          setProfile({
            id: user._id ?? user.id,
            name: profileData?.name ?? user?.name,
            email: profileData?.email ?? user?.email,
            profileImage: profileData?.profileImage ?? null,
            age: profileData?.age ?? null,
            gender: profileData?.gender ?? 'prefer_not_to_say',
            skills: profileData?.skills ?? [],
            experienceLevel: profileData?.experienceLevel ?? null,
            preferredRoles: profileData?.preferredRoles ?? [],
            stats: {
              totalEventsJoined: statsData?.totalEventsJoined ?? participationHistory.length,
              totalEventsAttended: statsData?.completedEvents ?? completed.length,
              totalHoursVolunteered: statsData?.totalHoursVolunteered ?? completed.length * 4,
            },
            participationHistory,
          });
          setDemographics({
            age: profileData?.age ? String(profileData.age) : '',
            gender: profileData?.gender || 'prefer_not_to_say',
          });
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err?.response?.data?.message || 'Failed to load profile');
            setProfile(null);
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else if (user?.role === 'coordinator' && id && id !== 'me') {
      getVolunteerProfileByCoordinator(id)
        .then((data) => {
          if (!cancelled && data) setProfile(data);
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err?.response?.data?.message || 'Failed to load volunteer profile');
            setProfile(null);
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      setError('You do not have permission to view this profile');
      setLoading(false);
    }

    return () => { cancelled = true; };
  }, [id, isOwnProfile, user]);

  const handleSaveDemographics = async () => {
    if (!isOwnProfile || savingDemographics) return;
    setSavingDemographics(true);
    setDemographicsSuccess('');
    setDonationError('');
    try {
      const payload = {
        gender: demographics.gender,
      };
      if (demographics.age) payload.age = Number(demographics.age);
      const updated = await updateProfile(payload);
      setProfile((prev) => ({
        ...prev,
        age: updated?.age ?? prev?.age ?? null,
        gender: updated?.gender ?? prev?.gender ?? 'prefer_not_to_say',
      }));
      setDemographicsSuccess('Age and gender updated.');
      setTimeout(() => setDemographicsSuccess(''), 2500);
    } catch (err) {
      setDonationError(err?.response?.data?.message || 'Failed to update age/gender');
    } finally {
      setSavingDemographics(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title={isOwnProfile ? "My Profile" : "Volunteer Profile"}>
        <div className="min-h-[60vh] flex items-center justify-center bg-white dark:bg-slate-950">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  if (error || !profile) {
    return (
      <DashboardLayout title={isOwnProfile ? "My Profile" : "Volunteer Profile"}>
        <div className="max-w-4xl mx-auto py-12 bg-white dark:bg-slate-950">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-8 text-center">
            <p className="text-red-700 dark:text-red-400 text-lg mb-4">{error || 'Profile not found'}</p>
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 px-6 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 font-semibold rounded-lg hover:bg-red-200 dark:hover:bg-red-900/50"
            >
              <ArrowLeft className="h-5 w-5" />
              Go Back
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <>
      <div className="max-w-5xl mx-auto py-8">
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white font-medium"
          >
            <ArrowLeft className="h-5 w-5" />
            Back
          </button>
        </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-md overflow-hidden border border-transparent dark:border-slate-800">
        <div className="bg-gradient-to-r from-emerald-700 to-emerald-500 p-8 text-white">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center overflow-hidden ring-2 ring-white/30">
              {profile.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt={profile.name || 'Profile'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="h-10 w-10" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{profile.name || 'Volunteer'}</h1>
              <p className="text-emerald-100 flex items-center gap-2 mt-1">
                <Mail className="h-4 w-4" />
                {profile.email}
              </p>
              {(profile.age || profile.gender) && (
                <p className="text-emerald-100 text-sm mt-1">
                  {profile.age ? `Age: ${profile.age}` : 'Age: N/A'}
                  {' · '}
                  {profile.gender ? `Gender: ${profile.gender.replaceAll('_', ' ')}` : 'Gender: N/A'}
                </p>
              )}
              {profile.experienceLevel && (
                <span className="inline-block mt-2 px-3 py-1 bg-white/20 rounded-full text-sm">
                  {profile.experienceLevel}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-8 space-y-8">
          <section>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Award className="h-5 w-5 text-emerald-600 dark:text-emerald-500" />
              Overview
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-gray-50 dark:bg-slate-800/50 rounded-lg p-4 transition-colors">
                <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                  {profile.stats?.totalEventsJoined ?? 0}
                </div>
                <div className="text-sm text-gray-600 dark:text-slate-400">Events Joined</div>
              </div>
              <div className="bg-gray-50 dark:bg-slate-800/50 rounded-lg p-4 transition-colors">
                <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                  {profile.stats?.totalEventsAttended ?? 0}
                </div>
                <div className="text-sm text-gray-600 dark:text-slate-400">Events Attended</div>
              </div>
              <div className="bg-gray-50 dark:bg-slate-800/50 rounded-lg p-4 transition-colors">
                <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                  {profile.stats?.totalHoursVolunteered ?? 0}
                </div>
                <div className="text-sm text-gray-600 dark:text-slate-400">Hours Volunteered</div>
              </div>
            </div>

            {isOwnProfile && (
              <div className="mt-5 rounded-xl border border-gray-200 dark:border-slate-700 p-4 bg-gray-50 dark:bg-slate-800/50">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-slate-200 mb-3">Demographics</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block text-sm text-gray-700 dark:text-slate-300">
                    <span className="block mb-1">Age</span>
                    <input
                      type="number"
                      min={13}
                      max={100}
                      value={demographics.age}
                      onChange={(e) => setDemographics((prev) => ({ ...prev, age: e.target.value }))}
                      className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="Enter age"
                    />
                  </label>
                  <label className="block text-sm text-gray-700 dark:text-slate-300">
                    <span className="block mb-1">Gender</span>
                    <select
                      value={demographics.gender}
                      onChange={(e) => setDemographics((prev) => ({ ...prev, gender: e.target.value }))}
                      className="w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer_not_to_say">Prefer not to say</option>
                    </select>
                  </label>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSaveDemographics}
                    disabled={savingDemographics}
                    className="px-4 py-2 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {savingDemographics ? 'Saving...' : 'Save Age & Gender'}
                  </button>
                  {demographicsSuccess && <span className="text-xs text-emerald-700">{demographicsSuccess}</span>}
                </div>
              </div>
            )}
          </section>

          {Array.isArray(profile.skills) && profile.skills.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Skills</h2>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 rounded-full text-sm border border-emerald-200 dark:border-emerald-800/50"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-emerald-600 dark:text-emerald-500" />
              Participation History
            </h2>
            {profile.participationHistory?.length > 0 ? (
              <div className="border border-gray-200 dark:border-slate-800 rounded-lg overflow-x-auto">
                <table className="min-w-[600px] divide-y divide-gray-200 dark:divide-slate-800">
                  <thead className="bg-gray-50 dark:bg-slate-800/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Event
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        NGO
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-slate-400 uppercase">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                    {profile.participationHistory.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-4 py-3">
                          <Link
                            to={`/events/${p.eventId}`}
                            className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            {p.eventTitle || 'Event'}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-slate-400">{p.ngoName}</td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-slate-400">
                          {p.date
                            ? new Date(p.date).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })
                            : '-'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${
                              p.status === 'attended'
                                ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                                : ['approved', 'confirmed'].includes(p.status)
                                ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400'
                                : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {p.status === 'attended' && <CheckCircle2 className="h-3.5 w-3.5" />}
                            {STATUS_LABELS[p.status] || p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12 bg-gray-50 dark:bg-slate-800/50 rounded-lg text-gray-500 dark:text-slate-400 mt-4 border border-transparent dark:border-slate-800/50">
                <Calendar className="h-12 w-12 mx-auto mb-3 text-gray-400 dark:text-slate-600" />
                <p>No participation history yet.</p>
              </div>
            )}
          </section>

          {/* ── Donations section — own profile only ── */}
          {isOwnProfile && (
            <section>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Gift className="h-5 w-5 text-emerald-600 dark:text-emerald-500" />
                My Donation Activity
              </h2>

              {/* Posted offers */}
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                  <PackageCheck className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
                  Donation Offers Posted
                </h3>
                {donationHub.offers.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {donationHub.offers.map((offer) => (
                      <div
                        key={offer.id ?? offer._id}
                        className="rounded-xl border border-gray-200 dark:border-slate-700 p-4 bg-gray-50 dark:bg-slate-800/50"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-medium text-gray-900 dark:text-white">{offer.title}</div>
                            <div className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">{offer.category}</div>
                          </div>
                          <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold ${
                            offer.status === 'approved' || offer.status === 'matched'
                              ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                              : offer.status === 'open'
                              ? 'bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-300'
                              : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
                          }`}>
                            {offer.status}
                          </span>
                        </div>
                        <div className="mt-2 text-xs text-gray-600 dark:text-slate-400">
                          {offer.quantity} {offer.unit}
                          {offer.location && <span className="ml-2">· {offer.location}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-800/50 border border-transparent dark:border-slate-800/50 rounded-lg py-4 px-4">
                    You haven't posted any donation offers yet.{' '}
                    <Link to="/donate" className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline">
                      Post a donation
                    </Link>
                    .
                  </p>
                )}
              </div>

              {/* Incoming NGO requests */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-slate-200 mb-3 flex items-center gap-2">
                  <Gift className="h-4 w-4 text-amber-500" />
                  NGO Requests for Your Offers
                </h3>
                {donationHub.requests.length > 0 ? (
                  <div className="space-y-3">
                    {donationHub.requests.map((req) => (
                      <DonationRequestRow
                        key={req.id ?? req._id}
                        request={req}
                        onApprove={async () => {
                          await approveDonationRequest(req.id ?? req._id);
                          const hub = await getVolunteerDonationHub();
                          setDonationHub(hub || { offers: [], requests: [] });
                        }}
                        onDecline={async () => {
                          await declineDonationRequest(req.id ?? req._id);
                          const hub = await getVolunteerDonationHub();
                          setDonationHub(hub || { offers: [], requests: [] });
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-slate-400 bg-gray-50 dark:bg-slate-800/50 border border-transparent dark:border-slate-800/50 rounded-lg py-4 px-4">
                    No NGOs have requested your donations yet.
                  </p>
                )}
              </div>
            </section>
          )}

          {isOwnProfile && (
            <div className="pt-4">
              <Link
                to="/dashboard/volunteer"
                className="inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold hover:underline"
              >
                <ArrowLeft className="h-5 w-5" />
                Back to Dashboard
              </Link>
            </div>
          )}
        </div>
        </div>
      </div>
    </>
  );
}

function DonationRequestRow({ request, onApprove, onDecline }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-slate-700 p-4 bg-white dark:bg-slate-800/50 flex flex-col sm:flex-row sm:items-start gap-4">
      <div className="flex-1">
        <div className="font-medium text-gray-900 dark:text-white">{request.offer?.title || 'Donation offer'}</div>
        <div className="text-sm text-gray-600 dark:text-slate-400 mt-0.5">
          {request.ngo?.organization || request.ngo?.name || 'NGO'}
        </div>
        {request.message && (
          <p className="text-sm text-gray-500 dark:text-slate-500 mt-1 italic">"{request.message}"</p>
        )}
        <span className={`inline-block mt-2 px-2 py-0.5 rounded-full text-xs font-semibold ${
          request.status === 'approved'
            ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
            : request.status === 'declined'
            ? 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300'
            : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
        }`}>
          {request.status}
        </span>
      </div>
      {request.status === 'requested' && (
        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={onApprove}
            className="px-3 py-1.5 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={onDecline}
            className="px-3 py-1.5 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700"
          >
            Decline
          </button>
        </div>
      )}
    </div>
  );
}
