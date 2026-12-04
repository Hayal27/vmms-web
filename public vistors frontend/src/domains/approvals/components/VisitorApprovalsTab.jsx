import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';

/**
 * VisitorApprovalsTab
 * Tenant Manager & Security Officer Visitor Approval Interface
 * Features:
 * - Real-time pending requests for tenant
 * - Multi-criteria search and status/priority filters
 * - Live statistical metrics
 * - Detailed visitor & host profile drawer
 * - Authenticated document inspection (ID / Passport)
 * - Atomic approval and justification-mandated rejection modals
 */
const VisitorApprovalsTab = ({ onUpdateCount }) => {
  const API_BASE_URL =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
    (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL) ||
    'http://localhost:5000/api';

  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [priorityFilter, setPriorityFilter] = useState('all');

  // Selected visitor for slide-over drawer
  const [selectedVisitor, setSelectedVisitor] = useState(null);
  const [showDrawer, setShowDrawer] = useState(false);

  // Approval / Rejection Modal State
  const [actionModal, setActionModal] = useState({
    show: false,
    action: 'approve', // 'approve' | 'reject'
    visitor: null,
    notes: '',
    loading: false,
    error: ''
  });

  // Document Inspection State
  const [docModal, setDocModal] = useState({
    show: false,
    loading: false,
    visitor: null,
    blobUrl: null,
    contentType: '',
    error: ''
  });

  // Toast / Alert Notification
  const [toast, setToast] = useState(null);

  const getAuthToken = () => {
    return (
      localStorage.getItem('token') ||
      sessionStorage.getItem('token') ||
      localStorage.getItem('vmms_auth_token')
    );
  };

  // Fetch pending visitor approvals
  const fetchVisitorApprovals = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const token = getAuthToken();

      if (!token) {
        throw new Error('Authentication token missing. Please log in.');
      }

      const response = await axios.get(`${API_BASE_URL}/approvals/pending-visitors`, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        params: {
          status: statusFilter,
          priority: priorityFilter,
          search: searchQuery
        }
      });

      if (response.data?.success) {
        const list = response.data.data || [];
        setVisitors(list);

        // Notify parent of pending count if callback provided
        const pendingCount = list.filter((v) => (v.approval_status || v.visitor_status) === 'pending').length;
        if (onUpdateCount) {
          onUpdateCount(pendingCount);
        }
      } else {
        throw new Error(response.data?.message || 'Failed to fetch visitor approvals');
      }
    } catch (err) {
      console.error('Error fetching visitor approvals:', err);
      setError(err.response?.data?.message || err.message || 'Unable to load visitor requests');
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL, statusFilter, priorityFilter, searchQuery, onUpdateCount]);

  useEffect(() => {
    fetchVisitorApprovals();
    const interval = setInterval(fetchVisitorApprovals, 30000);
    return () => clearInterval(interval);
  }, [fetchVisitorApprovals]);

  // Compute live statistics
  const stats = useMemo(() => {
    const s = { total: visitors.length, pending: 0, approved: 0, rejected: 0, urgent: 0 };
    visitors.forEach((v) => {
      const st = (v.approval_status || v.visitor_status || 'pending').toLowerCase();
      if (st === 'pending' || st === 'pre_registered') s.pending++;
      else if (st === 'approved') s.approved++;
      else if (st === 'rejected' || st === 'cancelled') s.rejected++;

      if (v.priority === 'urgent' || v.priority === 'high') {
        s.urgent++;
      }
    });
    return s;
  }, [visitors]);

  // Open Approval Modal
  const openApproveModal = (visitor, e) => {
    if (e) e.stopPropagation();
    setActionModal({
      show: true,
      action: 'approve',
      visitor,
      notes: '',
      loading: false,
      error: ''
    });
  };

  // Open Rejection Modal
  const openRejectModal = (visitor, e) => {
    if (e) e.stopPropagation();
    setActionModal({
      show: true,
      action: 'reject',
      visitor,
      notes: '',
      loading: false,
      error: ''
    });
  };

  // Submit Approval / Rejection
  const handleActionSubmit = async () => {
    const { action, visitor, notes } = actionModal;
    if (!visitor) return;

    if (action === 'reject' && (!notes || !notes.trim())) {
      setActionModal((prev) => ({
        ...prev,
        error: 'Mandatory: Please provide a specific justification reason for declining access.'
      }));
      return;
    }

    try {
      setActionModal((prev) => ({ ...prev, loading: true, error: '' }));
      const token = getAuthToken();

      const endpoint = `${API_BASE_URL}/approvals/${visitor.approval_id}/${action}`;
      const payload = { notes: notes ? notes.trim() : '' };

      const res = await axios.post(endpoint, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (res.data?.success) {
        setToast({
          type: 'success',
          message:
            action === 'approve'
              ? `Pass #${visitor.pass_id} for ${visitor.full_name} has been APPROVED. Turnstile QR is now active.`
              : `Pass #${visitor.pass_id} has been DECLINED. Requester notified with audit justification.`
        });

        // Close modals and drawer
        setActionModal({ show: false, action: 'approve', visitor: null, notes: '', loading: false, error: '' });
        if (selectedVisitor?.approval_id === visitor.approval_id) {
          setShowDrawer(false);
          setSelectedVisitor(null);
        }

        // Refresh list
        fetchVisitorApprovals();
      } else {
        throw new Error(res.data?.message || `Failed to ${action} visitor request`);
      }
    } catch (err) {
      console.error(`Error performing ${action}:`, err);
      setActionModal((prev) => ({
        ...prev,
        loading: false,
        error: err.response?.data?.message || err.message || `Operation failed. Please retry.`
      }));
    }
  };

  // View / Download Visitor ID Document Securely
  const handleViewDocument = async (visitor, e) => {
    if (e) e.stopPropagation();
    if (!visitor || !visitor.visitor_id) return;

    try {
      setDocModal({
        show: true,
        loading: true,
        visitor,
        blobUrl: null,
        contentType: '',
        error: ''
      });

      const token = getAuthToken();
      const res = await axios.get(`${API_BASE_URL}/approvals/visitor/${visitor.visitor_id}/document`, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        responseType: 'blob'
      });

      const contentType = res.headers['content-type'] || 'application/octet-stream';
      const blob = new Blob([res.data], { type: contentType });
      const blobUrl = URL.createObjectURL(blob);

      setDocModal((prev) => ({
        ...prev,
        loading: false,
        blobUrl,
        contentType
      }));
    } catch (err) {
      console.error('Error fetching visitor document:', err);
      setDocModal((prev) => ({
        ...prev,
        loading: false,
        error: err.response?.data?.message || 'Unable to load identity document. Ensure tenant authorization.'
      }));
    }
  };

  const closeDocModal = () => {
    if (docModal.blobUrl) {
      URL.revokeObjectURL(docModal.blobUrl);
    }
    setDocModal({
      show: false,
      loading: false,
      visitor: null,
      blobUrl: null,
      contentType: '',
      error: ''
    });
  };

  // Format Helper Functions
  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    try {
      const parts = timeStr.split(':');
      if (parts.length >= 2) {
        let h = parseInt(parts[0], 10);
        const m = parts[1];
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        return `${String(h).padStart(2, '0')}:${m} ${ampm}`;
      }
      return timeStr;
    } catch {
      return timeStr;
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between shadow-lg transition-all ${
            toast.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center space-x-3">
            <i
              className={`bi ${
                toast.type === 'success' ? 'bi-check-circle-fill text-emerald-600' : 'bi-exclamation-triangle-fill text-rose-600'
              } text-xl`}
            ></i>
            <span className="font-medium text-sm">{toast.message}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-gray-400 hover:text-gray-700 p-1 rounded-md transition-colors"
          >
            <i className="bi bi-x-lg text-sm"></i>
          </button>
        </div>
      )}

      {/* KPI Stats Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Submissions</p>
            <h3 className="text-3xl font-bold text-slate-900 mt-1">{stats.total}</h3>
            <p className="text-xs text-slate-400 mt-0.5">Assigned to your tenant</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl">
            <i className="bi bi-people-fill"></i>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-amber-200 shadow-sm flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 left-0 h-1 w-full bg-amber-500"></div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">Pending Host Review</p>
            <h3 className="text-3xl font-bold text-amber-800 mt-1">{stats.pending}</h3>
            <p className="text-xs text-amber-600 font-medium mt-0.5">Awaiting tenant sign-off</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl">
            <i className="bi bi-hourglass-split"></i>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-emerald-200 shadow-sm flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 left-0 h-1 w-full bg-emerald-500"></div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Approved & Valid</p>
            <h3 className="text-3xl font-bold text-emerald-800 mt-1">{stats.approved}</h3>
            <p className="text-xs text-emerald-600 font-medium mt-0.5">Turnstile QR active</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl">
            <i className="bi bi-shield-check"></i>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-rose-200 shadow-sm flex items-center justify-between relative overflow-hidden">
          <div className="absolute top-0 left-0 h-1 w-full bg-rose-500"></div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">Action Required / Declined</p>
            <h3 className="text-3xl font-bold text-rose-800 mt-1">{stats.rejected}</h3>
            <p className="text-xs text-rose-600 font-medium mt-0.5">Declined access</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center text-xl">
            <i className="bi bi-x-octagon"></i>
          </div>
        </div>
      </div>

      {/* Control Bar: Search, Status, Priority, Refresh */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative flex-1 w-full">
          <i className="bi bi-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"></i>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search visitor name, pass ID (AVR-...), phone, organization, or host..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Status Filter */}
          <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1 ${
                statusFilter === 'pending'
                  ? 'bg-white text-amber-800 shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Pending</span>
              {stats.pending > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 inline-block animate-pulse"></span>
              )}
            </button>
            <button
              onClick={() => setStatusFilter('approved')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'approved' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Approved
            </button>
            <button
              onClick={() => setStatusFilter('rejected')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                statusFilter === 'rejected' ? 'bg-white text-rose-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Declined
            </button>
          </div>

          {/* Priority Select */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs font-medium px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>

          {/* Refresh Button */}
          <button
            onClick={fetchVisitorApprovals}
            disabled={loading}
            className="p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-all border border-slate-200"
            title="Refresh list"
          >
            <i className={`bi bi-arrow-clockwise text-base ${loading ? 'animate-spin text-blue-600' : ''}`}></i>
          </button>
        </div>
      </div>

      {/* Main Table / Ledger Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading && visitors.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400">
            <i className="bi bi-arrow-clockwise text-4xl animate-spin text-blue-500 mb-3"></i>
            <p className="text-sm font-medium text-slate-600">Retrieving visitor approval ledger...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <i className="bi bi-shield-x text-2xl"></i>
            </div>
            <h4 className="font-semibold text-slate-800">Authorization or Network Error</h4>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{error}</p>
            <button
              onClick={fetchVisitorApprovals}
              className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-all shadow-sm"
            >
              Retry Connection
            </button>
          </div>
        ) : visitors.length === 0 ? (
          <div className="py-20 text-center text-slate-400">
            <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-3 text-slate-300">
              <i className="bi bi-inbox text-3xl"></i>
            </div>
            <h4 className="font-semibold text-slate-700">No Visitor Requests Found</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              There are no visitor clearance requests matching the active filter criteria for your tenant.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Pass ID</th>
                  <th className="py-3.5 px-4">Visitor Details</th>
                  <th className="py-3.5 px-4">Destination & Host</th>
                  <th className="py-3.5 px-4">Schedule & Gate</th>
                  <th className="py-3.5 px-4">Priority</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visitors.map((v) => {
                  const status = (v.approval_status || v.visitor_status || 'pending').toLowerCase();
                  const isPending = status === 'pending' || status === 'pre_registered';
                  const isApproved = status === 'approved';
                  const isRejected = status === 'rejected' || status === 'cancelled';

                  return (
                    <tr
                      key={v.approval_id}
                      onClick={() => {
                        setSelectedVisitor(v);
                        setShowDrawer(true);
                      }}
                      className="hover:bg-blue-50/40 cursor-pointer transition-colors group"
                    >
                      {/* Pass ID */}
                      <td className="py-4 px-4 align-top">
                        <div className="font-mono text-xs font-bold text-blue-700 group-hover:text-blue-800">
                          {v.pass_id}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {formatDate(v.request_date)}
                        </div>
                        {v.id_document_url && (
                          <span
                            onClick={(e) => handleViewDocument(v, e)}
                            className="inline-flex items-center space-x-1 mt-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded cursor-pointer border border-emerald-200 transition-colors"
                            title="Inspect Fayda / National ID Document"
                          >
                            <i className="bi bi-paperclip"></i>
                            <span>ID Attached</span>
                          </span>
                        )}
                      </td>

                      {/* Visitor Details */}
                      <td className="py-4 px-4 align-top">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {v.first_name?.[0] || 'V'}
                            {v.last_name?.[0] || ''}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 group-hover:text-blue-900 leading-snug">
                              {v.full_name}
                            </div>
                            <div className="text-xs text-slate-500 font-mono mt-0.5">
                              {v.phone_number || 'No phone'}
                            </div>
                            <div className="text-[11px] text-slate-400 flex items-center space-x-1 mt-0.5">
                              <span className="font-medium text-slate-600">{v.organization_name || 'Individual'}</span>
                              {v.visitor_type && <span>• {v.visitor_type}</span>}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Destination & Host */}
                      <td className="py-4 px-4 align-top">
                        <div className="font-medium text-slate-800 text-xs">
                          {v.tenant_name}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {v.building_name || 'Main Campus'} {v.office_number ? `• ${v.office_number}` : ''}
                        </div>
                        <div className="text-[11px] text-slate-600 font-medium mt-1 flex items-center space-x-1">
                          <i className="bi bi-person-badge text-slate-400"></i>
                          <span>Host: {v.host_name || 'Tenant Officer'}</span>
                        </div>
                      </td>

                      {/* Schedule & Gate */}
                      <td className="py-4 px-4 align-top">
                        <div className="text-xs font-semibold text-slate-800">
                          {formatDate(v.expected_arrival_date)}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {formatTime(v.expected_arrival_time)} - {formatTime(v.expected_departure_time)}
                        </div>
                        <div className="text-[11px] text-blue-600 font-medium mt-0.5 flex items-center space-x-1">
                          <i className="bi bi-geo-alt"></i>
                          <span>{v.gate_name || 'Gate 02 (Pedestrian)'}</span>
                        </div>
                      </td>

                      {/* Priority */}
                      <td className="py-4 px-4 align-top">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            v.priority === 'urgent'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : v.priority === 'high'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {v.priority || 'NORMAL'}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 align-top">
                        {isPending ? (
                          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                            <span>Pending Review</span>
                          </span>
                        ) : isApproved ? (
                          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            <span>Approved</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                            <span>Declined</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedVisitor(v);
                              setShowDrawer(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Inspect complete details"
                          >
                            <i className="bi bi-eye text-base"></i>
                          </button>

                          {isPending && (
                            <>
                              <button
                                onClick={(e) => openApproveModal(v, e)}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center space-x-1 shadow-sm transition-all"
                                title="Approve Visitor Clearance"
                              >
                                <i className="bi bi-check-lg"></i>
                                <span>Approve</span>
                              </button>
                              <button
                                onClick={(e) => openRejectModal(v, e)}
                                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg flex items-center space-x-1 shadow-sm transition-all"
                                title="Decline Visitor Request"
                              >
                                <i className="bi bi-x-lg"></i>
                                <span>Decline</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-over Visitor Detail Drawer */}
      {showDrawer && selectedVisitor && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/40 backdrop-blur-sm flex justify-end transition-opacity">
          <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col transform transition-transform animate-in slide-in-from-right duration-300">
            {/* Drawer Header */}
            <div className="p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 text-white flex items-start justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-bold bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded border border-blue-400/30">
                    {selectedVisitor.pass_id}
                  </span>
                  <span
                    className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      (selectedVisitor.approval_status || selectedVisitor.visitor_status) === 'approved'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                        : (selectedVisitor.approval_status || selectedVisitor.visitor_status) === 'rejected'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                    }`}
                  >
                    {selectedVisitor.approval_status || selectedVisitor.visitor_status}
                  </span>
                </div>
                <h3 className="text-xl font-bold mt-2">{selectedVisitor.full_name}</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {selectedVisitor.organization_name || 'Individual Visitor'} • {selectedVisitor.visitor_type || 'Guest'}
                </p>
              </div>

              <button
                onClick={() => setShowDrawer(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
              >
                <i className="bi bi-x-lg text-lg"></i>
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Section 1: Personal & Identification */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center space-x-1.5">
                  <i className="bi bi-person-lines-fill text-blue-600"></i>
                  <span>Visitor Profile & Credentials</span>
                </h4>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400">Phone Number</span>
                    <p className="font-semibold text-slate-800 font-mono mt-0.5">
                      {selectedVisitor.phone_number || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Email Address</span>
                    <p className="font-semibold text-slate-800 mt-0.5">{selectedVisitor.email || 'N/A'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Fayda / National ID</span>
                    <p className="font-semibold text-blue-700 font-mono mt-0.5">
                      {selectedVisitor.fayda_id || 'Not Provided'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Vehicle Plate</span>
                    <p className="font-semibold text-slate-800 font-mono mt-0.5">
                      {selectedVisitor.vehicle_plate || 'None (Pedestrian)'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Section 2: Destination & Host */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center space-x-1.5">
                  <i className="bi bi-building text-blue-600"></i>
                  <span>Host Tenant & Facility Destination</span>
                </h4>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400">Host Company</span>
                    <p className="font-semibold text-slate-800 mt-0.5">{selectedVisitor.tenant_name}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Building & Room</span>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {selectedVisitor.building_name || 'IT Park Campus'} • {selectedVisitor.office_number || 'Main Office'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Host Officer</span>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {selectedVisitor.host_name || 'Designated Tenant Rep'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Host Department</span>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {selectedVisitor.host_department || 'General Administration'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Section 3: Schedule & Security Checkpoint */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center space-x-1.5">
                  <i className="bi bi-clock-history text-blue-600"></i>
                  <span>Access Window & Gate Authorization</span>
                </h4>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400">Visit Date</span>
                    <p className="font-semibold text-slate-800 mt-0.5">
                      {formatDate(selectedVisitor.expected_arrival_date)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-400">Authorized Window</span>
                    <p className="font-semibold text-slate-800 font-mono mt-0.5">
                      {formatTime(selectedVisitor.expected_arrival_time)} –{' '}
                      {formatTime(selectedVisitor.expected_departure_time)}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400">Designated Clearance Gate</span>
                    <p className="font-semibold text-blue-700 mt-0.5">
                      {selectedVisitor.gate_name || 'Gate 02 (Pedestrian & Turnstile Lanes)'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Section 4: Purpose of Visit */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center space-x-1.5">
                  <i className="bi bi-card-text text-blue-600"></i>
                  <span>Official Purpose of Visit</span>
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-200">
                  {selectedVisitor.purpose_of_visit || 'No purpose description provided.'}
                </p>
              </div>

              {/* Section 5: ID Document Verification */}
              <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-2 flex items-center space-x-1.5">
                  <i className="bi bi-shield-lock-fill text-blue-600"></i>
                  <span>Fayda / Identity Verification Document</span>
                </h4>
                {selectedVisitor.id_document_url ? (
                  <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-blue-200">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center text-lg">
                        <i className="bi bi-file-earmark-person"></i>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800">
                          {selectedVisitor.id_document_url.split('/').pop() || 'visitor_document'}
                        </p>
                        <p className="text-[11px] text-slate-400">Verified identity document attachment</p>
                      </div>
                    </div>
                    <button
                      onClick={(e) => handleViewDocument(selectedVisitor, e)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center space-x-1 shadow-sm transition-all"
                    >
                      <i className="bi bi-eye"></i>
                      <span>Inspect Document</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic bg-white p-3 rounded-lg border border-slate-200">
                    No physical document uploaded during registration. Physical ID must be presented at turnstiles.
                  </p>
                )}
              </div>

              {/* Section 6: Audit Notes (if approved or rejected) */}
              {selectedVisitor.approval_notes && (
                <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 mb-2 flex items-center space-x-1.5">
                    <i className="bi bi-chat-left-text text-amber-600"></i>
                    <span>Officer Audit Notes / Justification</span>
                  </h4>
                  <p className="text-xs text-amber-900 bg-white p-3 rounded-lg border border-amber-200">
                    {selectedVisitor.approval_notes}
                  </p>
                </div>
              )}
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                onClick={() => setShowDrawer(false)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-600 hover:bg-white transition-all"
              >
                Close Panel
              </button>

              {(selectedVisitor.approval_status || selectedVisitor.visitor_status) === 'pending' && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={(e) => openRejectModal(selectedVisitor, e)}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-sm transition-all"
                  >
                    <i className="bi bi-x-circle"></i>
                    <span>Decline Request</span>
                  </button>
                  <button
                    onClick={(e) => openApproveModal(selectedVisitor, e)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-sm transition-all"
                  >
                    <i className="bi bi-check-circle"></i>
                    <span>Approve Pass</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Action Modal (Approve / Reject) */}
      {actionModal.show && actionModal.visitor && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div
              className={`p-6 text-white ${
                actionModal.action === 'approve'
                  ? 'bg-gradient-to-r from-emerald-700 to-teal-800'
                  : 'bg-gradient-to-r from-rose-700 to-red-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-xl">
                    <i className={`bi ${actionModal.action === 'approve' ? 'bi-shield-check' : 'bi-shield-x'}`}></i>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">
                      {actionModal.action === 'approve' ? 'Authorize Visitor Clearance' : 'Decline Visitor Access'}
                    </h3>
                    <p className="text-xs text-white/80">
                      Pass #{actionModal.visitor.pass_id} • {actionModal.visitor.full_name}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActionModal((p) => ({ ...p, show: false }))}
                  className="text-white/70 hover:text-white p-1"
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4">
              {actionModal.error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-start space-x-2">
                  <i className="bi bi-exclamation-octagon text-rose-600 mt-0.5"></i>
                  <span>{actionModal.error}</span>
                </div>
              )}

              {actionModal.action === 'approve' ? (
                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                  <p className="font-semibold mb-1">Tenant Clearance Confirmation:</p>
                  <p>
                    By approving, you authorize campus entry for <strong>{actionModal.visitor.full_name}</strong> to{' '}
                    <strong>{actionModal.visitor.tenant_name}</strong> on{' '}
                    <strong>{formatDate(actionModal.visitor.expected_arrival_date)}</strong>. A cryptographically signed
                    turnstile QR pass will be issued immediately to the public requester.
                  </p>
                </div>
              ) : (
                <div className="p-4 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-900 leading-relaxed">
                  <p className="font-semibold mb-1">Mandatory Security Justification:</p>
                  <p>
                    Declining visitor clearance requires an explicit audit reason. This explanation is recorded in the
                    visitor timeline and communicated to the public requester.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  {actionModal.action === 'approve'
                    ? 'Clearance Notes / Instructions (Optional)'
                    : 'Reason for Declining (Mandatory)'}
                </label>
                <textarea
                  value={actionModal.notes}
                  onChange={(e) => setActionModal((p) => ({ ...p, notes: e.target.value, error: '' }))}
                  placeholder={
                    actionModal.action === 'approve'
                      ? 'e.g. Approved. Host officer notified. Escort required in Datacenter Area.'
                      : 'e.g. Host officer unavailable during this time window; please re-submit for tomorrow.'
                  }
                  rows={3}
                  className="w-full text-xs p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white transition-all text-slate-800"
                ></textarea>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end space-x-3">
              <button
                onClick={() => setActionModal((p) => ({ ...p, show: false }))}
                disabled={actionModal.loading}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-600 hover:bg-white transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleActionSubmit}
                disabled={actionModal.loading}
                className={`px-5 py-2 text-white text-xs font-semibold rounded-xl shadow-sm transition-all flex items-center space-x-1.5 ${
                  actionModal.action === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {actionModal.loading ? (
                  <>
                    <i className="bi bi-arrow-clockwise animate-spin"></i>
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <i className={`bi ${actionModal.action === 'approve' ? 'bi-check-lg' : 'bi-x-lg'}`}></i>
                    <span>{actionModal.action === 'approve' ? 'Authorize Access' : 'Decline Access'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Inspection Lightbox / Modal */}
      {docModal.show && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <i className="bi bi-file-earmark-person-fill text-blue-400 text-xl"></i>
                <div>
                  <h4 className="font-bold text-sm">Identity Document Verification</h4>
                  <p className="text-[11px] text-slate-300">
                    Visitor: {docModal.visitor?.full_name} • Pass #{docModal.visitor?.pass_id}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {docModal.blobUrl && (
                  <a
                    href={docModal.blobUrl}
                    download={`visitor-id-${docModal.visitor?.pass_id}`}
                    className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center space-x-1 transition-all"
                  >
                    <i className="bi bi-download"></i>
                    <span>Download</span>
                  </a>
                )}
                <button onClick={closeDocModal} className="text-slate-400 hover:text-white p-1">
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>
            </div>

            {/* Document Body */}
            <div className="flex-1 overflow-auto p-4 bg-slate-100 flex items-center justify-center min-h-[350px]">
              {docModal.loading ? (
                <div className="text-center text-slate-500">
                  <i className="bi bi-arrow-clockwise text-3xl animate-spin text-blue-600 mb-2"></i>
                  <p className="text-xs">Fetching authorized identity credential...</p>
                </div>
              ) : docModal.error ? (
                <div className="p-6 bg-white rounded-xl border border-rose-200 text-center max-w-md">
                  <i className="bi bi-shield-x text-3xl text-rose-600 mb-2"></i>
                  <h5 className="font-semibold text-slate-800 text-sm">Access Restricted</h5>
                  <p className="text-xs text-slate-500 mt-1">{docModal.error}</p>
                </div>
              ) : docModal.blobUrl ? (
                docModal.contentType.includes('image') ? (
                  <img
                    src={docModal.blobUrl}
                    alt="Visitor National ID"
                    className="max-h-[75vh] w-auto max-w-full rounded-lg shadow-md object-contain"
                  />
                ) : (
                  <iframe
                    src={docModal.blobUrl}
                    title="Visitor ID PDF"
                    className="w-full h-[70vh] rounded-lg border border-slate-300"
                  />
                )
              ) : (
                <p className="text-xs text-slate-400">No document content available.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VisitorApprovalsTab;
