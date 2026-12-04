/**
 * Enterprise-Grade API Service Bridge
 * 
 * This file provides backward compatibility with the legacy API service
 * while redirecting to the new Infrastructure layer API services.
 * 
 * @deprecated This file bridges to the new Infrastructure layer
 * @see src/infrastructure/api/index.js
 * @author VMMS Development Team
 * @version 4.0.0
 */

import { 
  HttpClient, 
  AuthApi, 
  UsersApi, 
  EmployeesApi, 
  DashboardApi, 
  ReportsApi, 
  SettingsApi,
  ApiUtils 
} from '../../infrastructure/index.js';

/**
 * Legacy API Service Class for backward compatibility
 */
class LegacyApiService {
  constructor() {
    this.client = HttpClient;
  }

  // Generic HTTP methods - delegate to HttpClient
  async get(url, config = {}) {
    return this.client.get(url, config);
  }

  async post(url, data = {}, config = {}) {
    return this.client.post(url, data, config);
  }

  async put(url, data = {}, config = {}) {
    return this.client.put(url, data, config);
  }

  async patch(url, data = {}, config = {}) {
    return this.client.patch(url, data, config);
  }

  async delete(url, config = {}) {
    return this.client.delete(url, config);
  }

  // Domain-specific API methods - delegate to infrastructure APIs
  auth = {
    login: (credentials) => AuthApi.login({}, credentials),
    logout: () => AuthApi.logout(),
    refresh: (refreshToken) => AuthApi.refresh({}, { refresh_token: refreshToken }),
    register: (userData) => AuthApi.register({}, userData),
    forgotPassword: (email) => AuthApi.forgotPassword({}, { email }),
    resetPassword: (token, password) => AuthApi.resetPassword({}, { token, password }),
    getProfile: () => AuthApi.profile(),
    updateProfile: (profileData) => AuthApi.profile({}, profileData),
    changePassword: (passwordData) => AuthApi.changePassword({}, passwordData),
  };

  users = {
    getAll: (params = {}) => UsersApi.list({}, null, params),
    getById: (id) => UsersApi.get({ id }),
    create: (userData) => UsersApi.create({}, userData),
    update: (id, userData) => UsersApi.update({ id }, userData),
    delete: (id) => UsersApi.delete({ id }),
    updatePermissions: (id, permissions) => UsersApi.permissions({ id }, { permissions }),
    getRoles: () => UsersApi.roles(),
  };

  employees = {
    getAll: (params = {}) => EmployeesApi.list({}, null, params),
    getById: (id) => EmployeesApi.get({ id }),
    create: (employeeData) => EmployeesApi.create({}, employeeData),
    update: (id, employeeData) => EmployeesApi.update({ id }, employeeData),
    delete: (id) => EmployeesApi.delete({ id }),
    getAttendance: (id, params = {}) => EmployeesApi.attendance({ id }, null, params),
    getPerformance: (id, params = {}) => EmployeesApi.performance({ id }, null, params),
  };

  dashboard = {
    getOverview: () => DashboardApi.overview(),
    getAnalytics: (params = {}) => DashboardApi.analytics({}, null, params),
    getReports: (params = {}) => DashboardApi.reports({}, null, params),
    getNotifications: () => DashboardApi.notifications(),
    getActivities: (params = {}) => DashboardApi.activities({}, null, params),
  };

  reports = {
    getAll: (params = {}) => ReportsApi.list({}, null, params),
    generate: (reportConfig) => ReportsApi.generate({}, reportConfig),
    export: (reportId, format = 'pdf') => ReportsApi.export({}, { report_id: reportId, format }),
    getTemplates: () => ReportsApi.templates(),
    schedule: (scheduleConfig) => ReportsApi.schedule({}, scheduleConfig),
  };

  settings = {
    getGeneral: () => SettingsApi.general(),
    updateGeneral: (settings) => SettingsApi.general({}, settings),
    getSecurity: () => SettingsApi.security(),
    updateSecurity: (settings) => SettingsApi.security({}, settings),
    getNotifications: () => SettingsApi.notifications(),
    updateNotifications: (settings) => SettingsApi.notifications({}, settings),
    getIntegrations: () => SettingsApi.integrations(),
    updateIntegrations: (settings) => SettingsApi.integrations({}, settings),
    createBackup: () => SettingsApi.backup(),
  };

  // Utility methods - delegate to ApiUtils
  uploadFile = (file, onProgress = null) => ApiUtils.uploadFile(file, { onProgress });
  
  healthCheck = async () => {
    try {
      // Use the health API if available, otherwise test with a simple endpoint
      const response = await this.client.get('/health');
      return { status: 'healthy', data: response.data };
    } catch (error) {
      return { status: 'unhealthy', error: error.message };
    }
  };

  clearCache = () => {
    // Cache is now handled by the infrastructure layer
    console.warn('Cache clearing is now handled by the infrastructure layer');
  };

  getCached = (key) => {
    // Cache is now handled by the infrastructure layer
    console.warn('Cache access is now handled by the infrastructure layer');
    return null;
  };

  setCached = (key, data) => {
    // Cache is now handled by the infrastructure layer
    console.warn('Cache setting is now handled by the infrastructure layer');
  };
}

// Create and export singleton instance for backward compatibility
const apiService = new LegacyApiService();

export default apiService;

// Export individual domain services for convenience
export const AuthService = apiService.auth;
export const UserService = apiService.users;
export const EmployeeService = apiService.employees;
export const DashboardService = apiService.dashboard;
export const ReportService = apiService.reports;
export const SettingsService = apiService.settings;

// Export the new infrastructure APIs for modern usage
export {
  HttpClient,
  AuthApi,
  UsersApi,
  EmployeesApi,
  DashboardApi,
  ReportsApi,
  SettingsApi,
  ApiUtils
};
