/**
 * Enterprise-Grade Application Constants
 * 
 * Centralized constants for the entire application
 * Following Domain-Driven Design principles
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

// Application Information
export const APP_INFO = {
  NAME: 'VMMS',
  FULL_NAME: 'Vehicle Management System',
  VERSION: '4.0.0',
  DESCRIPTION: 'Enterprise-Grade Vehicle Management System',
  COPYRIGHT: '© 2024 VMMS Development Team',
};

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
};

// Authentication Constants
export const AUTH_CONSTANTS = {
  TOKEN_KEY: 'vmms_auth_token',
  REFRESH_TOKEN_KEY: 'vmms_refresh_token',
  USER_KEY: 'vmms_user_data',
  PERMISSIONS_KEY: 'vmms_user_permissions',
  
  // Session Management
  SESSION_TIMEOUT: 30 * 60 * 1000, // 30 minutes
  TOKEN_REFRESH_THRESHOLD: 5 * 60 * 1000, // 5 minutes before expiry
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_DURATION: 15 * 60 * 1000, // 15 minutes
  
  // Password Requirements
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_REQUIRE_UPPERCASE: true,
  PASSWORD_REQUIRE_LOWERCASE: true,
  PASSWORD_REQUIRE_NUMBERS: true,
  PASSWORD_REQUIRE_SYMBOLS: true,
};

// User Roles and Permissions
export const USER_ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MANAGER: 'manager',
  EMPLOYEE: 'employee',
  VIEWER: 'viewer',
};

export const PERMISSIONS = {
  // User Management
  USERS_VIEW: 'users.view',
  USERS_CREATE: 'users.create',
  USERS_UPDATE: 'users.update',
  USERS_DELETE: 'users.delete',
  
  // Employee Management
  EMPLOYEES_VIEW: 'employees.view',
  EMPLOYEES_CREATE: 'employees.create',
  EMPLOYEES_UPDATE: 'employees.update',
  EMPLOYEES_DELETE: 'employees.delete',
  
  // Dashboard Access
  DASHBOARD_VIEW: 'dashboard.view',
  DASHBOARD_ANALYTICS: 'dashboard.analytics',
  
  // Reports
  REPORTS_VIEW: 'reports.view',
  REPORTS_CREATE: 'reports.create',
  REPORTS_EXPORT: 'reports.export',
  
  // Settings
  SETTINGS_VIEW: 'settings.view',
  SETTINGS_UPDATE: 'settings.update',
  SETTINGS_SYSTEM: 'settings.system',
};

// Theme Constants
export const THEME_CONSTANTS = {
  LIGHT: 'light',
  DARK: 'dark',
  AUTO: 'auto',
  STORAGE_KEY: 'vmms_theme_preference',
  
  // Color Variants
  VARIANTS: {
    PRIMARY: 'primary',
    SECONDARY: 'secondary',
    SUCCESS: 'success',
    WARNING: 'warning',
    ERROR: 'error',
    INFO: 'info',
  },
  
  // Size Variants
  SIZES: {
    XS: 'xs',
    SM: 'sm',
    MD: 'md',
    LG: 'lg',
    XL: 'xl',
    XXL: '2xl',
  },
};

// UI Component Constants
export const UI_CONSTANTS = {
  // Button Variants
  BUTTON_VARIANTS: {
    PRIMARY: 'primary',
    SECONDARY: 'secondary',
    OUTLINE: 'outline',
    GHOST: 'ghost',
    LINK: 'link',
    DESTRUCTIVE: 'destructive',
  },
  
  // Input Types
  INPUT_TYPES: {
    TEXT: 'text',
    EMAIL: 'email',
    PASSWORD: 'password',
    NUMBER: 'number',
    TEL: 'tel',
    URL: 'url',
    SEARCH: 'search',
    DATE: 'date',
    TIME: 'time',
    DATETIME: 'datetime-local',
  },
  
  // Modal Sizes
  MODAL_SIZES: {
    SM: 'sm',
    MD: 'md',
    LG: 'lg',
    XL: 'xl',
    FULL: 'full',
  },
  
  // Table Configuration
  TABLE_CONFIG: {
    DEFAULT_PAGE_SIZE: 10,
    PAGE_SIZE_OPTIONS: [5, 10, 20, 50, 100],
    MAX_ROWS_PER_PAGE: 100,
  },
};

// Navigation Constants
export const NAVIGATION_CONSTANTS = {
  // Route Paths
  ROUTES: {
    HOME: '/',
    LOGIN: '/login',
    DASHBOARD: '/dashboard',
    USERS: '/users',
    EMPLOYEES: '/employees',
    REPORTS: '/reports',
    SETTINGS: '/settings',
    PROFILE: '/profile',
    NOT_FOUND: '/404',
  },
  
  // Menu Items
  MENU_ITEMS: [
    {
      id: 'dashboard',
      label: 'Dashboard',
      path: '/dashboard',
      icon: 'LayoutDashboard',
      permission: PERMISSIONS.DASHBOARD_VIEW,
    },
    {
      id: 'users',
      label: 'User Management',
      path: '/users',
      icon: 'Users',
      permission: PERMISSIONS.USERS_VIEW,
    },
    {
      id: 'employees',
      label: 'Employee Management',
      path: '/employees',
      icon: 'UserCheck',
      permission: PERMISSIONS.EMPLOYEES_VIEW,
    },
    {
      id: 'reports',
      label: 'Reports & Export',
      path: '/reports',
      icon: 'FileText',
      permission: PERMISSIONS.REPORTS_VIEW,
    },
    {
      id: 'settings',
      label: 'Settings',
      path: '/settings',
      icon: 'Settings',
      permission: PERMISSIONS.SETTINGS_VIEW,
    },
  ],
};

// Validation Constants
export const VALIDATION_CONSTANTS = {
  // Field Lengths
  MIN_NAME_LENGTH: 2,
  MAX_NAME_LENGTH: 50,
  MIN_EMAIL_LENGTH: 5,
  MAX_EMAIL_LENGTH: 100,
  MIN_PHONE_LENGTH: 10,
  MAX_PHONE_LENGTH: 15,
  
  // Regex Patterns
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE_PATTERN: /^[\+]?[1-9][\d]{0,15}$/,
  PASSWORD_PATTERN: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
  
  // Error Messages
  REQUIRED_FIELD: 'This field is required',
  INVALID_EMAIL: 'Please enter a valid email address',
  INVALID_PHONE: 'Please enter a valid phone number',
  PASSWORD_TOO_SHORT: `Password must be at least ${AUTH_CONSTANTS.PASSWORD_MIN_LENGTH} characters`,
  PASSWORD_REQUIREMENTS: 'Password must contain uppercase, lowercase, number, and special character',
};

// File Upload Constants
export const FILE_CONSTANTS = {
  // Allowed File Types
  IMAGE_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
  DOCUMENT_TYPES: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  EXCEL_TYPES: ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  
  // File Size Limits (in bytes)
  MAX_IMAGE_SIZE: 5 * 1024 * 1024, // 5MB
  MAX_DOCUMENT_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_EXCEL_SIZE: 25 * 1024 * 1024, // 25MB
  
  // Upload Paths
  UPLOAD_PATHS: {
    PROFILE_IMAGES: '/uploads/profiles',
    DOCUMENTS: '/uploads/documents',
    REPORTS: '/uploads/reports',
    TEMP: '/uploads/temp',
  },
};

// Date and Time Constants
export const DATE_TIME_CONSTANTS = {
  // Date Formats
  DATE_FORMAT: 'YYYY-MM-DD',
  TIME_FORMAT: 'HH:mm:ss',
  DATETIME_FORMAT: 'YYYY-MM-DD HH:mm:ss',
  DISPLAY_DATE_FORMAT: 'MMM DD, YYYY',
  DISPLAY_DATETIME_FORMAT: 'MMM DD, YYYY HH:mm',
  
  // Time Zones
  DEFAULT_TIMEZONE: 'UTC',
  
  // Date Ranges
  DATE_RANGES: {
    TODAY: 'today',
    YESTERDAY: 'yesterday',
    LAST_7_DAYS: 'last_7_days',
    LAST_30_DAYS: 'last_30_days',
    THIS_MONTH: 'this_month',
    LAST_MONTH: 'last_month',
    THIS_YEAR: 'this_year',
    CUSTOM: 'custom',
  },
};

// API Constants
export const API_CONSTANTS = {
  // Request Methods
  METHODS: {
    GET: 'GET',
    POST: 'POST',
    PUT: 'PUT',
    PATCH: 'PATCH',
    DELETE: 'DELETE',
  },
  
  // Content Types
  CONTENT_TYPES: {
    JSON: 'application/json',
    FORM_DATA: 'multipart/form-data',
    URL_ENCODED: 'application/x-www-form-urlencoded',
  },
  
  // Request Timeouts
  TIMEOUT: {
    DEFAULT: 30000, // 30 seconds
    UPLOAD: 120000, // 2 minutes
    DOWNLOAD: 300000, // 5 minutes
  },
};

// Error Constants
export const ERROR_CONSTANTS = {
  // Error Types
  TYPES: {
    VALIDATION: 'validation',
    AUTHENTICATION: 'authentication',
    AUTHORIZATION: 'authorization',
    NETWORK: 'network',
    SERVER: 'server',
    CLIENT: 'client',
  },
  
  // Default Error Messages
  MESSAGES: {
    GENERIC: 'An unexpected error occurred. Please try again.',
    NETWORK: 'Network error. Please check your connection.',
    UNAUTHORIZED: 'You are not authorized to perform this action.',
    FORBIDDEN: 'Access denied. Insufficient permissions.',
    NOT_FOUND: 'The requested resource was not found.',
    SERVER_ERROR: 'Server error. Please try again later.',
    VALIDATION: 'Please check your input and try again.',
  },
};

// Performance Constants
export const PERFORMANCE_CONSTANTS = {
  // Debounce Delays
  SEARCH_DEBOUNCE: 300,
  INPUT_DEBOUNCE: 500,
  RESIZE_DEBOUNCE: 250,
  
  // Cache Durations
  CACHE_DURATION: {
    SHORT: 5 * 60 * 1000, // 5 minutes
    MEDIUM: 30 * 60 * 1000, // 30 minutes
    LONG: 2 * 60 * 60 * 1000, // 2 hours
  },
  
  // Pagination
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
  
  // Virtual Scrolling
  VIRTUAL_ITEM_HEIGHT: 50,
  VIRTUAL_OVERSCAN: 5,
};

// Export all constants as a single object for convenience
export const CONSTANTS = {
  APP_INFO,
  HTTP_STATUS,
  AUTH_CONSTANTS,
  USER_ROLES,
  PERMISSIONS,
  THEME_CONSTANTS,
  UI_CONSTANTS,
  NAVIGATION_CONSTANTS,
  VALIDATION_CONSTANTS,
  FILE_CONSTANTS,
  DATE_TIME_CONSTANTS,
  API_CONSTANTS,
  ERROR_CONSTANTS,
  PERFORMANCE_CONSTANTS,
};

export default CONSTANTS;
