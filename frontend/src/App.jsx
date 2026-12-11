import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';

import CraftStoryLandingPage from './pages/CraftStoryLandingPage';
import TraceStoryPage from './pages/TraceStoryPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import OrdersPage from './pages/OrdersPage';
import ProductsPage from './pages/ProductsPage';
import InventoryPage from './pages/InventoryPage';
import ProductionPage from './pages/ProductionPage';
import ArtisansPage from './pages/ArtisansPage';
import AttendancePage from './pages/AttendancePage';
import PaymentsPage from './pages/PaymentsPage';
import QualityControlPage from './pages/QualityControlPage';
import AIInsightsPage from './pages/AIInsightsPage';
import VoiceAssistantPage from './pages/VoiceAssistantPage';
import QRTrackingPage from './pages/QRTrackingPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8FA] text-sm text-[#6B7280]">
        Loading GramaCraft ERP...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function HomeGate() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8FA] text-sm text-[#6B7280]">
        Loading GramaCraft...
      </div>
    );
  }
  return user ? <Layout /> : <CraftStoryLandingPage autoRedirectToLogin />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/craft-story" element={<CraftStoryLandingPage />} />
          <Route path="/trace" element={<TraceStoryPage />} />
          <Route path="/trace/:code" element={<TraceStoryPage />} />

          <Route path="/" element={<HomeGate />}>
            <Route index element={<DashboardPage />} />
            <Route
              path="orders"
              element={
                <ProtectedRoute allowedRoles={['admin', 'production_manager']}>
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="products"
              element={
                <ProtectedRoute>
                  <ProductsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="inventory"
              element={
                <ProtectedRoute allowedRoles={['admin', 'production_manager']}>
                  <InventoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="production"
              element={
                <ProtectedRoute>
                  <ProductionPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="artisans"
              element={
                <ProtectedRoute allowedRoles={['admin', 'production_manager']}>
                  <ArtisansPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="attendance"
              element={
                <ProtectedRoute>
                  <AttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="payments"
              element={
                <ProtectedRoute>
                  <PaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="quality"
              element={
                <ProtectedRoute allowedRoles={['admin', 'production_manager']}>
                  <QualityControlPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="ai-insights"
              element={
                <ProtectedRoute allowedRoles={['admin', 'production_manager']}>
                  <AIInsightsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="voice"
              element={
                <ProtectedRoute>
                  <VoiceAssistantPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="qr-tracking"
              element={
                <ProtectedRoute>
                  <QRTrackingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="reports"
              element={
                <ProtectedRoute allowedRoles={['admin', 'production_manager']}>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
