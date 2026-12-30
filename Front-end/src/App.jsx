// src/App.jsx
import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/useAuth';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/PrivateRoute';
import PageLoader from './components/PageLoader';
import QuotaUpgradeModal from './components/QuotaUpgradeModal';
import { getHomePath } from './utils/homePath';

const Login = lazy(() => import('./Auth/Login'));
const Register = lazy(() => import('./Auth/Register'));
const ForgotPassword = lazy(() => import('./Auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./Auth/ResetPassword'));
const VerifyCertificate = lazy(() => import('./pages/VerifyCertificate'));
const DashboardAdmin = lazy(() => import('./pages/Role/Admin/DashboardAdmin'));
const DashboardMentor = lazy(() => import('./pages/Role/Mentor/DashboardMentor'));
const DashboardMentee = lazy(() => import('./pages/Role/Mentee/DashboardMentee'));

// Satu-satunya penentu tujuan setelah masuk, supaya tidak berebut dengan navigate() di Login
const HomeRedirect = () => {
  const { role } = useAuth();
  const { search } = useLocation();
  return <Navigate to={getHomePath(role, search)} replace />;
};

const AppContent = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Verifikasi Sertifikat Publik */}
        <Route path="/verify-certificate" element={<VerifyCertificate />} />
        <Route path="/verify-certificate/:code" element={<VerifyCertificate />} />

        {/* Root Portal: langsung ke dashboard jika sudah login, atau ke /login */}
        <Route
          path="/"
          element={
            isAuthenticated ? (
              <HomeRedirect />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Auth Routes */}
        <Route
          path="/login"
          element={
            isAuthenticated ? <HomeRedirect /> : <Login />
          }
        />
        <Route
          path="/register"
          element={
            isAuthenticated ? <HomeRedirect /> : <Register />
          }
        />
        <Route
          path="/forgot-password"
          element={
            isAuthenticated ? <HomeRedirect /> : <ForgotPassword />
          }
        />
        <Route
          path="/reset-password"
          element={
            isAuthenticated ? <HomeRedirect /> : <ResetPassword />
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
              <HomeRedirect />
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
