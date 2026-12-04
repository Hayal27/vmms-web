/**
 * Letter Management System (LMS) Service Desk Open API Client
 * Integrates VMMS with https://lms.ethiopianitpark.com/api/public/service-desk
 * Supports both Open Visitor Access and Third-Party VMS (X-Access-Email / X-Access-Key) modes
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

class LmsServiceDeskService {
  constructor() {
    this.baseUrl = (
      process.env.LMS_SERVICE_DESK_BASE_URL ||
      'https://lms.ethiopianitpark.com/api/public/service-desk'
    ).replace(/\/+$/, '');
    this.accessEmail = process.env.LMS_ACCESS_EMAIL || '';
    this.accessKey = process.env.LMS_ACCESS_KEY || '';
    this.timeout = parseInt(process.env.LMS_API_TIMEOUT || '15000', 10);
  }

  /**
   * Build authentication headers when VMS access credentials are configured
   */
  getAuthHeaders(extra = {}) {
    const headers = {
      Accept: 'application/json',
      ...extra
    };
    if (this.accessEmail) {
      headers['X-Access-Email'] = this.accessEmail;
    }
    if (this.accessKey) {
      headers['X-Access-Key'] = this.accessKey;
    }
    return headers;
  }

  hasVmsCredentials() {
    return Boolean(this.accessEmail && this.accessKey);
  }

  /**
   * Normalize Axios or Fetch responses into a consistent envelope
   */
  normalizeError(err, fallbackMessage = 'LMS Service Desk request failed') {
    if (err.response) {
      const data = err.response.data;
      return {
        success: false,
        statusCode: err.response.status,
        message:
          (typeof data === 'object' && (data.message || data.error)) ||
          fallbackMessage,
        details: data
      };
    }
    return {
      success: false,
      statusCode: 503,
      message: err.message || fallbackMessage,
      networkError: true
    };
  }

  /**
   * GET /officers - Paginated list of desks, officers & CEO office with live queue depth
   */
  async getOfficers(params = {}) {
    try {
      const res = await axios.get(`${this.baseUrl}/officers`, {
        params,
        headers: this.getAuthHeaders(),
        timeout: this.timeout
      });
      return {
        success: true,
        data: res.data
      };
    } catch (err) {
      return this.normalizeError(err, 'Failed to fetch LMS Service Desk officers');
    }
  }

  /**
   * POST /issues - Apply for an issue / create visitor ticket (JSON or multipart attachments)
   */
  async createIssue(issuePayload = {}, files = []) {
    try {
      const cleanFiles = Array.isArray(files) ? files.filter(Boolean).slice(0, 5) : [];

      if (cleanFiles.length === 0) {
        const res = await axios.post(`${this.baseUrl}/issues`, issuePayload, {
          headers: this.getAuthHeaders({ 'Content-Type': 'application/json' }),
          timeout: this.timeout
        });
        return {
          success: true,
          data: res.data
        };
      }

      // Multipart upload using Node native FormData + Blob
      const form = new FormData();
      Object.entries(issuePayload).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          form.append(key, typeof value === 'boolean' ? String(value) : String(value));
        }
      });

      for (const file of cleanFiles) {
        const buffer = file.buffer || (file.path ? fs.readFileSync(file.path) : null);
        if (!buffer) continue;
        const mime = file.mimetype || 'application/octet-stream';
        const filename = file.originalname || path.basename(file.path || 'attachment');
        const blob = new Blob([buffer], { type: mime });
        form.append('attachments', blob, filename);
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeout);
      try {
        const response = await fetch(`${this.baseUrl}/issues`, {
          method: 'POST',
          headers: this.getAuthHeaders(),
          body: form,
          signal: controller.signal
        });
        const text = await response.text();
        let json;
        try {
          json = JSON.parse(text);
        } catch {
          json = { raw: text };
        }

        if (!response.ok) {
          return {
            success: false,
            statusCode: response.status,
            message: json?.message || json?.error || `LMS returned HTTP ${response.status}`,
            details: json
          };
        }
        return { success: true, data: json };
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      return this.normalizeError(err, 'Failed to create LMS Service Desk issue');
    }
  }

  /**
   * GET /issues - Paginated filter/search by phone, email, external_reference, status
   */
  async listIssues(params = {}) {
    try {
      const res = await axios.get(`${this.baseUrl}/issues`, {
        params,
        headers: this.getAuthHeaders(),
        timeout: this.timeout
      });
      return {
        success: true,
        data: res.data
      };
    } catch (err) {
      return this.normalizeError(err, 'Failed to query LMS Service Desk issues');
    }
  }

  /**
   * GET /issues/:code - Track live status, queue rank, timeline & linked appointment
   */
  async getIssueByCode(code, query = {}) {
    try {
      const res = await axios.get(`${this.baseUrl}/issues/${encodeURIComponent(code)}`, {
        params: query,
        headers: this.getAuthHeaders(),
        timeout: this.timeout
      });
      return {
        success: true,
        data: res.data
      };
    } catch (err) {
      return this.normalizeError(err, `Failed to fetch LMS issue ${code}`);
    }
  }

  /**
   * POST /issues/:code/attachments - Upload up to 5 supporting attachments to an existing issue
   */
  async uploadIssueAttachments(code, files = []) {
    try {
      const cleanFiles = Array.isArray(files) ? files.filter(Boolean).slice(0, 5) : [];
      if (cleanFiles.length === 0) {
        return { success: false, statusCode: 400, message: 'At least one attachment file is required' };
      }

      const form = new FormData();
      for (const file of cleanFiles) {
        const buffer = file.buffer || (file.path ? fs.readFileSync(file.path) : null);
        if (!buffer) continue;
        const mime = file.mimetype || 'application/octet-stream';
        const filename = file.originalname || path.basename(file.path || 'attachment');
        const blob = new Blob([buffer], { type: mime });
        form.append('attachments', blob, filename);
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeout);
      try {
        const response = await fetch(
          `${this.baseUrl}/issues/${encodeURIComponent(code)}/attachments`,
          {
            method: 'POST',
            headers: this.getAuthHeaders(),
            body: form,
            signal: controller.signal
          }
        );
        const text = await response.text();
        let json;
        try {
          json = JSON.parse(text);
        } catch {
          json = { raw: text };
        }
        if (!response.ok) {
          return {
            success: false,
            statusCode: response.status,
            message: json?.message || json?.error || `LMS attachment upload failed (${response.status})`,
            details: json
          };
        }
        return { success: true, data: json };
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      return this.normalizeError(err, `Failed to upload attachments to issue ${code}`);
    }
  }

  /**
   * POST /appointments - Schedule an appointment (dispatches Email + SMS/Telegram DM)
   */
  async createAppointment(payload = {}) {
    try {
      const res = await axios.post(`${this.baseUrl}/appointments`, payload, {
        headers: this.getAuthHeaders({ 'Content-Type': 'application/json' }),
        timeout: this.timeout
      });
      return {
        success: true,
        data: res.data
      };
    } catch (err) {
      return this.normalizeError(err, 'Failed to schedule LMS appointment');
    }
  }

  /**
   * GET /appointments - Paginated appointment search & filtering
   */
  async listAppointments(params = {}) {
    try {
      const res = await axios.get(`${this.baseUrl}/appointments`, {
        params,
        headers: this.getAuthHeaders(),
        timeout: this.timeout
      });
      return {
        success: true,
        data: res.data
      };
    } catch (err) {
      return this.normalizeError(err, 'Failed to list LMS appointments');
    }
  }

  /**
   * GET /appointments/:code - Retrieve single appointment status & schedule
   */
  async getAppointmentByCode(code, query = {}) {
    try {
      const res = await axios.get(`${this.baseUrl}/appointments/${encodeURIComponent(code)}`, {
        params: query,
        headers: this.getAuthHeaders(),
        timeout: this.timeout
      });
      return {
        success: true,
        data: res.data
      };
    } catch (err) {
      return this.normalizeError(err, `Failed to fetch LMS appointment ${code}`);
    }
  }

  /**
   * PUT /appointments/:code/reschedule - Reschedule date/time
   */
  async rescheduleAppointment(code, payload = {}) {
    try {
      const res = await axios.put(
        `${this.baseUrl}/appointments/${encodeURIComponent(code)}/reschedule`,
        payload,
        {
          headers: this.getAuthHeaders({ 'Content-Type': 'application/json' }),
          timeout: this.timeout
        }
      );
      return {
        success: true,
        data: res.data
      };
    } catch (err) {
      return this.normalizeError(err, `Failed to reschedule appointment ${code}`);
    }
  }

  /**
   * PUT /appointments/:code/cancel - Cancel appointment with reason
   */
  async cancelAppointment(code, payload = {}) {
    try {
      const res = await axios.put(
        `${this.baseUrl}/appointments/${encodeURIComponent(code)}/cancel`,
        payload,
        {
          headers: this.getAuthHeaders({ 'Content-Type': 'application/json' }),
          timeout: this.timeout
        }
      );
      return {
        success: true,
        data: res.data
      };
    } catch (err) {
      return this.normalizeError(err, `Failed to cancel appointment ${code}`);
    }
  }

  /**
   * Extract normalized tracking metadata from an LMS response object
   */
  static extractIssueSummary(lmsData) {
    const record = lmsData?.data || lmsData?.issue || lmsData || {};
    return {
      code: record.code || record.issue_code || record.tracking_code || null,
      status: record.status || null,
      queuePosition:
        record.queue_position ?? record.queue_rank ?? record.position ?? null,
      officerName:
        record.officer_name || record.officer?.name || record.desk_name || null,
      appointmentCode:
        record.appointment?.code ||
        record.appointment_code ||
        record.linked_appointment?.code ||
        null,
      raw: record
    };
  }

  static extractAppointmentSummary(lmsData) {
    const record = lmsData?.data || lmsData?.appointment || lmsData || {};
    return {
      code: record.code || record.appointment_code || record.tracking_code || null,
      status: record.status || null,
      appointmentDate: record.appointment_date || record.date || null,
      appointmentTime: record.appointment_time || record.time || null,
      raw: record
    };
  }
}

module.exports = new LmsServiceDeskService();
module.exports.LmsServiceDeskService = LmsServiceDeskService;
