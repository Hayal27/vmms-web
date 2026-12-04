import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Download,
  FileText,
  ShieldCheck,
  Building2,
  Calendar,
  Eye,
  X,
  Check,
  Ban,
  AlertCircle,
  UserCheck
} from 'lucide-react';
import Swal from 'sweetalert2';
import { useAuth } from '../../auth/services/AuthContext';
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

export default function TenantVisitorApplications() {
  const { state } = useAuth();
  const { getThemeClasses } = useTheme();

  const api = useMemo(() => {
    const instance = axios.create({
      baseURL: httpClient.baseURL
    });
    instance.interceptors.request.use((config) => {
      const token = httpClient.getAuthToken();
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });
    return instance;
  }, []);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applications, setApplications] = useState([]);
  const [kpis, setKpis] = useState({ total: 0, pending: 0, approved: 0, checked_in: 0, rejected: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    date_from: '',
    date_to: ''
  });

  // Detail & Decision Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [gateChoice, setGateChoice] = useState('Gate 1 - Main Entrance');
  const [decisionNotes, setDecisionNotes] = useState('');

  const fetchApplications = useCallback(async (pageOverride) => {
    setLoading(true);
    setError('');
    try {
      const pageToFetch = pageOverride ?? pagination.page;
      const res = await api.get('/visitors/tenant/applications', {
        params: {
          page: pageToFetch,
          limit: pagination.limit,
          search: filters.search.trim() || undefined,
          status: filters.status,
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
      setError(err.response?.data?.message || 'Failed to load tenant visitor applications.');
    } finally {
      setLoading(false);
    }
  }, [api, pagination.page, pagination.limit, filters]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const openDetail = async (appId) => {
    setDrawerOpen(true);
    setDetailLoading(true);
    setSelectedApp(null);
    try {
      const res = await api.get(`/visitors/tenant/applications/${appId}`);
      if (res.data?.success) {
        setSelectedApp(res.data.data);
        setGateChoice(res.data.data.designated_gate || 'Gate 1 - Main Entrance');
        setDecisionNotes('');
      }
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Failed to load application details.', 'error');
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
        title: 'Decline Visitor Application',
        input: 'textarea',
        inputLabel: 'Rejection Reason (Sent to Visitor)',
        inputPlaceholder: 'Enter clear reason for declining this visit request...',
        showCancelButton: true,
        confirmButtonColor: '#e11d48',
        confirmButtonText: 'Reject Application',
        inputValidator: (val) => (!val || !val.trim() ? 'Rejection reason is required.' : null)
      });
      if (!isConfirmed) return;
      reason = value.trim();
    } else {
      const confirm = await Swal.fire({
        title: 'Approve Visitor & Issue QR Pass?',
        text: `Approve ${selectedApp.name} (${selectedApp.visitor_number}) for entry via ${gateChoice}?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#10b981',
        confirmButtonText: 'Approve & Issue Pass'
      });
      if (!confirm.isConfirmed) return;
    }

    setDecisionBusy(true);
    try {
      const res = await api.put(`/visitors/tenant/applications/${selectedApp.id}/decision`, {
        decision,
        reason,
        designated_gate: gateChoice,
        notes: decisionNotes
      });

      if (res.data?.success) {
        Swal.fire(
          decision === 'approve' ? 'Approved' : 'Declined',
          res.data.message,
          decision === 'approve' ? 'success' : 'info'
        );
        await openDetail(selectedApp.id);
        fetchApplications();
      }
    } catch (err) {
      Swal.fire('Action Failed', err.response?.data?.message || 'Failed to update application.', 'error');
    } finally {
      setDecisionBusy(false);
    }
  };

  const handleDownloadDocument = async (app) => {
    try {
      const res = await api.get(`/visitors/tenant/applications/${app.id}/document`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${app.visitor_number || 'visitor'}_id_document`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      Swal.fire('Unavailable', 'Could not download visitor ID document.', 'warning');
    }
  };

  const exportCsv = () => {
    if (applications.length === 0) {
      Swal.fire('No Data', 'No applications on current page to export.', 'info');
      return;
    }
    const headers = ['Pass Number', 'Visitor Name', 'Phone', 'Email', 'Company', 'Host', 'Visit Date', 'Arrival', 'Status'];
    const rows = applications.map((a) => [
      `"${a.visitor_number || ''}"`,
      `"${a.name || ''}"`,
      `"${a.phone || ''}"`,
      `"${a.email || ''}"`,
      `"${a.company || ''}"`,
      `"${a.host_name || ''}"`,
      `"${a.visit_date ? String(a.visit_date).slice(0, 10) : ''}"`,
      `"${a.arrival_time || ''}"`,
      `"${a.status || ''}"`
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Tenant_Visitor_Applications_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-4 md:p-6 space-y-6`}>
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200 mb-2">
            <Building2 className="w-3.5 h-3.5" />
            <span>Tenant Company Visitor Portal • Isolated Account Queue</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Tenant Visitor Applications
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review, approve, or decline public visitor requests submitted specifically to your company ({state.name || state.user_name}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => fetchApplications()}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={exportCsv}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KpiCard label="Total Received" value={kpis.total} icon={<Users className="w-4 h-4 text-slate-600" />} />
        <KpiCard label="Pending Review" value={kpis.pending} accent="text-amber-600" icon={<Clock className="w-4 h-4 text-amber-600" />} />
        <KpiCard label="Approved Passes" value={kpis.approved} accent="text-emerald-600" icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />} />
        <KpiCard label="Checked In" value={kpis.checked_in} accent="text-indigo-600" icon={<UserCheck className="w-4 h-4 text-indigo-600" />} />
        <KpiCard label="Declined" value={kpis.rejected} accent="text-rose-600" icon={<XCircle className="w-4 h-4 text-rose-600" />} />
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter & Table Card */}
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
              placeholder="Search visitor name, pass ID, phone, company..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={filters.status}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, status: e.target.value }));
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="checked_in">Checked In</option>
              <option value="checked_out">Checked Out</option>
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
              className="w-full py-2 px-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
              title="From Visit Date"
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
              className="w-full py-2 px-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
              title="To Visit Date"
            />
          </div>

          <div className="md:col-span-1 flex justify-end">
            <button
              onClick={() => {
                setFilters({ search: '', status: 'all', date_from: '', date_to: '' });
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-600 w-full"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Pass ID</th>
                <th className="py-3 px-4">Visitor</th>
                <th className="py-3 px-4">Company & Purpose</th>
                <th className="py-3 px-4">Host & Schedule</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
                    Loading tenant visitor applications...
                  </td>
                </tr>
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-slate-500">
                    <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700">No visitor applications found</p>
                    <p className="text-slate-400 mt-0.5">Applications submitted to your company from the Public Visitor Portal will appear here.</p>
                  </td>
                </tr>
              ) : (
                applications.map((app) => (
                  <tr key={app.id} className="hover:bg-blue-50/30 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {app.visitor_number}
                      <span className="block text-[10px] font-sans font-normal text-slate-400 mt-0.5">
                        {app.created_at ? new Date(app.created_at).toLocaleDateString() : ''}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{app.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{app.phone}</p>
                      {app.email && <p className="text-[11px] text-slate-400">{app.email}</p>}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-semibold text-slate-800">{app.company || 'Individual Visitor'}</p>
                      <p className="text-[11px] text-slate-500 truncate">{app.purpose_category}: {app.purpose}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-800">{app.host_name || 'General Tenant Desk'}</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3 text-blue-600" />
                        {app.visit_date ? String(app.visit_date).slice(0, 10) : ''} • {app.arrival_time || ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full border text-[11px] font-bold capitalize ${STATUS_BADGES[app.status] || STATUS_BADGES.pending}`}>
                        {app.status === 'pre_registered' ? 'Pending' : app.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => openDetail(app.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-700 text-white text-[11px] font-semibold transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Review</span>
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

      {/* Review & Decision Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 font-mono">
                  {selectedApp?.visitor_number || 'Visitor Application'}
                </h2>
                <p className="text-xs text-slate-500">Tenant Host Review & Clearance Authorization</p>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {detailLoading ? (
                <div className="py-16 text-center text-slate-400">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
                  Loading visitor dossier...
                </div>
              ) : selectedApp ? (
                <>
                  <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Visitor Name</span>
                      <span className="font-bold text-slate-900 text-sm">{selectedApp.name}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Status</span>
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-bold capitalize mt-0.5 ${STATUS_BADGES[selectedApp.status] || STATUS_BADGES.pending}`}>
                        {selectedApp.status}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Phone / Email</span>
                      <span className="font-mono text-slate-800">{selectedApp.phone}</span>
                      {selectedApp.email && <span className="block text-slate-500">{selectedApp.email}</span>}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Identification</span>
                      <span className="font-mono text-slate-800">{selectedApp.id_type}: {selectedApp.id_number}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Visit Schedule</span>
                      <span className="font-semibold text-slate-800">
                        {selectedApp.visit_date ? String(selectedApp.visit_date).slice(0, 10) : ''} • {selectedApp.arrival_time}
                        {selectedApp.departure_time ? ` - ${selectedApp.departure_time}` : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Host Officer</span>
                      <span className="font-semibold text-slate-800">{selectedApp.host_name || 'General Tenant Desk'}</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl border border-slate-200 space-y-2">
                    <p className="font-bold text-slate-900">Purpose & Declarations</p>
                    <p className="text-slate-700">{selectedApp.purpose}</p>
                    {selectedApp.vehicle_registration && (
                      <p className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-800">
                        <strong>Vehicle Plate:</strong> <span className="font-mono font-bold">{selectedApp.vehicle_registration}</span>
                        {selectedApp.vehicle_details ? ` (${selectedApp.vehicle_details})` : ''}
                        {selectedApp.parking_requested ? ` • Parking Requested: ${selectedApp.parking_zone || 'Yes'}` : ''}
                      </p>
                    )}
                    {selectedApp.declared_equipment && (
                      <p className="p-2 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[11px]">
                        Equipment: {selectedApp.declared_equipment}
                      </p>
                    )}
                    {selectedApp.special_notes && (
                      <p className="text-slate-500 italic">Notes: {selectedApp.special_notes}</p>
                    )}
                  </div>

                  {Array.isArray(selectedApp.group_visitors) && selectedApp.group_visitors.length > 0 && (
                    <div className="p-4 rounded-2xl border border-slate-200 space-y-2">
                      <p className="font-bold text-slate-900">Visitors List ({selectedApp.group_visitors.length})</p>
                      <div className="space-y-1.5">
                        {selectedApp.group_visitors.map((person, idx) => (
                          <div key={person.id || idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                            <div>
                              <span className="font-bold text-slate-900">{person.full_name}</span>
                              <span className="text-slate-500 ml-2">{person.organization || 'External'}</span>
                            </div>
                            <span className="font-mono text-[11px] text-slate-700">
                              {(person.id_type || 'ID').toUpperCase()}: {person.id_number}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {Array.isArray(selectedApp.materials) && selectedApp.materials.length > 0 && (
                    <div className="p-4 rounded-2xl border border-slate-200 space-y-2">
                      <p className="font-bold text-slate-900">Declared Materials ({selectedApp.materials.length})</p>
                      <div className="space-y-1.5">
                        {selectedApp.materials.map((mat, idx) => (
                          <div key={mat.id || idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                            <div>
                              <span className="font-bold text-slate-900">{mat.item_name}</span>
                              <span className="text-slate-500 ml-2">({mat.quantity} {mat.measurement} • {mat.category})</span>
                            </div>
                            <span className="text-[11px] font-semibold text-slate-600">
                              {mat.serial_number ? `S/N: ${mat.serial_number}` : (mat.is_returnable ? 'Returnable' : 'Non-returnable')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedApp.id_document_path && (
                    <div className="p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-900">Uploaded Verification ID Document</p>
                        <p className="text-[11px] text-slate-500">Submitted by visitor for identity verification</p>
                      </div>
                      <button
                        onClick={() => handleDownloadDocument(selectedApp)}
                        className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 font-semibold flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download ID</span>
                      </button>
                    </div>
                  )}

                  {selectedApp.qr_code && selectedApp.status === 'approved' && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4" />
                          Active Turnstile QR Pass Issued
                        </p>
                        <p className="text-[11px] text-emerald-700 mt-0.5">
                          Visitor can now use this QR pass at {selectedApp.designated_gate || 'Main Gate'}.
                        </p>
                      </div>
                      <img src={selectedApp.qr_code} alt="Visitor QR" className="w-20 h-20 rounded-lg bg-white p-1 border border-emerald-200" />
                    </div>
                  )}

                  {/* Decision Controls */}
                  {['pending', 'pre_registered'].includes(selectedApp.status) && (
                    <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-3">
                      <p className="font-bold text-slate-900">Tenant Approval Decision</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Designated Entry Gate</label>
                          <select
                            value={gateChoice}
                            onChange={(e) => setGateChoice(e.target.value)}
                            className="w-full p-2 rounded-lg border border-slate-200 bg-white text-xs"
                          >
                            <option value="Gate 1 - Main Entrance">Gate 1 - Main Entrance</option>
                            <option value="Gate 2 - Logistics & Technical Access">Gate 2 - Logistics & Technical Access</option>
                            <option value="Gate 3 - Commercial & Pedestrian Access">Gate 3 - Commercial & Pedestrian Access</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Host Remarks (Optional)</label>
                          <input
                            type="text"
                            value={decisionNotes}
                            onChange={(e) => setDecisionNotes(e.target.value)}
                            placeholder="e.g. Escort required at reception"
                            className="w-full p-2 rounded-lg border border-slate-200 bg-white text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 pt-1">
                        <button
                          disabled={decisionBusy}
                          onClick={() => handleDecision('approve')}
                          className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5"
                        >
                          <Check className="w-4 h-4" />
                          <span>Approve & Issue QR Pass</span>
                        </button>
                        <button
                          disabled={decisionBusy}
                          onClick={() => handleDecision('reject')}
                          className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center justify-center gap-1.5"
                        >
                          <Ban className="w-4 h-4" />
                          <span>Decline Request</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Timeline */}
                  <div className="space-y-2">
                    <p className="font-bold text-slate-900">Audit Timeline</p>
                    {selectedApp.timeline?.length > 0 ? (
                      selectedApp.timeline.map((t) => (
                        <div key={t.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex justify-between gap-2">
                          <div>
                            <p className="font-bold text-slate-800">{t.action}</p>
                            <p className="text-slate-600">{t.description}</p>
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {t.created_at ? new Date(t.created_at).toLocaleString() : ''}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-400 italic">No timeline events yet.</p>
                    )}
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
