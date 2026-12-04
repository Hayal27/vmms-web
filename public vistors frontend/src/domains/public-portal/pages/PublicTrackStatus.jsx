/**
 * Public Application & LMS Status Tracker
 * Tracks both VMMS Visitor Requests (VIS-/ITPC-) and LMS Service Desk Issues/Appointments (ISS-/APT-)
 * Ethiopian IT Park Corporation - VMMS Public Portal
 */

import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Search,
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Building2,
  Landmark,
  Calendar,
  ArrowLeft,
  RefreshCw,
  QrCode,
  AlertCircle,
  FileText,
  Layers
} from 'lucide-react';
import { publicRequestService } from '../services/publicRequestService';
import { usePublicAuth } from '../context/PublicAuthContext';

export default function PublicTrackStatus() {
  const { code: routeCode } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = usePublicAuth();

  const [code, setCode] = useState(routeCode || '');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [requiresVerification, setRequiresVerification] = useState(false);
  const [result, setResult] = useState(null);

  const performLookup = async (targetCode) => {
    const trimmed = String(targetCode || code).trim();
    if (!trimmed) {
      setError('Please enter your tracking code (e.g., VIS-..., ITPC-..., ISS-..., or APT-...).');
      return;
    }

    setLoading(true);
    setError('');
    setRequiresVerification(false);

    try {
      const params = {};
      if (contactPhone.trim()) params.phone = contactPhone.trim();
      if (contactEmail.trim()) params.email = contactEmail.trim();

      const res = await publicRequestService.trackByCode(trimmed, params);
      if (res.success && res.data) {
        setResult(res.data);
      } else {
        setResult(null);
        setError(res.message || 'No matching record found.');
      }
    } catch (err) {
      const resp = err.response?.data;
      setResult(null);
      if (resp?.requiresContactVerification) {
        setRequiresVerification(true);
      }
      setError(resp?.message || 'Unable to retrieve tracking information.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeCode) {
      setCode(routeCode);
      performLookup(routeCode);
    }
  }, [routeCode]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (code.trim()) {
      navigate(`/track/${encodeURIComponent(code.trim())}`, { replace: true });
      performLookup(code.trim());
    }
  };

  const local = result?.localRecord;
  const lmsIssue = result?.lmsIssue;
  const lmsAppt = result?.lmsAppointment;
  const timeline = result?.timeline || [];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col justify-between font-sans">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <Link to={isAuthenticated ? '/dashboard' : '/signin'} className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-700 text-white font-extrabold flex items-center justify-center shadow-sm">
            E
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 leading-tight">Ethiopian IT Park Corporation</p>
            <p className="text-[11px] text-slate-500">Live Application & Service Desk Tracker</p>
          </div>
        </Link>
        <div className="flex items-center gap-2.5">
          <Link
            to={isAuthenticated ? '/dashboard' : '/signin'}
            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isAuthenticated ? 'Back to Dashboard' : 'Sign In'}</span>
          </Link>
          {!isAuthenticated && (
            <Link
              to="/signup"
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              Create Account
            </Link>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-8 space-y-6">
        {/* Search Card */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold border border-blue-200 mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              REAL-TIME STATUS & QUEUE TRACKER
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Track Your Visit or LMS Service Desk Ticket
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Enter your VMMS Visit Number (<code className="font-mono">VIS-...</code> / <code className="font-mono">ITPC-...</code>) or Letter Management System code (<code className="font-mono">ISS-...</code> / <code className="font-mono">APT-...</code>).
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. ITPC-20261203-0001-1234 or ISS-20261127-123456"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>Track Status</span>
              </button>
            </div>

            {(!isAuthenticated || requiresVerification) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Registered phone (for verification, e.g. +2519...)"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-blue-500"
                />
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Or registered email address"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
            )}
          </form>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Results */}
        {result && (
          <section className="space-y-5">
            {local && (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        local.destination_type === 'itpc_admin'
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {local.destination_type === 'itpc_admin' ? (
                        <Landmark className="w-5 h-5" />
                      ) : (
                        <Building2 className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {local.destination_type === 'itpc_admin'
                          ? 'ITPC Administration (LMS Integrated)'
                          : 'ITPC Tenant Company Visit'}
                      </span>
                      <h2 className="text-lg font-extrabold text-slate-900 font-mono">
                        {local.visitor_number}
                      </h2>
                    </div>
                  </div>
                  <StatusPill status={local.status} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-400 uppercase">Visitor</p>
                    <p className="font-bold text-slate-900 text-sm">{local.name}</p>
                    <p className="text-slate-600">{local.company || 'Public Visitor'}</p>
                    <p className="text-slate-500 font-mono">{local.phone}</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-400 uppercase">Destination & Schedule</p>
                    <p className="font-bold text-slate-900 text-sm">
                      {local.destination_type === 'itpc_admin'
                        ? local.lms_send_to_ceo
                          ? 'ITPC CEO Office'
                          : local.lms_officer_name || 'ITPC Administration'
                        : local.tenant_name || 'Tenant Company'}
                    </p>
                    <p className="text-slate-600 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      <span>
                        {local.visit_date ? String(local.visit_date).slice(0, 10) : ''} • {local.arrival_time}
                      </span>
                    </p>
                    <p className="text-slate-500">{local.designated_gate || 'Main Gate'}</p>
                  </div>
                </div>

                {local.rejection_reason && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                    <strong>Rejection Reason:</strong> {local.rejection_reason}
                  </div>
                )}

                {local.qr_code_url && (
                  <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${
                    local.status === 'approved' || local.status === 'checked_in'
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : local.status === 'rejected' || local.status === 'cancelled' || local.status === 'expired'
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-amber-50/70 border-amber-200'
                  }`}>
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <QrCode className="w-4 h-4 text-blue-600" />
                        <span>
                          {local.clearance?.clearance_label ||
                            (local.status === 'approved'
                              ? 'Allowed to Enter — Turnstile QR Pass Ready'
                              : local.status === 'checked_in'
                                ? 'Checked In — Active Gate Badge'
                                : local.status === 'rejected'
                                  ? 'Declined — Entry Not Allowed'
                                  : 'Pending Approval — Gate Pass QR Code')}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {local.clearance?.schedule_message ||
                          `Present this QR code and official ID at ${local.designated_gate || 'Gate 1'}.`}
                      </p>
                      {local.badge_number && (
                        <p className="text-[11px] font-mono font-bold text-indigo-700">
                          Active Gate Badge: {local.badge_number}
                        </p>
                      )}
                      {local.vehicle_registration && (
                        <p className="text-[11px] text-slate-700">
                          Vehicle Plate: <strong className="font-mono">{local.vehicle_registration}</strong>
                          {local.parking_requested ? ` • Parking: ${local.parking_zone || 'Requested'}` : ''}
                        </p>
                      )}
                      {Array.isArray(local.group_visitors) && local.group_visitors.length > 0 && (
                        <p className="text-[11px] text-slate-700">
                          Registered Visitors: <strong>{local.group_visitors.length}</strong> ({local.group_visitors.map(v => `${v.full_name} [${v.id_number}]`).join(', ')})
                        </p>
                      )}
                      {Array.isArray(local.materials) && local.materials.length > 0 && (
                        <p className="text-[11px] text-slate-700">
                          Declared Materials: <strong>{local.materials.length}</strong> ({local.materials.map(m => `${m.item_name} x${m.quantity}`).join(', ')})
                        </p>
                      )}
                    </div>
                    <img
                      src={local.qr_code_url}
                      alt="Visitor QR Pass"
                      className="w-28 h-28 rounded-xl bg-white p-1.5 border border-slate-200 shrink-0"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Live LMS Service Desk Card */}
            {(lmsIssue || local?.lms_issue_code) && (
              <div className="bg-white rounded-3xl border border-indigo-200/80 shadow-sm p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                      LETTER MANAGEMENT SYSTEM (LMS) SERVICE DESK
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 font-mono">
                      Ticket: {lmsIssue?.code || lmsIssue?.issue_code || local?.lms_issue_code}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold">
                    {lmsIssue?.status || local?.lms_status || 'Pending'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Queue Rank</span>
                    <span className="text-base font-extrabold text-slate-900">
                      {lmsIssue?.queue_position ?? lmsIssue?.queue_rank ?? local?.lms_queue_position ?? '—'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Assigned Desk</span>
                    <span className="font-bold text-slate-800">
                      {lmsIssue?.officer_name || local?.lms_officer_name || (local?.lms_send_to_ceo ? 'CEO Office' : 'ITPC Desk')}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 col-span-2">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Linked Appointment</span>
                    <span className="font-mono font-bold text-slate-800">
                      {lmsAppt?.code || local?.lms_appointment_code || 'Not scheduled yet'}
                    </span>
                    {lmsAppt?.appointment_date && (
                      <span className="block text-[11px] text-slate-500 mt-0.5">
                        {lmsAppt.appointment_date} at {lmsAppt.appointment_time} ({lmsAppt.status || 'Scheduled'})
                      </span>
                    )}
                  </div>
                </div>

                {Array.isArray(lmsIssue?.timeline) && lmsIssue.timeline.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <p className="text-xs font-bold text-slate-700">LMS Live Timeline</p>
                    <div className="space-y-2">
                      {lmsIssue.timeline.map((t, i) => (
                        <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs flex justify-between gap-2">
                          <div>
                            <span className="font-bold text-slate-800">{t.status || t.action}</span>
                            {t.note || t.description ? (
                              <p className="text-[11px] text-slate-500">{t.note || t.description}</p>
                            ) : null}
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {t.created_at ? new Date(t.created_at).toLocaleString() : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* VMMS Audit Timeline */}
            {timeline.length > 0 && (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>VMMS Audit Timeline</span>
                </h3>
                <div className="space-y-2.5">
                  {timeline.map((item) => (
                    <div key={item.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{item.action}</p>
                        <p className="text-slate-600 mt-0.5">{item.description}</p>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {item.created_at ? new Date(item.created_at).toLocaleString() : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 px-6 text-center text-[11px] text-slate-500">
        Ethiopian IT Park Corporation (EITPC) • Public Visitor & LMS Service Desk Portal
      </footer>
    </div>
  );
}

function StatusPill({ status }) {
  const styles = {
    approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    checked_in: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    checked_out: 'bg-slate-100 text-slate-600 border-slate-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    cancelled: 'bg-gray-100 text-gray-600 border-gray-300',
    pending: 'bg-blue-50 text-blue-700 border-blue-200',
    pre_registered: 'bg-blue-50 text-blue-700 border-blue-200'
  };
  const labels = {
    approved: 'Approved',
    checked_in: 'Checked In',
    checked_out: 'Checked Out',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
    pending: 'Pending Review',
    pre_registered: 'Pending Review'
  };
  return (
    <span className={`px-3 py-1 rounded-full border text-xs font-bold ${styles[status] || styles.pending}`}>
      {labels[status] || status}
    </span>
  );
}
