/**
 * Request Detail Drawer Component
 * Comprehensive slide-over panel displaying real-time visitor details, approval audit trail,
 * and actionable controls for cancellation, rescheduling, and permitted editing.
 * Ethiopian IT Park Corporation (EITPC) - VMMS Public Portal
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Building2,
  Calendar,
  Clock,
  ShieldCheck,
  FileText,
  Download,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Edit3,
  CalendarClock,
  Ban,
  Car,
  Laptop,
  Check,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Info,
  QrCode,
  Users,
  Package
} from 'lucide-react';
import publicRequestService from '../services/publicRequestService';

export default function RequestDetailDrawer({
  isOpen,
  requestId,
  onClose,
  onActionSuccess,
  showToast
}) {
  const [loading, setLoading] = useState(false);
  const [requestData, setRequestData] = useState(null);
  const [error, setError] = useState(null);

  // Sub-modal states
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);

  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [rescheduleData, setRescheduleData] = useState({
    visit_date: '',
    arrival_time: '',
    departure_time: '',
    reason: ''
  });
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    phone: '',
    email: '',
    declared_equipment: '',
    special_notes: '',
    vehicle_registration: '',
    purpose: ''
  });
  const [editLoading, setEditLoading] = useState(false);

  // Document download loading
  const [docLoading, setDocLoading] = useState(false);

  // LMS Service Desk states
  const [lmsSyncing, setLmsSyncing] = useState(false);
  const [lmsFilesUploading, setLmsFilesUploading] = useState(false);
  const [isApptModalOpen, setIsApptModalOpen] = useState(false);
  const [apptForm, setApptForm] = useState({ appointment_date: '', appointment_time: '10:00', status_reason: '' });
  const [apptSaving, setApptSaving] = useState(false);

  // Fetch request details whenever drawer opens or requestId changes
  useEffect(() => {
    if (isOpen && requestId) {
      loadRequestDetails();
    } else {
      setRequestData(null);
      setError(null);
    }
  }, [isOpen, requestId]);

  const loadRequestDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await publicRequestService.getRequestById(requestId);
      if (res.success && res.data) {
        setRequestData(res.data);
        // Pre-fill edit and reschedule forms
        setEditFormData({
          phone: res.data.phone || '',
          email: res.data.email || '',
          declared_equipment: res.data.declared_equipment || '',
          special_notes: res.data.special_notes || '',
          vehicle_registration: res.data.vehicle_registration || '',
          purpose: res.data.purpose || ''
        });
        const vDate = res.data.visit_date ? res.data.visit_date.substring(0, 10) : '';
        setRescheduleData({
          visit_date: vDate,
          arrival_time: res.data.arrival_time ? res.data.arrival_time.substring(0, 5) : '09:00',
          departure_time: res.data.departure_time ? res.data.departure_time.substring(0, 5) : '17:00',
          reason: ''
        });
        setApptForm({
          appointment_date: vDate,
          appointment_time: res.data.arrival_time ? res.data.arrival_time.substring(0, 5) : '10:00',
          status_reason: res.data.purpose || ''
        });
      } else {
        setError(res.message || 'Failed to load request details');
      }
    } catch (err) {
      console.error('Error fetching request details:', err);
      setError(err.response?.data?.message || 'Error loading request details');
    } finally {
      setLoading(false);
    }
  };

  // Handle Cancel Submission
  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    setCancelLoading(true);
    try {
      const res = await publicRequestService.cancelRequest(requestId, cancelReason);
      if (res.success) {
        if (showToast) showToast('Visitor request cancelled successfully.', 'success');
        setIsCancelModalOpen(false);
        setCancelReason('');
        await loadRequestDetails();
        if (onActionSuccess) onActionSuccess();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to cancel request.';
      if (showToast) showToast(msg, 'error');
    } finally {
      setCancelLoading(false);
    }
  };

  // Handle Reschedule Submission
  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    setRescheduleError('');
    setRescheduleLoading(true);
    try {
      const res = await publicRequestService.rescheduleRequest(requestId, rescheduleData);
      if (res.success) {
        if (showToast) showToast(res.message || 'Visit rescheduled successfully.', 'success');
        setIsRescheduleModalOpen(false);
        await loadRequestDetails();
        if (onActionSuccess) onActionSuccess();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to reschedule visit.';
      setRescheduleError(msg);
      if (showToast) showToast(msg, 'error');
    } finally {
      setRescheduleLoading(false);
    }
  };

  // Handle Edit Submission
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    try {
      const res = await publicRequestService.updateRequest(requestId, editFormData);
      if (res.success) {
        if (showToast) showToast(res.message || 'Visitor details updated.', 'success');
        setIsEditModalOpen(false);
        await loadRequestDetails();
        if (onActionSuccess) onActionSuccess();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update visitor details.';
      if (showToast) showToast(msg, 'error');
    } finally {
      setEditLoading(false);
    }
  };

  // Handle Document Download
  const handleDownloadDoc = async () => {
    setDocLoading(true);
    try {
      const blob = await publicRequestService.downloadDocument(requestId);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `ID_Document_${requestData?.visitor_number || requestId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading document:', err);
      if (showToast) showToast('Failed to download document.', 'error');
    } finally {
      setDocLoading(false);
    }
  };

  // Sync with LMS Service Desk
  const handleLmsSync = async () => {
    setLmsSyncing(true);
    try {
      const res = await publicRequestService.syncWithLms(requestId);
      if (res.success) {
        if (showToast) showToast(res.message || 'Synced with LMS Service Desk.', 'success');
        await loadRequestDetails();
        if (onActionSuccess) onActionSuccess();
      }
    } catch (err) {
      if (showToast) showToast(err.response?.data?.message || 'LMS sync failed.', 'error');
    } finally {
      setLmsSyncing(false);
    }
  };

  // Upload supporting attachments to LMS issue
  const handleLmsAttachmentsUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setLmsFilesUploading(true);
    try {
      const res = await publicRequestService.uploadLmsAttachments(requestId, files);
      if (res.success) {
        if (showToast) showToast('Attachments uploaded to LMS Service Desk.', 'success');
        await loadRequestDetails();
      }
    } catch (err) {
      if (showToast) showToast(err.response?.data?.message || 'Failed to upload LMS attachments.', 'error');
    } finally {
      setLmsFilesUploading(false);
      e.target.value = '';
    }
  };

  // Schedule LMS Appointment
  const handleScheduleLmsAppt = async (e) => {
    e.preventDefault();
    setApptSaving(true);
    try {
      const res = await publicRequestService.createLmsAppointment(requestId, apptForm);
      if (res.success) {
        if (showToast) showToast(res.message || 'LMS appointment scheduled.', 'success');
        setIsApptModalOpen(false);
        await loadRequestDetails();
        if (onActionSuccess) onActionSuccess();
      }
    } catch (err) {
      if (showToast) showToast(err.response?.data?.message || 'Failed to schedule appointment.', 'error');
    } finally {
      setApptSaving(false);
    }
  };

  if (!isOpen) return null;

  const status = requestData?.status || 'pending';
  const isCancellable = ['pre_registered', 'pending', 'approved'].includes(status);
  const isReschedulable = ['pre_registered', 'pending', 'approved'].includes(status);
  const isEditable = ['pre_registered', 'pending'].includes(status);

  // Status badge helper
  const renderStatusBadge = (st) => {
    switch (st) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Approved & Active
          </span>
        );
      case 'checked_in':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
            Checked In (On-Site)
          </span>
        );
      case 'checked_out':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            <Check className="w-3.5 h-3.5 text-slate-500" />
            Checked Out
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-300">
            <Ban className="w-3.5 h-3.5 text-gray-500" />
            Cancelled
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            Rejected
          </span>
        );
      case 'pre_registered':
      case 'pending':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            Pending Host Review
          </span>
        );
    }
  };

  // Timeline icon helper
  const getTimelineIcon = (action) => {
    switch (action) {
      case 'request_submitted':
        return <FileText className="w-4 h-4 text-blue-600" />;
      case 'approved':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'rejected':
        return <XCircle className="w-4 h-4 text-rose-600" />;
      case 'rescheduled':
        return <CalendarClock className="w-4 h-4 text-amber-600" />;
      case 'details_updated':
        return <Edit3 className="w-4 h-4 text-indigo-600" />;
      case 'cancelled':
        return <Ban className="w-4 h-4 text-slate-500" />;
      case 'check_in':
        return <ShieldCheck className="w-4 h-4 text-indigo-600" />;
      case 'check_out':
        return <Check className="w-4 h-4 text-slate-600" />;
      default:
        return <Info className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-2xl bg-white shadow-2xl flex flex-col transform transition-transform animate-in slide-in-from-right duration-300">
          
          {/* Top Bar */}
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900 font-mono">
                    {requestData?.visitor_number || `REQ-${requestId}`}
                  </h2>
                  {requestData && renderStatusBadge(requestData.status)}
                </div>
                <p className="text-xs text-slate-500">
                  Visitor Clearance Request Details & Audit Trail
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Action Header Buttons */}
          {requestData && (
            <div className="px-6 py-2.5 bg-slate-100/70 border-b border-slate-200 flex items-center justify-between gap-2 overflow-x-auto">
              <div className="flex items-center gap-2">
                {isEditable && (
                  <button
                    onClick={() => setIsEditModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 shadow-xs transition"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Edit Details</span>
                  </button>
                )}
                {isReschedulable && (
                  <button
                    onClick={() => setIsRescheduleModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 shadow-xs transition"
                  >
                    <CalendarClock className="w-3.5 h-3.5 text-amber-600" />
                    <span>Reschedule</span>
                  </button>
                )}
              </div>

              {isCancellable && (
                <button
                  onClick={() => setIsCancelModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg border border-rose-200 transition"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Cancel Request</span>
                </button>
              )}
            </div>
          )}

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
                <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
                <p className="text-sm font-medium text-slate-600">Loading visitor request details...</p>
              </div>
            ) : error ? (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <p className="font-semibold">Unable to load details</p>
                  <p className="text-xs text-rose-700 mt-0.5">{error}</p>
                </div>
              </div>
            ) : requestData ? (
              <>
                {/* Gate Pass QR Code & Live Clearance Card */}
                {(requestData.qr_code_url || requestData.qr_code) && (
                  <div className={`p-4 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${
                    requestData.status === 'approved' || requestData.status === 'checked_in'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : requestData.status === 'rejected' || requestData.status === 'cancelled' || requestData.status === 'expired'
                        ? 'bg-rose-50 border-rose-200 text-rose-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 font-extrabold uppercase tracking-wider">
                        <QrCode className="w-4 h-4 shrink-0" />
                        <span>
                          {requestData.clearance?.clearance_label ||
                            (requestData.status === 'approved'
                              ? 'Allowed to Enter — Gate Pass Active'
                              : requestData.status === 'checked_in'
                                ? 'Checked In — Active Campus Badge'
                                : requestData.status === 'rejected'
                                  ? 'Declined — Entry Not Allowed'
                                  : 'Pending Approval — Gate Pass QR Ready')}
                        </span>
                      </div>
                      <p className="text-[11px] opacity-90">
                        {requestData.clearance?.schedule_message ||
                          'Present this QR pass at the ITPC gate for instant status verification and check-in/out.'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {requestData.gate_pass_code && (
                          <span className="px-2 py-0.5 rounded bg-white/80 font-mono text-[11px] font-bold border border-black/10">
                            Pass: {requestData.gate_pass_code}
                          </span>
                        )}
                        {requestData.badge_number && (
                          <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-[11px] font-bold">
                            Badge: {requestData.badge_number}
                          </span>
                        )}
                        <a
                          href={requestData.qr_code_url || requestData.qr_code}
                          download={`EITPC-Pass-${requestData.visitor_number}.png`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white text-slate-900 text-[11px] font-bold border border-black/10 hover:bg-slate-50"
                        >
                          <Download className="w-3 h-3" />
                          <span>Save QR</span>
                        </a>
                      </div>
                    </div>
                    <img
                      src={requestData.qr_code_url || requestData.qr_code}
                      alt="Gate Pass QR Code"
                      className="w-28 h-28 rounded-xl bg-white p-1.5 border border-black/10 shrink-0"
                    />
                  </div>
                )}

                {/* Section 1: Visitor Profile */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
                    <User className="w-4 h-4 text-blue-600" />
                    <span>Visitor Identity & Contact</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Full Name</span>
                      <span className="font-semibold text-slate-800">{requestData.name}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Visit Type</span>
                      <span className="font-semibold text-slate-800">
                        {requestData.is_self_visit ? 'Self (Requester)' : 'Guest / Delegate'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Mobile Phone</span>
                      <span className="font-mono text-slate-800">{requestData.phone || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Email Address</span>
                      <span className="font-mono text-slate-800">{requestData.email || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Company / Organization</span>
                      <span className="font-semibold text-slate-800">{requestData.company || 'External Delegate'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Identification</span>
                      <span className="font-mono text-slate-800">
                        {requestData.id_type ? `${requestData.id_type.toUpperCase()}: ` : ''}{requestData.id_number || 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section 2: Destination & Host */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
                    <Building2 className="w-4 h-4 text-blue-600" />
                    <span>
                      {requestData.destination_type === 'itpc_admin'
                        ? 'Destination: ITPC Administration (LMS)'
                        : 'Destination & Host Tenant'}
                    </span>
                  </div>
                  {requestData.destination_type === 'itpc_admin' ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-slate-400 block text-[11px]">Target Office / Desk</span>
                          <span className="font-bold text-slate-900">
                            {requestData.lms_send_to_ceo
                              ? 'ITPC CEO Office'
                              : requestData.lms_officer_name || 'ITPC Administration Desk'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">LMS Tracking Code</span>
                          <span className="font-mono font-bold text-indigo-700">
                            {requestData.lms_issue_code || 'Pending LMS Sync'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">LMS Ticket Status</span>
                          <span className="font-semibold text-slate-800">
                            {requestData.lmsIssue?.status || requestData.lms_status || 'Pending'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">Queue Rank / Appointment</span>
                          <span className="font-semibold text-slate-800">
                            Rank #{requestData.lmsIssue?.queue_position ?? requestData.lms_queue_position ?? '—'}
                            {requestData.lms_appointment_code ? ` • ${requestData.lms_appointment_code}` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={handleLmsSync}
                          disabled={lmsSyncing}
                          className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-semibold flex items-center gap-1.5"
                        >
                          <RefreshCw className={`w-3 h-3 ${lmsSyncing ? 'animate-spin' : ''}`} />
                          <span>{requestData.lms_issue_code ? 'Sync Live LMS Status' : 'Push to LMS Now'}</span>
                        </button>

                        {!requestData.lms_appointment_code && (
                          <button
                            type="button"
                            onClick={() => setIsApptModalOpen(true)}
                            className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-semibold flex items-center gap-1.5"
                          >
                            <Calendar className="w-3 h-3" />
                            <span>Book LMS Appointment</span>
                          </button>
                        )}

                        {requestData.lms_issue_code && (
                          <label className="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold cursor-pointer flex items-center gap-1.5">
                            <FileText className="w-3 h-3" />
                            <span>{lmsFilesUploading ? 'Uploading...' : 'Attach Files to LMS (Max 5)'}</span>
                            <input
                              type="file"
                              multiple
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={handleLmsAttachmentsUpload}
                              disabled={lmsFilesUploading}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Host Tenant</span>
                        <span className="font-bold text-slate-900">{requestData.tenant_name || 'Tenant Company'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Facility Location</span>
                        <span className="font-semibold text-slate-800">
                          {requestData.tenant_building || 'Main Campus'} {requestData.tenant_floor ? `• Floor ${requestData.tenant_floor}` : ''}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Host Officer / Contact</span>
                        <span className="font-semibold text-slate-800">{requestData.host_name || 'Designated Security Liaison'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Host Contact Details</span>
                        <span className="text-slate-600 font-mono">
                          {requestData.host_email || requestData.host_phone || 'Tenant Desk'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 3: Schedule & Gate */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    <span>Schedule & Gate Protocols</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Visit Date</span>
                      <span className="font-bold text-slate-900">
                        {requestData.visit_date ? requestData.visit_date.substring(0, 10) : 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Access Window</span>
                      <span className="font-semibold text-slate-800">
                        {requestData.arrival_time ? requestData.arrival_time.substring(0, 5) : '08:00'} - {requestData.departure_time ? requestData.departure_time.substring(0, 5) : '17:00'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Designated Gate</span>
                      <span className="font-semibold text-slate-800">{requestData.designated_gate || 'Gate 02 (Commercial & High-Tech)'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Access Category</span>
                      <span className="font-semibold text-slate-800 capitalize">{requestData.access_category || 'General Visitor'}</span>
                    </div>
                    {requestData.vehicle_registration && (
                      <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="flex items-center gap-2">
                          <Car className="w-4 h-4 text-slate-600" />
                          <span className="text-xs text-slate-600">Vehicle Plate:</span>
                          <span className="font-mono font-bold text-xs text-slate-900">{requestData.vehicle_registration}</span>
                          {requestData.vehicle_details && (
                            <span className="text-[11px] text-slate-500">({requestData.vehicle_details})</span>
                          )}
                        </div>
                        {Boolean(requestData.parking_requested) && (
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
                            Parking: {requestData.parking_zone || 'Requested'}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Accompanying Group Visitors */}
                {Array.isArray(requestData.group_visitors) && requestData.group_visitors.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
                        <Users className="w-4 h-4 text-blue-600" />
                        <span>Visitors List ({requestData.group_visitors.length})</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {requestData.group_visitors.map((person, idx) => (
                        <div key={person.id || idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs flex items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-slate-900">
                              {person.full_name}
                              {person.is_primary ? (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">Primary</span>
                              ) : null}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {person.organization || 'External'} • {(person.id_type || 'ID').toUpperCase()}: <span className="font-mono">{person.id_number}</span>
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold capitalize text-slate-600">
                            {person.check_in_status || 'pending'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Structured Declared Materials */}
                {Array.isArray(requestData.materials) && requestData.materials.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
                      <Package className="w-4 h-4 text-blue-600" />
                      <span>Declared Materials ({requestData.materials.length})</span>
                    </div>
                    <div className="space-y-1.5">
                      {requestData.materials.map((mat, idx) => (
                        <div key={mat.id || idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs flex items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-slate-900">
                              {mat.item_name} ({mat.quantity} {mat.measurement})
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {mat.category} {mat.serial_number ? `• S/N: ${mat.serial_number}` : ''} • {mat.is_returnable ? 'Returnable' : 'Non-Returnable'}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold capitalize text-slate-600">
                            {mat.gate_status || 'declared'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Section 4: Purpose & Equipment */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
                    <Laptop className="w-4 h-4 text-blue-600" />
                    <span>Purpose & Declared Equipment</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Purpose Category</span>
                      <span className="font-semibold text-slate-800 capitalize">
                        {requestData.purpose_category || requestData.purpose || 'Official Business'}
                      </span>
                    </div>
                    {requestData.declared_equipment && (
                      <div>
                        <span className="text-slate-400 block text-[11px]">Declared Materials / Assets</span>
                        <span className="text-slate-700 bg-slate-50 border border-slate-200 rounded p-2 block mt-0.5 font-mono text-[11px]">
                          {requestData.declared_equipment}
                        </span>
                      </div>
                    )}
                    {requestData.special_notes && (
                      <div>
                        <span className="text-slate-400 block text-[11px]">Special Instructions / Notes</span>
                        <span className="text-slate-600 italic block mt-0.5">
                          {requestData.special_notes}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section 5: Verification Document */}
                {requestData.id_document_path && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Stored Verification Document</p>
                        <p className="text-[11px] text-slate-400">Encrypted national ID or corporate authorization PDF/Image</p>
                      </div>
                    </div>
                    <button
                      onClick={handleDownloadDoc}
                      disabled={docLoading}
                      className="px-3 py-1.5 border border-slate-200 hover:border-blue-400 bg-white hover:bg-blue-50/50 text-slate-700 hover:text-blue-700 text-xs font-semibold rounded-lg shadow-xs transition flex items-center gap-1.5"
                    >
                      {docLoading ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>Download</span>
                    </button>
                  </div>
                )}

                {/* Section 6: Approval Workflow & Activity Timeline */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider">
                      <Clock className="w-4 h-4 text-blue-600" />
                      <span>Authorization & Audit Timeline</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {requestData.timeline?.length || 0} events recorded
                    </span>
                  </div>

                  {/* Stepper Timeline */}
                  <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {requestData.timeline && requestData.timeline.length > 0 ? (
                      requestData.timeline.map((item, idx) => (
                        <div key={item.id || idx} className="relative group">
                          {/* Dot / Icon */}
                          <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-white border border-slate-300 flex items-center justify-center shadow-xs">
                            {getTimelineIcon(item.action)}
                          </div>
                          <div className="text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900 capitalize">
                                {item.action.replace('_', ' ')}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {item.created_at ? new Date(item.created_at).toLocaleString() : ''}
                              </span>
                            </div>
                            <p className="text-slate-600 text-xs mt-0.5">
                              {item.description}
                            </p>
                            {item.location && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                                <MapPin className="w-3 h-3" />
                                {item.location}
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 italic">No timeline entries recorded yet.</p>
                    )}
                  </div>
                </div>

              </>
            ) : null}
          </div>

          {/* Drawer Footer */}
          <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono text-[11px]">Protected by INSA Cybersecurity Protocols</span>
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold rounded-lg transition"
            >
              Close
            </button>
          </div>

        </div>
      </div>

      {/* SUB-MODAL 1: Cancel Request Modal */}
      {isCancelModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <Ban className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">Cancel Visitor Request</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 mb-4">
              Are you sure you want to cancel request <strong>{requestData?.visitor_number}</strong>? 
              Any active gate clearance credentials associated with this request will be immediately revoked.
            </p>

            <form onSubmit={handleCancelSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Cancellation (Optional)
                </label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Meeting rescheduled, delegate cannot attend..."
                  rows={3}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(false)}
                  disabled={cancelLoading}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
                >
                  Keep Request
                </button>
                <button
                  type="submit"
                  disabled={cancelLoading}
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition flex items-center gap-1.5"
                >
                  {cancelLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Cancelling...</span>
                    </>
                  ) : (
                    <span>Confirm Cancellation</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUB-MODAL 2: Reschedule Visit Modal */}
      {isRescheduleModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <CalendarClock className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Reschedule Visit</h3>
                  <p className="text-xs text-slate-500 font-mono">{requestData?.visitor_number}</p>
                </div>
              </div>
              <button
                onClick={() => setIsRescheduleModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Statutory Lead-time Notice */}
            <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-amber-900 text-xs mb-4 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <Info className="w-4 h-4 text-amber-700" />
                <span>Statutory 2-Hour Lead Time Protocol</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Rescheduled visits must be at least 120 minutes (2 hours) in advance according to Ethiopian Time (EAT, UTC+3).
                {requestData?.status === 'approved' && (
                  <strong className="block mt-1 text-amber-800">
                    Note: Rescheduling an approved visit resets clearance to pending for host re-approval.
                  </strong>
                )}
              </p>
            </div>

            {rescheduleError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs mb-4 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{rescheduleError}</span>
              </div>
            )}

            <form onSubmit={handleRescheduleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Visit Date (Gregorian YYYY-MM-DD) *
                </label>
                <input
                  type="date"
                  required
                  value={rescheduleData.visit_date}
                  onChange={(e) => setRescheduleData({ ...rescheduleData, visit_date: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Arrival Time (24h) *
                  </label>
                  <input
                    type="time"
                    required
                    value={rescheduleData.arrival_time}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, arrival_time: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Departure Time (24h)
                  </label>
                  <input
                    type="time"
                    value={rescheduleData.departure_time}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, departure_time: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Rescheduling
                </label>
                <textarea
                  value={rescheduleData.reason}
                  onChange={(e) => setRescheduleData({ ...rescheduleData, reason: e.target.value })}
                  placeholder="e.g. Host requested new time, flight delay..."
                  rows={2}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRescheduleModalOpen(false)}
                  disabled={rescheduleLoading}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rescheduleLoading}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition flex items-center gap-1.5"
                >
                  {rescheduleLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Validating & Updating...</span>
                    </>
                  ) : (
                    <span>Confirm Reschedule</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUB-MODAL 3: Edit Details Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Edit3 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Edit Visitor Details</h3>
                  <p className="text-xs text-slate-500 font-mono">{requestData?.visitor_number} (Pending)</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={editFormData.phone}
                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vehicle Plate Registration (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Code 2-B83104 AA"
                  value={editFormData.vehicle_registration}
                  onChange={(e) => setEditFormData({ ...editFormData, vehicle_registration: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 uppercase font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Purpose of Visit
                </label>
                <input
                  type="text"
                  value={editFormData.purpose}
                  onChange={(e) => setEditFormData({ ...editFormData, purpose: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Declared Equipment / Materials
                </label>
                <textarea
                  value={editFormData.declared_equipment}
                  onChange={(e) => setEditFormData({ ...editFormData, declared_equipment: e.target.value })}
                  placeholder="e.g. Dell XPS Laptop S/N: 9812-B, Fluke Multimeter..."
                  rows={2}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Special Notes
                </label>
                <textarea
                  value={editFormData.special_notes}
                  onChange={(e) => setEditFormData({ ...editFormData, special_notes: e.target.value })}
                  placeholder="Additional notes for security desk or host..."
                  rows={2}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  disabled={editLoading}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition flex items-center gap-1.5"
                >
                  {editLoading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUB-MODAL 4: Book LMS Appointment */}
      {isApptModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-slate-900">Schedule LMS Appointment</h3>
              <button onClick={() => setIsApptModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleScheduleLmsAppt} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Appointment Date</label>
                <input
                  type="date"
                  required
                  value={apptForm.appointment_date}
                  onChange={(e) => setApptForm({ ...apptForm, appointment_date: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Appointment Time</label>
                <input
                  type="time"
                  required
                  value={apptForm.appointment_time}
                  onChange={(e) => setApptForm({ ...apptForm, appointment_time: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason / Notes</label>
                <textarea
                  rows={2}
                  value={apptForm.status_reason}
                  onChange={(e) => setApptForm({ ...apptForm, status_reason: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsApptModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={apptSaving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                >
                  {apptSaving ? 'Scheduling...' : 'Confirm Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
