/**
 * Public Authentication API Service
 * Manages HTTP calls to /api/public/auth endpoints
 * Ethiopian IT Park Corporation - VMMS Public Portal
 */

import axios from 'axios';

const getBaseUrl = () => {
  const envUrl =
    typeof import.meta !== 'undefined' &&
    (import.meta.env?.VITE_API_BASE_URL || import.meta.env?.VITE_API_URL);
  return envUrl ? envUrl.replace(/\/api\/?$/, '') : '';
};

const API = axios.create({
  baseURL: `${getBaseUrl()}/api/public/auth`,
  headers: {
    'Content-Type': 'application/json'
  }
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('public_auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const publicAuthService = {
  getGoogleConfig: async () => {
    const response = await API.get('/google-config');
    return response.data;
  },

  googleAuth: async (payload) => {
    const response = await API.post('/google', payload);
    if (response.data.success && response.data.data?.token) {
      localStorage.setItem('public_auth_token', response.data.data.token);
      localStorage.setItem('public_user_data', JSON.stringify(response.data.data.user));
    }
    return response.data;
  },

  register: async (userData) => {
    const response = await API.post('/register', userData);
    return response.data;
  },

  verifyOtp: async (email, otp) => {
    const response = await API.post('/verify-otp', { email, otp });
    if (response.data.success && response.data.data?.token) {
      localStorage.setItem('public_auth_token', response.data.data.token);
      localStorage.setItem('public_user_data', JSON.stringify(response.data.data.user));
    }
    return response.data;
  },

  resendOtp: async (email) => {
    const response = await API.post('/resend-otp', { email });
    return response.data;
  },

  login: async (email, password) => {
    const response = await API.post('/login', { email, password });
    if (response.data.success && response.data.data?.token) {
      localStorage.setItem('public_auth_token', response.data.data.token);
      localStorage.setItem('public_user_data', JSON.stringify(response.data.data.user));
    }
    return response.data;
  },

  getProfile: async () => {
    const response = await API.get('/me');
    return response.data;
  },

  updateProfile: async (profileData) => {
    const response = await API.put('/me', profileData);
    if (response.data.success && response.data.data) {
      localStorage.setItem('public_user_data', JSON.stringify(response.data.data));
    }
    return response.data;
  },

  getDashboardSummary: async () => {
    const response = await API.get('/dashboard');
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('public_auth_token');
    localStorage.removeItem('public_user_data');
  },

  getCurrentUser: () => {
    try {
      const data = localStorage.getItem('public_user_data');
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  getToken: () => {
    return localStorage.getItem('public_auth_token');
  },

  isAuthenticated: () => {
    return !!localStorage.getItem('public_auth_token');
  }
};
