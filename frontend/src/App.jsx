import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { LoadingSpinner } from './components/LoadingSpinner.jsx';
import { PublicLayout } from './layouts/PublicLayout.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';

import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

const CitizenDashboard = lazy(() =>
  import('./pages/CitizenDashboard.jsx').then((m) => ({ default: m.CitizenDashboard }))
);
const ReportIssuePage = lazy(() =>
  import('./pages/ReportIssuePage.jsx').then((m) => ({ default: m.ReportIssuePage }))
);
const ReportDetailPage = lazy(() =>
  import('./pages/ReportDetailPage.jsx').then((m) => ({ default: m.ReportDetailPage }))
);
const MapDashboardPage = lazy(() =>
  import('./pages/MapDashboardPage.jsx').then((m) => ({ default: m.MapDashboardPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage.jsx').then((m) => ({ default: m.AdminDashboardPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage.jsx').then((m) => ({ default: m.AnalyticsPage }))
);

function RouteFallback() {
  return <LoadingSpinner label="Loading module..." />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route
              path="/dashboard"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <CitizenDashboard />
                </Suspense>
              }
            />
            <Route
              path="/report"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <ReportIssuePage />
                </Suspense>
              }
            />
            <Route
              path="/reports/:reportId"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <ReportDetailPage />
                </Suspense>
              }
            />
            <Route
              path="/map"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <MapDashboardPage />
                </Suspense>
              }
            />
            <Route
              path="/analytics"
              element={
                <Suspense fallback={<RouteFallback />}>
                  <AnalyticsPage />
                </Suspense>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <Suspense fallback={<RouteFallback />}>
                    <AdminDashboardPage />
                  </Suspense>
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
