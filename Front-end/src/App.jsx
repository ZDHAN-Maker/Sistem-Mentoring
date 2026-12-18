// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/useAuth';
import { ThemeProvider } from './context/ThemeContext';
import Login from './Auth/Login';
import Register from './Auth/Register';
import DashboardAdmin from './pages/Role/Admin/DashboardAdmin';
import DashboardMentor from './pages/Role/Mentor/DashboardMentor';
import DashboardMentee from './pages/Role/Mentee/DashboardMentee';
import ProtectedRoute from './components/PrivateRoute';
import VerifyCertificate from './pages/VerifyCertificate';
import QuotaUpgradeModal from './components/QuotaUpgradeModal';

const AppContent = () => {
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-stone-500 font-medium">
        Memuat portal Maccalos...
      </div>
    );
  }

  return (
    <Routes>
      {/* Verifikasi Sertifikat Publik */}
      <Route path="/verify-certificate" element={<VerifyCertificate />} />
      <Route path="/verify-certificate/:code" element={<VerifyCertificate />} />

      {/* Root Portal: langsung ke dashboard jika sudah login, atau ke /login */}
      <Route
        path="/"
        element={
          isAuthenticated ? (
            <Navigate to={`/${role}-dashboard`} replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Auth Routes */}
      <Route
        path="/login"
        element={
          isAuthenticated ? <Navigate to={`/${role}-dashboard`} replace /> : <Login />
        }
      />
      <Route
        path="/register"
        element={
          isAuthenticated ? <Navigate to={`/${role}-dashboard`} replace /> : <Register />
        }
      />

      {/* Admin Dashboard */}
      <Route
        path="/admin-dashboard/*"
        element={
          <ProtectedRoute allowedRole="admin">
            <DashboardAdmin />
          </ProtectedRoute>
        }
      />

      {/* Mentor Dashboard */}
      <Route
        path="/mentor-dashboard/*"
        element={
          <ProtectedRoute allowedRole="mentor">
            <DashboardMentor />
          </ProtectedRoute>
        }
      />

      {/* Mentee Dashboard */}
      <Route
        path="/mentee-dashboard/*"
        element={
          <ProtectedRoute allowedRole="mentee">
            <DashboardMentee />
          </ProtectedRoute>
        }
      />

      {/* Fallback 404 Route */}
      <Route
        path="*"
        element={
          isAuthenticated ? (
            <Navigate to={`/${role}-dashboard`} replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
    </Routes>
  );
};

const App = () => (
  <ThemeProvider>
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <QuotaUpgradeModal />
      <AppContent />
    </Router>
  </ThemeProvider>
);

export default App;
