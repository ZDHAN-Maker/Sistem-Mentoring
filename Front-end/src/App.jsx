// src/App.jsx
import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/useAuth';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/PrivateRoute';
import QuotaUpgradeModal from './components/QuotaUpgradeModal';

const Login = lazy(() => import('./Auth/Login'));
const Register = lazy(() => import('./Auth/Register'));
const ForgotPassword = lazy(() => import('./Auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./Auth/ResetPassword'));
const VerifyCertificate = lazy(() => import('./pages/VerifyCertificate'));
const DashboardAdmin = lazy(() => import('./pages/Role/Admin/DashboardAdmin'));
const DashboardMentor = lazy(() => import('./pages/Role/Mentor/DashboardMentor'));
const DashboardMentee = lazy(() => import('./pages/Role/Mentee/DashboardMentee'));

const RouteLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#F5F4F0] dark:bg-[#0B0C0E] text-stone-500 dark:text-zinc-400 font-mono text-xs tracking-wider uppercase">
    Memuat Maccalos Console...
  </div>
);

const AppContent = () => {
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return <RouteLoader />;
  }

  return (
    <Suspense fallback={<RouteLoader />}>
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
        <Route
          path="/forgot-password"
          element={
            isAuthenticated ? <Navigate to={`/${role}-dashboard`} replace /> : <ForgotPassword />
          }
        />
        <Route
          path="/reset-password"
          element={
            isAuthenticated ? <Navigate to={`/${role}-dashboard`} replace /> : <ResetPassword />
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
    </Suspense>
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
