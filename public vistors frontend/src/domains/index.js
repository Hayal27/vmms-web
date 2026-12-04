/**
 * Enterprise-Grade Domain Layer
 * 
 * Business logic and domain-specific components following
 * Domain-Driven Design principles with clear boundaries.
 * 
 * Each domain encapsulates:
 * - Business entities and models
 * - Domain services and logic
 * - UI components specific to the domain
 * - State management and data flow
 * 
 * @author VMMS Development Team
 * @version 7.0.0
 */

// Authentication Domain - User authentication & authorization
export * from './auth';

// User Management Domain - User lifecycle & administration
export * from './users';

// Employee Management Domain - HR operations & employee data
export * from './employees';

// Dashboard Domain - System overview & analytics
export * from './dashboard';

// Reports Domain - Data reporting & export functionality
export * from './reports';

// Settings Domain - System configuration & preferences
export * from './settings';

// Tenant Management Domain - Multi-tenant organization management
export * from './tenants';

// Material Management Domain - Material tracking & workflow management
export * from './materials';

// Approvals Domain - Workflow approvals & SLA management
export * from './approvals';

/**
 * Domain Registry
 * Centralized registry of all business domains
 */
export const DomainRegistry = {
  auth: {
    name: 'Authentication',
    description: 'User authentication & authorization',
    components: ['LoginForm', 'AuthProvider', 'AuthContext'],
    services: ['AuthService', 'TokenService'],
    routes: ['/login', '/logout', '/register']
  },
  users: {
    name: 'User Management', 
    description: 'User lifecycle & administration',
    components: ['UserTable', 'UserForm', 'UserProfile'],
    services: ['UserService', 'UserValidation'],
    routes: ['/users', '/users/create', '/users/:id']
  },
  employees: {
    name: 'Employee Management',
    description: 'HR operations & employee data',
    components: ['EmployeeTable', 'EmployeeForm', 'EmployeeProfile'],
    services: ['EmployeeService', 'HRService'],
    routes: ['/employees', '/employees/create', '/employees/:id']
  },
  dashboard: {
    name: 'Dashboard',
    description: 'System overview & analytics',
    components: ['DashboardView', 'AnalyticsCards', 'Charts'],
    services: ['DashboardService', 'AnalyticsService'],
    routes: ['/dashboard', '/']
  },
  reports: {
    name: 'Reports',
    description: 'Data reporting & export functionality', 
    components: ['ReportsView', 'DataExport', 'ReportBuilder'],
    services: ['ReportService', 'ExportService'],
    routes: ['/reports', '/reports/export']
  },
  settings: {
    name: 'Settings',
    description: 'System configuration & preferences',
    components: ['SettingsView', 'PermissionsPage', 'ConfigPanel'],
    services: ['SettingsService', 'ConfigService'],
    routes: ['/settings', '/settings/permissions']
  },
  tenants: {
    name: 'Tenant Management',
    description: 'Multi-tenant organization management',
    components: ['TenantsList', 'TenantProfile', 'TenantForm'],
    services: ['TenantService', 'BrandingService'],
    routes: ['/tenants', '/tenants/:id', '/tenants/create']
  },
  materials: {
    name: 'Material Management',
    description: 'Material tracking & workflow management',
    components: ['MaterialsList', 'MaterialDashboard', 'MaterialRegistration', 'GatePassValidation'],
    services: ['MaterialService', 'QRCodeService', 'WorkflowService'],
    routes: ['/materials', '/materials/dashboard', '/materials/register', '/materials/scan']
  },
  approvals: {
    name: 'Approvals',
    description: 'Workflow approvals & SLA management',
    components: ['ApprovalsInbox', 'ApprovalWorkflow', 'SLATracker'],
    services: ['ApprovalService', 'SLAService', 'NotificationService'],
    routes: ['/approvals', '/approvals/:id']
  }
};

/**
 * Get domain information by name
 * @param {string} domainName - Name of the domain
 * @returns {Object} Domain information
 */
export const getDomainInfo = (domainName) => {
  return DomainRegistry[domainName] || null;
};

/**
 * Get all domain names
 * @returns {Array} Array of domain names
 */
export const getAllDomains = () => {
  return Object.keys(DomainRegistry);
};

export default DomainRegistry;
