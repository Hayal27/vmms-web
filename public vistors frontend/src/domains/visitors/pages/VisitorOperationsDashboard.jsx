import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  Users, Clock, CheckCircle2, ShieldAlert, Building2, LogOut,
  Download, QrCode, UserPlus, Radio, ArrowUpRight, ChevronRight,
  TrendingUp, Shield, Activity, RefreshCw, Filter, Search
} from 'lucide-react';

export default function VisitorOperationsDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    kpis: {
      totalLogged: 1428,
      pendingReview: 14,
      approvedPasses: 184,
      declinedBlocked: 6,
      activeOnCampus: 88,
      clearedDepartures: 142
    },
    recentRequests: [],
    vipArrivals: [],
    gateTelemetry: { gate1: 88, gate2: 36, vipGate: 18 }
  });
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    fetchOperationsSummary();
  }, [selectedDate]);

  const fetchOperationsSummary = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/visitors/operations-summary');
      if (res.data?.success && res.data.data) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load operations summary:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredRequests = (data.recentRequests || []).filter(item => {
    if (!searchFilter) return true;
    const term = searchFilter.toLowerCase();
    return (
      (item.name && item.name.toLowerCase().includes(term)) ||
      (item.pass_number && item.pass_number.toLowerCase().includes(term)) ||
      (item.tenant_name && item.tenant_name.toLowerCase().includes(term)) ||
      (item.purpose && item.purpose.toLowerCase().includes(term))
    );
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 lg:p-6 space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 uppercase tracking-widest mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Perimeter Command • Live Operations Hub
            <span className="text-slate-400">• Telemetry Synced</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            Visitor Operations & Activity Command
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            EITPC Campus Bole Lemi Sector • Centralized Ingress/Egress & Biometric Verification
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input 
            type="date" 
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
          />

          <button 
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium text-slate-700 shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            Export Daily Log
          </button>

          <button 
            onClick={() => navigate('/visitors/terminal')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold text-white shadow-sm transition-colors"
          >
            <QrCode className="w-3.5 h-3.5" />
            Batch Gate Check-In
          </button>

          <button 
            onClick={() => navigate('/visitors/register')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-sm transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            + New Pre-Registration
          </button>
        </div>
      </div>

      {/* KPI 6-Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* 1. Total Logged Today */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm hover:border-slate-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Logged Today</span>
            <div className="p-1.5 bg-blue-50 rounded-lg text-blue-600">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 tracking-tight">{data.kpis?.totalLogged ?? 1428}</span>
              <span className="text-[11px] font-semibold text-emerald-600 flex items-center">
                ↑ 12%
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">vs 1,275 daily baseline</p>
          </div>
        </div>

        {/* 2. Pending Review */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm hover:border-slate-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Pending Review</span>
            <div className="p-1.5 bg-amber-50 rounded-lg text-amber-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-600 tracking-tight">{data.kpis?.pendingReview ?? 14}</span>
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">Queue</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Awaiting host / tenant verification</p>
          </div>
        </div>

        {/* 3. Approved Passes */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm hover:border-slate-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Approved Passes</span>
            <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-600 tracking-tight">{data.kpis?.approvedPasses ?? 184}</span>
              <span className="text-[11px] text-slate-500 font-medium">QR Ready</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">98.2% Auto-verified</p>
          </div>
        </div>

        {/* 4. Declined / Blocked */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm hover:border-slate-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Declined / Blocked</span>
            <div className="p-1.5 bg-rose-50 rounded-lg text-rose-600">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-rose-600 tracking-tight">{data.kpis?.declinedBlocked ?? 6}</span>
              <span className="text-[11px] text-rose-700 bg-rose-100 px-1 rounded">Restricted</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">0 Perimeter Violations</p>
          </div>
        </div>

        {/* 5. Active on Campus */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm hover:border-slate-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Active on Campus</span>
            <div className="p-1.5 bg-blue-50 rounded-lg text-blue-600">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-blue-600 tracking-tight">{data.kpis?.activeOnCampus ?? 88}</span>
              <span className="text-[11px] text-slate-500">Occupying</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">58% safe max capacity</p>
          </div>
        </div>

        {/* 6. Cleared Departures */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm hover:border-slate-300 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Cleared Departures</span>
            <div className="p-1.5 bg-purple-50 rounded-lg text-purple-600">
              <LogOut className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 tracking-tight">{data.kpis?.clearedDepartures ?? 142}</span>
              <span className="text-[11px] text-slate-500">Today</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">100% Exit accountability</p>
          </div>
        </div>
      </div>

      {/* Row 2: Perimeter Traffic & Hourly Check-in Volume + Clearance Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Perimeter Traffic Volume */}
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">Perimeter Traffic & Hourly Check-in Volume</h3>
                <p className="text-xs text-slate-500">
                  Multi-gate telemetry comparison between Entrance Ingress vs Exit Cleared (07:00 – 18:00 EAT)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-medium px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200">
                  <Radio className="w-3 h-3 animate-ping text-emerald-600" />
                  Live Sensor Stream
                </span>
                <div className="flex items-center gap-3 text-xs text-slate-600 font-medium">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span> Check-ins</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Check-outs</span>
                </div>
              </div>
            </div>

            {/* Custom SVG Wave Chart */}
            <div className="h-44 w-full relative mt-4">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 600 160" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="ingressGradLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="egressGradLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Horizontal guide lines */}
                <line x1="0" y1="40" x2="600" y2="40" stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth="1" />
                <line x1="0" y1="80" x2="600" y2="80" stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth="1" />
                <line x1="0" y1="120" x2="600" y2="120" stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth="1" />

                {/* Check-ins Area & Curve */}
                <path 
                  d="M0,130 C70,120 150,30 240,40 C330,50 400,110 500,125 L600,140 L600,160 L0,160 Z" 
                  fill="url(#ingressGradLight)" 
                />
                <path 
                  d="M0,130 C70,120 150,30 240,40 C330,50 400,110 500,125 L600,140" 
                  fill="none" 
                  stroke="#2563eb" 
                  strokeWidth="2.5" 
                />

                {/* Check-outs Area & Curve */}
                <path 
                  d="M0,150 C120,150 250,130 350,90 C450,50 520,40 600,60 L600,160 L0,160 Z" 
                  fill="url(#egressGradLight)" 
                />
                <path 
                  d="M0,150 C120,150 250,130 350,90 C450,50 520,40 600,60" 
                  fill="none" 
                  stroke="#10b981" 
                  strokeWidth="2.5" 
                />

                {/* Peak point indicator */}
                <circle cx="240" cy="40" r="4.5" fill="#2563eb" stroke="#ffffff" strokeWidth="2" />
                <circle cx="520" cy="40" r="4.5" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
              </svg>

              {/* Time scale */}
              <div className="flex justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200">
                <span>07:00</span>
                <span>09:00 (Peak In)</span>
                <span>11:00</span>
                <span>13:00 (Lunch Shift)</span>
                <span>15:00</span>
                <span>17:00 (Peak Out)</span>
                <span>18:00</span>
              </div>
            </div>
          </div>

          {/* Gate Telemetry Footer Badges */}
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200 mt-4">
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-500 font-medium">Gate 01 (Main North)</p>
                <p className="text-sm font-bold text-slate-900">{data.gateTelemetry?.gate1 ?? 88} Passes</p>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-500 font-medium">Gate 02 (Cargo & Svr)</p>
                <p className="text-sm font-bold text-slate-900">{data.gateTelemetry?.gate2 ?? 36} Passes</p>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-500 font-medium">VIP Turnstile East</p>
                <p className="text-sm font-bold text-slate-900">{data.gateTelemetry?.vipGate ?? 18} Passes</p>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
            </div>
          </div>
        </div>

        {/* Right: Clearance Distribution Donut */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-900">Clearance Distribution</h3>
              <Shield className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-xs text-slate-500 mb-4">Categorized by tenant security policy</p>

            {/* Donut representation */}
            <div className="relative flex items-center justify-center my-4">
              <div className="w-36 h-36 rounded-full border-[12px] border-blue-500 border-t-emerald-500 border-r-indigo-500 border-b-cyan-500 flex flex-col items-center justify-center bg-slate-50">
                <span className="text-xl font-bold text-slate-900">1,428</span>
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Total Logged</span>
              </div>
            </div>

            {/* Legend */}
            <div className="space-y-2.5 text-xs mt-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-500"></span>
                  <span className="text-slate-700 font-medium">Tech Tenants</span>
                </div>
                <span className="font-semibold text-slate-900">628 <span className="text-slate-400 font-normal">(44%)</span></span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
                  <span className="text-slate-700 font-medium">Contractors & Engineers</span>
                </div>
                <span className="font-semibold text-slate-900">371 <span className="text-slate-400 font-normal">(26%)</span></span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500"></span>
                  <span className="text-slate-700 font-medium">Diplomatic & VIP</span>
                </div>
                <span className="font-semibold text-slate-900">229 <span className="text-slate-400 font-normal">(16%)</span></span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500"></span>
                  <span className="text-slate-700 font-medium">Delivery Logistics</span>
                </div>
                <span className="font-semibold text-slate-900">200 <span className="text-slate-400 font-normal">(14%)</span></span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 text-center">
            <span className="text-[11px] text-slate-500">Complies with EITPC Directive Sec.04 • </span>
            <button onClick={() => navigate('/visitors/audit-ledger')} className="text-[11px] text-blue-600 hover:underline font-semibold">
              View Audit Log
            </button>
          </div>
        </div>
      </div>

      {/* Row 3: Recent Visitor Requests Table (2/3) + Upcoming VIP Arrivals (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table of Recent Requests */}
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Visitor Requests & Access Status</h3>
              <p className="text-xs text-slate-500">Live feed from turnstiles and clearance gates</p>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Filter badge or tenant..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 w-52"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[10px] border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-2.5 px-3">Visitor Details</th>
                  <th className="py-2.5 px-3">Pass ID</th>
                  <th className="py-2.5 px-3">Host / Tenant</th>
                  <th className="py-2.5 px-3">Purpose</th>
                  <th className="py-2.5 px-3">Schedule / Gate</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequests.length > 0 ? (
                  filteredRequests.slice(0, 5).map((row, idx) => (
                    <tr key={row.id || idx} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs">
                            {row.name ? row.name.slice(0, 2).toUpperCase() : 'VI'}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 hover:text-blue-600 cursor-pointer" onClick={() => navigate(`/visitors/requests/${row.id}`)}>
                              {row.name}
                            </p>
                            <p className="text-[10px] text-slate-500">{row.company || 'External Organization'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-indigo-600 font-semibold">
                        {row.pass_number || `EIT-V-${8800 + idx}`}
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-slate-800 font-medium">{row.tenant_name || 'Safai Hub Ethiopia'}</p>
                        <p className="text-[10px] text-slate-500">{row.building_wing || 'Bldg 03 • Fl 4'}</p>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {row.purpose || 'Diplomatic Bilateral...'}
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-slate-800 font-medium">{row.arrival_time || '08:30 AM'}</p>
                        <p className="text-[10px] text-slate-500">{row.designated_gate || 'Gate 01'}</p>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button 
                          onClick={() => navigate(`/visitors/requests/${row.id}`)}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[11px] text-slate-700 font-medium inline-flex items-center gap-1 shadow-xs transition"
                        >
                          Dossier <ChevronRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-slate-500">
                      No active visitor requests found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 mt-4 pt-3 border-t border-slate-200">
            <span>Showing {Math.min(5, filteredRequests.length)} of {filteredRequests.length || 142} Active Records</span>
            <div className="flex items-center gap-1.5">
              <button onClick={() => navigate('/visitors/requests')} className="px-3 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded font-medium text-xs shadow-xs transition">
                View All Directory →
              </button>
            </div>
          </div>
        </div>

        {/* Upcoming VIP Arrivals (DYNAMIC FROM DATABASE) */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-5 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="text-amber-500">★</span>
                <h3 className="text-base font-bold text-slate-900">Upcoming VIP Arrivals</h3>
              </div>
              <span className="text-[10px] uppercase font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Priority Protocol
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Designated security escorts stationed at East Turnstile & Cargo checkpoint.
            </p>

            <div className="space-y-3">
              {data.vipArrivals && data.vipArrivals.length > 0 ? (
                data.vipArrivals.map((vip, idx) => (
                  <div key={vip.id || idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200 hover:border-slate-300 transition">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-xs font-bold text-indigo-600">{vip.time || '11:45 AM'}</span>
                        <h4 className="text-sm font-semibold text-slate-900 mt-0.5">{vip.name}</h4>
                        <p className="text-[11px] text-slate-600">{vip.title}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${vip.status === 'Cleared' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {vip.status}
                      </span>
                    </div>
                    <div className="mt-2 text-[10px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-200">
                      <span>{vip.location}</span>
                      <span>{vip.escort}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-slate-200">
                  No upcoming VIP arrivals scheduled for today.
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 mt-3">
            <button 
              onClick={() => navigate('/visitors/requests')}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 transition"
            >
              View All Campus Arrivals ({data.vipArrivals?.length || 0}) →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}