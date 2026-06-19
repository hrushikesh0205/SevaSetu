import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getDashboardPath } from '../../utils/constants';
import { Mail, Lock, Eye, EyeOff, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, user, token } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token && user) {
      navigate(getDashboardPath(user.role || 'volunteer'), { replace: true });
    }
  }, [token, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(email, password);
      const u = data?.user ?? data;
      navigate(getDashboardPath(u?.role || 'volunteer'));
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left — Visual / Illustration panel */}
      <div className="hidden lg:flex lg:w-[45%] relative bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-white/10 blur-xl" />
        <div className="absolute bottom-32 right-10 w-48 h-48 rounded-full bg-teal-400/20 blur-2xl" />
        <div className="absolute top-1/3 right-1/4 w-20 h-20 rounded-2xl bg-white/10 rotate-12" />

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <img src="/img/logooo.png" alt="SevaSetu Logo" className="w-10 h-10 object-contain" />
            <span className="text-xl font-bold">SevaSetu</span>
          </div>

          {/* Center content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="px-4 py-2 bg-white/20 backdrop-blur-sm rounded-xl text-sm font-semibold">
                  500+ Events
                </div>
                <div className="px-4 py-2 bg-white/20 backdrop-blur-sm rounded-xl text-sm font-semibold">
                  10K+ Volunteers
                </div>
              </div>
            </div>
            <blockquote className="text-2xl font-light leading-relaxed italic text-emerald-100">
              &ldquo;Every act of service is a step toward a better world.&rdquo;
            </blockquote>
            <p className="text-emerald-200 text-sm font-medium">
              Join our growing community of changemakers
            </p>
          </div>

          {/* Bottom decorative */}
          <div className="flex gap-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="w-2 h-2 rounded-full bg-white/30" />
            ))}
          </div>
        </div>
      </div>

      {/* Right — Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="max-w-md w-full">
          {/* Tab toggle */}
          <div className="flex gap-1 p-1 bg-slate-100 rounded-xl mb-8">
            <div className="flex-1 py-2.5 text-center text-sm font-semibold bg-white rounded-lg shadow-sm text-slate-800">
              Sign In
            </div>
            <Link
              to="/signup"
              className="py-2.5 px-4 rounded-xl border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-center hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Create Account
            </Link>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Welcome Back</h1>
            <p className="text-slate-500 text-sm">Access your SevaSetu dashboard</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {location.state?.message && (
              <div className="p-4 bg-emerald-50 text-emerald-700 rounded-xl text-sm border border-emerald-100">
                {location.state.message}
              </div>
            )}
            {error && (
              <div className="p-4 bg-red-50 text-red-600 rounded-xl text-sm border border-red-100">{error}</div>
            )}

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-12 py-3 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-200 hover:shadow-xl hover:shadow-emerald-300 disabled:opacity-60 transition-all duration-300"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-slate-500 text-sm">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="text-emerald-600 font-bold hover:text-emerald-700 hover:underline transition-colors">
                Create one now
              </Link>
            </p>
            <p className="mt-4 text-xs text-slate-400 max-w-[280px] mx-auto leading-relaxed flex items-center justify-center gap-1.5">
              <Sparkles className="w-3 h-3 text-amber-400" />
              NGO accounts require admin approval before access.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
