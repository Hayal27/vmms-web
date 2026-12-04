import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  Landmark,
  Users,
  Clock,
  CheckCircle2,
  Search,
  RefreshCw,
  Download,
  FileText,
  ShieldCheck,
  Calendar,
  Eye,
  X,
  Check,
  Ban,
  AlertCircle,
  ExternalLink,
  CalendarClock,
  Upload
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useTheme } from '../../../shared/services/ThemeService';
import httpClient from '../../../infrastructure/api/HttpClient';

const STATUS_BADGES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  pre_registered: 'bg-blue-50 text-blue-800 border-blue-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  checked_in: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  checked_out: 'bg-slate-100 text-slate-700 border-slate-300',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  cancelled: 'bg-gray-100 text-gray-600 border-gray-300'
};

export default function ITPCVisitorApplications() {
  const { getThemeClasses } = useTheme();
  const [activeTab, setActiveTab] = useState('applications'); // 'applications' | 'lms_issues' | 'lms_desk'

  const api = useMemo(() => {
    const instance = axios.create({ baseURL: httpClient.baseURL });
    instance.interceptors.request.use((config) => {
      const token = httpClient.getAuthToken();
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });
    return instance;
  }, []);

  // Tab 1: VMMS ITPC Applications
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applications, setApplications] = useState([]);
  const [kpis, setKpis] = useState({ total: 0, pending: 0, approved: 0, checked_in: 0, lms_synced: 0, ceo_office: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ search: '', status: 'all', lms_status: 'all', date_from: '', date_to: '' });

  // Detail Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [busyAction, setBusyAction] = useState(false);
  const [gateChoice, setGateChoice] = useState('Gate 1 - Main Entrance');

  // Tab 2: Live LMS Issues
  const [lmsIssues, setLmsIssues] = useState([]);
  const [lmsIssuesLoading, setLmsIssuesLoading] = useState(false);
  const [lmsIssuesError, setLmsIssuesError] = useState('');
  const [lmsIssueQuery, setLmsIssueQuery] = useState({ search: '', external_reference: '', phone: '', status: '', page: 1, limit: 10 });

  // Tab 3: Live LMS Officers & Appointments
  const [officers, setOfficers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [deskLoading, setDeskLoading] = useState(false);
  const [deskError, setDeskError] = useState('');

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/visitors/itpc/applications', {
        params: {
          page: pagination.page,
          limit: pagination.limit,
          search: filters.search.trim() || undefined,
          status: filters.status,
          lms_status: filters.lms_status,
          date_from: filters.date_from || undefined,
          date_to: filters.date_to || undefined
        }
      });
      if (res.data?.success && res.data.data) {
        setApplications(res.data.data.applications || []);
        if (res.data.data.kpis) setKpis(res.data.data.kpis);
        if (res.data.data.pagination) setPagination(res.data.data.pagination);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load ITPC visitor applications.');
    } finally {
      setLoading(false);
    }
  }, [api, pagination.page, pagination.limit, filters]);

  const fetchLmsIssues = useCallback(async () => {
    setLmsIssuesLoading(true);
    setLmsIssuesError('');
    try {
      const res = await api.get('/visitors/itpc/lms/issues', {
        params: {
          page: lmsIssueQuery.page,
          limit: lmsIssueQuery.limit,
          search: lmsIssueQuery.search || undefined,
          external_reference: lmsIssueQuery.external_reference || undefined,
          phone: lmsIssueQuery.phone || undefined,
          status: lmsIssueQuery.status || undefined
        }
      });
      const raw = res.data?.data;
      const list = raw?.data || raw?.issues || raw?.items || (Array.isArray(raw) ? raw : []);
      setLmsIssues(Array.isArray(list) ? list : []);
    } catch (err) {
      setLmsIssuesError(err.response?.data?.message || 'Unable to query LMS Service Desk issues.');
    } finally {
      setLmsIssuesLoading(false);
    }
  }, [api, lmsIssueQuery]);

  const fetchLmsDesk = useCallback(async () => {
    setDeskLoading(true);
    setDeskError('');
    try {
      const [offRes, apptRes] = await Promise.all([
        api.get('/visitors/itpc/lms/officers', { params: { limit: 25 } }),
        api.get('/visitors/itpc/lms/appointments', { params: { limit: 25 } })
      ]);
      const offRaw = offRes.data?.data;
      const apptRaw = apptRes.data?.data;
      const offList = offRaw?.data || offRaw?.officers || offRaw?.items || (Array.isArray(offRaw) ? offRaw : []);
      const apptList = apptRaw?.data || apptRaw?.appointments || apptRaw?.items || (Array.isArray(apptRaw) ? apptRaw : []);
      setOfficers(Array.isArray(offList) ? offList : []);
      setAppointments(Array.isArray(apptList) ? apptList : []);
    } catch (err) {
      setDeskError(err.response?.data?.message || 'Unable to load LMS Service Desk officers & appointments.');
    } finally {
      setDeskLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (activeTab === 'applications') fetchApplications();
    if (activeTab === 'lms_issues') fetchLmsIssues();
    if (activeTab === 'lms_desk') fetchLmsDesk();
  }, [activeTab, fetchApplications, fetchLmsIssues, fetchLmsDesk]);

  const openDetail = async (id) => {
    setDrawerOpen(true);
    setDetailLoading(true);
    setSelectedApp(null);
    try {
      const res = await api.get(`/visitors/itpc/applications/${id}`);
      if (res.data?.success) {
        setSelectedApp(res.data.data);
        setGateChoice(res.data.data.designated_gate || 'Gate 1 - Main Entrance');
      }
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Failed to load ITPC application.', 'error');
      setDrawerOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDecision = async (decision) => {
    if (!selectedApp) return;
    let reason = '';
    if (decision === 'reject') {
      const { value, isConfirmed } = await Swal.fire({
        title: 'Decline ITPC Visitor Application',
        input: 'textarea',
        inputLabel: 'Rejection Reason',
        showCancelButton: true,
        confirmButtonColor: '#e11d48',
        confirmButtonText: 'Reject',
        inputValidator: (v) => (!v || !v.trim() ? 'Reason is required.' : null)
      });
      if (!isConfirmed) return;
      reason = value.trim();
    }

    setBusyAction(true);
    try {
      const res = await api.put(`/visitors/itpc/applications/${selectedApp.id}/decision`, {
        decision,
        reason,
        designated_gate: gateChoice
      });
      if (res.data?.success) {
        Swal.fire('Updated', res.data.message, 'success');
        await openDetail(selectedApp.id);
        fetchApplications();
      }
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Failed to submit decision.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSyncLms = async () => {
    if (!selectedApp) return;
    setBusyAction(true);
    try {
      const res = await api.post(`/visitors/itpc/applications/${selectedApp.id}/sync-lms`);
      if (res.data?.success) {
        Swal.fire('LMS Synced', res.data.message, 'success');
        await openDetail(selectedApp.id);
        fetchApplications();
      }
    } catch (err) {
      Swal.fire('LMS Sync Error', err.response?.data?.message || 'Failed to sync with LMS Service Desk.', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleDownloadDocument = async (app) => {
    try {
      const res = await api.get(`/visitors/itpc/applications/${app.id}/document`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${app.visitor_number || 'itpc_visitor'}_id`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      Swal.fire('Unavailable', 'Could not download ID document.', 'warning');
    }
  };

  const handleUploadAttachmentsToLms = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !selectedApp?.lms_issue_code) return;
    const form = new FormData();
    Array.from(files).slice(0, 5).forEach((f) => form.append('attachments', f));
    setBusyAction(true);
    try {
      await api.post(`/visitors/itpc/lms/issues/${encodeURIComponent(selectedApp.lms_issue_code)}/attachments`, form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      Swal.fire('Uploaded', 'Attachments sent to LMS Service Desk.', 'success');
      await openDetail(selectedApp.id);
    } catch (err) {
      Swal.fire('Upload Failed', err.response?.data?.message || 'Failed to upload attachments to LMS.', 'error');
    } finally {
      setBusyAction(false);
      e.target.value = '';
    }
  };

  const handleRescheduleAppt = async (code, defaultPhone) => {
    const { value: formValues } = await Swal.fire({
      title: `Reschedule Appointment ${code}`,
      html:
        '<input id="swal-date" type="date" class="swal2-input">' +
        '<input id="swal-time" type="time" class="swal2-input" value="10:30">' +
        '<input id="swal-reason" type="text" class="swal2-input" placeholder="Reason for rescheduling">',
      focusConfirm: false,
      showCancelButton: true,
      preConfirm: () => ({
        appointment_date: document.getElementById('swal-date').value,
        appointment_time: document.getElementById('swal-time').value,
        status_reason: document.getElementById('swal-reason').value
      })
    });
    if (!formValues?.appointment_date || !formValues?.appointment_time) return;

    try {
      await api.put(`/visitors/itpc/lms/appointments/${encodeURIComponent(code)}/reschedule`, {
        ...formValues,
        phone: defaultPhone || undefined,
        send_email: true,
        send_direct_message: true
      });
      Swal.fire('Rescheduled', 'LMS appointment updated and notifications dispatched.', 'success');
      fetchLmsDesk();
    } catch (err) {
      Swal.fire('Failed', err.response?.data?.message || 'Could not reschedule appointment.', 'error');
    }
  };

  const handleCancelAppt = async (code, defaultPhone) => {
    const { value: reason, isConfirmed } = await Swal.fire({
      title: `Cancel Appointment ${code}`,
      input: 'text',
      inputLabel: 'Cancellation Reason',
      showCancelButton: true,
      confirmButtonColor: '#e11d48'
    });
    if (!isConfirmed) return;
    try {
      await api.put(`/visitors/itpc/lms/appointments/${encodeURIComponent(code)}/cancel`, {
        phone: defaultPhone || undefined,
        status_reason: reason || 'Cancelled by ITPC Administration',
        reason: reason || 'Cancelled by ITPC Administration'
      });
      Swal.fire('Cancelled', 'LMS appointment cancelled.', 'success');
      fetchLmsDesk();
    } catch (err) {
      Swal.fire('Failed', err.response?.data?.message || 'Could not cancel appointment.', 'error');
    }
  };

  return (
    <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-4 md:p-6 space-y-6`}>
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200 mb-2">
            <Landmark className="w-3.5 h-3.5" />
            <span>ITPC Administration • Letter Management System (LMS) Integrated</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            ITPC Visitor Applications & Service Desk
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage public visitor requests directed to Ethiopian IT Park Corporation offices, synchronized with LMS Service Desk.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('applications')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === 'applications' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ITPC Applications ({kpis.total})
          </button>
          <button
            onClick={() => setActiveTab('lms_issues')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === 'lms_issues' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            LMS Live Issues
          </button>
          <button
            onClick={() => setActiveTab('lms_desk')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === 'lms_desk' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            LMS Officers & Appointments
          </button>
        </div>
      </div>

      {/* TAB 1: ITPC APPLICATIONS */}
      {activeTab === 'applications' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3.5">
            <KpiCard label="Total ITPC" value={kpis.total} icon={<Users className="w-4 h-4 text-slate-600" />} />
            <KpiCard label="Pending Review" value={kpis.pending} accent="text-amber-600" icon={<Clock className="w-4 h-4 text-amber-600" />} />
            <KpiCard label="LMS Synced" value={kpis.lms_synced} accent="text-indigo-600" icon={<ExternalLink className="w-4 h-4 text-indigo-600" />} />
            <KpiCard label="CEO Office" value={kpis.ceo_office} accent="text-purple-700" icon={<Landmark className="w-4 h-4 text-purple-600" />} />
            <KpiCard label="Approved" value={kpis.approved} accent="text-emerald-600" icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />} />
            <KpiCard label="Checked In" value={kpis.checked_in} accent="text-blue-600" icon={<ShieldCheck className="w-4 h-4 text-blue-600" />} />
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 bg-slate-50/70 border-b border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => {
                    setFilters((prev) => ({ ...prev, search: e.target.value }));
                    setPagination((prev) => ({ ...prev, page: 1 }));
                  }}
                  placeholder="Search visitor, ITPC-..., ISS-..., officer..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                />
              </div>

              <div className="md:col-span-2">
                <select
                  value={filters.status}
                  onChange={(e) => {
                    setFilters((prev) => ({ ...prev, status: e.target.value }));
                    setPagination((prev) => ({ ...prev, page: 1 }));
                  }}
                  className="w-full py-2 px-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                >
                  <option value="all">All Gate Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="checked_in">Checked In</option>
                  <option value="rejected">Rejected</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <input
                  type="date"
                  value={filters.date_from}
                  onChange={(e) => {
                    setFilters((prev) => ({ ...prev, date_from: e.target.value }));
                    setPagination((prev) => ({ ...prev, page: 1 }));
                  }}
                  className="w-full py-2 px-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                />
              </div>

              <div className="md:col-span-2">
                <input
                  type="date"
                  value={filters.date_to}
                  onChange={(e) => {
                    setFilters((prev) => ({ ...prev, date_to: e.target.value }));
                    setPagination((prev) => ({ ...prev, page: 1 }));
                  }}
                  className="w-full py-2 px-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                />
              </div>

              <div className="md:col-span-2 flex gap-2">
                <button
                  onClick={() => fetchApplications()}
                  className="flex-1 py-2 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">VMMS Ref</th>
                    <th className="py-3 px-4">Visitor</th>
                    <th className="py-3 px-4">Target Office / Officer</th>
                    <th className="py-3 px-4">LMS Integration</th>
                    <th className="py-3 px-4">Schedule</th>
                    <th className="py-3 px-4">Gate Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                        Loading ITPC visitor applications...
                      </td>
                    </tr>
                  ) : applications.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-12 text-center text-slate-500">
                        <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        No ITPC Administration visitor applications found.
                      </td>
                    </tr>
                  ) : (
                    applications.map((app) => (
                      <tr key={app.id} className="hover:bg-indigo-50/30 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {app.visitor_number}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900">{app.name}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{app.phone}</p>
                          <p className="text-[11px] text-slate-400">{app.company || 'Public Visitor'}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 block">
                            {app.lms_send_to_ceo ? 'ITPC CEO Office' : (app.lms_officer_name || 'General ITPC Desk')}
                          </span>
                          <span className="text-[11px] text-slate-500 block truncate max-w-[200px]">
                            {app.purpose_category}: {app.purpose}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {app.lms_issue_code ? (
                            <div className="space-y-0.5">
                              <span className="font-mono font-bold text-indigo-700 block">{app.lms_issue_code}</span>
                              <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                                {app.lms_status || 'Pending'}
                                {app.lms_queue_position != null ? ` • #${app.lms_queue_position}` : ''}
                              </span>
                              {app.lms_appointment_code && (
                                <span className="block font-mono text-[10px] text-emerald-700">
                                  Appt: {app.lms_appointment_code}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                              {app.lms_status || 'Sync Pending'}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-800 block">
                            {app.visit_date ? String(app.visit_date).slice(0, 10) : ''}
                          </span>
                          <span className="text-[11px] text-slate-500">{app.arrival_time}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex px-2.5 py-1 rounded-full border text-[11px] font-bold capitalize ${STATUS_BADGES[app.status] || STATUS_BADGES.pending}`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => openDetail(app.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-indigo-700 text-white text-[11px] font-semibold transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Manage</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-3">
                <span>
                  Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} total)
                </span>
                <select
                  value={pagination.limit}
                  onChange={(e) => setPagination((prev) => ({ ...prev, limit: Number(e.target.value), page: 1 }))}
                  className="py-1 px-2 rounded-lg border border-slate-200 bg-white text-xs"
                >
                  <option value={10}>10 / page</option>
                  <option value={25}>25 / page</option>
                  <option value={50}>50 / page</option>
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40 font-semibold"
                >
                  Previous
                </button>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPagination((prev) => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 disabled:opacity-40 font-semibold"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: LMS LIVE ISSUES */}
      {activeTab === 'lms_issues' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3">
            <input
              type="text"
              value={lmsIssueQuery.search}
              onChange={(e) => setLmsIssueQuery((p) => ({ ...p, search: e.target.value, page: 1 }))}
              placeholder="Search LMS issues..."
              className="md:col-span-3 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
            />
            <input
              type="text"
              value={lmsIssueQuery.external_reference}
              onChange={(e) => setLmsIssueQuery((p) => ({ ...p, external_reference: e.target.value, page: 1 }))}
              placeholder="External Reference (ITPC-...)"
              className="md:col-span-3 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
            />
            <input
              type="text"
              value={lmsIssueQuery.phone}
              onChange={(e) => setLmsIssueQuery((p) => ({ ...p, phone: e.target.value, page: 1 }))}
              placeholder="Phone (+251...)"
              className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
            />
            <select
              value={lmsIssueQuery.status}
              onChange={(e) => setLmsIssueQuery((p) => ({ ...p, status: e.target.value, page: 1 }))}
              className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
            >
              <option value="">All LMS Statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Replied">Replied</option>
              <option value="Signed">Signed</option>
              <option value="Appointment">Appointment</option>
              <option value="Referred">Referred</option>
              <option value="Rejected">Rejected</option>
              <option value="Completed">Completed</option>
            </select>
            <button
              onClick={fetchLmsIssues}
              className="md:col-span-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${lmsIssuesLoading ? 'animate-spin' : ''}`} />
              <span>Query LMS</span>
            </button>
          </div>

          {lmsIssuesError && (
            <div className="m-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              {lmsIssuesError}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Title & External Ref</th>
                  <th className="py-3 px-4">Visitor</th>
                  <th className="py-3 px-4">Queue / Officer</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lmsIssuesLoading ? (
                  <tr><td colSpan="5" className="py-10 text-center text-slate-400">Querying LMS Service Desk...</td></tr>
                ) : lmsIssues.length === 0 ? (
                  <tr><td colSpan="5" className="py-10 text-center text-slate-500">No LMS issues matched this query.</td></tr>
                ) : (
                  lmsIssues.map((iss, idx) => (
                    <tr key={iss.code || iss.id || idx} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-indigo-700">{iss.code || iss.issue_code}</td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{iss.title}</p>
                        {iss.external_reference && (
                          <span className="font-mono text-[11px] text-slate-500">Ref: {iss.external_reference}</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold">{iss.visitor_name}</p>
                        <p className="text-[11px] text-slate-500">{iss.organization} • {iss.phone}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p>{iss.officer_name || (iss.send_to_ceo ? 'CEO Office' : 'Service Desk')}</p>
                        {iss.queue_position != null && (
                          <span className="text-[11px] text-slate-500">Queue Rank: #{iss.queue_position}</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[11px]">
                          {iss.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: LMS OFFICERS & APPOINTMENTS */}
      {activeTab === 'lms_desk' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">LMS Service Desks & Queue Depth</h3>
              <button onClick={fetchLmsDesk} className="text-xs font-semibold text-indigo-600 flex items-center gap-1">
                <RefreshCw className={`w-3.5 h-3.5 ${deskLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
            {deskError && <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">{deskError}</p>}
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
              {officers.length === 0 ? (
                <p className="text-xs text-slate-500">No officers loaded.</p>
              ) : (
                officers.map((o, i) => (
                  <div key={o.id || i} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{o.name || o.desk_name}</p>
                      <p className="text-[11px] text-slate-500">{o.department || o.title || 'ITPC Office'}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[11px]">
                      Queue: {o.queue_depth ?? 0}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900">LMS Scheduled Appointments</h3>
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto">
              {appointments.length === 0 ? (
                <p className="text-xs text-slate-500">No LMS appointments found.</p>
              ) : (
                appointments.map((a, i) => (
                  <div key={a.code || i} className="p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-indigo-700">{a.code}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">{a.status}</span>
                      </div>
                      <p className="font-bold text-slate-900 mt-0.5">{a.visitor_name} ({a.phone})</p>
                      <p className="text-[11px] text-slate-500">{a.appointment_date} at {a.appointment_time}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleRescheduleAppt(a.code, a.phone)}
                        className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 font-semibold text-[11px] flex items-center gap-1"
                      >
                        <CalendarClock className="w-3.5 h-3.5" />
                        Reschedule
                      </button>
                      <button
                        onClick={() => handleCancelAppt(a.code, a.phone)}
                        className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-semibold text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ITPC Application Detail & Action Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 font-mono">
                  {selectedApp?.visitor_number || 'ITPC Application'}
                </h2>
                <p className="text-xs text-slate-500">ITPC Administration & LMS Service Desk Control</p>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {detailLoading ? (
                <div className="py-16 text-center text-slate-400">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-600" />
                  Loading ITPC application & syncing LMS status...
                </div>
              ) : selectedApp ? (
                <>
                  <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Visitor</span>
                      <span className="font-bold text-slate-900 text-sm">{selectedApp.name}</span>
                      <span className="block text-slate-500">{selectedApp.company || 'Public Visitor'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Gate Status</span>
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-bold capitalize mt-0.5 ${STATUS_BADGES[selectedApp.status] || STATUS_BADGES.pending}`}>
                        {selectedApp.status}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Contact</span>
                      <span className="font-mono">{selectedApp.phone}</span>
                      {selectedApp.email && <span className="block text-slate-500">{selectedApp.email}</span>}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Schedule</span>
                      <span className="font-semibold">{selectedApp.visit_date ? String(selectedApp.visit_date).slice(0, 10) : ''} • {selectedApp.arrival_time}</span>
                    </div>
                  </div>

                  {(selectedApp.vehicle_registration || (Array.isArray(selectedApp.group_visitors) && selectedApp.group_visitors.length > 0) || (Array.isArray(selectedApp.materials) && selectedApp.materials.length > 0)) && (
                    <div className="p-4 rounded-2xl border border-slate-200 space-y-3">
                      <p className="font-bold text-slate-900">Visitors, Vehicle & Declared Materials</p>
                      {selectedApp.vehicle_registration && (
                        <p className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-800">
                          <strong>Vehicle Plate:</strong> <span className="font-mono font-bold">{selectedApp.vehicle_registration}</span>
                          {selectedApp.vehicle_details ? ` (${selectedApp.vehicle_details})` : ''}
                          {selectedApp.parking_requested ? ` • Parking Requested: ${selectedApp.parking_zone || 'Yes'}` : ''}
                        </p>
                      )}
                      {Array.isArray(selectedApp.group_visitors) && selectedApp.group_visitors.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-500">Visitors ({selectedApp.group_visitors.length})</span>
                          {selectedApp.group_visitors.map((p, idx) => (
                            <div key={p.id || idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex justify-between">
                              <span><strong>{p.full_name}</strong> {p.organization ? `• ${p.organization}` : ''}</span>
                              <span className="font-mono">{(p.id_type || 'ID').toUpperCase()}: {p.id_number}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {Array.isArray(selectedApp.materials) && selectedApp.materials.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase font-bold text-slate-500">Materials ({selectedApp.materials.length})</span>
                          {selectedApp.materials.map((m, idx) => (
                            <div key={m.id || idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex justify-between">
                              <span><strong>{m.item_name}</strong> ({m.quantity} {m.measurement})</span>
                              <span>{m.serial_number ? `S/N: ${m.serial_number}` : m.category}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* LMS Integration Box */}
                  <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-indigo-950">Letter Management System (LMS) Integration</span>
                      <button
                        disabled={busyAction}
                        onClick={handleSyncLms}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[11px] flex items-center gap-1.5"
                      >
                        <RefreshCw className={`w-3 h-3 ${busyAction ? 'animate-spin' : ''}`} />
                        <span>{selectedApp.lms_issue_code ? 'Refresh from LMS' : 'Dispatch to LMS'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2.5 rounded-xl bg-white border border-indigo-100">
                        <span className="text-[10px] text-slate-400 block uppercase font-bold">LMS Issue Code</span>
                        <span className="font-mono font-bold text-indigo-700">{selectedApp.lms_issue_code || 'Not Synced'}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-indigo-100">
                        <span className="text-[10px] text-slate-400 block uppercase font-bold">LMS Status</span>
                        <span className="font-bold text-slate-800">{selectedApp.lmsIssue?.status || selectedApp.lms_status || 'Pending'}</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-indigo-100">
                        <span className="text-[10px] text-slate-400 block uppercase font-bold">Queue Rank</span>
                        <span className="font-bold text-slate-800">#{selectedApp.lmsIssue?.queue_position ?? selectedApp.lms_queue_position ?? '—'}</span>
                      </div>
                    </div>
                    {selectedApp.lms_issue_code && (
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-indigo-200 text-indigo-700 font-semibold text-[11px] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Supporting Attachments to LMS (Max 5)</span>
                        <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={handleUploadAttachmentsToLms} className="hidden" />
                      </label>
                    )}
                  </div>

                  {selectedApp.id_document_path && (
                    <div className="p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
                      <span className="font-bold text-slate-900">Visitor ID Document</span>
                      <button
                        onClick={() => handleDownloadDocument(selectedApp)}
                        className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 font-semibold flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download ID</span>
                      </button>
                    </div>
                  )}

                  {['pending', 'pre_registered'].includes(selectedApp.status) && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <p className="font-bold text-slate-900">ITPC Park Gate Clearance Decision</p>
                      <select
                        value={gateChoice}
                        onChange={(e) => setGateChoice(e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-200 bg-white text-xs"
                      >
                        <option value="Gate 1 - Main Entrance">Gate 1 - Main Entrance</option>
                        <option value="Gate 2 - Logistics & Technical Access">Gate 2 - Logistics & Technical Access</option>
                        <option value="Gate 3 - Commercial & Pedestrian Access">Gate 3 - Commercial & Pedestrian Access</option>
                      </select>
                      <div className="flex gap-2.5">
                        <button
                          disabled={busyAction}
                          onClick={() => handleDecision('approve')}
                          className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4" />
                          <span>Approve Gate Pass</span>
                        </button>
                        <button
                          disabled={busyAction}
                          onClick={() => handleDecision('reject')}
                          className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center justify-center gap-1.5"
                        >
                          <Ban className="w-4 h-4" />
                          <span>Decline</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="font-bold text-slate-900">Audit Timeline</p>
                    {selectedApp.timeline?.map((t) => (
                      <div key={t.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-800">{t.action}</p>
                          <p className="text-slate-600">{t.description}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {t.created_at ? new Date(t.created_at).toLocaleString() : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, icon, accent = 'text-slate-900' }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</span>
        <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200/60">{icon}</div>
      </div>
      <div className={`text-2xl font-extrabold ${accent}`}>{value ?? 0}</div>
    </div>
  );
}
