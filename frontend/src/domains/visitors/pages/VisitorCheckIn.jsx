/**
 * Gate Pass & Visitor Check-In/Out Terminal
 * Ethiopian IT Park Corporation - VMMS
 *
 * Features:
 * - Real-time Camera QR Scanner (jsQR) + QR Image Upload Scan + Manual/USB Barcode Input
 * - Scans both Public Application QR Codes and Printed Gate Badge QR Codes
 * - Live Gate Clearance Decision: Allowed to Enter / Pending Approval / Declined / Schedule Mismatch / Checked In / Checked Out
 * - Full Dossier Inspection: Visitors List (Org & ID per person), Materials List, Car Plate & Parking Request, ID Document
 * - Schedule-enforced Check-In with Official Printable QR Gate Pass Badge ("CHECKED IN")
 * - Badge Scan Check-Out with Duration & Returnable Materials Verification
 * - Paginated, Searchable, Filterable Gate Pass Queue & Recent Gate Logs
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import axios from 'axios';
import jsQR from 'jsqr';
import {
  QrCode,
  Camera,
  CameraOff,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Users,
  Package,
  Car,
  ParkingSquare,
  Calendar,
  Building2,
  Printer,
  LogIn,
  LogOut,
  RefreshCw,
  Download,
  Upload,
  FileText,
  ChevronLeft,
  ChevronRight,
  X,
  History
} from 'lucide-react';
import httpClient from '../../../infrastructure/api/HttpClient';

const CLEARANCE_STYLES = {
  ALLOWED: {
    bg: 'bg-emerald-50 border-emerald-300 text-emerald-950',
    badge: 'bg-emerald-600 text-white',
    icon: CheckCircle2
  },
  CHECKED_IN: {
    bg: 'bg-blue-50 border-blue-300 text-blue-950',
    badge: 'bg-blue-600 text-white',
    icon: ShieldCheck
  },
  PENDING: {
    bg: 'bg-amber-50 border-amber-300 text-amber-950',
    badge: 'bg-amber-600 text-white',
    icon: Clock
  },
  SCHEDULE_MISMATCH: {
    bg: 'bg-amber-50 border-amber-300 text-amber-950',
    badge: 'bg-amber-600 text-white',
    icon: AlertTriangle
  },
  DECLINED: {
    bg: 'bg-rose-50 border-rose-300 text-rose-950',
    badge: 'bg-rose-600 text-white',
    icon: XCircle
  },
  EXPIRED_SCHEDULE: {
    bg: 'bg-rose-50 border-rose-300 text-rose-950',
    badge: 'bg-rose-600 text-white',
    icon: ShieldAlert
  },
  CHECKED_OUT: {
    bg: 'bg-slate-100 border-slate-300 text-slate-800',
    badge: 'bg-slate-700 text-white',
    icon: CheckCircle2
  }
};

const GATE_OPTIONS = [
  'Gate 1 - Main Entrance',
  'Gate 2 - Logistics & Technical Access',
  'Gate 3 - Commercial & Pedestrian Access'
];

export default function VisitorCheckIn({ initialCode = '' }) {
  const api = useMemo(() => {
    const instance = axios.create({ baseURL: httpClient.baseURL });
    instance.interceptors.request.use((cfg) => {
      const token = httpClient.getAuthToken();
      if (token) cfg.headers.Authorization = `Bearer ${token}`;
      return cfg;
    });
    return instance;
  }, []);

  // Scanner state
  const [scanInput, setScanInput] = useState(initialCode);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scanLoading, setScanLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  // Scanned visitor dossier
  const [dossier, setDossier] = useState(null);

  // Check-in / Check-out form options
  const [gateName, setGateName] = useState(GATE_OPTIONS[0]);
  const [temperature, setTemperature] = useState('');
  const [assignedParkingSlot, setAssignedParkingSlot] = useState('');
  const [gateNotes, setGateNotes] = useState('');
  const [verifiedMemberIds, setVerifiedMemberIds] = useState([]);
  const [checkedMaterialIds, setCheckedMaterialIds] = useState([]);
  const [badgeReturned, setBadgeReturned] = useState(true);

  // Printable badge modal
  const [showBadgeModal, setShowBadgeModal] = useState(false);

  // Paginated Gate Activity & Logs
  const [activityLoading, setActivityLoading] = useState(false);
  const [visitorsQueue, setVisitorsQueue] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [kpis, setKpis] = useState({
    expected_today: 0,
    checked_in_now: 0,
    checked_out_today: 0,
    pending_approval: 0
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 8, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    destination_type: 'all',
    date: ''
  });

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const streamRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const loadActivity = useCallback(async () => {
    setActivityLoading(true);
    try {
      const res = await api.get('/visitors/gate-pass/activity', {
        params: {
          page: pagination.page,
          limit: pagination.limit,
          search: filters.search.trim() || undefined,
          status: filters.status,
          destination_type: filters.destination_type,
          date: filters.date || undefined
        }
      });
      if (res.data?.success && res.data.data) {
        const d = res.data.data;
        setVisitorsQueue(d.visitors || []);
        setRecentLogs(d.recentLogs || []);
        setKpis(d.kpis || { expected_today: 0, checked_in_now: 0, checked_out_today: 0, pending_approval: 0 });
        if (d.pagination) setPagination((prev) => ({ ...prev, ...d.pagination }));
      }
    } catch (err) {
      console.error('Gate activity load error:', err);
    } finally {
      setActivityLoading(false);
    }
  }, [api, pagination.page, pagination.limit, filters]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const handleScanCode = useCallback(
    async (rawCode) => {
      const trimmed = String(rawCode || '').trim();
      if (!trimmed) {
        setAlert({ type: 'warning', text: 'Please enter or scan a QR code, Gate Pass code, or Badge number.' });
        return;
      }
      setScanLoading(true);
      setAlert(null);
      try {
        const res = await api.post('/visitors/gate-pass/scan', {
          code: trimmed,
          gate_name: gateName
        });
        if (res.data?.success && res.data.data) {
          const v = res.data.data;
          setDossier(v);
          setVerifiedMemberIds((v.group_visitors || []).map((m) => m.id));
          setCheckedMaterialIds((v.materials || []).map((m) => m.id));
          if (v.designated_gate && GATE_OPTIONS.includes(v.designated_gate)) {
            setGateName(v.designated_gate);
          }
          setAssignedParkingSlot(v.parking_requested ? (v.parking_zone || '') : '');
          setGateNotes('');
          loadActivity();
        }
      } catch (err) {
        setDossier(null);
        setAlert({
          type: 'error',
          text: err.response?.data?.message || 'Gate pass or QR code was not found in VMMS.'
        });
      } finally {
        setScanLoading(false);
      }
    },
    [api, gateName, loadActivity]
  );

  useEffect(() => {
    if (initialCode) {
      handleScanCode(initialCode);
    }
  }, [initialCode, handleScanCode]);

  const startCamera = async () => {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);

      const scanFrame = () => {
        if (!videoRef.current || !canvasRef.current || !streamRef.current) return;
        const video = videoRef.current;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const qr = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert'
          });
          if (qr && qr.data) {
            stopCamera();
            setScanInput(qr.data);
            handleScanCode(qr.data);
            return;
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch (err) {
      console.error('Camera start failed:', err);
      setCameraError('Camera access denied or unavailable. Use QR image upload, USB scanner, or manual code entry.');
      stopCamera();
    }
  };

  // Decode QR from an uploaded PNG/JPG pass screenshot
  const handleQrImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qr = jsQR(imageData.data, imageData.width, imageData.height);
        if (qr && qr.data) {
          setScanInput(qr.data);
          handleScanCode(qr.data);
        } else {
          setAlert({ type: 'error', text: 'Could not detect a valid QR code inside the selected image.' });
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCheckIn = async () => {
    if (!dossier) return;
    setActionLoading(true);
    setAlert(null);
    try {
      const res = await api.post(`/visitors/gate-pass/${dossier.id}/checkin`, {
        gate_name: gateName,
        temperature: temperature.trim() || undefined,
        assigned_parking_slot: assignedParkingSlot.trim() || undefined,
        notes: gateNotes.trim() || undefined,
        verified_member_ids: verifiedMemberIds,
        checked_in_material_ids: checkedMaterialIds
      });
      if (res.data?.success && res.data.data) {
        setDossier(res.data.data);
        setAlert({
          type: 'success',
          text: res.data.message || 'Visitor checked in successfully. Official Gate Badge ready to print.'
        });
        setShowBadgeModal(true);
        loadActivity();
      }
    } catch (err) {
      setAlert({
        type: 'error',
        text: err.response?.data?.message || 'Check-in failed.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!dossier) return;
    setActionLoading(true);
    setAlert(null);
    try {
      const res = await api.post(`/visitors/gate-pass/${dossier.id}/checkout`, {
        gate_name: gateName,
        notes: gateNotes.trim() || undefined,
        badge_returned: badgeReturned,
        returned_material_ids: checkedMaterialIds
      });
      if (res.data?.success && res.data.data) {
        setDossier(res.data.data);
        setAlert({
          type: 'success',
          text: res.data.message || 'Visitor checked out successfully.'
        });
        loadActivity();
      }
    } catch (err) {
      setAlert({
        type: 'error',
        text: err.response?.data?.message || 'Check-out failed.'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handlePrintBadge = async () => {
    if (!dossier) return;
    try {
      await api.post(`/visitors/gate-pass/${dossier.id}/badge-printed`, { gate_name: gateName });
    } catch {
      // Non-blocking audit log
    }
    window.print();
  };

  const handleDownloadIdDoc = async () => {
    if (!dossier?.id) return;
    try {
      const res = await api.get(`/visitors/gate-pass/${dossier.id}/document`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      setAlert({ type: 'error', text: 'Unable to load visitor ID document.' });
    }
  };

  const clearance = dossier?.clearance;
  const clearanceStyle = CLEARANCE_STYLES[clearance?.clearance_code] || CLEARANCE_STYLES.PENDING;
  const ClearanceIcon = clearanceStyle.icon;

  return (
    <div className="min-h-screen bg-slate-50 p-4 lg:p-6 space-y-6">
      {/* Dedicated Print CSS so only the Visitor Badge prints */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #printable-gate-badge, #printable-gate-badge * { visibility: visible !important; }
          #printable-gate-badge {
            position: fixed !important;
            left: 50% !important;
            top: 24px !important;
            transform: translateX(-50%) !important;
            width: 360px !important;
            box-shadow: none !important;
            border: 2px solid #0f172a !important;
          }
        }
      `}</style>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Gate Security & Turnstile Control
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Visitor Gate Pass & Check-In / Check-Out
          </h1>
          <p className="text-xs text-slate-500">
            Scan visitor QR pass or printed badge to verify status, inspect visitors, materials, and car/parking details, check in on schedule, and print gate badges.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={gateName}
            onChange={(e) => setGateName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            {GATE_OPTIONS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadActivity}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${activityLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Allowed / Expected Today" value={kpis.expected_today} tone="emerald" />
        <KpiCard label="Currently Checked In" value={kpis.checked_in_now} tone="blue" />
        <KpiCard label="Checked Out Today" value={kpis.checked_out_today} tone="slate" />
        <KpiCard label="Pending Approval" value={kpis.pending_approval} tone="amber" />
      </div>

      {alert && (
        <div className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 ${
          alert.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : alert.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          <span>{alert.text}</span>
          <button type="button" onClick={() => setAlert(null)} className="p-1 rounded hover:bg-black/5">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Split: Scanner (Left) + Scanned Application Dossier (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* LEFT: QR Scanner & Manual Lookup */}
        <div className="xl:col-span-5 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">QR & Badge Scanner</h2>
                  <p className="text-[11px] text-slate-500">Application QR • Printed Badge QR • Pass Code</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Scan QR Image</span>
                  <input type="file" accept="image/*" onChange={handleQrImageUpload} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={cameraActive ? stopCamera : startCamera}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    cameraActive
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {cameraActive ? <CameraOff className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
                  <span>{cameraActive ? 'Stop Camera' : 'Start Camera'}</span>
                </button>
              </div>
            </div>

            {cameraError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-2.5">{cameraError}</p>
            )}

            {cameraActive && (
              <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-300">
                <video ref={videoRef} className="w-full h-64 object-cover" muted playsInline />
                <canvas ref={canvasRef} className="hidden" />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-44 h-44 border-2 border-emerald-400 rounded-2xl shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]" />
                </div>
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-900/80 text-white text-[11px] font-semibold">
                  Align Visitor QR or Gate Badge inside frame
                </span>
              </div>
            )}

            {/* Manual / USB Wedge Code Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleScanCode(scanInput);
              }}
              className="space-y-2"
            >
              <label className="text-xs font-bold text-slate-700">
                Scan or Enter Pass / Badge / QR Payload
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  placeholder="VIS-..., ITPC-..., GP-..., EITPC-BG-..., or QR JSON"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                />
                <button
                  type="submit"
                  disabled={scanLoading}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{scanLoading ? 'Scanning...' : 'Verify'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Recent Gate Passages Log */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <History className="w-4 h-4 text-blue-600" />
                <span>Recent Gate Activity</span>
              </h3>
              <span className="text-[11px] text-slate-400">Latest 20 events</span>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {recentLogs.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">No gate scan or check-in logs yet.</p>
              ) : (
                recentLogs.map((log) => (
                  <button
                    key={log.id}
                    type="button"
                    onClick={() => {
                      setScanInput(log.visitor_number);
                      handleScanCode(log.visitor_number);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/50 border border-slate-200/80 transition flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">
                        {log.visitor_name} <span className="font-mono text-[11px] text-blue-700">({log.visitor_number})</span>
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {log.action.replace('_', ' ').toUpperCase()} • {log.gate_name || 'Main Gate'}
                        {log.badge_number ? ` • ${log.badge_number}` : ''}
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {log.created_at ? new Date(log.created_at).toLocaleTimeString() : ''}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Full Scanned Application Dossier & Check-In / Check-Out Controls */}
        <div className="xl:col-span-7">
          {!dossier ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <QrCode className="w-8 h-8" />
              </div>
              <h3 className="text-base font-extrabold text-slate-800">Ready to Scan Visitor QR Pass or Gate Badge</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Scan a visitor's QR code, upload a QR pass image, or click any visitor in the Gate Queue table below to inspect approval status, schedule eligibility, group visitors, materials, and car/parking requests.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
              {/* Top Clearance Decision Banner */}
              <div className={`p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${clearanceStyle.bg}`}>
                <div className="flex items-start gap-3">
                  <ClearanceIcon className="w-6 h-6 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${clearanceStyle.badge}`}>
                        {clearance?.clearance_label || dossier.status}
                      </span>
                      <span className="font-mono text-xs font-bold">{dossier.visitor_number}</span>
                      {dossier.badge_number && (
                        <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[11px] font-bold">
                          Badge: {dossier.badge_number}
                        </span>
                      )}
                    </div>
                    <p className="text-xs mt-1 font-medium opacity-90">{clearance?.schedule_message}</p>
                  </div>
                </div>
                {(dossier.status === 'checked_in' || dossier.badge_number) && (
                  <button
                    type="button"
                    onClick={() => setShowBadgeModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>View / Print Badge</span>
                  </button>
                )}
              </div>

              <div className="p-5 space-y-5 text-xs">
                {/* Summary Grid: Primary Visitor, Destination, Schedule */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Primary Visitor</span>
                    <p className="font-extrabold text-sm text-slate-900">{dossier.name}</p>
                    <p className="text-slate-600">{dossier.company || 'Public Visitor'}</p>
                    <p className="font-mono text-slate-700">{dossier.phone}</p>
                    <p className="font-mono text-[11px] text-slate-600">
                      {(dossier.id_type || 'ID').toUpperCase()}: {dossier.id_number}
                    </p>
                    {dossier.id_document_path && (
                      <button
                        type="button"
                        onClick={handleDownloadIdDoc}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
                      >
                        <Download className="w-3 h-3" />
                        <span>View Uploaded ID Document</span>
                      </button>
                    )}
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Destination & Host</span>
                    <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>
                        {dossier.destination_type === 'itpc_admin'
                          ? 'ITPC Administration'
                          : dossier.tenant_name || 'Tenant Company'}
                      </span>
                    </p>
                    <p className="text-slate-600">
                      Host / Desk: <strong>{dossier.destination_type === 'itpc_admin' ? (dossier.lms_send_to_ceo ? 'CEO Office' : dossier.lms_officer_name || 'ITPC Desk') : (dossier.host_name || 'Tenant Desk')}</strong>
                    </p>
                    <p className="text-slate-500">
                      Gate: <strong>{dossier.designated_gate || 'Gate 1'}</strong>
                      {dossier.building_wing ? ` • ${dossier.building_wing}` : ''}
                    </p>
                    <p className="text-slate-500">Tier: <strong>{dossier.access_category || 'General Visitor'}</strong></p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Schedule & Purpose</span>
                    <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>{clearance?.visit_date || 'N/A'}</span>
                    </p>
                    <p className="text-slate-700">
                      Window: <strong>{clearance?.arrival_time || '—'} - {clearance?.departure_time || 'Open'} EAT</strong>
                      {dossier.is_overnight ? ' (24h Overnight)' : ''}
                    </p>
                    <p className="text-slate-600">Category: {dossier.purpose_category || 'Official Visit'}</p>
                    <p className="text-slate-600 line-clamp-2" title={dossier.purpose}>Purpose: {dossier.purpose}</p>
                  </div>
                </div>

                {/* Vehicle Plate & Parking Request Card */}
                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center">
                      <Car className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-900">
                        Vehicle Plate: <span className="font-mono text-blue-700">{dossier.vehicle_registration || 'Pedestrian (No Vehicle)'}</span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {dossier.vehicle_details ? `Model/Color: ${dossier.vehicle_details}` : 'No vehicle description provided'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <ParkingSquare className={`w-4 h-4 ${dossier.parking_requested ? 'text-blue-600' : 'text-slate-400'}`} />
                    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                      dossier.parking_requested
                        ? 'bg-blue-50 text-blue-800 border-blue-200'
                        : 'bg-white text-slate-500 border-slate-200'
                    }`}>
                      {dossier.parking_requested ? `Parking Requested: ${dossier.parking_zone || 'Lot A'}` : 'No Parking Requested'}
                    </span>
                  </div>
                </div>

                {/* Visitors List (Primary + Companions) */}
                <div className="rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-blue-600" />
                      <span>Visitors in Application ({(dossier.group_visitors || []).length || 1})</span>
                    </span>
                    <span className="text-[11px] text-slate-500">Verify ID of each visitor before check-in</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {(dossier.group_visitors && dossier.group_visitors.length > 0
                      ? dossier.group_visitors
                      : [{
                          id: 0,
                          full_name: dossier.name,
                          organization: dossier.company,
                          phone: dossier.phone,
                          id_type: dossier.id_type,
                          id_number: dossier.id_number,
                          is_primary: 1,
                          check_in_status: dossier.status === 'checked_in' ? 'checked_in' : 'pending'
                        }]
                    ).map((person) => (
                      <label key={person.id} className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer">
                        <div className="flex items-center gap-3">
                          {clearance?.can_check_in && person.id !== 0 && (
                            <input
                              type="checkbox"
                              checked={verifiedMemberIds.includes(person.id)}
                              onChange={(e) => {
                                setVerifiedMemberIds((prev) =>
                                  e.target.checked ? [...prev, person.id] : prev.filter((id) => id !== person.id)
                                );
                              }}
                              className="rounded text-blue-600"
                            />
                          )}
                          <div>
                            <p className="font-bold text-slate-900">
                              {person.full_name}
                              {person.is_primary ? (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px]">Primary</span>
                              ) : null}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Org: <strong>{person.organization || 'External'}</strong> • {(person.id_type || 'ID').toUpperCase()}:{' '}
                              <span className="font-mono font-semibold text-slate-800">{person.id_number}</span>
                              {person.phone ? ` • ${person.phone}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                          {person.check_in_status || 'pending'}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Materials / Hardware Declared */}
                <div className="rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-blue-600" />
                      <span>Declared Materials / Hardware ({(dossier.materials || []).length})</span>
                    </span>
                    <span className="text-[11px] text-slate-500">Check items at entry & returnable items on exit</span>
                  </div>
                  {dossier.materials && dossier.materials.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {dossier.materials.map((mat) => (
                        <label key={mat.id} className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer">
                          <div className="flex items-center gap-3">
                            {(clearance?.can_check_in || clearance?.can_check_out) && (
                              <input
                                type="checkbox"
                                checked={checkedMaterialIds.includes(mat.id)}
                                onChange={(e) => {
                                  setCheckedMaterialIds((prev) =>
                                    e.target.checked ? [...prev, mat.id] : prev.filter((id) => id !== mat.id)
                                  );
                                }}
                                className="rounded text-blue-600"
                              />
                            )}
                            <div>
                              <p className="font-bold text-slate-900">
                                {mat.item_name} — {mat.quantity} {mat.measurement}
                                <span className={`ml-2 px-1.5 py-0.5 rounded text-[10px] ${
                                  mat.is_returnable ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'
                                }`}>
                                  {mat.is_returnable ? 'Returnable' : 'Non-Returnable'}
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {mat.category} {mat.serial_number ? `• S/N: ${mat.serial_number}` : ''} {mat.description ? `• ${mat.description}` : ''}
                              </p>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                            {mat.gate_status}
                          </span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="p-3.5 text-slate-500">
                      {dossier.declared_equipment
                        ? `Notes: ${dossier.declared_equipment}`
                        : 'No equipment or materials declared on this application.'}
                    </p>
                  )}
                </div>

                {/* Gate Action Panel: Check-In OR Check-Out */}
                {clearance?.can_check_in && (
                  <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                    <p className="font-extrabold text-emerald-950">Check-In & Issue Official QR Gate Pass Badge</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={temperature}
                        onChange={(e) => setTemperature(e.target.value)}
                        placeholder="Temp (Opt., e.g. 36.6°C)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={assignedParkingSlot}
                        onChange={(e) => setAssignedParkingSlot(e.target.value)}
                        placeholder="Assigned Parking Slot (Opt.)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={gateNotes}
                        onChange={(e) => setGateNotes(e.target.value)}
                        placeholder="Security Officer Notes (Opt.)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleCheckIn}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{actionLoading ? 'Checking In...' : 'Complete Check-In & Print Gate Pass Badge'}</span>
                    </button>
                  </div>
                )}

                {clearance?.can_check_out && (
                  <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-extrabold text-blue-950">Visitor Currently Checked In — Ready for Check-Out</p>
                      <span className="text-[11px] font-mono text-blue-800">
                        Checked in: {dossier.check_in_time ? new Date(dossier.check_in_time).toLocaleString() : '—'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={badgeReturned}
                          onChange={(e) => setBadgeReturned(e.target.checked)}
                          className="rounded text-blue-600"
                        />
                        <span>Physical Gate Badge Returned ({dossier.badge_number})</span>
                      </label>
                      <input
                        type="text"
                        value={gateNotes}
                        onChange={(e) => setGateNotes(e.target.value)}
                        placeholder="Exit Inspection Notes (Optional)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleCheckOut}
                      className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{actionLoading ? 'Checking Out...' : 'Complete Check-Out & Close Visit Pass'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Paginated, Searchable, Filterable Gate Pass Queue */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">Gate Pass Registry & Schedule Queue</h2>
            <p className="text-[11px] text-slate-500">Filter by status, destination, date, or search by pass number, badge, plate, or visitor ID</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={filters.search}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, search: e.target.value }));
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              placeholder="Search name, pass, plate..."
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <select
              value={filters.status}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, status: e.target.value }));
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="approved">Allowed (Approved)</option>
              <option value="checked_in">Checked In</option>
              <option value="pending">Pending Approval</option>
              <option value="rejected">Declined</option>
              <option value="checked_out">Checked Out</option>
            </select>
            <select
              value={filters.destination_type}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, destination_type: e.target.value }));
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="all">All Destinations</option>
              <option value="tenant">Tenant Companies</option>
              <option value="itpc_admin">ITPC Administration</option>
            </select>
            <input
              type="date"
              value={filters.date}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, date: e.target.value }));
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500">
              <tr>
                <th className="px-4 py-3">Pass / Badge</th>
                <th className="px-4 py-3">Visitor & Group</th>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Schedule</th>
                <th className="px-4 py-3">Vehicle & Materials</th>
                <th className="px-4 py-3">Clearance Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visitorsQueue.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    {activityLoading ? 'Loading gate queue...' : 'No visitor passes match the current filters.'}
                  </td>
                </tr>
              ) : (
                visitorsQueue.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold text-blue-700 block">{row.visitor_number}</span>
                      {row.badge_number && (
                        <span className="font-mono text-[10px] text-indigo-700 font-semibold">{row.badge_number}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-slate-900 block">{row.name}</span>
                      <span className="text-[11px] text-slate-500">
                        {row.company || 'Public'} • {row.visitors_count || 1} person(s)
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-800 block">
                        {row.destination_type === 'itpc_admin' ? 'ITPC Admin' : (row.tenant_name || 'Tenant')}
                      </span>
                      <span className="text-[11px] text-slate-400">{row.designated_gate || 'Gate 1'}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-800 block">
                        {row.visit_date ? String(row.visit_date).slice(0, 10) : '—'}
                      </span>
                      <span className="text-[11px] text-slate-500">{row.arrival_time || ''} EAT</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-[11px] text-slate-700 block">
                        {row.vehicle_registration || 'No Vehicle'}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {row.materials_count || 0} material(s){row.parking_requested ? ' • Parking' : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        CLEARANCE_STYLES[row.clearance?.clearance_code]?.badge || 'bg-slate-600 text-white'
                      }`}>
                        {row.clearance?.clearance_label || row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setScanInput(row.badge_number || row.visitor_number);
                          handleScanCode(row.badge_number || row.visitor_number);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold"
                      >
                        Inspect / Scan
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} passes)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPagination((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40 flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPagination((prev) => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white disabled:opacity-40 flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Printable Official Gate Pass QR Badge Modal */}
      {showBadgeModal && dossier && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-bold">Official Visitor Gate Pass Badge</h3>
                  <p className="text-[10px] text-slate-400">Scan this badge at exit to complete Check-Out</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowBadgeModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div id="printable-gate-badge" className="p-6 bg-white text-slate-900 space-y-4">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                    ETHIOPIAN IT PARK CORPORATION
                  </span>
                  <h4 className="text-base font-black text-slate-900">VISITOR GATE BADGE</h4>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                  dossier.status === 'checked_in'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-white'
                }`}>
                  {dossier.status === 'checked_in' ? 'CHECKED IN' : String(dossier.status).toUpperCase()}
                </span>
              </div>

              <div className="flex flex-col items-center py-1">
                <img
                  src={dossier.badge_qr_url || dossier.qr_code_url || dossier.qr_code}
                  alt="Gate Badge QR"
                  className="w-40 h-40 rounded-xl border-2 border-slate-900 p-1.5 bg-white"
                />
                <p className="font-mono text-xs font-extrabold text-indigo-700 mt-2">
                  {dossier.badge_number || dossier.visitor_number}
                </p>
                <p className="font-mono text-[10px] text-slate-500">
                  Pass Ref: {dossier.visitor_number}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Primary Visitor:</span>
                  <strong className="text-slate-900">{dossier.name}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Group Size:</span>
                  <strong className="text-slate-900">{(dossier.group_visitors || []).length || 1} Person(s)</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Destination:</span>
                  <strong className="text-slate-900">
                    {dossier.destination_type === 'itpc_admin' ? 'ITPC Administration' : (dossier.tenant_name || 'Tenant')}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Gate / Schedule:</span>
                  <span className="text-slate-800 font-semibold">
                    {dossier.check_in_gate || dossier.designated_gate || 'Gate 1'} ({clearance?.visit_date})
                  </span>
                </div>
                {dossier.vehicle_registration && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Vehicle / Parking:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {dossier.vehicle_registration} {dossier.parking_zone ? `(${dossier.parking_zone})` : ''}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Declared Materials:</span>
                  <span className="text-slate-800 font-semibold">{(dossier.materials || []).length} Item(s)</span>
                </div>
                {dossier.check_in_time && (
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 mt-1.5 text-[11px]">
                    <span className="text-slate-500">Checked-In At:</span>
                    <strong className="text-emerald-700">{new Date(dossier.check_in_time).toLocaleString()}</strong>
                  </div>
                )}
              </div>

              <p className="text-[10px] text-center text-slate-400 font-mono">
                Present & Scan Badge at Gate Upon Exit for Mandatory Check-Out
              </p>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBadgeModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/70"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handlePrintBadge}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>Print Gate Pass Badge</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, tone = 'slate' }) {
  const colors = {
    emerald: 'border-emerald-200 bg-emerald-50/50 text-emerald-900',
    blue: 'border-blue-200 bg-blue-50/50 text-blue-900',
    amber: 'border-amber-200 bg-amber-50/50 text-amber-900',
    slate: 'border-slate-200 bg-white text-slate-900'
  };
  return (
    <div className={`rounded-2xl border p-4 shadow-xs ${colors[tone] || colors.slate}`}>
      <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">{label}</p>
      <p className="text-2xl font-black mt-1">{value}</p>
    </div>
  );
}
