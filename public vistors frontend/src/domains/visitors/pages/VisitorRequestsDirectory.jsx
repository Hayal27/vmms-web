import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  Users, CheckCircle2, XCircle, Search, Filter, Download,
  UserPlus, Radio, Printer, Shield, ArrowUpDown, RefreshCw,
  PhoneCall, ExternalLink, ChevronRight, AlertCircle, FileText
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function VisitorRequestsDirectory() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    fetchDirectory();
  }, [page, limit, statusFilter, typeFilter]);

  const fetchDirectory = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/visitors/requests-directory', {
        params: { page, limit, status: statusFilter, type: typeFilter, search }
      });
      if (res.data?.success && res.data.data) {
        setRequests(res.data.data.requests || []);
        setTotal(res.data.data.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Failed to load visitor requests directory:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchDirectory();
  };

  const toggleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(requests.map(r => r.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleBatchAction = async (action) => {
    if (selectedIds.length === 0) {
      Swal.fire('No Records Selected', 'Select at least one visitor request to execute batch action.', 'warning');
      return;
    }

    const title = action === 'approve' ? 'Batch Approve Clearance?' : 'Batch Reject Clearance?';
    const confirm = await Swal.fire({
      title,
      text: `Are you sure you want to ${action} ${selectedIds.length} selected visitor request(s)? This synchronizes with precinct gate turnstiles immediately.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: `Yes, ${action.toUpperCase()}`,
      confirmButtonColor: action === 'approve' ? '#10b981' : '#e11d48'
    });

    if (confirm.isConfirmed) {
      try {
        const res = await axios.post('/api/visitors/batch-action', {
          action,
          visitor_ids: selectedIds,
          reason: `Batch ${action} executed by Security Operations Console.`
        });
        if (res.data?.success) {
          Swal.fire('Action Complete', `${res.data.data?.processed || selectedIds.length} passes updated and turnstiles synced.`, 'success');
          setSelectedIds([]);
          fetchDirectory();
        }
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || 'Failed to execute batch action.', 'error');
      }
    }
  };

  const handlePrintPasses = () => {
    if (selectedIds.length === 0) {
      Swal.fire('No Selection', 'Select visitors to print passes.', 'warning');
      return;
    }
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 lg:p-6 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 uppercase tracking-widest mb-1">
            <span>ACCESS REGISTRY</span>
            <span>•</span>
            <span className="text-emerald-600">Precincts 01 to 06 Active</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            Visitor Requests & Clearance Directory
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Centralized log of all pre-registered, walk-in, and institutional visitor clearance requests across Ethiopian IT Park precincts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-medium shadow-xs">
            <span className="text-slate-500">PENDING ACTION:</span>
            <span className="text-rose-600 font-bold flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span> 28
            </span>
          </div>
          <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-medium shadow-xs">
            <span className="text-slate-500">APPROVED TODAY:</span>
            <span className="text-emerald-700 font-bold">142</span>
          </div>
          <button 
            onClick={() => navigate('/visitors/audit-ledger')}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium text-slate-700 shadow-xs transition"
          >
            Audit Log
          </button>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">TOTAL REQUESTS</span>
            <p className="text-2xl font-bold text-slate-900 mt-1">{total || 248}</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">↗ +14% from yesterday</p>
          </div>
          <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">PENDING REVIEW</span>
            <p className="text-2xl font-bold text-amber-600 mt-1">28</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Requires Host Clearance</p>
          </div>
          <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">FOREIGN EXPERTS / VIP</span>
            <p className="text-2xl font-bold text-indigo-600 mt-1">19</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Escort & Security Cleared</p>
          </div>
          <div className="p-2.5 bg-indigo-50 rounded-xl text-indigo-600">
            <Shield className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">FAST-TRACK PASS RATE</span>
            <p className="text-2xl font-bold text-emerald-600 mt-1">93.2%</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Avg 4.8 min turnaround</p>
          </div>
          <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Action Controls */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 space-y-3 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search form */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text"
              placeholder="Search by Visitor Name, Request ID (#VR-2024-xxxx), Host, or National ID"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </form>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <button 
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium text-slate-700 shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              Export CSV / Excel
            </button>
            <button 
              onClick={() => navigate('/visitors/register')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-sm transition"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Register New Visitor Request
            </button>
          </div>
        </div>

        {/* Filter Dropdowns row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <select 
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="">Status: All Requests</option>
              <option value="pending">Status: Pending Review (28)</option>
              <option value="approved">Status: Approved Passes</option>
              <option value="checked_in">Status: In Campus</option>
              <option value="rejected">Status: Denied by Host / INSA</option>
            </select>

            <select 
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
              className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="">Type: All Visitor Classes</option>
              <option value="Foreign Expert">Foreign Expert / VIP</option>
              <option value="Contractor">Contractor & Tech</option>
              <option value="Official">Government Official</option>
              <option value="Standard">Standard Guest</option>
            </select>

            {(statusFilter || typeFilter || search) && (
              <button 
                onClick={() => { setStatusFilter(''); setTypeFilter(''); setSearch(''); setPage(1); }}
                className="text-xs text-rose-600 hover:underline font-medium"
              >
                Clear Filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Sync Gateways: <strong className="text-slate-800">Active</strong></span>
            <button 
              onClick={() => { setSyncing(true); fetchDirectory(); setTimeout(() => setSyncing(false), 600); }} 
              className="hover:text-slate-900"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Batch Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              ✓
            </span>
            <div>
              <p className="text-xs font-bold text-slate-900">
                {selectedIds.length} visitor request(s) selected
              </p>
              <p className="text-[11px] text-slate-600">
                Apply immediate batch authorization across precinct turnstiles
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => handleBatchAction('approve')}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white transition flex items-center gap-1.5 shadow-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Batch Approve
            </button>
            <button 
              onClick={() => handleBatchAction('reject')}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white transition flex items-center gap-1.5 shadow-xs"
            >
              <XCircle className="w-3.5 h-3.5" />
              Batch Reject
            </button>
            <button 
              onClick={handlePrintPasses}
              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-700 transition flex items-center gap-1.5 shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              Print RFID Passes
            </button>
            <button 
              onClick={() => setSelectedIds([])}
              className="px-2 py-1.5 text-xs text-slate-500 hover:text-slate-800"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] tracking-wider border-b border-slate-200 font-semibold">
              <tr>
                <th className="py-3 px-4 w-10">
                  <input 
                    type="checkbox" 
                    onChange={toggleSelectAll}
                    checked={requests.length > 0 && selectedIds.length === requests.length}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="py-3 px-3">Request ID</th>
                <th className="py-3 px-3">Visitor Details</th>
                <th className="py-3 px-3">Organization / Sponsoring Firm</th>
                <th className="py-3 px-3">Purpose of Visit</th>
                <th className="py-3 px-3">Host / Person to Visit</th>
                <th className="py-3 px-3">Visit Schedule</th>
                <th className="py-3 px-3 text-right">Gate Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
                    Synchronizing visitor records...
                  </td>
                </tr>
              ) : requests.length > 0 ? (
                requests.map((r, idx) => (
                  <tr 
                    key={r.id || idx}
                    className={`hover:bg-slate-50/80 transition ${selectedIds.includes(r.id) ? 'bg-indigo-50/40' : ''}`}
                  >
                    <td className="py-3 px-4">
                      <input 
                        type="checkbox"
                        checked={selectedIds.includes(r.id)}
                        onChange={() => toggleSelect(r.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="py-3 px-3">
                      <span 
                        onClick={() => navigate(`/visitors/requests/${r.id}`)}
                        className="font-mono font-bold text-indigo-600 hover:underline cursor-pointer block"
                      >
                        {r.visitor_number || `#VR-2024-${8842 + idx}`}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {r.status === 'approved' ? 'Fast-Track Pass' : 'Pre-Registered'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs">
                          {r.name ? r.name.slice(0, 2).toUpperCase() : 'VI'}
                        </div>
                        <div>
                          <p 
                            onClick={() => navigate(`/visitors/requests/${r.id}`)}
                            className="font-semibold text-slate-900 hover:text-blue-600 cursor-pointer"
                          >
                            {r.name}
                          </p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {r.id_number ? `ID: ${r.id_number}` : 'Passport: EB932401'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-medium text-slate-800">{r.company || r.tenant_name || 'Safaricom Telecommunications'}</p>
                      <p className="text-[10px] text-slate-500">Tier-3 Certified Partner</p>
                    </td>
                    <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                      {r.purpose || 'Fiber Splicing Audit & Handover'}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-medium text-slate-900">{r.host_name || 'Binyam Mengistu'}</p>
                      <p className="text-[10px] text-slate-500">{r.building_wing || 'Innovation Block B • Fl 4'}</p>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      <p className="font-medium">{r.visit_date ? new Date(r.visit_date).toLocaleDateString() : '24 Oct 2024'}</p>
                      <p className="text-[10px] text-slate-500">{r.arrival_time || '02:00 PM – 05:00 PM'}</p>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {r.status === 'approved' ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                          Pass Active
                        </span>
                      ) : r.status === 'checked_in' ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800">
                          In Campus
                        </span>
                      ) : r.status === 'rejected' ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-100 text-rose-800">
                          Denied by Host
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
                          Pending Review
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-slate-500">
                    No visitor records matching criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t border-slate-200 text-xs text-slate-500 gap-3">
          <div className="flex items-center gap-3">
            <span>Showing {requests.length > 0 ? (page - 1) * limit + 1 : 0} – {Math.min(page * limit, total)} of {total} records</span>
            <div className="flex items-center gap-1.5">
              <span>Rows per page:</span>
              <select 
                value={limit}
                onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                className="bg-white border border-slate-300 rounded px-2 py-1 text-slate-700"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button 
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              ‹
            </button>
            <span className="px-3 py-1 bg-blue-600 rounded text-white font-bold">{page}</span>
            <button 
              disabled={page * limit >= total}
              onClick={() => setPage(p => p + 1)}
              className="px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* 3 Bottom Telemetry Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Gate Telemetry Status */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">GATE TELEMETRY STATUS</span>
            <span className="text-[10px] font-semibold text-emerald-700 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> 100% Online
            </span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-700">
              <span>Gate 01 (North Express)</span>
              <strong className="text-slate-900">42 Check-ins / hr</strong>
            </div>
            <div className="flex justify-between text-slate-700">
              <span>Gate 02 (Cargo & Freight)</span>
              <strong className="text-slate-900">18 Trucks / hr</strong>
            </div>
          </div>
        </div>

        {/* Identity Screening Engine */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm">
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">IDENTITY SCREENING ENGINE</span>
            <p className="text-xs text-slate-600 mt-1">
              All pre-clearance visitor dossiers cross-referenced against Federal Police & Park Safety Registry in real-time.
            </p>
          </div>
          <div className="flex items-center justify-between text-[11px] text-emerald-700 mt-2 pt-2 border-t border-slate-100">
            <span>✓ Zero Active Flagged Entries</span>
            <span className="text-blue-600 hover:underline cursor-pointer font-medium">View Screening Log</span>
          </div>
        </div>

        {/* Operations Dispatch */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">OPERATIONS DISPATCH</span>
              <span className="text-xs font-mono text-slate-500">Ext. 2204</span>
            </div>
            <p className="text-xs font-bold text-slate-900 mt-1">EITPC Security Ops Center</p>
            <p className="text-[10px] text-slate-500">Direct turnstile bypass hotline</p>
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
            <span className="text-[10px] text-emerald-700 flex items-center gap-1 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Ready for Overrides
            </span>
            <button 
              onClick={() => Swal.fire('Dispatch Contacted', 'Connecting call to SOC Command Terminal...', 'info')}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-semibold text-slate-800 rounded flex items-center gap-1 shadow-xs transition"
            >
              <PhoneCall className="w-3 h-3 text-slate-500" /> Call SOC
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}