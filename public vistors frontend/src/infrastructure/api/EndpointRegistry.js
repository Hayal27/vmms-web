/**
 * Enterprise-Grade API Endpoint Registry
 * 
 * Centralized endpoint management with:
 * - Dynamic endpoint configuration
 * - URL parameter replacement
 * - Endpoint validation
 * - Environment-based endpoint switching
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

import { ConfigManager } from '../../core/config/SystemConfig.js';

/**
 * Endpoint Registry Class
 */
class EndpointRegistry {
  constructor() {
    this.endpoints = this.initializeEndpoints();
  }

  /**
   * Initialize endpoint configuration
   * @returns {Object} Endpoint configuration
   */
  initializeEndpoints() {
    return {
      // Authentication Domain Endpoints
      auth: {
        login: '/auth/login',
        logout: '/auth/logout',
        refresh: '/auth/refresh',
        register: '/auth/register',
        forgotPassword: '/auth/forgot-password',
        resetPassword: '/auth/reset-password',
        profile: '/auth/profile',
        changePassword: '/auth/change-password',
        verifyEmail: '/auth/verify-email',
        resendVerification: '/auth/resend-verification',
      },
      
      // User Management Domain Endpoints
      users: {
        list: '/users',
        create: '/users',
        get: '/users/:id',
        update: '/users/:id',
        delete: '/users/:id',
        profile: '/users/:id/profile',
        permissions: '/users/:id/permissions',
        roles: '/users/roles',
        search: '/users/search',
        export: '/users/export',
        import: '/users/import',
        bulkUpdate: '/users/bulk-update',
        bulkDelete: '/users/bulk-delete',
      },
      
      // Employee Management Domain Endpoints
      employees: {
        list: '/employees',
        create: '/employees',
        get: '/employees/:id',
        update: '/employees/:id',
        delete: '/employees/:id',
        profile: '/employees/:id/profile',
        attendance: '/employees/:id/attendance',
        performance: '/employees/:id/performance',
        documents: '/employees/:id/documents',
        salary: '/employees/:id/salary',
        search: '/employees/search',
        export: '/employees/export',
        import: '/employees/import',
        departments: '/employees/departments',
        positions: '/employees/positions',
      },
      
      // Dashboard Analytics Domain Endpoints
      dashboard: {
        overview: '/dashboard/overview',
        analytics: '/dashboard/analytics',
        reports: '/dashboard/reports',
        notifications: '/dashboard/notifications',
        activities: '/dashboard/activities',
        stats: '/dashboard/stats',
        charts: '/dashboard/charts',
        widgets: '/dashboard/widgets',
        realtime: '/dashboard/realtime',
      },
      
      // Reports Export Domain Endpoints
      reports: {
        list: '/reports',
        create: '/reports',
        get: '/reports/:id',
        update: '/reports/:id',
        delete: '/reports/:id',
        generate: '/reports/generate',
        export: '/reports/export',
        templates: '/reports/templates',
        schedule: '/reports/schedule',
        history: '/reports/history',
        preview: '/reports/preview',
        share: '/reports/share',
      },
      
      // Settings Configuration Domain Endpoints
      settings: {
        general: '/settings/general',
        security: '/settings/security',
        notifications: '/settings/notifications',
        integrations: '/settings/integrations',
        backup: '/settings/backup',
        system: '/settings/system',
        appearance: '/settings/appearance',
        privacy: '/settings/privacy',
        audit: '/settings/audit',
        maintenance: '/settings/maintenance',
      },

      // File Management Endpoints
      files: {
        upload: '/files/upload',
        download: '/files/:id/download',
        delete: '/files/:id',
        list: '/files',
        metadata: '/files/:id/metadata',
      },

      // Notification Endpoints
      notifications: {
        list: '/notifications',
        markRead: '/notifications/:id/read',
        markAllRead: '/notifications/read-all',
        delete: '/notifications/:id',
        preferences: '/notifications/preferences',
      },

      // System Health Endpoints
      health: {
        status: '/health/status',
        metrics: '/health/metrics',
        version: '/health/version',
      },
    };
  }

  /**
   * Get endpoint URL with parameter replacement
   * @param {string} domain - Domain name (e.g., 'auth', 'users')
   * @param {string} endpoint - Endpoint name (e.g., 'login', 'list')
   * @param {Object} params - URL parameters to replace
   * @returns {string} Complete endpoint URL
   */
  getEndpoint(domain, endpoint, params = {}) {
    const endpointPath = this.getEndpointPath(domain, endpoint);
    return this.replaceUrlParameters(endpointPath, params);
  }

  /**
   * Get endpoint path without base URL
   * @param {string} domain - Domain name
   * @param {string} endpoint - Endpoint name
   * @returns {string} Endpoint path
   */
  getEndpointPath(domain, endpoint) {
    if (!this.endpoints[domain]) {
      throw new Error(`Domain '${domain}' not found in endpoint registry`);
    }

    if (!this.endpoints[domain][endpoint]) {
      throw new Error(`Endpoint '${endpoint}' not found in domain '${domain}'`);
    }

    return this.endpoints[domain][endpoint];
  }

  /**
   * Get full API URL
   * @param {string} domain - Domain name
   * @param {string} endpoint - Endpoint name
   * @param {Object} params - URL parameters
   * @returns {string} Full API URL
   */
  getApiUrl(domain, endpoint, params = {}) {
    const endpointPath = this.getEndpoint(domain, endpoint, params);
    const baseUrl = Config.api.baseUrl;
    
    // Ensure proper URL concatenation
    const cleanBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    const cleanPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
    
    return `${cleanBaseUrl}${cleanPath}`;
  }

  /**
   * Replace URL parameters in endpoint path
   * @param {string} path - Endpoint path with parameters
   * @param {Object} params - Parameters to replace
   * @returns {string} Path with replaced parameters
   */
  replaceUrlParameters(path, params = {}) {
    let replacedPath = path;
    
    // Replace named parameters (e.g., :id, :userId)
    Object.entries(params).forEach(([key, value]) => {
      const paramPattern = new RegExp(`:${key}\\b`, 'g');
      replacedPath = replacedPath.replace(paramPattern, encodeURIComponent(value));
    });

    // Check for unreplaced parameters
    const unreplacedParams = replacedPath.match(/:(\w+)/g);
    if (unreplacedParams) {
      console.warn(`Unreplaced URL parameters found: ${unreplacedParams.join(', ')} in path: ${path}`);
    }

    return replacedPath;
  }

  /**
   * Add custom endpoint
   * @param {string} domain - Domain name
   * @param {string} endpoint - Endpoint name
   * @param {string} path - Endpoint path
   */
  addEndpoint(domain, endpoint, path) {
    if (!this.endpoints[domain]) {
      this.endpoints[domain] = {};
    }
    
    this.endpoints[domain][endpoint] = path;
  }

  /**
   * Add custom domain with endpoints
   * @param {string} domain - Domain name
   * @param {Object} endpoints - Domain endpoints
   */
  addDomain(domain, endpoints) {
    this.endpoints[domain] = { ...endpoints };
  }

  /**
   * Remove endpoint
   * @param {string} domain - Domain name
   * @param {string} endpoint - Endpoint name
   */
  removeEndpoint(domain, endpoint) {
    if (this.endpoints[domain] && this.endpoints[domain][endpoint]) {
      delete this.endpoints[domain][endpoint];
    }
  }

  /**
   * Remove entire domain
   * @param {string} domain - Domain name
   */
  removeDomain(domain) {
    if (this.endpoints[domain]) {
      delete this.endpoints[domain];
    }
  }

  /**
   * Get all endpoints for a domain
   * @param {string} domain - Domain name
   * @returns {Object} Domain endpoints
   */
  getDomainEndpoints(domain) {
    return this.endpoints[domain] || {};
  }

  /**
   * Get all available domains
   * @returns {string[]} Domain names
   */
  getDomains() {
    return Object.keys(this.endpoints);
  }

  /**
   * Get all endpoints
   * @returns {Object} All endpoints
   */
  getAllEndpoints() {
    return { ...this.endpoints };
  }

  /**
   * Validate endpoint exists
   * @param {string} domain - Domain name
   * @param {string} endpoint - Endpoint name
   * @returns {boolean} Endpoint exists
   */
  hasEndpoint(domain, endpoint) {
    return !!(this.endpoints[domain] && this.endpoints[domain][endpoint]);
  }

  /**
   * Validate domain exists
   * @param {string} domain - Domain name
   * @returns {boolean} Domain exists
   */
  hasDomain(domain) {
    return !!this.endpoints[domain];
  }

  /**
   * Build query string from parameters
   * @param {Object} params - Query parameters
   * @returns {string} Query string
   */
  buildQueryString(params = {}) {
    const searchParams = new URLSearchParams();
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        if (Array.isArray(value)) {
          value.forEach(item => searchParams.append(key, item));
        } else {
          searchParams.append(key, value);
        }
      }
    });

    const queryString = searchParams.toString();
    return queryString ? `?${queryString}` : '';
  }

  /**
   * Get endpoint with query parameters
   * @param {string} domain - Domain name
   * @param {string} endpoint - Endpoint name
   * @param {Object} pathParams - URL path parameters
   * @param {Object} queryParams - Query parameters
   * @returns {string} Complete endpoint URL with query string
   */
  getEndpointWithQuery(domain, endpoint, pathParams = {}, queryParams = {}) {
    const endpointUrl = this.getEndpoint(domain, endpoint, pathParams);
    const queryString = this.buildQueryString(queryParams);
    return `${endpointUrl}${queryString}`;
  }

  /**
   * Get full API URL with query parameters
   * @param {string} domain - Domain name
   * @param {string} endpoint - Endpoint name
   * @param {Object} pathParams - URL path parameters
   * @param {Object} queryParams - Query parameters
   * @returns {string} Full API URL with query string
   */
  getApiUrlWithQuery(domain, endpoint, pathParams = {}, queryParams = {}) {
    const apiUrl = this.getApiUrl(domain, endpoint, pathParams);
    const queryString = this.buildQueryString(queryParams);
    return `${apiUrl}${queryString}`;
  }
}

// Create and export singleton instance
const endpointRegistry = new EndpointRegistry();

export default endpointRegistry;
export { EndpointRegistry };
