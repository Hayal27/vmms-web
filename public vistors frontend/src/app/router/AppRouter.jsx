import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '../../domains/auth';
import { 
  DashboardView,
  UserRegistrationForm, 
  UserTable,
  EmployeeRegistrationForm,
  ReportsAnalytics,
  DataExport,
  SettingsView,
  MenuPermissions,
  ProfilePictureUpload
} from '../../domains';

// Import new pages
import TenantsList from '../../domains/tenants/pages/TenantsList';
import TenantProfile from '../../domains/tenants/pages/TenantProfile';
import TenantRegistration from '../../domains/tenants/pages/TenantRegistration';
import TenantUsersList from '../../domains/tenants/pages/TenantUsersList';
import CurrentTenantProfile from '../../domains/tenants/pages/CurrentTenantProfile';
import MaterialDashboard from '../../domains/materials/pages/MaterialDashboard';
import MaterialDashboardTenant from '../../domains/materials/pages/MaterialDashboardTenant';
import MaterialsList from '../../domains/materials/pages/MaterialsList';
import MaterialsListTenant from '../../domains/materials/pages/MaterialsListTenant';
import MaterialRegistration from '../../domains/materials/pages/MaterialRegistration';
import MaterialRegistrationTenant from '../../domains/materials/pages/MaterialRegistrationTenant';
import MaterialRegistrationTenantDebug from '../../domains/materials/pages/MaterialRegistrationTenantDebug';
import MaterialRegistrationGust from '../../domains/materials/pages/MaterialRegistrationGust';
import GatePassValidation from '../../domains/materials/pages/GatePassValidation';
import ApprovalsInbox from '../../domains/approvals/pages/ApprovalsInbox';
import VisitorDashboard from '../../domains/visitors/pages/VisitorDashboard';
import VisitorRegistration from '../../domains/visitors/pages/VisitorRegistration';
import VisitorCheckIn from '../../domains/visitors/pages/VisitorCheckIn';
import VisitorsList from '../../domains/visitors/pages/VisitorsList';
import VisitorDirectory from '../../domains/visitors/pages/VisitorDirectory';
import VisitorOperationsDashboard from '../../domains/visitors/pages/VisitorOperationsDashboard';
import VisitorRequestDossier from '../../domains/visitors/pages/VisitorRequestDossier';
import VisitorRequestsDirectory from '../../domains/visitors/pages/VisitorRequestsDirectory';
import VisitorApprovalsCommand from '../../domains/visitors/pages/VisitorApprovalsCommand';
import GateCheckInTerminal from '../../domains/visitors/pages/GateCheckInTerminal';
import VisitorAuditLedger from '../../domains/visitors/pages/VisitorAuditLedger';
import VisitorAnalyticsReports from '../../domains/visitors/pages/VisitorAnalyticsReports';
import ApiTest from '../../components/ApiTest';

const AppRouter = () => {
  return (
    <Routes>
        {/* Profile Route - Available to all authenticated users */}
        <Route path="/ProfilePictureUpload" element={
          <ProtectedRoute path="/ProfilePictureUpload">
            <ProfilePictureUpload />
          </ProtectedRoute>
        } />

        {/* Dashboard Routes */}
        <Route path="/" element={
          <ProtectedRoute path="/">
            <DashboardView />
          </ProtectedRoute>
        } />

        {/* User Management Routes */}
        <Route path="/UserForm" element={
          <ProtectedRoute path="/UserForm">
            <UserRegistrationForm />
          </ProtectedRoute>
        } />

        <Route path="/UserTable" element={
          <ProtectedRoute path="/UserTable">
            <UserTable />
          </ProtectedRoute>
        } />

        {/* Employee Management Routes */}
        <Route path="/EmployeeForm" element={
          <ProtectedRoute path="/EmployeeForm">
            <EmployeeRegistrationForm />
          </ProtectedRoute>
        } />

        {/* Reports Routes */}
        <Route path="/reports/analytics" element={
          <ProtectedRoute path="/reports/analytics">
            <ReportsAnalytics />
          </ProtectedRoute>
        } />

        <Route path="/reports/export" element={
          <ProtectedRoute path="/reports/export">
            <DataExport />
          </ProtectedRoute>
        } />

        {/* Settings Routes */}
        <Route path="/settings" element={
          <ProtectedRoute path="/settings">
            <SettingsView />
          </ProtectedRoute>
        } />

        <Route path="/menu-permissions" element={
          <ProtectedRoute path="/menu-permissions">
            <MenuPermissions />
          </ProtectedRoute>
        } />

        {/* Tenant Management Routes */}
        <Route path="/tenants" element={
          <ProtectedRoute path="/tenants">
            <TenantsList />
          </ProtectedRoute>
        } />

        {/* Current User's Tenant Profile - Must be before /tenants/:id */}
        <Route path="/tenantprofile" element={
          <ProtectedRoute path="/tenantprofile">
            <CurrentTenantProfile />
          </ProtectedRoute>
        } />

        {/* Tenant Registration */}
        <Route path="/tenants/register" element={
          <ProtectedRoute path="/tenants/register">
            <TenantRegistration />
          </ProtectedRoute>
        } />

        {/* Specific Tenant Profile (for admins viewing other tenants) */}
        <Route path="/tenants/:id" element={
          <ProtectedRoute path="/tenants/:id">
            <TenantProfile />
          </ProtectedRoute>
        } />

        {/* Tenant Users Management */}
        <Route path="/tenant-users" element={
          <ProtectedRoute path="/tenant-users">
            <TenantUsersList />
          </ProtectedRoute>
        } />

        {/* Material Management Routes */}
        <Route path="/materials" element={
          <ProtectedRoute path="/materials">
            <MaterialsList />
          </ProtectedRoute>
        } />

        <Route path="/materials/dashboard" element={
          <ProtectedRoute path="/materials/dashboard">
            <MaterialDashboard />
          </ProtectedRoute>
        } />

        <Route path="/material-dashboard-tenant" element={
          <ProtectedRoute path="/material-dashboard-tenant">
            <MaterialDashboardTenant />
          </ProtectedRoute>
        } />

        <Route path="/materials-list-tenant" element={
          <ProtectedRoute path="/materials-list-tenant">
            <MaterialsListTenant />
          </ProtectedRoute>
        } />

        <Route path="/materials/scan" element={
          <ProtectedRoute path="/materials/scan">
            <GatePassValidation />
          </ProtectedRoute>
        } />

        <Route path="/materials/register" element={
          <ProtectedRoute path="/materials/register">
            <MaterialRegistration />
          </ProtectedRoute>
        } />

        <Route path="/material-registration-tenant" element={
          <ProtectedRoute path="/material-registration-tenant">
            <MaterialRegistrationTenant />
          </ProtectedRoute>
        } />

        <Route path="/material-registration-tenant-debug" element={
          <ProtectedRoute path="/material-registration-tenant-debug">
            <MaterialRegistrationTenantDebug />
          </ProtectedRoute>
        } />

        <Route path="/Material-Regitration-Gust" element={
          <ProtectedRoute path="/Material-Regitration-Gust">
            <MaterialRegistrationGust />
          </ProtectedRoute>
        } />

        <Route path="/approvals" element={
          <ProtectedRoute path="/approvals">
            <ApprovalsInbox />
          </ProtectedRoute>
        } />

        {/* Visitor Management Consolidated Routes & Redirects */}
        <Route path="/visitors" element={
          <ProtectedRoute path="/visitors">
            <VisitorDirectory />
          </ProtectedRoute>
        } />

        <Route path="/visitors/requests" element={
          <Navigate to="/visitors?tab=requests" replace />
        } />

        <Route path="/visitors/operations" element={
          <ProtectedRoute path="/visitors/operations">
            <VisitorOperationsDashboard />
          </ProtectedRoute>
        } />

        <Route path="/visitors/dashboard" element={
          <Navigate to="/visitors/operations" replace />
        } />

        <Route path="/visitors/terminal" element={
          <ProtectedRoute path="/visitors/terminal">
            <GateCheckInTerminal />
          </ProtectedRoute>
        } />

        <Route path="/visitors/checkin" element={
          <Navigate to="/visitors/terminal" replace />
        } />

        <Route path="/visitors/requests/:id" element={
          <ProtectedRoute path="/visitors/dossier/:id">
            <VisitorRequestDossier />
          </ProtectedRoute>
        } />

        <Route path="/visitors/dossier/:id" element={
          <ProtectedRoute path="/visitors/dossier/:id">
            <VisitorRequestDossier />
          </ProtectedRoute>
        } />

        <Route path="/visitors/approvals" element={
          <ProtectedRoute path="/visitors/approvals">
            <VisitorApprovalsCommand />
          </ProtectedRoute>
        } />

        <Route path="/visitors/history" element={
          <ProtectedRoute path="/visitors/history">
            <VisitorAuditLedger />
          </ProtectedRoute>
        } />

        <Route path="/visitors/audit-ledger" element={
          <ProtectedRoute path="/visitors/audit-ledger">
            <VisitorAuditLedger />
          </ProtectedRoute>
        } />

        <Route path="/visitors/reports" element={
          <ProtectedRoute path="/visitors/reports">
            <VisitorAnalyticsReports />
          </ProtectedRoute>
        } />

        <Route path="/visitors/analytics" element={
          <ProtectedRoute path="/visitors/analytics">
            <VisitorAnalyticsReports />
          </ProtectedRoute>
        } />

        <Route path="/visitors/register" element={
          <ProtectedRoute path="/visitors/register">
            <VisitorRegistration />
          </ProtectedRoute>
        } />

        {/* Placeholder Routes */}
        <Route path="/messages" element={
          <ProtectedRoute path="/messages">
            <div className="container mt-4">
              <h2>Messages</h2>
              <p>Messages functionality coming soon...</p>
            </div>
          </ProtectedRoute>
        } />

        <Route path="/tasks" element={
          <ProtectedRoute path="/tasks">
            <div className="container mt-4">
              <h2>Tasks</h2>
              <p>Tasks functionality coming soon...</p>
            </div>
          </ProtectedRoute>
        } />

        <Route path="/finance/budget" element={
          <ProtectedRoute path="/finance/budget">
            <div className="container mt-4">
              <h2>Budget Planning</h2>
              <p>Budget planning functionality coming soon...</p>
            </div>
          </ProtectedRoute>
        } />

        <Route path="/finance/resources" element={
          <ProtectedRoute path="/finance/resources">
            <div className="container mt-4">
              <h2>Resource Allocation</h2>
              <p>Resource allocation functionality coming soon...</p>
            </div>
          </ProtectedRoute>
        } />

        <Route path="/help/docs" element={
          <ProtectedRoute path="/help/docs">
            <div className="container mt-4">
              <h2>Documentation</h2>
              <p>Documentation coming soon...</p>
            </div>
          </ProtectedRoute>
        } />

        <Route path="/help/tickets" element={
          <ProtectedRoute path="/help/tickets">
            <div className="container mt-4">
              <h2>Support Tickets</h2>
              <p>Support ticket system coming soon...</p>
            </div>
          </ProtectedRoute>
        } />

        <Route path="/admin/logs" element={
          <ProtectedRoute path="/admin/logs">
            <div className="container mt-4">
              <h2>System Logs</h2>
              <p>System logs functionality coming soon...</p>
            </div>
          </ProtectedRoute>
        } />

        <Route path="/admin/backup" element={
          <ProtectedRoute path="/admin/backup">
            <div className="container mt-4">
              <h2>Backup & Restore</h2>
              <p>Backup and restore functionality coming soon...</p>
            </div>
          </ProtectedRoute>
        } />

        {/* API Test Route - Development only */}
        <Route path="/api-test" element={<ApiTest />} />

        {/* 404 - Catch all route */}
        <Route path="*" element={
          <div className="container mt-5">
            <div className="text-center">
              <h1 className="display-1">404</h1>
              <h2>Page Not Found</h2>
              <p>The page you're looking for doesn't exist or you don't have permission to access it.</p>
              <button
                className="btn btn-primary"
                onClick={() => window.history.back()}
              >
                Go Back
              </button>
            </div>
          </div>
        } />
      </Routes>
  );
};

export default AppRouter;
