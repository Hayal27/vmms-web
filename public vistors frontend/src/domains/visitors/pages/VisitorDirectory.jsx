import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Users, Shield, CheckCircle2, XCircle, Search, Filter, Download,
  UserPlus, Radio, Printer, ArrowUpDown, RefreshCw, AlertCircle, 
  FileText, Calendar, Building, Eye, Edit2, Check
} from 'lucide-react';
import Swal from 'sweetalert2';
import VisitorRequestsDirectory from './VisitorRequestsDirectory';

export default function VisitorDirectory() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const activeTab = searchParams.get('tab') === 'registry' || searchParams.get('tab') === 'all' ? 'registry' : 'requests';

  // State for All Visitors Master Registry
  const [visitors, setVisitors] = useState([]);
  const [loadingVisitors, setLoadingVisitors] = useState(false);
  const [registryFilters, setRegistryFilters] = useState({
    status: '',
    visit_date: '',
    search: ''
  });
  const [registryPagination, setRegistryPagination] = useState({
    page: 1,
    limit: 15,
    total: 0
  });

  useEffect(() => {
    if (activeTab === 'registry') {
      fetchRegistry();
    }
  }, [activeTab, registryPagination.page, registryFilters]);

  const fetchRegistry = async () => {
    setLoadingVisitors(true);
    try {
      const params = new URLSearchParams({
        page: registryPagination.page,
        limit: registryPagination.limit,
        status: registryFilters.status,
        visit_date: registryFilters.visit_date,
        search: registryFilters.search
      });
      const res = await axios.get(`/api/visitors?${params}`);
      if (res.data?.success || res.status === 200) {
        setVisitors(res.data?.data || []);
        setRegistryPagination(prev => ({
          ...prev,
          total: res.data?.total || (res.data?.data?.length || 0)
        }));
      }
    } catch (err) {
      console.error('Failed to load master visitors registry:', err);
    } finally {
      setLoadingVisitors(false);
    }
  };

  const handleStatusChange = async (visitorId, newStatus) => {
    try {
      const res = await axios.put(`/api/visitors/${visitorId}/status`, { status: newStatus });
      if (res.data?.success || res.status === 200) {
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: `Visitor status updated to ${newStatus}`,
          showConfirmButton: false,
          timer: 2000
        });
        fetchRegistry();
      }
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Failed to update visitor status.', 'error');
    }
  };

  const exportRegistryCSV = () => {
    if (!visitors || visitors.length === 0) {
      Swal.fire('No Data', 'No visitor records available to export.', 'info');
      return;
    }
    const headers = ['ID', 'Name', 'Email', 'Phone', 'Company', 'Purpose', 'Host', 'Visit Date', 'Status', 'Check-In Time'];
    const rows = visitors.map(v => [
      v.id,
      `"${v.name || ''}"`,
      `"${v.email || ''}"`,
      `"${v.phone_number || ''}"`,
      `"${v.company || ''}"`,
      `"${v.purpose || ''}"`,
      `"${v.host_name || ''}"`,
      `"${v.visit_date || ''}"`,
      `"${v.status || ''}"`,
      `"${v.check_in_time || ''}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `EITPC_Visitors_Registry_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 lg:p-6 space-y-5">
      {/* Top Breadcrumb & Dual View Tab Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 uppercase tracking-widest mb-1">
            <span>VISITOR MANAGEMENT</span>
            <span>•</span>
            <span className="text-slate-500">CENTRAL DIRECTORY</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Enterprise Visitor Directory
          </h1>
        </div>

        {/* Dual Tab Switcher */}
        <div className="inline-flex items-center bg-slate-200/80 p-1 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'requests' })}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
              activeTab === 'requests'
                ? 'bg-white text-blue-700 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-3.5 h-3.5 text-blue-600" />
            Clearance Requests
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-100 text-blue-800 font-mono">
              28
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'registry' })}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
              activeTab === 'registry'
                ? 'bg-white text-blue-700 shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-indigo-600" />
            All Visitors Registry
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-700 font-mono">
              Master
            </span>
          </button>
        </div>
      </div>

      {/* Render Active View */}
      {activeTab === 'requests' ? (
        <div className="-mt-3">
          <VisitorRequestsDirectory />
        </div>
      ) : (
        /* Tab 2: All Visitors Master Registry View */
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-sm space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by Visitor Name, Company, Host, or Email..."
                  value={registryFilters.search}
                  onChange={(e) => setRegistryFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportRegistryCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium text-slate-700 shadow-xs transition"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  Export Master CSV
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/visitors/register')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-sm transition"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Pre-Register Visitor
                </button>
              </div>
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={registryFilters.status}
                  onChange={(e) => setRegistryFilters(prev => ({ ...prev, status: e.target.value }))}
                  className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                >
                  <option value="">Status: All Statuses</option>
                  <option value="pre_registered">Pre-Registered</option>
                  <option value="approved">Approved</option>
                  <option value="checked_in">Checked In</option>
                  <option value="checked_out">Checked Out</option>
                  <option value="expired">Expired</option>
                  <option value="cancelled">Cancelled</option>
                </select>

                <input
                  type="date"
                  value={registryFilters.visit_date}
                  onChange={(e) => setRegistryFilters(prev => ({ ...prev, visit_date: e.target.value }))}
                  className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                />

                {(registryFilters.status || registryFilters.visit_date || registryFilters.search) && (
                  <button
                    type="button"
                    onClick={() => setRegistryFilters({ status: '', visit_date: '', search: '' })}
                    className="text-xs text-rose-600 hover:underline font-medium"
                  >
                    Clear Filters
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 text-slate-500">
                <span>Total Registered Visitors: <strong className="text-slate-900">{registryPagination.total}</strong></span>
                <button
                  type="button"
                  onClick={fetchRegistry}
                  className="p-1 hover:text-slate-900"
                  title="Refresh List"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingVisitors ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          </div>

          {/* Master Visitors Registry Table */}
          <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] tracking-wider border-b border-slate-200 font-semibold">
                  <tr>
                    <th className="py-3 px-4">Visitor Profile</th>
                    <th className="py-3 px-3">Organization</th>
                    <th className="py-3 px-3">Visit Purpose</th>
                    <th className="py-3 px-3">Host / Tenant</th>
                    <th className="py-3 px-3">Visit Date</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Check-In Time</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingVisitors ? (
                    <tr>
                      <td colSpan="8" className="py-12 text-center text-slate-500">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
                          <p className="text-xs font-medium">Loading Visitor Registry records...</p>
                        </div>
                      </td>
                    </tr>
                  ) : visitors.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="py-12 text-center text-slate-500">
                        No visitor records matching criteria found.
                      </td>
                    </tr>
                  ) : (
                    visitors.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-xs text-slate-700 shrink-0">
                              {v.name ? v.name.slice(0, 2).toUpperCase() : 'VI'}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900 leading-tight">{v.name}</p>
                              <p className="text-[11px] text-slate-500 font-mono mt-0.5">{v.email || v.phone_number || 'No contact email'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-800">
                          {v.company || 'Direct Visitor'}
                        </td>
                        <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                          {v.purpose || 'Official Business'}
                        </td>
                        <td className="py-3 px-3 text-slate-700">
                          {v.host_name || 'EITPC Administration'}
                        </td>
                        <td className="py-3 px-3 text-slate-600 font-mono">
                          {v.visit_date ? new Date(v.visit_date).toLocaleDateString() : 'Today'}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase inline-block ${
                            v.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            v.status === 'checked_in' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                            v.status === 'pre_registered' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                            v.status === 'checked_out' ? 'bg-slate-100 text-slate-700 border border-slate-200' :
                            'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {(v.status || 'pre_registered').replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-500 text-[11px]">
                          {v.check_in_time ? new Date(v.check_in_time).toLocaleTimeString() : '—'}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => navigate(`/visitors/dossier/${v.id}`)}
                              title="Inspect Dossier"
                              className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {v.status === 'pre_registered' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(v.id, 'approved')}
                                title="Approve Clearance"
                                className="p-1 rounded text-emerald-600 hover:bg-emerald-50 transition"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {registryPagination.total > registryPagination.limit && (
              <div className="p-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 bg-slate-50/50">
                <span>
                  Showing {visitors.length} of {registryPagination.total} visitors
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={registryPagination.page <= 1}
                    onClick={() => setRegistryPagination(p => ({ ...p, page: p.page - 1 }))}
                    className="px-2.5 py-1 rounded bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 text-xs font-medium"
                  >
                    Previous
                  </button>
                  <span className="px-2 font-mono font-bold text-slate-800">
                    Page {registryPagination.page}
                  </span>
                  <button
                    type="button"
                    disabled={visitors.length < registryPagination.limit}
                    onClick={() => setRegistryPagination(p => ({ ...p, page: p.page + 1 }))}
                    className="px-2.5 py-1 rounded bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 text-xs font-medium"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
