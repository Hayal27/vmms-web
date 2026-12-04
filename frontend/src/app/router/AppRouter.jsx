import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from '../../domains/auth';
import { 
  DashboardView,
  CommonDashboard,
  UserRegistrationForm, 
  UserTable,
  EmployeeRegistrationForm,
  EmployeeTable,
  ReportsAnalytics,
  DataExport,
  SettingsView,
  MenuPermissions,
  ProfilePictureUpload
} from '../../domains';

// Import new pages
import TenantsList from '../../domains/tenants/pages/TenantsList';
import TenantProfile from '../../domains/tenants/pages/TenantProfile';
import TenantEdit from '../../domains/tenants/pages/TenantEdit';
import ManageZones from '../../domains/settings/pages/ManageZones';
import TenantRegistration from '../../domains/tenants/pages/TenantRegistration';
import TenantUsersList from '../../domains/tenants/pages/TenantUsersList';
import CurrentTenantProfile from '../../domains/tenants/pages/CurrentTenantProfile';
import MaterialDashboard from '../../domains/materials/pages/MaterialDashboard';
import MaterialDashboardTenant from '../../domains/materials/pages/MaterialDashboardTenant';
import MaterialsList from '../../domains/materials/pages/MaterialsList';
import MaterialsListTenant from '../../domains/materials/pages/MaterialsListTenant';
import MaterialRegistration from '../../domains/materials/pages/MaterialRegistration';
import MaterialRegistrationTenant from '../../domains/materials/pages/MaterialRegistrationTenant';
import MaterialRegistrationGust from '../../domains/materials/pages/MaterialRegistrationGust';
import GatePassValidation from '../../domains/materials/pages/GatePassValidation';
import ApprovalsInbox from '../../domains/approvals/pages/ApprovalsInbox';
import VisitorDashboard from '../../domains/visitors/pages/VisitorDashboard';
import VisitorRegistration from '../../domains/visitors/pages/VisitorRegistration';
import VisitorCheckIn from '../../domains/visitors/pages/VisitorCheckIn';
import VisitorsList from '../../domains/visitors/pages/VisitorsList';
import ITPCVisitorApplications from '../../domains/visitors/pages/ITPCVisitorApplications';
import TenantVisitorApplications from '../../domains/visitors/pages/TenantVisitorApplications';

const AppRouter = () => {
  // Centralized route configuration to avoid hardcoded duplication
  // and make permission handling more consistent
  const routesConfig = [
    // Profile & Core Routes
    { path: "/ProfilePictureUpload", element: <ProfilePictureUpload /> },
    { path: "/", element: <CommonDashboard /> },
    { path: "/dashboard", element: <DashboardView /> },
    
    // User & Employee Management
    { path: "/UserForm", element: <UserRegistrationForm /> },
    { path: "/UserTable", element: <UserTable /> },
    { path: "/EmployeeForm", element: <EmployeeRegistrationForm /> },
    { path: "/EmployeeTable", element: <EmployeeTable /> },
    
    // Reports & Analytics
    { path: "/reports/analytics", element: <ReportsAnalytics /> },
    { path: "/reports/export", element: <DataExport /> },
    
    // Settings & Permissions
    { path: "/settings", element: <SettingsView /> },
    { path: "/menu-permissions", element: <MenuPermissions /> },
    { path: "/zones", element: <ManageZones /> },
    
    // Tenant Management
    { path: "/tenants", element: <TenantsList /> },
    { path: "/tenantprofile", element: <CurrentTenantProfile /> },
    { path: "/tenants/register", element: <TenantRegistration /> },
    { path: "/tenants/:id", element: <TenantProfile /> },
    { path: "/tenants/:id/edit", element: <TenantEdit /> },
    { path: "/tenants/:id/users", element: <TenantUsersList /> },
    { path: "/tenant-users", element: <TenantUsersList /> },
    
    // Material Management
    { path: "/materials", element: <MaterialsList /> },
    { path: "/materials/dashboard", element: <MaterialDashboard /> },
    { path: "/material-dashboard-tenant", element: <MaterialDashboardTenant /> },
    { path: "/materials-list-tenant", element: <MaterialsListTenant /> },
    { path: "/materials/scan", element: <GatePassValidation /> },
    { path: "/materials/register", element: <MaterialRegistration /> },
    { path: "/material-registration-tenant", element: <MaterialRegistrationTenant /> },
    { path: "/Material-Regitration-Gust", element: <MaterialRegistrationGust /> },
    
    // Approvals
    { path: "/approvals", element: <ApprovalsInbox /> },
    
    // Visitor Management
    { path: "/visitors", element: <VisitorsList /> },
    { path: "/visitors/dashboard", element: <VisitorDashboard /> },
    { path: "/visitors/register", element: <VisitorRegistration /> },
    { path: "/visitors/checkin", element: <VisitorCheckIn /> },
    { path: "/visitors/itpc-applications", element: <ITPCVisitorApplications /> },
    { path: "/visitors-tenant", element: <TenantVisitorApplications /> },
    
    // Placeholder & Coming Soon Routes
    { path: "/messages", element: (
      <div className="container mt-4">
        <h2>Messages</h2>
        <p>Messages functionality coming soon...</p>
      </div>
    )},
    { path: "/tasks", element: (
      <div className="container mt-4">
        <h2>Tasks</h2>
        <p>Tasks functionality coming soon...</p>
      </div>
    )},
    { path: "/finance/budget", element: (
      <div className="container mt-4">
        <h2>Budget Planning</h2>
        <p>Budget planning functionality coming soon...</p>
      </div>
    )},
    { path: "/finance/resources", element: (
      <div className="container mt-4">
        <h2>Resource Allocation</h2>
        <p>Resource allocation functionality coming soon...</p>
      </div>
    )},
    { path: "/help/docs", element: (
      <div className="container mt-4">
        <h2>Documentation</h2>
        <p>Documentation coming soon...</p>
      </div>
    )},
    { path: "/help/tickets", element: (
      <div className="container mt-4">
        <h2>Support Tickets</h2>
        <p>Support ticket system coming soon...</p>
      </div>
    )},
    { path: "/admin/logs", element: (
      <div className="container mt-4">
        <h2>System Logs</h2>
        <p>System logs functionality coming soon...</p>
      </div>
    )},
    { path: "/admin/backup", element: (
      <div className="container mt-4">
        <h2>Backup & Restore</h2>
        <p>Backup and restore functionality coming soon...</p>
      </div>
    )}
  ];

  return (
    <Routes>
      {/* Map through the configuration to generate protected routes dynamically */}
      {routesConfig.map((route) => (
        <Route 
          key={route.path} 
          path={route.path} 
          element={
            <ProtectedRoute path={route.path}>
              {route.element}
            </ProtectedRoute>
          } 
        />
      ))}

      {/* 404 - Catch all route (Not protected) */}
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
