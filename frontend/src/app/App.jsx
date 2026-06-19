import { BrowserRouter as Router, useLocation } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import AppRoutes from './routes';
import ChatbotWidget from '../components/ui/ChatbotWidget';
import { useAuth } from '../hooks/useAuth';
import DashboardLayout from '../components/layout/DashboardLayout';
import { ThemeProvider } from '../context/ThemeContext';

// Pages that use the sidebar (dashboard) layout — no Navbar/Footer
const SIDEBAR_PATHS = [
  '/dashboard/',
  '/events',
  '/donate',
  '/stories',
  '/volunteer/me',
  '/volunteer/',
  '/profile/ngo',
  '/create-event',
  '/settings',
  '/notifications',
  '/admin/users',
  '/admin/stats',
  '/coordinator/volunteers'
];

function isSidebarPage(pathname) {
  // Check if current path matches any of the sidebar base paths
  return SIDEBAR_PATHS.some(p => pathname.startsWith(p));
}

function AppContent() {
  const location = useLocation();
  const { token, user } = useAuth();
  
  // Authenticated dashboard pages use sidebar layout
  // We don't force it just based on token, because they might be looking at public pages
  const useSidebar = token && isSidebarPage(location.pathname);

  // Determine an appropriate title based on context
  let title = "Dashboard";
  if (location.pathname.includes('/events')) title = "Explore Events";
  if (location.pathname.includes('/settings')) title = "Settings";
  if (location.pathname.includes('/profile')) title = "My Profile";
  if (location.pathname.includes('/create-event')) title = "Create Event";

  if (useSidebar) {
    return (
      <DashboardLayout title={title}>
        <AppRoutes />
        <ChatbotWidget />
      </DashboardLayout>
    );
  }

  // Public pages use Navbar + Footer layout
  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-slate-950 transition-colors duration-300">
      <Navbar />
      <main className="flex-1">
        <AppRoutes />
      </main>
      <Footer />
      <ChatbotWidget />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppContent />
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
