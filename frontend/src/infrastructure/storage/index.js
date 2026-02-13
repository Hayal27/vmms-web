/**
 * Infrastructure Storage Module
 * 
 * Centralized storage management providing:
 * - Multiple storage backends (localStorage, sessionStorage, memory)
 * - Data encryption and compression
 * - Automatic expiration handling
 * - Type-safe operations
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

export { default as StorageManager, STORAGE_TYPES } from './StorageManager.js';
export { StorageManager as StorageManagerClass } from './StorageManager.js';

import StorageManager, { STORAGE_TYPES } from './StorageManager.js';

/**
 * Pre-configured storage instances for different use cases
 */

// Authentication storage (localStorage with encryption)
export const AuthStorage = {
  setToken: (token, expiration = null) => 
    StorageManager.setItem('auth_token', token, { 
      storageType: STORAGE_TYPES.LOCAL, 
      encrypt: true, 
      expiration 
    }),
  
  getToken: () => 
    StorageManager.getItem('auth_token', { 
      storageType: STORAGE_TYPES.LOCAL 
    }),
  
  setRefreshToken: (token, expiration = null) => 
    StorageManager.setItem('refresh_token', token, { 
      storageType: STORAGE_TYPES.LOCAL, 
      encrypt: true, 
      expiration 
    }),
  
  getRefreshToken: () => 
    StorageManager.getItem('refresh_token', { 
      storageType: STORAGE_TYPES.LOCAL 
    }),
  
  clearTokens: () => {
    StorageManager.removeItem('auth_token', { storageType: STORAGE_TYPES.LOCAL });
    StorageManager.removeItem('refresh_token', { storageType: STORAGE_TYPES.LOCAL });
  },
};

// User preferences storage (localStorage)
export const PreferencesStorage = {
  setTheme: (theme) => 
    StorageManager.setItem('theme_preference', theme, { 
      storageType: STORAGE_TYPES.LOCAL 
    }),
  
  getTheme: () => 
    StorageManager.getItem('theme_preference', { 
      storageType: STORAGE_TYPES.LOCAL,
      defaultValue: 'light'
    }),
  
  setLanguage: (language) => 
    StorageManager.setItem('language_preference', language, { 
      storageType: STORAGE_TYPES.LOCAL 
    }),
  
  getLanguage: () => 
    StorageManager.getItem('language_preference', { 
      storageType: STORAGE_TYPES.LOCAL,
      defaultValue: 'en'
    }),
  
  setSidebarCollapsed: (collapsed) => 
    StorageManager.setItem('sidebar_collapsed', collapsed, { 
      storageType: STORAGE_TYPES.LOCAL 
    }),
  
  getSidebarCollapsed: () => 
    StorageManager.getItem('sidebar_collapsed', { 
      storageType: STORAGE_TYPES.LOCAL,
      defaultValue: false
    }),
  
  setTablePageSize: (pageSize) => 
    StorageManager.setItem('table_page_size', pageSize, { 
      storageType: STORAGE_TYPES.LOCAL 
    }),
  
  getTablePageSize: () => 
    StorageManager.getItem('table_page_size', { 
      storageType: STORAGE_TYPES.LOCAL,
      defaultValue: 10
    }),
};

// Session storage for temporary data
export const SessionStorage = {
  setFormData: (formId, data) => 
    StorageManager.setItem(`form_${formId}`, data, { 
      storageType: STORAGE_TYPES.SESSION 
    }),
  
  getFormData: (formId) => 
    StorageManager.getItem(`form_${formId}`, { 
      storageType: STORAGE_TYPES.SESSION 
    }),
  
  clearFormData: (formId) => 
    StorageManager.removeItem(`form_${formId}`, { 
      storageType: STORAGE_TYPES.SESSION 
    }),
  
  setSearchFilters: (filters) => 
    StorageManager.setItem('search_filters', filters, { 
      storageType: STORAGE_TYPES.SESSION 
    }),
  
  getSearchFilters: () => 
    StorageManager.getItem('search_filters', { 
      storageType: STORAGE_TYPES.SESSION 
    }),
  
  setCurrentPage: (page) => 
    StorageManager.setItem('current_page', page, { 
      storageType: STORAGE_TYPES.SESSION 
    }),
  
  getCurrentPage: () => 
    StorageManager.getItem('current_page', { 
      storageType: STORAGE_TYPES.SESSION,
      defaultValue: 1
    }),
};

// Cache storage for API responses (memory with expiration)
export const CacheStorage = {
  setApiResponse: (key, data, expiration = 5 * 60 * 1000) => // 5 minutes default
    StorageManager.setItem(`api_${key}`, data, { 
      storageType: STORAGE_TYPES.MEMORY, 
      expiration 
    }),
  
  getApiResponse: (key) => 
    StorageManager.getItem(`api_${key}`, { 
      storageType: STORAGE_TYPES.MEMORY 
    }),
  
  clearApiCache: () => {
    const keys = StorageManager.getKeys({ storageType: STORAGE_TYPES.MEMORY });
    keys.filter(key => key.startsWith('api_')).forEach(key => {
      StorageManager.removeItem(key, { storageType: STORAGE_TYPES.MEMORY });
    });
  },
  
  setUserData: (userId, data, expiration = 10 * 60 * 1000) => // 10 minutes default
    StorageManager.setItem(`user_${userId}`, data, { 
      storageType: STORAGE_TYPES.MEMORY, 
      expiration 
    }),
  
  getUserData: (userId) => 
    StorageManager.getItem(`user_${userId}`, { 
      storageType: STORAGE_TYPES.MEMORY 
    }),
};

/**
 * Storage utilities
 */
export const StorageUtils = {
  /**
   * Get storage usage information
   * @returns {Object} Storage usage info
   */
  getUsageInfo: () => ({
    localStorage: StorageManager.getStorageInfo({ storageType: STORAGE_TYPES.LOCAL }),
    sessionStorage: StorageManager.getStorageInfo({ storageType: STORAGE_TYPES.SESSION }),
    memoryStorage: StorageManager.getStorageInfo({ storageType: STORAGE_TYPES.MEMORY }),
  }),

  /**
   * Clean expired items from all storage types
   * @returns {Object} Cleanup results
   */
  cleanExpired: () => ({
    localStorage: StorageManager.cleanExpired({ storageType: STORAGE_TYPES.LOCAL }),
    sessionStorage: StorageManager.cleanExpired({ storageType: STORAGE_TYPES.SESSION }),
    memoryStorage: StorageManager.cleanExpired({ storageType: STORAGE_TYPES.MEMORY }),
  }),

  /**
   * Clear all application data
   * @returns {boolean} Success status
   */
  clearAll: () => {
    try {
      StorageManager.clear({ storageType: STORAGE_TYPES.LOCAL });
      StorageManager.clear({ storageType: STORAGE_TYPES.SESSION });
      StorageManager.clear({ storageType: STORAGE_TYPES.MEMORY });
      return true;
    } catch (error) {
      console.error('Clear all storage error:', error);
      return false;
    }
  },

  /**
   * Export storage data
   * @returns {Object} Exported data
   */
  exportData: () => {
    const data = {};
    
    // Export localStorage data
    const localKeys = StorageManager.getKeys({ storageType: STORAGE_TYPES.LOCAL });
    data.localStorage = {};
    localKeys.forEach(key => {
      data.localStorage[key] = StorageManager.getItem(key, { storageType: STORAGE_TYPES.LOCAL });
    });

    // Export sessionStorage data
    const sessionKeys = StorageManager.getKeys({ storageType: STORAGE_TYPES.SESSION });
    data.sessionStorage = {};
    sessionKeys.forEach(key => {
      data.sessionStorage[key] = StorageManager.getItem(key, { storageType: STORAGE_TYPES.SESSION });
    });

    return data;
  },

  /**
   * Import storage data
   * @param {Object} data - Data to import
   * @returns {boolean} Success status
   */
  importData: (data) => {
    try {
      // Import localStorage data
      if (data.localStorage) {
        Object.entries(data.localStorage).forEach(([key, value]) => {
          StorageManager.setItem(key, value, { storageType: STORAGE_TYPES.LOCAL });
        });
      }

      // Import sessionStorage data
      if (data.sessionStorage) {
        Object.entries(data.sessionStorage).forEach(([key, value]) => {
          StorageManager.setItem(key, value, { storageType: STORAGE_TYPES.SESSION });
        });
      }

      return true;
    } catch (error) {
      console.error('Import storage data error:', error);
      return false;
    }
  },
};

// Export default storage manager
export default StorageManager;
