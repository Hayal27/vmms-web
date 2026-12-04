/**
 * Public Visitor Request API Service
 * Manages HTTP calls to /api/public/requests endpoints (both Tenant & ITPC Admin/LMS)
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
  baseURL: `${getBaseUrl()}/api/public/requests`
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('public_auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const publicRequestService = {
  getTenantsAndHosts: async () => {
    const response = await API.get('/tenants-hosts');
    return response.data;
  },

  getLmsOfficers: async (params = {}) => {
    const response = await API.get('/lms/officers', { params });
    return response.data;
  },

  trackByCode: async (code, params = {}) => {
    const response = await API.get(`/track/${encodeURIComponent(code)}`, { params });
    return response.data;
  },

  createVisitorRequest: async (formData, idempotencyKey) => {
    const headers = {
      'Content-Type': 'multipart/form-data'
    };
    if (idempotencyKey) {
      headers['X-Idempotency-Key'] = idempotencyKey;
    }

    const response = await API.post('/', formData, { headers });
    return {
      data: response.data,
      isCached: response.headers['x-cache'] === 'HIT'
    };
  },

  getMyRequests: async (params = {}) => {
    const response = await API.get('/', { params });
    return response.data;
  },

  getRequestById: async (id) => {
    const response = await API.get(`/${id}`);
    return response.data;
  },

  downloadDocument: async (id) => {
    const response = await API.get(`/${id}/document`, {
      responseType: 'blob'
    });
    return response.data;
  },

  cancelRequest: async (id, reason = '') => {
    const response = await API.put(`/${id}/cancel`, { reason });
    return response.data;
  },

  rescheduleRequest: async (id, scheduleData) => {
    const response = await API.put(`/${id}/reschedule`, scheduleData);
    return response.data;
  },

  updateRequest: async (id, updateData) => {
    const response = await API.put(`/${id}`, updateData);
    return response.data;
  },

  uploadLmsAttachments: async (id, files) => {
    const form = new FormData();
    Array.from(files).slice(0, 5).forEach((f) => {
      form.append('attachments', f);
    });
    const response = await API.post(`/${id}/lms-attachments`, form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  createLmsAppointment: async (id, apptData) => {
    const response = await API.post(`/${id}/lms-appointment`, apptData);
    return response.data;
  },

  syncWithLms: async (id) => {
    const response = await API.post(`/${id}/lms-sync`);
    return response.data;
  }
};

export default publicRequestService;
