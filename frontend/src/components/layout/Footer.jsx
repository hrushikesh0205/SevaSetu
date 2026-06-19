import { Mail, Phone, MapPin } from 'lucide-react';
import { FaFacebook, FaTwitter, FaInstagram, FaLinkedin } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getDashboardPath } from '../../utils/constants';

export default function Footer() {
  const { user } = useAuth();
  const dashboardPath = user ? getDashboardPath(user.role) : '/dashboard/volunteer';

  return (
    <footer className="bg-slate-50 border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <img src="/img/logooo.png" alt="SevaSetu Logo" className="w-10 h-10 object-contain" />
              <span className="text-xl font-bold text-slate-900">SevaSetu</span>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">
              Connecting volunteers with meaningful opportunities to create lasting impact in communities.
            </p>
            <div className="flex gap-3">
              {[FaFacebook, FaTwitter, FaInstagram, FaLinkedin].map((Icon, i) => (
                <a key={i} href="#" className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:bg-emerald-100 hover:text-emerald-600 transition-all duration-200">
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* For Volunteers */}
          <div>
            <h3 className="text-slate-800 font-semibold mb-4 text-sm uppercase tracking-wide">For Volunteers</h3>
            <ul className="space-y-3 text-sm">
              <li><Link to="/events" className="text-slate-500 hover:text-emerald-600 transition-colors">Browse Opportunities</Link></li>
              <li><Link to={dashboardPath} className="text-slate-500 hover:text-emerald-600 transition-colors">My Dashboard</Link></li>
              <li><a href="#" className="text-slate-500 hover:text-emerald-600 transition-colors">How It Works</a></li>
              <li><Link to="/stories" className="text-slate-500 hover:text-emerald-600 transition-colors">Success Stories</Link></li>
            </ul>
          </div>

          {/* For Coordinators */}
          <div>
            <h3 className="text-slate-800 font-semibold mb-4 text-sm uppercase tracking-wide">For Coordinators</h3>
            <ul className="space-y-3 text-sm">
              <li><Link to="/events" className="text-slate-500 hover:text-emerald-600 transition-colors">Browse Events</Link></li>
              <li><Link to="/dashboard/coordinator" className="text-slate-500 hover:text-emerald-600 transition-colors">Coordinator Dashboard</Link></li>
            </ul>
          </div>

          {/* For NGOs */}
          <div>
            <h3 className="text-slate-800 font-semibold mb-4 text-sm uppercase tracking-wide">For NGOs</h3>
            <ul className="space-y-3 text-sm">
              <li><Link to="/dashboard/ngo" className="text-slate-500 hover:text-emerald-600 transition-colors">NGO Portal</Link></li>
              <li><Link to="/create-event" className="text-slate-500 hover:text-emerald-600 transition-colors">Host Event</Link></li>
              <li><a href="#" className="text-slate-500 hover:text-emerald-600 transition-colors">Resources</a></li>
              <li><a href="#" className="text-slate-500 hover:text-emerald-600 transition-colors">Pricing</a></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-slate-800 font-semibold mb-4 text-sm uppercase tracking-wide">Contact Us</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2 text-slate-500">
                <Mail className="h-4 w-4 text-emerald-500" /> contact@sevasetu.org
              </li>
              <li className="flex items-center gap-2 text-slate-500">
                <Phone className="h-4 w-4 text-emerald-500" /> +91 98765 43210
              </li>
              <li className="flex items-center gap-2 text-slate-500">
                <MapPin className="h-4 w-4 text-emerald-500" /> Bangalore, India
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200 mt-10 pt-8 text-center text-sm text-slate-400">
          <p>&copy; {new Date().getFullYear()} SevaSetu. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
