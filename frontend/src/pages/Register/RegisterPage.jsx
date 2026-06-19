import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Heart, Upload, Users } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getDashboardPath, ROLES } from '../../utils/constants';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

const ROLE_OPTIONS = [
  { value: ROLES.VOLUNTEER, label: 'Volunteer', desc: 'Donate time, resources, and support', icon: Users },
  { value: ROLES.NGO, label: 'NGO', desc: 'Apply for verified access to create events and receive donations', icon: Heart },
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, user, token } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(ROLES.VOLUNTEER);
  const [organization, setOrganization] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [mission, setMission] = useState('');
  const [supportingDocument, setSupportingDocument] = useState(null);
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const needsOrganization = role === ROLES.NGO;

  useEffect(() => {
    if (token && user) {
      navigate(getDashboardPath(user.role || 'volunteer'), { replace: true });
    }
  }, [token, user, navigate]);

  const handleDocumentChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      setSupportingDocument(null);
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Supporting document must be 3MB or smaller');
      return;
    }
    setSupportingDocument(file);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmittedMessage('');

    if (needsOrganization && !organization.trim()) {
      setError('Organization is required for NGO accounts');
      return;
    }
    if (needsOrganization && !contactPhone.trim()) {
      setError('Contact phone is required for NGO accounts');
      return;
    }
    if (needsOrganization && !mission.trim()) {
      setError('Mission is required for NGO accounts');
      return;
    }
    if (needsOrganization && !supportingDocument) {
      setError('Please upload NGO proof before submitting for approval');
      return;
    }

    setLoading(true);
    try {
      const data = await register({
        email,
        password,
        name,
        role,
        organization: needsOrganization ? organization.trim() : undefined,
        contactPhone: needsOrganization ? contactPhone.trim() : undefined,
        website: needsOrganization ? website.trim() : undefined,
        mission: needsOrganization ? mission.trim() : undefined,
        supportingDocumentFile: needsOrganization ? supportingDocument : undefined,
      });

      if (data?.pendingApproval) {
        const message =
          data?.message || 'Your NGO application has been submitted and is awaiting admin approval.';
        setSubmittedMessage(message);
        setPassword('');
        navigate('/login', { state: { message } });
        return;
      }

      const userData = data?.user ?? data;
      navigate(getDashboardPath(userData?.role || role));
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center py-12 px-4 overflow-hidden bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-200/30 rounded-full blur-3xl pointer-events-none translate-x-1/3 -translate-y-1/3" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-teal-200/30 rounded-full blur-3xl pointer-events-none -translate-x-1/3 translate-y-1/3" />

      <div className="max-w-2xl w-full relative z-10 my-8 pt-14">
        <div className="text-center mb-8 sm:mb-10">
          <h1 className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-emerald-900 to-emerald-700 bg-clip-text text-transparent mb-3">
            Join SevaSetu
          </h1>
          <p className="text-sm sm:text-base text-gray-600 font-medium max-w-lg mx-auto leading-relaxed">
            Volunteers can start participating instantly. NGO accounts are verified by our team before accessing the platform.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white/80 backdrop-blur-2xl border border-black/20 shadow-xl shadow-emerald-900/5 rounded-3xl p-6 sm:p-10">
          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>
          )}
          {submittedMessage && (
            <div className="mb-6 p-4 bg-emerald-50 text-emerald-800 rounded-lg text-sm">
              <div className="font-semibold mb-1">Application submitted</div>
              <div>{submittedMessage}</div>
            </div>
          )}

          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-3">Join as</label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {ROLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isSelected = role === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRole(opt.value)}
                    className={`flex items-start gap-4 p-5 rounded-2xl border-2 text-left transition-all duration-300 group ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/50 shadow-sm shadow-emerald-100'
                        : 'border-white/60 bg-white hover:border-emerald-200 hover:bg-emerald-50/30'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl transition-colors duration-300 ${isSelected ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200' : 'bg-slate-100 text-slate-500 group-hover:bg-emerald-100 group-hover:text-emerald-600'}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className={`font-bold transition-colors duration-300 ${isSelected ? 'text-emerald-900' : 'text-slate-700 group-hover:text-emerald-800'}`}>{opt.label}</div>
                      <div className="text-xs text-slate-500 mt-1 leading-relaxed">{opt.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Input
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-4"
          />

          {needsOrganization && (
            <div className="mt-8 rounded-2xl border border-emerald-100/50 bg-emerald-50/30 p-6 space-y-5 transition-all duration-500">
              <div className="flex items-center justify-center gap-2 pb-2 border-b border-emerald-100/50 text-emerald-800 font-bold mb-4">
                <Building2 className="h-5 w-5" />
                <span className="tracking-wide uppercase text-sm">NGO Verification Details</span>
              </div>
              <Input
                label="Organization"
                type="text"
                required
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="e.g., Green Earth Foundation"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Contact Phone"
                  type="text"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Enter your contact number"
                />
                <Input
                  label="Website"
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Mission <span className="ml-1 text-red-500">*</span>
                </label>
                <textarea
                  value={mission}
                  onChange={(e) => setMission(e.target.value)}
                  rows={4}
                  required
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Briefly describe your NGO and the communities you support"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Supporting document <span className="ml-1 text-red-500">*</span>
                </label>
                <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-emerald-300 bg-white px-4 py-4 cursor-pointer hover:border-emerald-500 transition-colors">
                  <div>
                    <div className="font-medium text-gray-900">Upload NGO proof</div>
                    <div className="text-sm text-gray-600">PDF, image, registration certificate, trust deed, or similar proof</div>
                  </div>
                  <Upload className="h-5 w-5 text-emerald-700" />
                  <input type="file" className="hidden" accept=".pdf,image/*" onChange={handleDocumentChange} />
                </label>
                {supportingDocument && (
                  <div className="mt-2 text-sm text-gray-700">
                    Selected: <span className="font-medium">{supportingDocument.name}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full mt-8 py-3.5 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-600 hover:from-emerald-800 hover:to-emerald-700 text-white font-bold text-lg shadow-md hover:shadow-emerald-200 transition-all duration-300">
            {loading
              ? 'Submitting...'
              : role === ROLES.NGO
                ? 'Submit Application'
                : 'Create Account'}
          </Button>

          <div className="mt-8 text-center">
            <p className="text-gray-600 text-sm font-medium">
              Already have an account?{' '}
              <Link to="/login" className="text-emerald-700 font-bold hover:text-emerald-800 hover:underline transition-colors">
                Sign In
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}

