import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getDashboardPath } from '../utils/constants';
import Loader from '../components/ui/Loader';

import LandingPage from '../pages/Landing/LandingPage';
import EventListingPage from '../pages/EventListing/EventListingPage';
import EventDetailsPage from '../pages/EventDetails/EventDetailsPage';
import EventsMapPage from '../pages/EventsMap/EventsMapPage';
import CreateEventPage from '../pages/CreateEvent/CreateEventPage';
import VolunteerDashboard from '../pages/VolunteerDashboard/VolunteerDashboard';
import CoordinatorDashboard from '../pages/CoordinatorDashboard/CoordinatorDashboard';
import VolunteerProfilePage from '../pages/VolunteerProfile/VolunteerProfilePage';
import NGODashboard from '../pages/NGODashboard/NGODashboard';
import AdminDashboard from '../pages/AdminDashboard/AdminDashboard';
import NGOProfilePage from '../pages/NGOProfile/NGOProfilePage';
import LoginPage from '../pages/Login/LoginPage';
import RegisterPage from '../pages/Register/RegisterPage';
import AboutPage from '../pages/About/AboutPage'; 
import ImpactStoriesPage from '../pages/ImpactStories/ImpactStoriesPage';
import DonatePage from '../pages/Donate/DonatePage';

import SettingsPage from '../pages/Settings/SettingsPage';
import NotificationsPage from '../pages/Notifications/NotificationsPage';
import PlatformStatsPage from '../pages/AdminDashboard/PlatformStatsPage';
import ManageUsersPage from '../pages/AdminDashboard/ManageUsersPage';
import CoordinatorFeedbackPage from '../pages/CoordinatorDashboard/CoordinatorFeedbackPage';
function VolunteerProfileRoute({ children }) {
  const { user, token, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }
  if (user?.role !== 'volunteer' && user?.role !== 'coordinator') {
    return <Navigate to={getDashboardPath(user?.role)} replace />;
  }
  return children;
}

function RoleProtectedRoute({ children, allowedRole }) {
  const { user, token, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  const userRole = user?.role;

  if (userRole !== allowedRole) {
    return <Navigate to={getDashboardPath(userRole)} replace />;
  }

  return children;
}

function AuthProtectedRoute({ children }) {
  const { user, token, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/events" element={<EventListingPage />} />
      <Route path="/exploreevents" element={<Navigate to="/events" replace />} />
      <Route path="/explore-events" element={<Navigate to="/events" replace />} />
      <Route path="/events/map" element={<EventsMapPage />} />
      <Route path="/events/explore" element={<Navigate to="/events" replace />} />
      <Route path="/events/:id" element={<EventDetailsPage />} />
      <Route path="/donate" element={<DonatePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<RegisterPage />} />
      <Route path="/about" element={<AboutPage />} /> {/* ✅ Working Now */}
      <Route path="/stories" element={<ImpactStoriesPage />} />

      <Route
        path="/volunteer/:id"
        element={
          <VolunteerProfileRoute>
            <VolunteerProfilePage />
          </VolunteerProfileRoute>
        }
      />

      <Route
        path="/dashboard/volunteer"
        element={
          <RoleProtectedRoute allowedRole="volunteer">
            <VolunteerDashboard />
          </RoleProtectedRoute>
        }
      />

      <Route
        path="/dashboard/coordinator"
        element={
          <RoleProtectedRoute allowedRole="coordinator">
            <CoordinatorDashboard />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/coordinator/volunteers"
        element={
          <RoleProtectedRoute allowedRole="coordinator">
            <CoordinatorFeedbackPage />
          </RoleProtectedRoute>
        }
      />

      <Route
        path="/dashboard/ngo"
        element={
          <RoleProtectedRoute allowedRole="ngo">
            <NGODashboard />
          </RoleProtectedRoute>
        }
      />

      <Route
        path="/dashboard/admin"
        element={
          <RoleProtectedRoute allowedRole="admin">
            <AdminDashboard />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/stats"
        element={
          <RoleProtectedRoute allowedRole="admin">
            <PlatformStatsPage />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <RoleProtectedRoute allowedRole="admin">
            <ManageUsersPage />
          </RoleProtectedRoute>
        }
      />

      <Route
        path="/settings"
        element={
          <AuthProtectedRoute>
            <SettingsPage />
          </AuthProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <AuthProtectedRoute>
            <NotificationsPage />
          </AuthProtectedRoute>
        }
      />

      <Route
        path="/create-event"
        element={
          <RoleProtectedRoute allowedRole="ngo">
            <CreateEventPage />
          </RoleProtectedRoute>
        }
      />

      <Route path="/volunteer-dashboard" element={<Navigate to="/dashboard/volunteer" replace />} />
      <Route path="/coordinator-dashboard" element={<Navigate to="/dashboard/coordinator" replace />} />
      <Route path="/ngo-dashboard" element={<Navigate to="/dashboard/ngo" replace />} />
      <Route path="/admin-dashboard" element={<Navigate to="/dashboard/admin" replace />} />

      {/* Profile routes */}
      <Route path="/profile/volunteer/me" element={<Navigate to="/volunteer/me" replace />} />
      <Route path="/ngo/profile" element={<Navigate to="/profile/ngo" replace />} />
      <Route
        path="/profile/ngo"
        element={
          <RoleProtectedRoute allowedRole="ngo">
            <NGOProfilePage />
          </RoleProtectedRoute>
        }
      />
    </Routes>
  );
}