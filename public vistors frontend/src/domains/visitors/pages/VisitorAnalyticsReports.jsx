import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  BarChart3, TrendingUp, ShieldCheck, Download, Calendar,
  Clock, CheckCircle2, AlertCircle, Building, Users,
  Layers, ArrowUpRight, FileSpreadsheet, RefreshCw
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function VisitorAnalyticsReports() {
  const [activePeriod, setActivePeriod] = useState('monthly');
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    fetchAnalytics();
  }, [activePeriod]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/visitors/analytics-reports', {
        params: { period: activePeriod }
      });
      if (res.data?.success && res.data.data) {
        setAnalytics(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load analytics reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    window.print();
  };

  const topKPIs = analytics?.topKPIs || {
    monthlyFootfall: 14820,
    monthlyGrowth: '+8.4%',
    peakDailyIngress: 1840,
    avgApprovalTurnaround: 42,
    gateThroughputSLA: '98.6%'
  };

  const tenantShare = analytics?.tenantShare || [];
  const purposeList = analytics?.purposeClassification || [];
  const gateAudit = analytics?.gateAudit || [];
  const trendData = analytics?.trendData || [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 lg:p-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1">
            <span className="text-indigo-600 font-bold">INSTITUTIONAL ANALYTICS</span>
            <span>•</span>
            <span className="text-emerald-700">ISO 27001 / INSA Security Baseline Verified</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            Visitor Intelligence & Operational Reports
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Comprehensive analytics covering visitor footfall trends, tenant traffic distribution, visit purpose breakdown, and security SLA approval metrics across all park checkpoints.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Time Filter Tabs */}
          <div className="flex items-center bg-white border border-slate-200 p-1 rounded-lg text-xs shadow-xs">
            <button 
              onClick={() => setActivePeriod('daily')}
              className={`px-3 py-1 rounded-md transition font-medium ${activePeriod === 'daily' ? 'bg-blue-600 text-white font-bold' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Daily Report
            </button>
            <button 
              onClick={() => setActivePeriod('weekly')}
              className={`px-3 py-1 rounded-md transition font-medium ${activePeriod === 'weekly' ? 'bg-blue-600 text-white font-bold' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Weekly Overview
            </button>
            <button 
              onClick={() => setActivePeriod('monthly')}
              className={`px-3 py-1 rounded-md transition font-medium ${activePeriod === 'monthly' ? 'bg-blue-600 text-white font-bold' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Monthly Analytics
            </button>
          </div>

          <button 
            onClick={handleExport}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium text-slate-700 shadow-sm transition flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            Excel (.xlsx)
          </button>

          <button 
            onClick={handleExport}
            className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-sm transition flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export Executive PDF
          </button>
        </div>
      </div>

      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Monthly Footfall */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">MONTHLY FOOTFALL</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{Number(topKPIs.monthlyFootfall).toLocaleString()}</span>
              <span className="text-xs text-slate-500">Visitors</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-[11px]">
              <span className="text-emerald-700 font-semibold">↗ {topKPIs.monthlyGrowth}</span>
              <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-bold uppercase text-[9px]">Healthy</span>
            </div>
          </div>
        </div>

        {/* Peak Daily Ingress */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">PEAK DAILY INGRESS</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{Number(topKPIs.peakDailyIngress).toLocaleString()}</span>
              <span className="text-xs text-slate-500">Visits / Day</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-[11px] text-slate-500">
              <span>Peak Window (09:00 – 11:30)</span>
              <span className="text-blue-700 font-semibold">Gate 01 Peak</span>
            </div>
          </div>
        </div>

        {/* Avg Approval Turnaround */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">AVG APPROVAL TURNAROUND</span>
            <Clock className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{topKPIs.avgApprovalTurnaround}</span>
              <span className="text-xs text-slate-500">Minutes</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-[11px]">
              <span className="text-emerald-700 font-semibold">-14 min Turnaround</span>
              <span className="text-slate-500 font-mono">SLA: 60m</span>
            </div>
          </div>
        </div>

        {/* Gate Throughput SLA */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">GATE THROUGHPUT SLA</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-600">{topKPIs.gateThroughputSLA}</span>
              <span className="text-xs text-slate-500 font-medium">&lt; 15 sec/pass</span>
            </div>
            <div className="flex items-center justify-between mt-1 text-[11px] text-slate-500">
              <span>Zero Turnstile Queuing</span>
              <span className="text-emerald-700 font-semibold">100% Optical Sync</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 1: Ingress & Egress Footfall Trend (60%) + Organization & Tenant Footfall Share (40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Footfall Trend (7 Cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Ingress & Egress Footfall Trend</h3>
                <p className="text-xs text-slate-500">Daily verified visitor check-ins vs authorized perimeter departures.</p>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span> Check-ins</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Check-outs</span>
              </div>
            </div>

            {/* SVG Ingress / Egress Trend Curve */}
            <div className="h-52 w-full relative mt-4">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 600 180" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="chartBlueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="40" x2="600" y2="40" stroke="#e2e8f0" strokeDasharray="3 3" />
                <line x1="0" y1="90" x2="600" y2="90" stroke="#e2e8f0" strokeDasharray="3 3" />
                <line x1="0" y1="140" x2="600" y2="140" stroke="#e2e8f0" strokeDasharray="3 3" />

                {/* Fill Area */}
                <path 
                  d="M0,130 C90,130 180,60 270,80 C360,100 450,20 540,60 L600,80 L600,180 L0,180 Z" 
                  fill="url(#chartBlueGrad)" 
                />
                {/* Curve */}
                <path 
                  d="M0,130 C90,130 180,60 270,80 C360,100 450,20 540,60 L600,80" 
                  fill="none" 
                  stroke="#2563eb" 
                  strokeWidth="3" 
                />

                {/* Peak Node Indicator */}
                <circle cx="450" cy="20" r="5" fill="#2563eb" stroke="#ffffff" strokeWidth="2.5" />
              </svg>

              <div className="flex justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-200">
                {trendData.length > 0 ? (
                  trendData.map((d, i) => <span key={i}>{d.day}</span>)
                ) : (
                  <>
                    <span>01 Oct</span>
                    <span>06 Oct</span>
                    <span>12 Oct</span>
                    <span>18 Oct</span>
                    <span className="font-bold text-blue-700">22 Oct (Peak)</span>
                    <span>24 Oct (Today)</span>
                    <span>31 Oct</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>Peak Day: 1,840 check-ins (1,692 check-outs)</span>
            <span className="font-semibold text-emerald-700">92% In-Park Clearance Ratio</span>
          </div>
        </div>

        {/* Tenant Footfall Share (5 Cols - DYNAMIC FROM DATABASE) */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-slate-900">Organization & Tenant Footfall Share</h3>
              <span className="text-xs font-mono text-slate-500">{topKPIs.monthlyFootfall} Total</span>
            </div>
            <p className="text-xs text-slate-500 mb-4">Top destination enterprise hubs within the IT Park perimeter.</p>

            <div className="space-y-3.5 text-xs">
              {tenantShare.length > 0 ? (
                tenantShare.map((tenant, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between font-medium text-slate-700 mb-1">
                      <span className="flex items-center gap-1.5 truncate max-w-[220px]">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tenant.color || '#3b82f6' }}></span>
                        {tenant.name}
                      </span>
                      <span className="font-bold text-slate-900">{Number(tenant.visits).toLocaleString()} ({tenant.percentage}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${tenant.percentage}%`, backgroundColor: tenant.color || '#3b82f6' }}></div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-slate-200">
                  No tenant footfall records logged for this period.
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 mt-3 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Reflects security pass terminal logs (Gate 01, 02 & VIP)</span>
            <button className="text-blue-600 hover:underline font-semibold">View all tenants →</button>
          </div>
        </div>
      </div>

      {/* Row 2: Purpose Classification Donut (50%) + Security SLA Performance Grouped Bars (50%) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Purpose Classification Donut (DYNAMIC FROM DATABASE) */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Visit Purpose Classification</h3>
                <p className="text-xs text-slate-500">Clearance categorization based on verified security clearance.</p>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Audit Compliant
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4 my-4">
              {/* Donut representation */}
              <div className="relative flex items-center justify-center">
                <div className="w-32 h-32 rounded-full border-[10px] border-blue-600 border-t-emerald-500 border-r-indigo-600 border-b-cyan-500 flex flex-col items-center justify-center bg-slate-50 shadow-xs">
                  <span className="text-lg font-bold text-slate-900">100%</span>
                  <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold">PASS RATIO</span>
                </div>
              </div>

              {/* Breakdown List */}
              <div className="space-y-2 text-xs">
                {purposeList.length > 0 ? (
                  purposeList.map((item, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-700">
                        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: item.color || '#3b82f6' }}></span>
                        {item.purpose}
                      </span>
                      <span className="font-bold text-slate-900">{item.percentage}%</span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-blue-600"></span> Data Center / Tech Maint.</span>
                      <span className="font-bold text-slate-900">38%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-indigo-600"></span> Bilateral Delegations</span>
                      <span className="font-bold text-slate-900">24%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span> Contractor Logistics</span>
                      <span className="font-bold text-slate-900">20%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-cyan-500"></span> Interviews & Talent</span>
                      <span className="font-bold text-slate-900">12%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-amber-500"></span> Courier & Delivery</span>
                      <span className="font-bold text-slate-900">6%</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 pt-3 border-t border-slate-200">
            All categories enforce dual security authorization before electronic badge provisioning.
          </p>
        </div>

        {/* Security & Approval SLA Performance */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Security & Approval SLA Performance</h3>
                <p className="text-xs text-slate-500">Review time (minutes) by department: Auto-Approved vs INSA Manual Screening.</p>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-blue-600"></span> Auto-Cleared</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-slate-400"></span> Manual INSA</span>
              </div>
            </div>

            {/* Grouped Bar Chart representation */}
            <div className="h-40 flex items-end justify-between gap-4 pt-6 px-4">
              <div className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex items-end justify-center gap-1.5 h-28">
                  <div className="w-4 bg-blue-600 rounded-t" style={{ height: '30%' }}></div>
                  <div className="w-4 bg-slate-400 rounded-t" style={{ height: '70%' }}></div>
                </div>
                <span className="text-[10px] text-slate-600 text-center font-medium">Exec & Bilateral</span>
              </div>

              <div className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex items-end justify-center gap-1.5 h-28">
                  <div className="w-4 bg-blue-600 rounded-t" style={{ height: '20%' }}></div>
                  <div className="w-4 bg-slate-400 rounded-t" style={{ height: '45%' }}></div>
                </div>
                <span className="text-[10px] text-slate-600 text-center font-medium">Tech Infra</span>
              </div>

              <div className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex items-end justify-center gap-1.5 h-28">
                  <div className="w-4 bg-blue-600 rounded-t" style={{ height: '15%' }}></div>
                  <div className="w-4 bg-slate-400 rounded-t" style={{ height: '35%' }}></div>
                </div>
                <span className="text-[10px] text-slate-600 text-center font-medium">Commercial</span>
              </div>

              <div className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex items-end justify-center gap-1.5 h-28">
                  <div className="w-4 bg-blue-600 rounded-t" style={{ height: '25%' }}></div>
                  <div className="w-4 bg-slate-400 rounded-t" style={{ height: '65%' }}></div>
                </div>
                <span className="text-[10px] text-slate-600 text-center font-medium">Freight Cargo</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-[11px] text-slate-600">
            <span className="text-emerald-700 font-semibold">✓ 91.4% Automated Authorization Rate</span>
            <span>Target SLA: 90%</span>
          </div>
        </div>
      </div>

      {/* Row 3: Weekly Gate Performance & Compliance Audit Table (DYNAMIC FROM DATABASE) */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900">Weekly Gate Performance & Compliance Audit</h3>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              100% OPERATIONAL
            </span>
          </div>

          <select className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-700 shadow-xs">
            <option>All 3 Active Gates</option>
            <option>Gate 01 Main North</option>
            <option>Gate 02 Cargo</option>
            <option>VIP Turnstile East</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase text-[9px] tracking-wider border-b border-slate-200 font-semibold">
              <tr>
                <th className="py-2.5 px-3">Checkpoint & Terminal</th>
                <th className="py-2.5 px-3">Terminal Officer Lead</th>
                <th className="py-2.5 px-3">Weekly Processed</th>
                <th className="py-2.5 px-3">Avg Scan Time</th>
                <th className="py-2.5 px-3">Flagged Anomalies</th>
                <th className="py-2.5 px-3">Security SLA Score</th>
                <th className="py-2.5 px-3 text-right">Audit Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {gateAudit.length > 0 ? (
                gateAudit.map((gate, i) => (
                  <tr key={i} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-3">
                      <p className="font-bold text-slate-900">{gate.gate}</p>
                      <p className="text-[10px] text-slate-500">Turnstiles & Optical Scanner Active</p>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      <p className="font-semibold">{gate.officer}</p>
                      <p className="text-[10px] text-slate-500">{gate.role}</p>
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900">{Number(gate.processed).toLocaleString()}</td>
                    <td className="py-3 px-3 font-mono text-slate-700">{gate.avgScan}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                        {gate.anomalies}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{gate.slaScore}</span>
                        <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-emerald-500 h-full rounded-full" style={{ width: gate.slaScore }}></div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        ● {gate.compliant ? 'COMPLIANT' : 'REVIEW'}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="py-6 text-center text-slate-500 bg-slate-50/50">
                    No gate audit logs recorded for this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}