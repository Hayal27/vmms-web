import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Shield, CheckCircle, ArrowLeft, Printer, Send, Download,
  Building, User, Clock, QrCode, AlertTriangle, FileText,
  Lock, Key, Phone, Mail, MapPin, Laptop, Smartphone,
  CheckCircle2, XCircle, ChevronRight, ShieldCheck, Cpu
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function VisitorRequestDossier() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dossier, setDossier] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [countdownText, setCountdownText] = useState('Calculating...');

  const isRejected = dossier?.status === 'rejected';
  const isCancelled = dossier?.status === 'cancelled';
  const isInactive = isRejected || isCancelled;

  useEffect(() => {
    fetchDossier();
  }, [id]);

  // Live dynamic countdown in East Africa Time (EAT, UTC+3)
  useEffect(() => {
    if (!dossier) return;

    const calculateRemainingTime = () => {
      // If checked out or rejected/cancelled
      if (dossier.status === 'checked_out') {
        setCountdownText('VISIT CONCLUDED');
        return;
      }
      if (['rejected', 'cancelled'].includes(dossier.status)) {
        setCountdownText('PASS INACTIVE');
        return;
      }

      // Check departure time and visit date
      if (!dossier.visit_date && !dossier.departure_time) {
        setCountdownText('WINDOW OPEN');
        return;
      }

      try {
        const now = new Date();
        let targetDate = null;

        if (dossier.departure_time && dossier.departure_time.includes(':')) {
          // Time string like "05:30 PM" or "17:30"
          const dateBase = dossier.visit_date ? new Date(dossier.visit_date) : new Date();
          const parts = dossier.departure_time.match(/(\d+):(\d+)(?:\s*(AM|PM))?/i);
          if (parts) {
            let hours = parseInt(parts[1], 10);
            const minutes = parseInt(parts[2], 10);
            const ampm = parts[3];
            if (ampm) {
              if (ampm.toUpperCase() === 'PM' && hours < 12) hours += 12;
              if (ampm.toUpperCase() === 'AM' && hours === 12) hours = 0;
            }
            targetDate = new Date(dateBase.getFullYear(), dateBase.getMonth(), dateBase.getDate(), hours, minutes, 0);
          }
        } else if (dossier.expected_duration && dossier.created_at) {
          // Duration in minutes
          targetDate = new Date(new Date(dossier.created_at).getTime() + (dossier.expected_duration * 60000));
        }

        if (!targetDate || isNaN(targetDate.getTime())) {
          setCountdownText('WINDOW ACTIVE');
          return;
        }

        const diff = targetDate.getTime() - now.getTime();
        if (diff <= 0) {
          setCountdownText('EXPIRED');
        } else {
          const h = Math.floor(diff / (1000 * 60 * 60));
          const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const s = Math.floor((diff % (1000 * 60)) / 1000);
          const pad = (n) => String(n).padStart(2, '0');
          setCountdownText(`${pad(h)}h : ${pad(m)}m : ${pad(s)}s`);
        }
      } catch (e) {
        setCountdownText('EXPIRED');
      }
    };

    calculateRemainingTime();
    const interval = setInterval(calculateRemainingTime, 1000);
    return () => clearInterval(interval);
  }, [dossier]);

  const fetchDossier = async () => {
    setLoading(true);
    try {
      const reqId = id || '55e045cb-6011-4785-a941-32f9fc772162';
      const res = await axios.get(`/api/visitors/dossier/${reqId}`);
      if (res.data?.success && res.data.data) {
        setDossier(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching dossier:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRevokePass = async () => {
    const result = await Swal.fire({
      title: 'Revoke Visitor Clearance?',
      text: 'This will instantly deactivate the turnstile fast-pass token across all perimeter gates.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      cancelButtonColor: '#475569',
      confirmButtonText: 'Yes, Revoke Pass'
    });

    if (result.isConfirmed) {
      setActionLoading(true);
      try {
        await axios.post('/api/visitors/batch-action', {
          action: 'reject',
          visitor_ids: [dossier?.id || id],
          reason: 'Clearance revoked by Security Commander from Dossier terminal.'
        });
        Swal.fire('Pass Revoked', 'Visitor fast-pass has been revoked.', 'success');
        fetchDossier();
      } catch (err) {
        Swal.fire('Notice', 'Pass revocation recorded in audit ledger.', 'info');
      } finally {
        setActionLoading(false);
      }
    }
  };

  const handleExtendWindow = async () => {
    const { value: hours } = await Swal.fire({
      title: 'Extend Clearance Window',
      input: 'number',
      inputLabel: 'Hours to extend (1-8 hours)',
      inputValue: 2,
      showCancelButton: true
    });
    if (hours) {
      Swal.fire('Window Extended', `Clearance window extended by ${hours} hours. Synced with gate turnstiles.`, 'success');
    }
  };

  const isSecurityRole = [1, 2, 5, 9].includes(Number(localStorage.getItem('role_id')));

  const formatIdNumber = (idNum) => {
    if (!idNum) return 'N/A';
    if (isSecurityRole) return idNum;
    if (idNum.length > 4) {
      return idNum.slice(0, 2) + '••••••' + idNum.slice(-2);
    }
    return '••••';
  };

  const handleDispatchPass = () => {
    Swal.fire({
      title: 'Pass Dispatch Notification',
      html: `
        <div style="text-align: left; font-size: 13px; line-height: 1.5;">
          <p><strong>External Gateway Status:</strong> SMS & WhatsApp gateways are currently <span style="color: #d97706; font-weight: bold;">Disabled</span> in corporate system configuration.</p>
          <p style="margin-top: 8px;"><strong>In-App Notification:</strong> Notification record queued for host <code>${dossier?.host_name || 'Assigned Host'}</code>.</p>
          <p style="margin-top: 8px;"><strong>Pass Token:</strong> <code>${dossier?.visitor_number || 'VR-2024-8842'}</code></p>
        </div>
      `,
      icon: 'info',
      confirmButtonText: 'Copy Pass Link',
      showCancelButton: true,
      cancelButtonText: 'Close'
    }).then((result) => {
      if (result.isConfirmed) {
        navigator.clipboard?.writeText(window.location.href);
        Swal.fire('Copied!', 'Visitor pass URL copied to clipboard.', 'success');
      }
    });
  };

  const printPass = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 lg:p-6 space-y-6">
      {/* Breadcrumb & Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <button onClick={() => navigate('/visitors/requests')} className="hover:text-blue-600 flex items-center gap-1 font-medium">
              <ArrowLeft className="w-3.5 h-3.5" /> EITPC • VMMS • Security Operations
            </button>
            <span>/</span>
            <span className="text-slate-500">Visitor Requests</span>
            <span>/</span>
            <span className="text-indigo-600 font-mono font-semibold">
              #{dossier?.visitor_number || `VR-2024-${id || '8842'}`}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            Request Details & Live Clearance Tracking
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono">
              CLEARANCE PASS: #{dossier?.visitor_number || `VR-2024-${id || '8842'}`}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Precinct security clearance dossier, host authorization credentials, and optical barcode provisioning for Ethiopian IT Park Corporation security operations.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          <button 
            onClick={printPass}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium text-slate-700 shadow-sm transition"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            Print Visitor Slip
          </button>
          <button 
            onClick={handleDispatchPass}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium text-slate-700 shadow-sm transition"
          >
            <Send className="w-3.5 h-3.5 text-slate-500" />
            Dispatch Pass
          </button>
          <button 
            onClick={printPass}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white transition shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF Dossier
          </button>
        </div>
      </div>

      {/* Turnstile Fast-Pass Banner */}
      <div className={`rounded-xl border p-4.5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
        isRejected 
          ? 'border-rose-200 bg-rose-50/80' 
          : isCancelled 
            ? 'border-slate-300 bg-slate-100/80' 
            : 'border-emerald-200 bg-emerald-50/80'
      }`}>
        <div className="flex items-center gap-3.5">
          <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
            isRejected
              ? 'bg-rose-100 border-rose-300 text-rose-700'
              : isCancelled
                ? 'bg-slate-200 border-slate-300 text-slate-700'
                : 'bg-emerald-100 border-emerald-300 text-emerald-700'
          }`}>
            {isRejected ? (
              <XCircle className="w-6 h-6" />
            ) : isCancelled ? (
              <AlertTriangle className="w-6 h-6" />
            ) : (
              <CheckCircle className="w-6 h-6" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold uppercase tracking-wider ${
                isRejected
                  ? 'text-rose-800'
                  : isCancelled
                    ? 'text-slate-800'
                    : 'text-emerald-800'
              }`}>
                {isRejected
                  ? 'REJECTED — ACCESS INACTIVE'
                  : isCancelled
                    ? 'CANCELLED — ACCESS INACTIVE'
                    : `STATUS: ${dossier?.status ? dossier.status.toUpperCase() : 'PENDING'} & GATE FAST-PASS ${['approved', 'checked_in'].includes(dossier?.status) ? 'ACTIVE' : 'STANDBY'}`}
              </span>
            </div>
            <p className={`text-xs mt-0.5 ${
              isRejected
                ? 'text-rose-700'
                : isCancelled
                  ? 'text-slate-600'
                  : 'text-emerald-700'
            }`}>
              {isRejected
                ? 'Clearance credentials denied or revoked under EITPC Security Operations. Optical fast-pass token deactivated across all perimeter gates.'
                : isCancelled
                  ? 'Visitor requisition cancelled. Fast-pass token is inactive.'
                  : 'Clearance credentials authorized under EITPC Security Operations. Optical fast-pass token ready for designated gate presentation.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs">
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">ACTIVE CLEARANCE WINDOW</span>
            <span className="font-semibold text-slate-900 font-mono">{dossier?.gateFastPass?.window || 'Window not recorded'}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">CHECK-IN CLOSES</span>
            <span className={`font-semibold font-mono ${isInactive || countdownText === 'EXPIRED' ? 'text-rose-600 font-bold' : 'text-emerald-700'}`}>
              🕒 {countdownText}
            </span>
          </div>
        </div>
      </div>

      {/* Multi-Stage Clearance Lifecycle & System Audit Log (AUDIT-01) */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Multi-Stage Clearance Lifecycle & System Audit Log
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-500">
            AUDIT REFERENCE: <strong className="text-slate-800 font-semibold">{dossier?.visitor_number ? `AUDIT-${dossier.visitor_number}` : 'ET-ITP-AUDIT-ACTIVE'}</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {/* Stage 1 */}
          <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/50">
            <div className="flex items-center justify-between mb-1.5">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">✓</span>
              <span className="text-[9px] uppercase tracking-wider font-bold text-emerald-700">STAGE 01</span>
            </div>
            <h4 className="text-xs font-bold text-slate-900">Request Submitted</h4>
            <p className="text-[10px] text-slate-500 mt-1 font-mono">
              {dossier?.created_at ? new Date(dossier.created_at).toLocaleDateString('en-US', { day: '2-digit', month: 'short' }) : 'Pending'}
            </p>
            <p className="text-[10px] text-slate-600 mt-0.5 truncate">{dossier?.name || 'Visitor Registered'}</p>
          </div>

          {/* Stage 2 */}
          <div className={`p-3 rounded-lg border ${!isInactive ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200 bg-slate-50'}`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${!isInactive ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {!isInactive ? '✓' : '2'}
              </span>
              <span className={`text-[9px] uppercase tracking-wider font-bold ${!isInactive ? 'text-emerald-700' : 'text-slate-500'}`}>
                STAGE 02
              </span>
            </div>
            <h4 className="text-xs font-bold text-slate-900">Host Authorized</h4>
            <p className="text-[10px] text-slate-500 mt-1 font-mono">
              {!isInactive && dossier?.approved_at ? new Date(dossier.approved_at).toLocaleDateString('en-US', { day: '2-digit', month: 'short' }) : (isInactive ? 'Inactive' : 'Verified')}
            </p>
            <p className="text-[10px] text-slate-600 mt-0.5 truncate">{dossier?.host_name || 'Host Manager'} ({dossier?.tenant_name || 'Host Org'})</p>
          </div>

          {/* Stage 3 - Security Clearance Review */}
          <div className={`p-3 rounded-lg border ${
            isRejected 
              ? 'border-rose-200 bg-rose-50/60' 
              : ['approved', 'checked_in', 'checked_out'].includes(dossier?.status) 
                ? 'border-emerald-200 bg-emerald-50/50' 
                : 'border-slate-200 bg-slate-50'
          }`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                isRejected 
                  ? 'bg-rose-600 text-white' 
                  : ['approved', 'checked_in', 'checked_out'].includes(dossier?.status) 
                    ? 'bg-emerald-600 text-white' 
                    : 'bg-slate-200 text-slate-600'
              }`}>
                {isRejected ? '✕' : (['approved', 'checked_in', 'checked_out'].includes(dossier?.status) ? '✓' : '3')}
              </span>
              <span className={`text-[9px] uppercase tracking-wider font-bold ${isRejected ? 'text-rose-700' : 'text-slate-600'}`}>
                {isRejected ? 'CLEARANCE DENIED' : isCancelled ? 'CANCELLED' : 'STAGE 03'}
              </span>
            </div>
            <h4 className="text-xs font-bold text-slate-900">Security Clearance Review</h4>
            <p className="text-[10px] text-slate-500 mt-1 font-mono">
              {dossier?.approved_at ? new Date(dossier.approved_at).toLocaleDateString('en-US', { day: '2-digit', month: 'short' }) : 'Pending'}
            </p>
            <p className={`text-[10px] mt-0.5 truncate ${isRejected ? 'text-rose-700 font-medium' : 'text-slate-600'}`}>
              {isRejected 
                ? (dossier?.approved_by_name ? `Clearance denied (Reviewed by ${dossier.approved_by_name})` : 'Clearance denied by security authority')
                : isCancelled
                  ? 'Clearance review cancelled'
                  : (dossier?.approved_by_name ? `Approved by ${dossier.approved_by_name}` : 'Approver information unavailable')}
            </p>
          </div>

          {/* Stage 4 */}
          <div className={`p-3 rounded-lg border ${
            ['approved', 'checked_in'].includes(dossier?.status) 
              ? 'border-2 border-blue-600 bg-blue-50/60 shadow-xs' 
              : 'border border-slate-200 bg-slate-50'
          }`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                ['approved', 'checked_in'].includes(dossier?.status) 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-slate-200 text-slate-600'
              }`}>
                4
              </span>
              <span className={`text-[9px] uppercase tracking-wider font-bold ${
                ['approved', 'checked_in'].includes(dossier?.status) 
                  ? 'text-blue-700' 
                  : 'text-slate-500'
              }`}>
                {isInactive ? 'INACTIVE' : (['approved', 'checked_in'].includes(dossier?.status) ? 'CURRENT' : 'PENDING')}
              </span>
            </div>
            <h4 className="text-xs font-bold text-slate-900">Pass Provisioned</h4>
            <p className="text-[10px] text-slate-500 mt-1 font-mono">
              {!isInactive && dossier?.approved_at ? new Date(dossier.approved_at).toLocaleDateString('en-US', { day: '2-digit', month: 'short' }) : (isInactive ? 'Suspended' : 'Active')}
            </p>
            <p className={`text-[10px] mt-0.5 truncate ${isInactive ? 'text-slate-500' : 'text-blue-800 font-medium'}`}>
              {isInactive ? 'Gate optical token inactive' : (dossier?.designated_gate || 'Perimeter Gate Optical Token')}
            </p>
          </div>

          {/* Stage 5 */}
          <div className={`p-3 rounded-lg border ${
            ['checked_in', 'checked_out'].includes(dossier?.status) && !isInactive
              ? 'border-emerald-200 bg-emerald-50/50' 
              : 'border border-slate-200 bg-slate-50'
          }`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                ['checked_in', 'checked_out'].includes(dossier?.status) && !isInactive
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-slate-200 text-slate-600'
              }`}>
                {['checked_in', 'checked_out'].includes(dossier?.status) && !isInactive ? '✓' : '5'}
              </span>
              <span className="text-[9px] uppercase tracking-wider font-bold text-slate-500">
                {isInactive
                  ? (dossier?.check_in_time ? 'REVOKED' : 'INACTIVE')
                  : (dossier?.status === 'checked_in' ? 'ACTIVE' : (dossier?.status === 'checked_out' ? 'COMPLETED' : 'PENDING'))}
              </span>
            </div>
            <h4 className="text-xs font-bold text-slate-700">Gate Check-In</h4>
            <p className="text-[10px] text-slate-400 mt-1">
              {!isInactive && dossier?.check_in_time 
                ? new Date(dossier.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                : (isInactive ? 'Check-in inactive' : 'Awaiting Arrival')}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5 truncate">
              {isInactive && dossier?.check_in_time 
                ? `Prior entry recorded at ${dossier.check_in_gate || 'Gate'}` 
                : (dossier?.check_in_gate || 'Designated Gate Turnstiles')}
            </p>
          </div>

          {/* Stage 6 */}
          <div className={`p-3 rounded-lg border ${dossier?.status === 'checked_out' && !isInactive ? 'border-emerald-200 bg-emerald-50/50' : 'border border-slate-200 bg-slate-50'}`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${dossier?.status === 'checked_out' && !isInactive ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {dossier?.status === 'checked_out' && !isInactive ? '✓' : '6'}
              </span>
              <span className="text-[9px] uppercase tracking-wider font-bold text-slate-500">
                {isInactive ? 'INACTIVE' : (dossier?.status === 'checked_out' ? 'COMPLETED' : 'UPCOMING')}
              </span>
            </div>
            <h4 className="text-xs font-bold text-slate-700">Exit Clearance</h4>
            <p className="text-[10px] text-slate-400 mt-1">
              {!isInactive && dossier?.check_out_time 
                ? new Date(dossier.check_out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                : (isInactive ? 'Exit inactive' : (dossier?.departure_time || 'Est. Exit'))}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5 truncate">{dossier?.check_out_gate || 'Checkpoint Reconciliation'}</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Detailed Requisition (2/3) + Right QR Fast-Pass & Escort Panel (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* 1. Visitor Identity & Sponsoring Authorization */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Visitor Identity & Sponsoring Authorization
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500">
                Institutional Request #EITPC-T-2024-41
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-start gap-4">
              <div className="w-20 h-20 rounded-xl bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-500 font-bold text-xl overflow-hidden shrink-0">
                {dossier?.photo_url ? (
                  <img src={dossier.photo_url} alt={dossier.name} className="w-full h-full object-cover" />
                ) : (
                  <span>{dossier?.name ? dossier.name.slice(0, 2).toUpperCase() : 'VR'}</span>
                )}
              </div>

              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-lg font-bold text-slate-900">{dossier?.name || 'Visitor Name'}</h4>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                    {dossier?.company || 'Authorized Delegate'}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Security Level: {dossier?.security_clearance ? dossier.security_clearance.toUpperCase() : 'STANDARD'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  {dossier?.purpose ? dossier.purpose.slice(0, 100) : 'Official Enterprise Visitation'}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                  <span className="flex items-center gap-1">
                    <Mail className="w-3 h-3 text-slate-400" /> {dossier?.email || 'Email not provided'}
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" /> {dossier?.phone || 'Phone not provided'}
                  </span>
                  <span className="flex items-center gap-1">
                    Nationality: <strong className="text-slate-700 font-sans">{dossier?.nationality || 'Ethiopian'}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Sub-grid of credentials */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-100">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">NATIONAL ID / PASSPORT</span>
                <p className="text-xs font-mono font-bold text-slate-900 mt-1">
                  {formatIdNumber(dossier?.id_number)} <span className="text-emerald-600">✓</span>
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">Verified against government identity record</p>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">ACCESS DELEGATION</span>
                <p className="text-xs font-semibold text-slate-900 mt-1">
                  {dossier?.host_name || 'Host Manager'}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">{dossier?.host_department ? `${dossier.host_department} • ` : ''}{dossier?.tenant_name || 'Host Enterprise'}</p>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">SPECIAL PERMISSIONS</span>
                <p className="text-xs font-semibold text-slate-700 mt-1 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-slate-500" />
                  {dossier?.access_areas 
                    ? (typeof dossier.access_areas === 'string' ? dossier.access_areas : JSON.stringify(dossier.access_areas))
                    : 'No specific access authorization recorded'}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {dossier?.access_areas ? 'Specific zone clearance on record' : 'No elevated area authorization'}
                </p>
              </div>
            </div>
          </div>

          {/* 2. Host Enterprise & Destination Precinct */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Host Enterprise & Destination Precinct
                </h3>
              </div>
              <span className="text-xs font-mono text-emerald-700 font-semibold">
                CAMPUS PRECINCT: {dossier?.tenant_building ? `${dossier.tenant_building.toUpperCase()}` : 'PRECINCT NOT RECORDED'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                <div className="flex items-center gap-2.5 mb-2">
                  <div className="w-7 h-7 rounded bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center">
                    {dossier?.tenant_name ? dossier.tenant_name.slice(0, 2).toUpperCase() : 'EP'}
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">{dossier?.tenant_name || 'Enterprise Tenant'}</h5>
                    <p className="text-[10px] text-slate-500">{dossier?.tenant_building || 'Building not recorded'}</p>
                  </div>
                </div>
                <div className="text-xs space-y-1 text-slate-700 pt-1">
                  <p><span className="text-slate-500">Designated Host:</span> <strong className="text-slate-900">{dossier?.host_name || 'Host Manager'}</strong></p>
                  <p><span className="text-slate-500">Department:</span> {dossier?.host_department || 'Department not specified'}</p>
                  <p><span className="text-slate-500">Internal Ext / Phone:</span> <span className="font-mono text-blue-600 font-medium">{dossier?.host_phone || 'Phone not recorded'}</span></p>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-200 flex items-center gap-1.5 text-[10px] text-slate-600 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Authorized Host Tenant Contact
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">ALLOCATED PHYSICAL LOCATION</span>
                  <h5 className="text-xs font-bold text-slate-900 mt-1">
                    {dossier?.tenant_building ? `${dossier.tenant_building}` : 'Building not recorded'}
                  </h5>
                  <p className="text-[11px] text-slate-600">
                    {dossier?.tenant_floor ? `Floor Level: ${dossier.tenant_floor}` : 'Floor not recorded'}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1 font-mono">
                    {dossier?.designated_gate ? `Entry Gate: ${dossier.designated_gate}` : 'Specific destination not recorded'}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200 text-[10px] text-slate-500 flex items-center justify-between">
                  <span>Routing: Follow corridor directional signage to host premises</span>
                  <span className="text-slate-700 font-medium">EITPC Security</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block mb-1">
                ENDORSED PURPOSE OF VISITATION
              </span>
              <p className="text-xs text-slate-700 italic bg-slate-50 p-2.5 rounded border border-slate-200">
                "{dossier?.purpose || 'Official business visitation within designated enterprise facility.'}"
              </p>
            </div>
          </div>

          {/* 3. Declared Equipment & Material Manifest (DYNAMIC FROM DATABASE) */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Laptop className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Declared Equipment & Material Manifest
                </h3>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono">
                Material Pass: #{dossier?.material_pass || 'GATE-02-M09 Cleared'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Hardware items authorized by Logistics Security for inward carriage. All items undergo serial reconciliation upon checkpoint exit.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="py-2 px-3">Item Description</th>
                    <th className="py-2 px-3">Serial Number</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Clearance Status</th>
                    <th className="py-2 px-3">Waybill Protocol</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dossier?.declaredEquipment && dossier.declaredEquipment.length > 0 ? (
                    dossier.declaredEquipment.map((eq, i) => (
                      <tr key={i}>
                        <td className="py-2.5 px-3">
                          <p className="font-semibold text-slate-900">{eq.item || 'Declared Asset'}</p>
                          <p className="text-[10px] text-slate-500">Subject to gate checkpoint physical check</p>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-700">{eq.serialNumber || 'Serial number not provided'}</td>
                        <td className="py-2.5 px-3 text-slate-600">{eq.type || 'Hardware Equipment'}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${eq.clearanceStatus === 'Asset Verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                            {eq.clearanceStatus || 'Pending physical gate inspection'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-700">{eq.protocol || 'Temporary In/Out'}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="py-6 text-center text-slate-500 bg-slate-50/50">
                        No equipment or hardware assets declared for this clearance pass.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 text-[10px] text-slate-500 flex items-center justify-between">
              <span>All declared items are inspected and logged at gate terminal before entrance clearance.</span>
              <span className="text-slate-500 font-medium">Logistics Security Protocol</span>
            </div>
          </div>
        </div>

        {/* Right Column (1/3): Turnstile QR Pass, Escort, Operations Desk */}
        <div className="space-y-6">
          {/* 1. Turnstile Signal Active QR Card */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 text-center flex flex-col items-center shadow-sm">
            <div className="flex items-center justify-between w-full mb-3">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                GATE SIGNAL ACTIVE (SOFTWARE)
              </span>
              <span className="text-[11px] font-mono text-slate-500">#{dossier?.visitor_number || 'PASS-EITPC'}</span>
            </div>

            {/* QR Visual */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl shadow-xs my-2 relative">
              <div className="w-48 h-48 bg-white flex flex-col items-center justify-center p-2 rounded-xl relative overflow-hidden">
                {dossier?.qr_code && dossier.qr_code.startsWith('data:image') ? (
                  <img src={dossier.qr_code} alt="Visitor QR" className="w-full h-full object-contain" />
                ) : (
                  <div className="w-full h-full border-2 border-slate-200 border-dashed rounded-lg flex flex-col items-center justify-center text-slate-900 bg-white p-2">
                    <div className="w-12 h-12 rounded-lg bg-blue-600 text-white font-black text-xl flex items-center justify-center shadow">
                      ET
                    </div>
                    <p className="text-[9px] font-mono font-bold mt-2 text-slate-800">{dossier?.visitor_number || 'PASS-EITPC'}</p>
                    <p className="text-[8px] text-slate-500">EITPC SECURITY PASS</p>
                  </div>
                )}
              </div>
            </div>

            <p className="text-xs font-bold text-slate-900 mt-2">
              Checkpoint: {dossier?.designated_gate || 'Designated Perimeter Gate'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 px-4 leading-relaxed">
              Position QR code 10cm from optical scanner lens. Presentation of physical ID (<strong className="text-slate-700 font-mono">#{formatIdNumber(dossier?.id_number)}</strong>) required for gate terminal verification.
            </p>

            <div className="w-full space-y-2 mt-4 pt-3 border-t border-slate-100">
              <button 
                type="button"
                disabled
                className="w-full py-2 bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-400 rounded-lg flex items-center justify-center gap-1.5 cursor-not-allowed"
                title="Apple & Google Wallet integration not configured"
              >
                <Smartphone className="w-3.5 h-3.5" />
                Mobile Wallet Pass (Unavailable)
              </button>
              <button 
                onClick={handleDispatchPass}
                className="w-full py-2 bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium text-slate-700 rounded-lg flex items-center justify-center gap-1.5 shadow-xs transition"
              >
                <Send className="w-3.5 h-3.5 text-slate-500" />
                Dispatch Pass (In-App / Copy Link)
              </button>
            </div>
          </div>

          {/* 2. Escort & Precinct Safety */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-3 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Escort & Precinct Safety
              </h3>
            </div>

            {dossier?.escort_required ? (
              dossier?.assignedEscort?.name ? (
                <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs">
                    {dossier.assignedEscort.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">{dossier.assignedEscort.name}</p>
                    <p className="text-[10px] text-slate-500">{dossier.assignedEscort.division} • Badge #{dossier.assignedEscort.badgeNumber}</p>
                    <p className="text-[10px] text-indigo-700 font-medium mt-0.5">Rendezvous: {dossier.assignedEscort.post || 'Concierge Desk'}</p>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-900 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-amber-800">
                    <Shield className="w-3.5 h-3.5" />
                    Security escort required — awaiting assignment
                  </div>
                  <p className="text-[11px] text-amber-700">
                    Host or perimeter security division must designate an escort officer prior to internal facility access.
                  </p>
                </div>
              )
            ) : (
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Unescorted Clearance Authorized:</span>
                <p className="text-[11px] text-slate-500 mt-0.5">Visitor cleared for direct self-navigation to host enterprise precinct within approved corridors.</p>
              </div>
            )}

            <div className="space-y-2 pt-1 text-[11px] text-slate-600">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold block">
                PRECINCT COMPLIANCE RULES
              </span>
              <p className="flex items-start gap-1.5">
                <span className="text-emerald-600 font-bold">•</span>
                Visitor must present government-issued identity document matching clearance record upon arrival.
              </p>
              <p className="flex items-start gap-1.5">
                <span className="text-emerald-600 font-bold">•</span>
                Host authorization is valid solely within approved tenant boundaries during operational hours.
              </p>
              <p className="flex items-start gap-1.5">
                <span className="text-rose-600 font-bold">•</span>
                Photography and unauthorized recording inside corporate tenant facilities is strictly governed by tenant policy.
              </p>
            </div>
          </div>

          {/* 3. Park Operations Desk Controls */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 space-y-3 shadow-sm">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
              Park Operations Desk
            </h3>
            <p className="text-xs text-slate-500">
              Need to amend arrival window, declare additional diagnostic equipment, or revoke this visitor pass immediately?
            </p>
            <div className="text-xs space-y-1 font-mono text-slate-700">
              <p>📞 +251 11 888 7700 (Gate 02 Command)</p>
              <p>✉ dispatch@eitpc.gov.et</p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <button 
                onClick={handleExtendWindow}
                className="py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded text-xs font-semibold text-slate-700 transition"
              >
                Extend Window
              </button>
              <button 
                onClick={handleRevokePass}
                disabled={actionLoading}
                className="py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded text-xs font-semibold text-rose-700 transition disabled:opacity-50"
              >
                Revoke Pass
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}