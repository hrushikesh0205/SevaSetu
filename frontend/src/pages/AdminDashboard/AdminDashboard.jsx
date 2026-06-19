import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock3, FolderKanban, ShieldCheck, Users, XCircle, Map as MapIcon } from 'lucide-react';
import Loader from '../../components/ui/Loader';
import {
  approveNGOApplication,
  getAdminDonations,
  getAdminEvents,
  getAdminOverview,
  getAdminUsers,
  getNGOApplications,
  rejectNGOApplication,
} from '../../services/adminService';
import EventsMapView from '../../components/map/EventsMapView';

export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState({ volunteers: [], coordinators: [], ngos: [] });
  const [events, setEvents] = useState([]);
  const [donations, setDonations] = useState({ offers: [], needs: [], requests: [] });
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewData, applicationsData, usersData, eventsData, donationsData] = await Promise.all([
        getAdminOverview(),
        getNGOApplications('all'),
        getAdminUsers(),
        getAdminEvents(),
        getAdminDonations(),
      ]);
      setOverview(overviewData);
      setApplications(Array.isArray(applicationsData) ? applicationsData : []);
      setUsers(usersData || { volunteers: [], coordinators: [], ngos: [] });
      setEvents(Array.isArray(eventsData) ? eventsData : []);
      setDonations(donationsData || { offers: [], needs: [], requests: [] });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load admin dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    const requestedTab = searchParams.get('tab');
    const allowedTabs = ['overview', 'applications', 'users', 'events', 'donations', 'map'];
    const nextTab = allowedTabs.includes(requestedTab) ? requestedTab : 'overview';
    if (requestedTab !== nextTab) {
      setSearchParams({ tab: nextTab }, { replace: true });
    }
    setActiveTab(nextTab);
  }, [searchParams, setSearchParams]);

  const handleDecision = async (id, action) => {
    try {
      if (action === 'approve') {
        await approveNGOApplication(id, notes[id] || '');
      } else {
        await rejectNGOApplication(id, notes[id] || '');
      }
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to update NGO application');
    }
  };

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
        <div className="flex items-center justify-center min-h-[60vh] px-4">
          <div className="bg-white rounded-2xl p-8 shadow-md text-center max-w-lg w-full">
            <div className="text-red-600 font-semibold mb-3">{error}</div>
            <button
              onClick={loadDashboard}
              className="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-semibold"
            >
              Retry
            </button>
          </div>
        </div>
      </>
    );
  }

  const pendingApplications = applications.filter((item) => item.verificationStatus === 'pending');

  return (
    <>
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 border border-emerald-700 shadow-xl shadow-emerald-900/20 text-white rounded-[24px] p-8 mb-8 flex items-center gap-5 transition-all w-full">
        <ShieldCheck className="h-10 w-10 text-emerald-300" />
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Platform Admin Dashboard</h2>
          <p className="text-emerald-100 text-sm sm:text-base">Approve NGO identities, review platform users, monitor donations, and oversee events.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                { label: 'Pending NGO approvals', value: overview?.pendingApplications ?? 0, icon: Clock3 },
                { label: 'Verified NGOs', value: overview?.ngos ?? 0, icon: CheckCircle2 },
                { label: 'Volunteers', value: overview?.volunteers ?? 0, icon: Users },
                { label: 'Donation requests', value: overview?.donationRequests ?? 0, icon: FolderKanban },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:-translate-y-1 hover:shadow-lg hover:border-emerald-200 transition-all duration-300">
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-sm font-medium text-slate-500">{item.label}</div>
                      <div className="p-2 bg-emerald-50 rounded-lg">
                        <Icon className="h-5 w-5 text-emerald-600" />
                      </div>
                    </div>
                    <div className="text-3xl font-extrabold text-slate-800">{item.value}</div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-xl font-bold text-slate-900 mb-4">Approval queue</h2>
              {pendingApplications.length === 0 ? (
                <p className="text-slate-500">No NGO applications are waiting for review.</p>
              ) : (
                <div className="space-y-4">
                  {pendingApplications.slice(0, 5).map((application) => (
                    <ApplicationCard
                      key={application.id}
                      application={application}
                      note={notes[application.id] || ''}
                      onNoteChange={(value) => setNotes((prev) => ({ ...prev, [application.id]: value }))}
                      onApprove={() => handleDecision(application.id, 'approve')}
                      onReject={() => handleDecision(application.id, 'reject')}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'applications' && (
          <div className="space-y-4">
            {applications.map((application) => (
              <ApplicationCard
                key={application.id}
                application={application}
                note={notes[application.id] || ''}
                onNoteChange={(value) => setNotes((prev) => ({ ...prev, [application.id]: value }))}
                onApprove={() => handleDecision(application.id, 'approve')}
                onReject={() => handleDecision(application.id, 'reject')}
              />
            ))}
          </div>
        )}

        {activeTab === 'users' && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <UserSection title="Volunteers" users={users.volunteers} />
            <UserSection title="Coordinators" users={users.coordinators} />
            <UserSection title="NGOs" users={users.ngos} />
          </div>
        )}

        {activeTab === 'events' && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-900">All events</h2>
            </div>
            <div className="divide-y divide-slate-200">
              {events.map((event) => (
                <div key={event._id} className="px-6 py-4">
                  <div className="font-semibold text-slate-900">{event.title}</div>
                  <div className="text-sm text-slate-600 mt-1">
                    NGO: {event.ngoId?.organization || event.ngoId?.name || 'Unknown'}
                  </div>
                  <div className="text-sm text-slate-500 mt-1">
                    {event.location || 'Location not set'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'donations' && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <SimpleListCard
              title="Donation offers"
              items={donations.offers}
              renderItem={(item) => (
                <>
                  <div className="font-semibold text-slate-900">{item.title}</div>
                  <div className="text-sm text-slate-600">Donor: {item.donorUserId?.name || 'Unknown'}</div>
                  <div className="text-xs text-slate-500">Status: {item.status}</div>
                </>
              )}
            />
            <SimpleListCard
              title="NGO needs"
              items={donations.needs}
              renderItem={(item) => (
                <>
                  <div className="font-semibold text-slate-900">{item.title}</div>
                  <div className="text-sm text-slate-600">NGO: {item.ngoId?.organization || item.ngoId?.name || 'Unknown'}</div>
                  <div className="text-xs text-slate-500">Urgency: {item.urgency || 'medium'}</div>
                </>
              )}
            />
            <SimpleListCard
              title="Donation requests"
              items={donations.requests}
              renderItem={(item) => (
                <>
                  <div className="font-semibold text-slate-900">{item.offerId?.title || 'Donation request'}</div>
                  <div className="text-sm text-slate-600">NGO: {item.ngoId?.organization || item.ngoId?.name || 'Unknown'}</div>
                  <div className="text-xs text-slate-500">Status: {item.status}</div>
                </>
              )}
            />
          </div>
        )}
        {activeTab === 'map' && (
          <AdminMapTab events={events} />
        )}
      </div>
    </>
  );
}

function AdminMapTab({ events }) {
  const navigate = useNavigate();
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">All Events Map</h2>
        <p className="text-slate-500 text-sm mt-1">
          Platform-wide view of all {events.length} event{events.length !== 1 ? 's' : ''}. Map auto-zooms to the event distribution.
        </p>
      </div>
      {events.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-slate-200 text-slate-500">
          <MapIcon className="h-12 w-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No events with location data yet.</p>
        </div>
      ) : (
        <EventsMapView
          events={events}
          height="560px"
          role="admin"
          onViewEvent={(id) => navigate(`/events/${id}`)}
        />
      )}
    </div>
  );
}
function ApplicationCard({ application, note, onNoteChange, onApprove, onReject }) {
  const isPending = application.verificationStatus === 'pending';
  const proofUrl = application.supportingDocument?.documentUrl || application.supportingDocument?.dataUrl;
  const proofType = application.supportingDocument?.mimeType || '';
  const isImageProof = proofType.startsWith('image/');
  const isPdfProof = proofType === 'application/pdf' || /\.pdf($|\?)/i.test(proofUrl || '');

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-bold text-slate-900">{application.organization || application.name}</h3>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
              application.verificationStatus === 'approved'
                ? 'bg-emerald-100 text-emerald-800'
                : application.verificationStatus === 'rejected'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-amber-100 text-amber-800'
            }`}>
              {application.verificationStatus}
            </span>
          </div>
          <div className="text-sm text-slate-600 space-y-1">
            <div>Name: {application.name}</div>
            <div>Email: {application.email}</div>
            {application.website && <div>Website: {application.website}</div>}
            {application.contactPhone && <div>Phone: {application.contactPhone}</div>}
          </div>
          {application.mission && (
            <p className="mt-3 text-sm text-slate-700 bg-slate-50 rounded-xl p-3">{application.mission}</p>
          )}
          {proofUrl && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
              <a
                href={proofUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex text-sm font-semibold text-emerald-700 hover:underline"
              >
                Open supporting document
              </a>
              {isImageProof && (
                <img
                  src={proofUrl}
                  alt={`${application.organization || application.name} proof`}
                  className="max-h-64 w-full rounded-lg object-contain bg-white"
                />
              )}
              {isPdfProof && (
                <iframe
                  src={proofUrl}
                  title={`${application.organization || application.name} supporting document`}
                  className="h-72 w-full rounded-lg bg-white"
                />
              )}
            </div>
          )}
          {application.verificationNote && (
            <div className="mt-3 text-sm text-slate-500">Latest note: {application.verificationNote}</div>
          )}
        </div>
        <div className="w-full lg:w-80 space-y-3">
          <textarea
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            rows={4}
            placeholder="Optional admin note"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onApprove}
              disabled={!isPending}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 bg-emerald-700 text-white font-semibold disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve
            </button>
            <button
              type="button"
              onClick={onReject}
              disabled={!isPending}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 bg-red-600 text-white font-semibold disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              Reject
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function UserSection({ title, users = [] }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-200">
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      </div>
      <div className="divide-y divide-slate-200 max-h-[32rem] overflow-y-auto">
        {users.map((user) => (
          <div key={user.id} className="px-6 py-4">
            <div className="font-semibold text-slate-900">{user.name}</div>
            <div className="text-sm text-slate-600">{user.email}</div>
            {user.organization && <div className="text-sm text-slate-500">{user.organization}</div>}
          </div>
        ))}
        {users.length === 0 && <div className="px-6 py-6 text-sm text-slate-500">No records available.</div>}
      </div>
    </div>
  );
}

function SimpleListCard({ title, items = [], renderItem }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-200">
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      </div>
      <div className="divide-y divide-slate-200 max-h-[32rem] overflow-y-auto">
        {items.map((item) => (
          <div key={item._id} className="px-6 py-4">
            {renderItem(item)}
          </div>
        ))}
        {items.length === 0 && <div className="px-6 py-6 text-sm text-slate-500">No records available.</div>}
      </div>
    </div>
  );
}