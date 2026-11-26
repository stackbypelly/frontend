
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import RegistrationPage from './pages/RegistrationPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminLayout from './components/AdminLayout';
import AdminDashboardPage from './pages/AdminDashboardPage';
import MembersPage from './pages/MembersPage';
import StatisticsPage from './pages/StatisticsPage';
import ExportPage from './pages/ExportPage';
import AdminUsersPage from './pages/AdminUsersPage';
import SettingsPage from './pages/SettingsPage';

const ProtectedRoute = ({ children }) => {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!active) return;

      setSession(newSession);
      setAuthLoading(false);
      setAuthorized(false);
      setProfileLoading(Boolean(newSession?.user));
    });

    const loadSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        console.error('Session error:', error.message);
        setSession(null);
      } else {
        setSession(data.session);
      }

      setAuthLoading(false);
    };

    loadSession();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;

    const checkAdminProfile = async () => {
      if (!session?.user) {
        setAuthorized(false);
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      setAuthorized(false);

      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', session.user.id)
          .maybeSingle();

        if (!active) return;

        if (error) {
          console.error('Admin profile verification failed:', error.message);
          setAuthorized(false);
          return;
        }

        setAuthorized(profile?.role === 'superadmin');
      } catch (error) {
        if (active) {
          console.error('Profile verification error:', error);
          setAuthorized(false);
        }
      } finally {
        if (active) setProfileLoading(false);
      }
    };

    if (!authLoading) checkAdminProfile();

    return () => {
      active = false;
    };
  }, [session, authLoading]);

  if (authLoading || profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Verifying admin access...</p>
      </div>
    );
  }

  if (!session?.user || !authorized) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
};

function App() {
  const location = useLocation();
  const hideLayout = location.pathname.startsWith('/admin');

  return (
    <div className="min-h-screen bg-slate-50">
      {!hideLayout && <Navbar />}

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/register" element={<RegistrationPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="members" element={<MembersPage />} />
          <Route path="statistics" element={<StatisticsPage />} />
          <Route path="pending" element={<MembersPage />} />
          <Route path="approved" element={<MembersPage />} />
          <Route path="rejected" element={<MembersPage />} />
          <Route path="export" element={<ExportPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>

      {!hideLayout && <Footer />}
    </div>
  );
}

export default App;
