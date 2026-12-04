/**
 * Public Portal Router
 * Independent routing tree for external public visitor access
 * Ethiopian IT Park Corporation - VMMS Public Portal
 */

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { PublicAuthProvider, usePublicAuth } from './context/PublicAuthContext';
import PublicSignIn from './pages/PublicSignIn';
import PublicSignUp from './pages/PublicSignUp';
import PublicDashboard from './pages/PublicDashboard';
import NewVisitorRequest from './pages/NewVisitorRequest';
import PublicTrackStatus from './pages/PublicTrackStatus';

const PublicProtectedRoute = ({ children }) => {
  const { isAuthenticated } = usePublicAuth();
  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />;
  }
  return children;
};

const RootEntry = () => {
  const { isAuthenticated } = usePublicAuth();
  return <Navigate to={isAuthenticated ? '/dashboard' : '/signin'} replace />;
};

export const PublicPortalRoutes = () => {
  return (
    <PublicAuthProvider>
      <Routes>
        <Route path="/" element={<RootEntry />} />
        <Route path="/signin" element={<PublicSignIn />} />
        <Route path="/signup" element={<PublicSignUp />} />
        <Route path="/track" element={<PublicTrackStatus />} />
        <Route path="/track/:code" element={<PublicTrackStatus />} />

        <Route
          path="/dashboard"
          element={
            <PublicProtectedRoute>
              <PublicDashboard />
            </PublicProtectedRoute>
          }
        />
        <Route
          path="/new-request"
          element={
            <PublicProtectedRoute>
              <NewVisitorRequest />
            </PublicProtectedRoute>
          }
        />
        <Route
          path="/apply"
          element={
            <PublicProtectedRoute>
              <NewVisitorRequest />
            </PublicProtectedRoute>
          }
        />

        {/* Backward-compatible /portal/* aliases */}
        <Route path="/portal/signin" element={<Navigate to="/signin" replace />} />
        <Route path="/portal/signup" element={<Navigate to="/signup" replace />} />
        <Route path="/portal/dashboard" element={<Navigate to="/dashboard" replace />} />
        <Route path="/portal/new-request" element={<Navigate to="/new-request" replace />} />
        <Route path="/portal/track" element={<Navigate to="/track" replace />} />
        <Route path="/portal/*" element={<Navigate to="/signin" replace />} />

        <Route path="*" element={<RootEntry />} />
      </Routes>
    </PublicAuthProvider>
  );
};

export default PublicPortalRoutes;
