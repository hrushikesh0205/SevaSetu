import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Calendar, Gift, Globe, Mail, PackageCheck, Phone, ShieldCheck, Upload } from 'lucide-react';
import { getProfile, updateNGOProfile, uploadProfilePhoto } from '../../services/userService';
import { getNGOEvents } from '../../services/eventService';
import { getNGODonationHub, scheduleDonationPickup } from '../../services/donationService';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Loader from '../../components/ui/Loader';

export default function NGOProfilePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: '',
    organization: '',
    contactPhone: '',
    website: '',
    mission: '',
  });
  const [events, setEvents] = useState([]);
  const [ngoHub, setNgoHub] = useState({ needs: [], requests: [] });
  const [pickupDrafts, setPickupDrafts] = useState({});
  const [hubLoading, setHubLoading] = useState(true);
  const [hubError, setHubError] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getProfile();
      setProfile(data);
      setForm({
        name: data?.name || '',
        organization: data?.organization || '',
        contactPhone: data?.contactPhone || '',
        website: data?.website || '',
        mission: data?.mission || '',
      });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load NGO profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setHubLoading(true);
    setHubError('');
    Promise.all([getNGOEvents().catch(() => []), getNGODonationHub().catch(() => ({ needs: [], requests: [] }))])
      .then(([eventsData, hubData]) => {
        if (cancelled) return;
        setEvents(eventsData ?? []);
        setNgoHub(hubData ?? { needs: [], requests: [] });
      })
      .catch((err) => {
        if (!cancelled) setHubError(err?.message || 'Failed to load activity');
      })
      .finally(() => {
        if (!cancelled) setHubLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateNGOProfile(form);
      setProfile(updated);
      setSuccess('Profile updated successfully');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to update NGO profile');
    } finally {
      setSaving(false);
    }
  };

  const submitPickupSchedule = async (requestId) => {
    try {
      await scheduleDonationPickup(requestId, pickupDrafts[requestId] || {});
      const hub = await getNGODonationHub();
      setNgoHub(hub ?? { needs: [], requests: [] });
    } catch (err) {
      setHubError(err?.message || 'Failed to schedule pickup');
    }
  };

  const onPhotoChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError('');
    setSuccess('');

    try {
      const updated = await uploadProfilePhoto(file);
      setProfile(updated);
      setSuccess('Profile photo updated');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to upload profile photo');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="NGO Profile">
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <>
      <div className="max-w-5xl mx-auto py-8">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white font-medium mb-6"
        >
          <ArrowLeft className="h-5 w-5" />
          Back
        </button>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-md overflow-hidden border border-emerald-100 dark:border-slate-800">
        <div className="bg-gradient-to-r from-emerald-700 to-emerald-500 text-white p-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center overflow-hidden ring-2 ring-white/30">
              {profile?.profileImage ? (
                <img src={profile.profileImage} alt={profile.name} className="w-full h-full object-cover" />
              ) : (
                <Building2 className="h-10 w-10" />
              )}
            </div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold">NGO Profile</h1>
              <p className="text-emerald-100 mt-1">Manage your organization details visible across the platform.</p>
              <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-sm">
                <ShieldCheck className="h-4 w-4" />
                Verification: {profile?.verificationStatus || 'pending'}
              </div>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2 bg-white text-emerald-700 font-semibold rounded-lg cursor-pointer hover:bg-emerald-50">
              <Upload className="h-4 w-4" />
              {uploading ? 'Uploading...' : 'Change Photo'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={onPhotoChange}
                disabled={uploading}
              />
            </label>
          </div>
        </div>

        <div className="p-8">
          {error && <div className="mb-5 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
          {success && <div className="mb-5 p-3 bg-emerald-50 text-emerald-700 rounded-lg text-sm">{success}</div>}

          <form onSubmit={onSave} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <LabeledInput
                label="Contact Person Name"
                value={form.name}
                onChange={(v) => setForm((prev) => ({ ...prev, name: v }))}
              />
              <LabeledInput
                label="Organization Name"
                value={form.organization}
                onChange={(v) => setForm((prev) => ({ ...prev, organization: v }))}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <LabeledInput
                label="Contact Phone"
                value={form.contactPhone}
                onChange={(v) => setForm((prev) => ({ ...prev, contactPhone: v }))}
                icon={<Phone className="h-4 w-4 text-gray-500" />}
              />
              <LabeledInput
                label="Website"
                value={form.website}
                onChange={(v) => setForm((prev) => ({ ...prev, website: v }))}
                icon={<Globe className="h-4 w-4 text-gray-500" />}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Mission</label>
              <textarea
                rows={5}
                value={form.mission}
                onChange={(e) => setForm((prev) => ({ ...prev, mission: e.target.value }))}
                className="w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Describe your mission and impact areas"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                <div className="text-sm text-gray-500 dark:text-slate-400 flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Account Email
                </div>
                <div className="mt-1 font-medium text-gray-900 dark:text-white">{profile?.email || '-'}</div>
              </div>
              <div className="rounded-xl border border-gray-200 dark:border-slate-700 p-4">
                <div className="text-sm text-gray-500 dark:text-slate-400">Verification Note</div>
                <div className="mt-1 font-medium text-gray-900 dark:text-white">{profile?.verificationNote || 'No note available'}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-emerald-700 text-white font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <Link
                to="/dashboard/ngo"
                className="px-6 py-3 border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-slate-300 font-semibold rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Back to Dashboard
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* ── Activity sections ── */}
      {hubLoading ? (
        <div className="mt-8 flex justify-center">
          <Loader size="md" />
        </div>
      ) : (
        <>
          {hubError && (
            <div className="mt-6 p-4 bg-red-50 text-red-700 rounded-xl text-sm">{hubError}</div>
          )}

          {/* Events */}
          <div className="mt-8 bg-white dark:bg-slate-900 rounded-2xl border border-emerald-100 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Your Events</h2>
              <span className="ml-auto text-sm text-gray-500 dark:text-slate-400">{events.length} total</span>
            </div>
            <div className="p-6">
              {events.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {events.map((ev) => (
                    <Link
                      key={ev.id ?? ev._id}
                      to={`/events/${ev.id ?? ev._id}`}
                      className="rounded-xl border border-gray-200 dark:border-slate-700 p-4 hover:border-emerald-300 dark:hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-900/10 transition-colors block"
                    >
                      <div className="font-semibold text-gray-900 dark:text-white truncate">{ev.title}</div>
                      <div className="text-sm text-gray-500 dark:text-slate-400 mt-1">
                        {ev.date ? new Date(ev.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date TBD'}
                        {ev.location && <span className="ml-2">· {ev.location}</span>}
                      </div>
                      <span className={`inline-block mt-2 px-2 py-0.5 rounded-full text-xs font-semibold ${
                        ev.status === 'active' ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                          : ev.status === 'completed' ? 'bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-300'
                          : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
                      }`}>
                        {ev.status || 'upcoming'}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-slate-400">
                  No events yet.{' '}
                  <Link to="/dashboard/ngo" className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline">
                    Create one from your dashboard
                  </Link>
                  .
                </p>
              )}
            </div>
          </div>

          {/* Donation needs */}
          <div className="mt-6 bg-white dark:bg-slate-900 rounded-2xl border border-amber-100 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center">
                <Gift className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Donation Needs Posted</h2>
              <span className="ml-auto text-sm text-gray-500 dark:text-slate-400">{ngoHub.needs.length} open</span>
            </div>
            <div className="p-6">
              {ngoHub.needs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ngoHub.needs.map((need) => (
                    <div key={need.id ?? need._id} className="rounded-xl border border-gray-200 dark:border-slate-700 p-4 bg-gray-50 dark:bg-slate-800/50">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">{need.title}</div>
                          <div className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">{need.category}</div>
                        </div>
                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold ${
                          need.urgency === 'high' ? 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300'
                            : need.urgency === 'medium' ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                            : 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-400'
                        }`}>
                          {need.urgency || need.status}
                        </span>
                      </div>
                      <div className="mt-2 text-xs text-gray-600 dark:text-slate-400">
                        {need.quantity} {need.unit}
                        {need.neededBy && <span className="ml-2">· By {new Date(need.neededBy).toLocaleDateString()}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-slate-400">
                  No donation needs posted yet.{' '}
                  <Link to="/donate" className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline">
                    Submit a need
                  </Link>
                  .
                </p>
              )}
            </div>
          </div>

          {/* Request pipeline */}
          <div className="mt-6 mb-8 bg-white dark:bg-slate-900 rounded-2xl border border-sky-100 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-900/30 flex items-center justify-center">
                <PackageCheck className="h-5 w-5 text-sky-600 dark:text-sky-400" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Donation Request Pipeline</h2>
              <span className="ml-auto text-sm text-gray-500 dark:text-slate-400">{ngoHub.requests.length} requests</span>
            </div>
            <div className="p-6 space-y-4">
              {ngoHub.requests.length > 0 ? ngoHub.requests.map((req) => (
                <div key={req.id ?? req._id} className="rounded-xl border border-gray-200 dark:border-slate-700 p-4 bg-white dark:bg-slate-800/80">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">{req.offer?.title || 'Donation offer'}</div>
                      <div className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">
                        From: {req.offer?.volunteer?.name || req.volunteer?.name || 'Volunteer'}
                      </div>
                    </div>
                    <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold ${
                      req.status === 'approved' ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                        : req.status === 'declined' ? 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300'
                        : req.status === 'scheduled' ? 'bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-300'
                        : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
                    }`}>
                      {req.status}
                    </span>
                  </div>
                  {req.status === 'approved' && (
                    <div className="mt-4 space-y-3 border-t border-gray-100 dark:border-slate-800 pt-3">
                      <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">Schedule pickup</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block text-xs font-medium text-gray-600 dark:text-slate-400">
                          Pickup date/time
                          <input
                            type="datetime-local"
                            value={pickupDrafts[req.id ?? req._id]?.pickupDate || ''}
                            onChange={(e) => setPickupDrafts((prev) => ({ ...prev, [req.id ?? req._id]: { ...(prev[req.id ?? req._id] || {}), pickupDate: e.target.value } }))}
                            className="mt-1 w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          />
                        </label>
                        <label className="block text-xs font-medium text-gray-600 dark:text-slate-400">
                          Pickup location
                          <input
                            type="text"
                            value={pickupDrafts[req.id ?? req._id]?.location || ''}
                            onChange={(e) => setPickupDrafts((prev) => ({ ...prev, [req.id ?? req._id]: { ...(prev[req.id ?? req._id] || {}), location: e.target.value } }))}
                            className="mt-1 w-full rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          />
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() => submitPickupSchedule(req.id ?? req._id)}
                        className="px-4 py-2 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800"
                      >
                        Confirm pickup
                      </button>
                    </div>
                  )}
                  {req.pickupSchedule?.pickupDate && (
                    <div className="mt-3 text-xs text-gray-600 dark:text-slate-400 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg px-3 py-2">
                      Pickup on {new Date(req.pickupSchedule.pickupDate).toLocaleString()}
                      {req.pickupSchedule.location && <span> · {req.pickupSchedule.location}</span>}
                    </div>
                  )}
                </div>
              )) : (
                <p className="text-sm text-gray-500 dark:text-slate-400">No donation requests yet.</p>
              )}
            </div>
          </div>
        </>
      )}
      </div>
    </>
  );
}

function LabeledInput({ label, value, onChange, required = false, icon = null }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">{label}</span>
      <div className="relative">
        {icon ? <span className="absolute left-3 top-1/2 -translate-y-1/2">{icon}</span> : null}
        <input
          type="text"
          value={value}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 ${icon ? 'pl-10' : ''}`}
        />
      </div>
    </label>
  );
}
