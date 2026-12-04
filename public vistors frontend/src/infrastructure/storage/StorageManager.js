/**
 * Enterprise-Grade Storage Manager
 * 
 * Provides centralized storage management with:
 * - Multiple storage backends (localStorage, sessionStorage, memory)
 * - Data encryption and compression
 * - Automatic expiration handling
 * - Type-safe serialization/deserialization
 * - Storage quota management
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

import { ConfigManager } from '../../core/config/SystemConfig.js';

/**
 * Storage Backend Types
 */
export const STORAGE_TYPES = {
  LOCAL: 'localStorage',
  SESSION: 'sessionStorage',
  MEMORY: 'memory',
};

/**
 * Storage Manager Class
 */
class StorageManager {
  constructor() {
    this.memoryStorage = new Map();
    this.storagePrefix = 'vmms_';
    this.defaultExpiration = 24 * 60 * 60 * 1000; // 24 hours
  }

  /**
   * Set item in storage
   * @param {string} key - Storage key
   * @param {*} value - Value to store
   * @param {Object} options - Storage options
   * @returns {boolean} Success status
   */
  setItem(key, value, options = {}) {
    const {
      storageType = STORAGE_TYPES.LOCAL,
      expiration = null,
      encrypt = false,
      compress = false,
    } = options;

    try {
      const storageData = {
        value,
        timestamp: Date.now(),
        expiration: expiration ? Date.now() + expiration : null,
        encrypted: encrypt,
        compressed: compress,
      };

      const serializedData = this.serialize(storageData);
      const finalData = encrypt ? this.encrypt(serializedData) : serializedData;
      const compressedData = compress ? this.compress(finalData) : finalData;

      const fullKey = this.getFullKey(key);
      
      switch (storageType) {
        case STORAGE_TYPES.LOCAL:
          localStorage.setItem(fullKey, compressedData);
          break;
        case STORAGE_TYPES.SESSION:
          sessionStorage.setItem(fullKey, compressedData);
          break;
        case STORAGE_TYPES.MEMORY:
          this.memoryStorage.set(fullKey, compressedData);
          break;
        default:
          throw new Error(`Unknown storage type: ${storageType}`);
      }

      return true;
    } catch (error) {
      console.error('Storage setItem error:', error);
      return false;
    }
  }

  /**
   * Get item from storage
   * @param {string} key - Storage key
   * @param {Object} options - Storage options
   * @returns {*} Stored value or null
   */
  getItem(key, options = {}) {
    const {
      storageType = STORAGE_TYPES.LOCAL,
      defaultValue = null,
    } = options;

    try {
      const fullKey = this.getFullKey(key);
      let rawData;

      switch (storageType) {
        case STORAGE_TYPES.LOCAL:
          rawData = localStorage.getItem(fullKey);
          break;
        case STORAGE_TYPES.SESSION:
          rawData = sessionStorage.getItem(fullKey);
          break;
        case STORAGE_TYPES.MEMORY:
          rawData = this.memoryStorage.get(fullKey);
          break;
        default:
          throw new Error(`Unknown storage type: ${storageType}`);
      }

      if (rawData === null || rawData === undefined) {
        return defaultValue;
      }

      // Decompress if needed
      const decompressedData = this.isCompressed(rawData) ? this.decompress(rawData) : rawData;
      
      // Decrypt if needed
      const decryptedData = this.isEncrypted(decompressedData) ? this.decrypt(decompressedData) : decompressedData;
      
      // Deserialize
      const storageData = this.deserialize(decryptedData);

      // Check expiration
      if (storageData.expiration && Date.now() > storageData.expiration) {
        this.removeItem(key, { storageType });
        return defaultValue;
      }

      return storageData.value;
    } catch (error) {
      console.error('Storage getItem error:', error);
      return defaultValue;
    }
  }

  /**
   * Remove item from storage
   * @param {string} key - Storage key
   * @param {Object} options - Storage options
   * @returns {boolean} Success status
   */
  removeItem(key, options = {}) {
    const { storageType = STORAGE_TYPES.LOCAL } = options;

    try {
      const fullKey = this.getFullKey(key);

      switch (storageType) {
        case STORAGE_TYPES.LOCAL:
          localStorage.removeItem(fullKey);
          break;
        case STORAGE_TYPES.SESSION:
          sessionStorage.removeItem(fullKey);
          break;
        case STORAGE_TYPES.MEMORY:
          this.memoryStorage.delete(fullKey);
          break;
        default:
          throw new Error(`Unknown storage type: ${storageType}`);
      }

      return true;
    } catch (error) {
      console.error('Storage removeItem error:', error);
      return false;
    }
  }

  /**
   * Check if item exists in storage
   * @param {string} key - Storage key
   * @param {Object} options - Storage options
   * @returns {boolean} Item exists
   */
  hasItem(key, options = {}) {
    const { storageType = STORAGE_TYPES.LOCAL } = options;
    const fullKey = this.getFullKey(key);

    switch (storageType) {
      case STORAGE_TYPES.LOCAL:
        return localStorage.getItem(fullKey) !== null;
      case STORAGE_TYPES.SESSION:
        return sessionStorage.getItem(fullKey) !== null;
      case STORAGE_TYPES.MEMORY:
        return this.memoryStorage.has(fullKey);
      default:
        return false;
    }
  }

  /**
   * Clear all items from storage
   * @param {Object} options - Storage options
   * @returns {boolean} Success status
   */
  clear(options = {}) {
    const { storageType = STORAGE_TYPES.LOCAL } = options;

    try {
      switch (storageType) {
        case STORAGE_TYPES.LOCAL:
          this.clearStorageByPrefix(localStorage);
          break;
        case STORAGE_TYPES.SESSION:
          this.clearStorageByPrefix(sessionStorage);
          break;
        case STORAGE_TYPES.MEMORY:
          this.memoryStorage.clear();
          break;
        default:
          throw new Error(`Unknown storage type: ${storageType}`);
      }

      return true;
    } catch (error) {
      console.error('Storage clear error:', error);
      return false;
    }
  }

  /**
   * Get all keys from storage
   * @param {Object} options - Storage options
   * @returns {string[]} Storage keys
   */
  getKeys(options = {}) {
    const { storageType = STORAGE_TYPES.LOCAL } = options;
    const keys = [];

    try {
      switch (storageType) {
        case STORAGE_TYPES.LOCAL:
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(this.storagePrefix)) {
              keys.push(key.substring(this.storagePrefix.length));
            }
          }
          break;
        case STORAGE_TYPES.SESSION:
          for (let i = 0; i < sessionStorage.length; i++) {
            const key = sessionStorage.key(i);
            if (key && key.startsWith(this.storagePrefix)) {
              keys.push(key.substring(this.storagePrefix.length));
            }
          }
          break;
        case STORAGE_TYPES.MEMORY:
          this.memoryStorage.forEach((value, key) => {
            if (key.startsWith(this.storagePrefix)) {
              keys.push(key.substring(this.storagePrefix.length));
            }
          });
          break;
      }
    } catch (error) {
      console.error('Storage getKeys error:', error);
    }

    return keys;
  }

  /**
   * Get storage size information
   * @param {Object} options - Storage options
   * @returns {Object} Storage size info
   */
  getStorageInfo(options = {}) {
    const { storageType = STORAGE_TYPES.LOCAL } = options;

    try {
      let used = 0;
      let total = 0;
      let available = 0;

      switch (storageType) {
        case STORAGE_TYPES.LOCAL:
        case STORAGE_TYPES.SESSION:
          const storage = storageType === STORAGE_TYPES.LOCAL ? localStorage : sessionStorage;
          
          // Calculate used space
          for (let i = 0; i < storage.length; i++) {
            const key = storage.key(i);
            const value = storage.getItem(key);
            used += (key.length + value.length) * 2; // UTF-16 encoding
          }

          // Estimate total space (varies by browser)
          total = 5 * 1024 * 1024; // 5MB typical limit
          available = total - used;
          break;

        case STORAGE_TYPES.MEMORY:
          this.memoryStorage.forEach((value, key) => {
            used += (key.length + value.length) * 2;
          });
          total = Number.MAX_SAFE_INTEGER; // No practical limit
          available = total - used;
          break;
      }

      return {
        used,
        total,
        available,
        usedPercent: total > 0 ? (used / total) * 100 : 0,
      };
    } catch (error) {
      console.error('Storage getStorageInfo error:', error);
      return { used: 0, total: 0, available: 0, usedPercent: 0 };
    }
  }

  /**
   * Clean expired items
   * @param {Object} options - Storage options
   * @returns {number} Number of cleaned items
   */
  cleanExpired(options = {}) {
    const { storageType = STORAGE_TYPES.LOCAL } = options;
    const keys = this.getKeys({ storageType });
    let cleanedCount = 0;

    keys.forEach(key => {
      try {
        const item = this.getItem(key, { storageType, defaultValue: undefined });
        if (item === undefined) {
          cleanedCount++;
        }
      } catch (error) {
        // Item was likely expired and removed
        cleanedCount++;
      }
    });

    return cleanedCount;
  }

  // Private Methods

  /**
   * Get full storage key with prefix
   * @param {string} key - Base key
   * @returns {string} Full key
   */
  getFullKey(key) {
    return `${this.storagePrefix}${key}`;
  }

  /**
   * Clear storage items by prefix
   * @param {Storage} storage - Storage object
   */
  clearStorageByPrefix(storage) {
    const keysToRemove = [];
    
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && key.startsWith(this.storagePrefix)) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach(key => storage.removeItem(key));
  }

  /**
   * Serialize data to string
   * @param {*} data - Data to serialize
   * @returns {string} Serialized data
   */
  serialize(data) {
    return JSON.stringify(data);
  }

  /**
   * Deserialize string to data
   * @param {string} data - Serialized data
   * @returns {*} Deserialized data
   */
  deserialize(data) {
    return JSON.parse(data);
  }

  /**
   * Encrypt data (placeholder implementation)
   * @param {string} data - Data to encrypt
   * @returns {string} Encrypted data
   */
  encrypt(data) {
    // Simple base64 encoding for now
    // In production, use proper encryption
    return btoa(data);
  }

  /**
   * Decrypt data (placeholder implementation)
   * @param {string} data - Data to decrypt
   * @returns {string} Decrypted data
   */
  decrypt(data) {
    // Simple base64 decoding for now
    // In production, use proper decryption
    return atob(data);
  }

  /**
   * Compress data (placeholder implementation)
   * @param {string} data - Data to compress
   * @returns {string} Compressed data
   */
  compress(data) {
    // Placeholder - in production, use proper compression
    return data;
  }

  /**
   * Decompress data (placeholder implementation)
   * @param {string} data - Data to decompress
   * @returns {string} Decompressed data
   */
  decompress(data) {
    // Placeholder - in production, use proper decompression
    return data;
  }

  /**
   * Check if data is encrypted
   * @param {string} data - Data to check
   * @returns {boolean} Is encrypted
   */
  isEncrypted(data) {
    // Simple check - in production, use proper detection
    try {
      atob(data);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Check if data is compressed
   * @param {string} data - Data to check
   * @returns {boolean} Is compressed
   */
  isCompressed(data) {
    // Placeholder - in production, use proper detection
    return false;
  }
}

// Create and export singleton instance
const storageManager = new StorageManager();

export default storageManager;
export { StorageManager };
