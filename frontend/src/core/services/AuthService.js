/**
 * Enterprise Authentication Service
 * Centralized authentication management for VMMS
 */

import { ConfigManager } from '../config/SystemConfig';
import httpClient from '../../infrastructure/api/HttpClient';

class AuthService {
  constructor() {
    this.config = ConfigManager.get('auth', {});
    this.tokenKey = 'vmms_auth_token';
    this.refreshTokenKey = 'vmms_refresh_token';
    this.userKey = 'vmms_user';
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated() {
    const token = this.getToken();
    const user = this.getUser();
    return !!(token && user);
  }

  /**
   * Get stored authentication token
   */
  getToken() {
    return localStorage.getItem(this.tokenKey);
  }

  /**
   * Get stored refresh token
   */
  getRefreshToken() {
    return localStorage.getItem(this.refreshTokenKey);
  }

  /**
   * Get stored user data
   */
  getUser() {
    try {
      const userData = localStorage.getItem(this.userKey);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error parsing user data:', error);
      return null;
    }
  }

  /**
   * Store authentication data
   */
  setAuthData(token, refreshToken, user) {
    localStorage.setItem(this.tokenKey, token);
    if (refreshToken) {
      localStorage.setItem(this.refreshTokenKey, refreshToken);
    }
    localStorage.setItem(this.userKey, JSON.stringify(user));
  }

  /**
   * Clear authentication data
   */
  clearAuthData() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshTokenKey);
    localStorage.removeItem(this.userKey);
  }

  /**
   * Login user
   */
  async login(credentials) {
    try {
      const response = await httpClient.post('/auth/login', credentials);
      
      if (response.data.success) {
        const { token, refreshToken, user } = response.data;
        this.setAuthData(token, refreshToken, user);
        return { success: true, user };
      } else {
        throw new Error(response.data.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Logout user
   */
  async logout() {
    try {
      const token = this.getToken();
      if (token) {
        await httpClient.post('/auth/logout', {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch (error) {
      console.warn('Logout API call failed:', error);
    } finally {
      this.clearAuthData();
    }
  }

  /**
   * Refresh authentication token
   */
  async refreshToken() {
    try {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await httpClient.post('/auth/refresh', {
        refreshToken
      });

      if (response.data.success) {
        const { token, refreshToken: newRefreshToken, user } = response.data;
        this.setAuthData(token, newRefreshToken, user);
        return token;
      } else {
        throw new Error('Token refresh failed');
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      this.clearAuthData();
      throw error;
    }
  }

  /**
   * Get user profile
   */
  async getUserProfile(userId) {
    try {
      const response = await httpClient.get(`/users/${userId}/profile`);
      return response.data;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      throw error;
    }
  }

  /**
   * Check if user has permission
   */
  hasPermission(permission) {
    const user = this.getUser();
    if (!user || !user.permissions) return false;
    
    return user.permissions.includes(permission);
  }

  /**
   * Check if user has role
   */
  hasRole(role) {
    const user = this.getUser();
    if (!user) return false;
    
    return user.role_name === role || user.role_id === role;
  }
}

export default new AuthService();
