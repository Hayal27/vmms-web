/**
 * Infrastructure API Module
 * 
 * Centralized API infrastructure providing:
 * - HTTP client with interceptors and retry logic
 * - Endpoint registry with dynamic URL management
 * - Request/Response transformation
 * - Error handling and logging
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

// Core API infrastructure
export { default as HttpClient } from './HttpClient.js';
export { default as EndpointRegistry } from './EndpointRegistry.js';

// Re-export classes for advanced usage
export { HttpClient as HttpClientClass } from './HttpClient.js';
export { EndpointRegistry as EndpointRegistryClass } from './EndpointRegistry.js';

// Create and export configured instances
import HttpClient from './HttpClient.js';
import EndpointRegistry from './EndpointRegistry.js';

/**
 * API Service Factory
 * Creates configured API service instances for different domains
 */
export class ApiServiceFactory {
  constructor(httpClient = HttpClient, endpointRegistry = EndpointRegistry) {
    this.httpClient = httpClient;
    this.endpointRegistry = endpointRegistry;
  }

  /**
   * Create domain-specific API service
   * @param {string} domain - Domain name
   * @returns {Object} Domain API service
   */
  createDomainService(domain) {
    const domainEndpoints = this.endpointRegistry.getDomainEndpoints(domain);
    const service = {};

    // Create methods for each endpoint
    Object.keys(domainEndpoints).forEach(endpointName => {
      const methodName = this.camelCase(endpointName);
      
      service[methodName] = (pathParams = {}, data = null, queryParams = {}, config = {}) => {
        const url = this.endpointRegistry.getEndpointWithQuery(
          domain, 
          endpointName, 
          pathParams, 
          queryParams
        );

        // Determine HTTP method based on endpoint name
        const method = this.getHttpMethod(endpointName);
        
        return this.httpClient.request({
          method,
          url,
          data,
          ...config,
        });
      };
    });

    return service;
  }

  /**
   * Get HTTP method based on endpoint name
   * @param {string} endpointName - Endpoint name
   * @returns {string} HTTP method
   */
  getHttpMethod(endpointName) {
    const name = endpointName.toLowerCase();
    
    if (name.includes('create') || name.includes('register') || name.includes('login')) {
      return 'POST';
    } else if (name.includes('update') || name.includes('change')) {
      return 'PUT';
    } else if (name.includes('delete') || name.includes('remove')) {
      return 'DELETE';
    } else if (name.includes('patch')) {
      return 'PATCH';
    } else {
      return 'GET';
    }
  }

  /**
   * Convert string to camelCase
   * @param {string} str - String to convert
   * @returns {string} CamelCase string
   */
  camelCase(str) {
    return str.replace(/-([a-z])/g, (match, letter) => letter.toUpperCase());
  }
}

// Create factory instance
const apiServiceFactory = new ApiServiceFactory();

/**
 * Pre-configured domain services
 */
export const AuthApi = apiServiceFactory.createDomainService('auth');
export const UsersApi = apiServiceFactory.createDomainService('users');
export const EmployeesApi = apiServiceFactory.createDomainService('employees');
export const DashboardApi = apiServiceFactory.createDomainService('dashboard');
export const ReportsApi = apiServiceFactory.createDomainService('reports');
export const SettingsApi = apiServiceFactory.createDomainService('settings');
export const FilesApi = apiServiceFactory.createDomainService('files');
export const NotificationsApi = apiServiceFactory.createDomainService('notifications');
export const HealthApi = apiServiceFactory.createDomainService('health');

/**
 * Generic API utilities
 */
export const ApiUtils = {
  /**
   * Build API URL
   * @param {string} domain - Domain name
   * @param {string} endpoint - Endpoint name
   * @param {Object} pathParams - Path parameters
   * @param {Object} queryParams - Query parameters
   * @returns {string} Full API URL
   */
  buildUrl: (domain, endpoint, pathParams = {}, queryParams = {}) => {
    return EndpointRegistry.getApiUrlWithQuery(domain, endpoint, pathParams, queryParams);
  },

  /**
   * Make direct API call
   * @param {string} method - HTTP method
   * @param {string} url - Request URL
   * @param {*} data - Request data
   * @param {Object} config - Request configuration
   * @returns {Promise} Response promise
   */
  request: (method, url, data = null, config = {}) => {
    return HttpClient.request({ method, url, data, ...config });
  },

  /**
   * Upload file
   * @param {File} file - File to upload
   * @param {Object} options - Upload options
   * @returns {Promise} Upload promise
   */
  uploadFile: (file, options = {}) => {
    const formData = new FormData();
    formData.append('file', file);
    
    Object.entries(options).forEach(([key, value]) => {
      formData.append(key, value);
    });

    return HttpClient.post('/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  /**
   * Download file
   * @param {string} fileId - File ID
   * @param {string} filename - Download filename
   * @returns {Promise} Download promise
   */
  downloadFile: async (fileId, filename = null) => {
    const response = await HttpClient.get(`/files/${fileId}/download`, {
      responseType: 'blob',
    });

    // Create download link
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename || `file-${fileId}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);

    return response;
  },
};

/**
 * Tenants API Service
 * Comprehensive tenant management API endpoints
 */
export const TenantsApi = {
  /**
   * Get all tenants with filtering and pagination
   */
  getAll: (params = {}) => HttpClient.get('/tenants', { params }),

  /**
   * Get tenant by ID
   */
  getById: (id) => HttpClient.get(`/tenants/${id}`),

  /**
   * Get current user's tenant
   */
  getCurrentUserTenant: () => HttpClient.get('/tenants/current'),

  /**
   * Create new tenant
   */
  create: (data) => HttpClient.post('/tenants', data),

  /**
   * Update tenant
   */
  update: (id, data) => HttpClient.put(`/tenants/${id}`, data),

  /**
   * Delete tenant
   */
  delete: (id) => HttpClient.delete(`/tenants/${id}`),

  /**
   * Get tenant statistics
   */
  getStats: () => HttpClient.get('/tenants/stats'),

  /**
   * Get tenant dashboard data
   */
  getDashboard: (id) => HttpClient.get(`/tenants/${id}/dashboard`),

  /**
   * Update tenant status
   */
  updateStatus: (id, status) => HttpClient.patch(`/tenants/${id}/status`, { status }),

  /**
   * Get tenant applications
   */
  getApplications: (id, params = {}) => HttpClient.get(`/tenants/${id}/applications`, { params }),

  /**
   * Get tenant materials
   */
  getMaterials: (id, params = {}) => HttpClient.get(`/tenants/${id}/materials`, { params }),

  /**
   * Get tenant users/staff
   */
  getUsers: (id, params = {}) => HttpClient.get(`/tenants/${id}/users`, { params }),

  /**
   * Add tenant user/staff
   */
  addUser: (id, data) => HttpClient.post(`/tenants/${id}/users`, data),

  /**
   * Get tenant activity logs
   */
  getActivities: (id, params = {}) => HttpClient.get(`/tenants/${id}/admin/activities`, { params }),

  /**
   * Get all tenant users across all tenants
   */
  getAllUsers: (params = {}) => HttpClient.get('/tenant-users', { params }),

  /**
   * Update tenant users/staff
   */
  updateUsers: (id, data) => HttpClient.put(`/tenants/${id}/users`, data),

  /**
   * Update tenant branding
   */
  updateBranding: (id, branding) => HttpClient.put(`/tenants/${id}/branding`, branding),

  /**
   * Generate tenant QR code
   */
  generateQR: (id) => HttpClient.post(`/tenants/${id}/qr`),

  /**
   * Bulk operations
   */
  bulkUpdate: (ids, data) => HttpClient.patch('/tenants/bulk', { ids, data }),
  bulkDelete: (ids) => HttpClient.delete('/tenants/bulk', { data: { ids } }),

  /**
   * Export tenants data
   */
  export: (params = {}) => HttpClient.get('/tenants/export', { 
    params,
    responseType: 'blob'
  }),
};

/**
 * API Error Handler
 */
export class ApiErrorHandler {
  static handle(error) {
    const errorInfo = {
      message: error.message,
      status: error.status,
      statusText: error.statusText,
      data: error.data,
      url: error.url,
    };

    // Log error
    console.error('API Error:', errorInfo);

    // Handle specific error types
    switch (error.status) {
      case 400:
        return { type: 'validation', message: 'Invalid request data', details: error.data };
      case 401:
        return { type: 'authentication', message: 'Authentication required' };
      case 403:
        return { type: 'authorization', message: 'Access denied' };
      case 404:
        return { type: 'not_found', message: 'Resource not found' };
      case 409:
        return { type: 'conflict', message: 'Resource conflict' };
      case 422:
        return { type: 'validation', message: 'Validation failed', details: error.data };
      case 429:
        return { type: 'rate_limit', message: 'Too many requests' };
      case 500:
        return { type: 'server', message: 'Internal server error' };
      case 502:
        return { type: 'server', message: 'Bad gateway' };
      case 503:
        return { type: 'server', message: 'Service unavailable' };
      default:
        return { type: 'unknown', message: error.message || 'Unknown error occurred' };
    }
  }
}

// Export factory instance
export { apiServiceFactory };

// Export default HTTP client
export { HttpClient as default };
