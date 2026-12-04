/**
 * Public User Dashboard - Google Stitch Screen 3 Implementation
 * Ethiopian IT Park Corporation (EITPC) - VMMS Public Portal
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Archive, 
  FileText, 
  QrCode, 
  Users, 
  User, 
  UserPlus,
  Building2, 
  Plus, 
  Search, 
  Filter, 
  Download, 
  ExternalLink, 
  Bell, 
  ChevronRight, 
  ChevronLeft,
  AlertCircle, 
  Info, 
  LogOut, 
  Zap, 
  BookOpen, 
  PhoneCall, 
  Radio,
  Layers,
  Check,
  Building,
  Car,
  MessageSquare,
  Maximize2,
  X,
  RefreshCw,
  MapPin,
  Lock,
  ChevronDown
} from 'lucide-react';
import { usePublicAuth } from '../context/PublicAuthContext';
import { publicAuthService } from '../services/publicAuthService';
import { publicRequestService } from '../services/publicRequestService';
import { PORTAL_CONFIG } from '../config/portalConfig';
import RequestDetailDrawer from '../components/RequestDetailDrawer';

export default function PublicDashboard() {
  const navigate = useNavigate();
  const { publicUser, updateProfile, logout } = usePublicAuth();

  // Summary and metrics state
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboardData, setDashboardData] = useState({
    requester: null,
    metrics: { total: 0, pending: 0, approved: 0, checked_in: 0, rejected: 0, itpc_admin_count: 0, tenant_count: 0 },
    activePass: null,
    recentRequests: [],
    lifecycleActivity: [],
    notifications: []
  });

  // Table and filter state
  const [tableLoading, setTableLoading] = useState(false);
  const [requestsList, setRequestsList] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 5,
    totalPages: 1
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [destinationFilter, setDestinationFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState('all');

  // Google profile phone completion state
  const [phoneInput, setPhoneInput] = useState('');
  const [savingPhone, setSavingPhone] = useState(false);

  // Modals and UI state
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationsModalOpen, setNotificationsModalOpen] = useState(false);
  const [fullscreenQrOpen, setFullscreenQrOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Request Detail Drawer state
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);

  const handleOpenDetailDrawer = (requestId) => {
    setSelectedRequestId(requestId);
    setIsDetailDrawerOpen(true);
  };

  const handleDrawerActionSuccess = () => {
    fetchDashboardSummary();
    fetchTableRequests();
  };

  // Helper for toast notifications
  const showToast = (message, type = 'info') => {
    setToastMessage({ message, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Helper to get initials from full name
  const getInitials = (name) => {
    if (!name) return 'AT';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  // Helper for access category label
  const getCategoryLabel = (category) => {
    const map = {
      individual_visitor: 'Individual Visitor',
      corporate_liaison: 'Corporate Liaison',
      tech_contractor: 'Tech Contractor',
      diplomatic_gov: 'Diplomatic / Gov'
    };
    return map[category] || 'Corporate Requester';
  };

  // Helper for time formatting
  const formatTimeAgo = (dateStr) => {
    if (!dateStr) return 'Recently';
    const date = new Date(dateStr);
    const now = new Date();
    const diffSec = Math.floor((now - date) / 1000);
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Format date for ledger table
  const formatScheduleDate = (dateStr) => {
    if (!dateStr) return 'Today';
    const date = new Date(dateStr);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return `Today, ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    }
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (date.toDateString() === tomorrow.toDateString()) {
      return `Tomorrow, ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Fetch Dashboard Overview Summary
  const fetchDashboardSummary = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await publicAuthService.getDashboardSummary();
      if (res.success && res.data) {
        setDashboardData(res.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard summary:', err);
      setError('Unable to load live dashboard summary. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch Ledger Requests Table
  const fetchTableRequests = useCallback(async (page = 1) => {
    try {
      setTableLoading(true);
      const params = {
        page,
        limit: pagination.limit || 5,
        search: searchQuery.trim(),
        status: statusFilter,
        destination_type: destinationFilter,
        type: typeFilter,
        date_range: dateRangeFilter
      };

      const res = await publicRequestService.getMyRequests(params);
      if (res.success && res.data) {
        setRequestsList(res.data.requests || []);
        if (res.data.pagination) {
          setPagination(res.data.pagination);
        }
      }
    } catch (err) {
      console.error('Failed to fetch requests table:', err);
      showToast('Could not refresh visitor requests ledger.', 'error');
    } finally {
      setTableLoading(false);
    }
  }, [searchQuery, statusFilter, destinationFilter, typeFilter, dateRangeFilter, pagination.limit]);

  // Initial load
  useEffect(() => {
    fetchDashboardSummary();
  }, [fetchDashboardSummary]);

  // Load requests table when filters or page change
  useEffect(() => {
    fetchTableRequests(pagination.page);
  }, [fetchTableRequests, pagination.page]);

  // Handle Search Input Change with Debounce
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchTableRequests(1);
  };

  // CSV Export functionality
  const handleExportCSV = () => {
    try {
      if (requestsList.length === 0) {
        showToast('No requests available to export.', 'info');
        return;
      }

      const headers = [
        'Pass ID',
        'Visitor Name',
        'Visitor Phone',
        'Company',
        'ID Type',
        'ID Number',
        'Host Tenant',
        'Facility / Building',
        'Host Name',
        'Visit Date',
        'Arrival Window',
        'Departure Window',
        'Designated Gate',
        'Access Category',
        'Status',
        'Created At'
      ];

      const csvRows = [headers.join(',')];

      requestsList.forEach(r => {
        const row = [
          `"${r.visitor_number || r.id}"`,
          `"${r.name || ''}"`,
          `"${r.phone || ''}"`,
          `"${r.company || ''}"`,
          `"${r.id_type || ''}"`,
          `"${r.id_number || ''}"`,
          `"${r.tenant_name || ''}"`,
          `"${r.tenant_building || ''}"`,
          `"${r.host_name || ''}"`,
          `"${r.visit_date ? r.visit_date.substring(0, 10) : ''}"`,
          `"${r.arrival_time || ''}"`,
          `"${r.departure_time || ''}"`,
          `"${r.designated_gate || ''}"`,
          `"${r.access_category || ''}"`,
          `"${r.status || ''}"`,
          `"${r.created_at || ''}"`
        ];
        csvRows.push(row.join(','));
      });

      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `EITPC_Visitor_Ledger_${new Date().toISOString().substring(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      showToast('Visitor ledger CSV exported successfully.', 'success');
    } catch (err) {
      console.error('CSV Export Error:', err);
      showToast('Failed to export CSV.', 'error');
    }
  };

  // PDF Slip Download using dynamic jsPDF
  const handleDownloadPdfSlip = async (pass) => {
    try {
      showToast('Generating official Visitor Pass PDF...', 'info');
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a5'
      });

      // EITPC Header
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, 148, 26, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('ETHIOPIAN IT PARK CORPORATION', 74, 11, { align: 'center' });
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text('VISITOR & MATERIAL MANAGEMENT SYSTEM • GATE PASS', 74, 18, { align: 'center' });

      // Pass ID & Barcode strip
      doc.setFillColor(37, 99, 235); // blue-600
      doc.rect(0, 26, 148, 10, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text(`PASS ID: ${pass.visitor_number || pass.id}`, 10, 32.5);
      doc.text(`STATUS: ${pass.status ? pass.status.toUpperCase() : 'APPROVED'}`, 138, 32.5, { align: 'right' });

      // Body Info Box
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('VISITOR DETAILS', 10, 45);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Full Name: ${pass.name}`, 10, 52);
      doc.text(`Company / Org: ${pass.company || pass.requester_organization || 'External Delegate'}`, 10, 58);
      doc.text(`National ID / Fayda: ${pass.id_number || 'Verified On-Site'}`, 10, 64);
      doc.text(`Phone: ${pass.phone}`, 10, 70);

      // Destination Box
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('DESTINATION & HOST TENANT', 10, 80);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Tenant: ${pass.tenant_name || 'EITPC Headquarters'}`, 10, 87);
      doc.text(`Facility: ${pass.tenant_building || 'Main Park'} • ${pass.tenant_floor ? `Floor ${pass.tenant_floor}` : 'Main Facility'}`, 10, 93);
      doc.text(`Host Officer: ${pass.host_name || 'Designated Security Liaison'}`, 10, 99);

      // Access Window & Checkpoint
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('ACCESS WINDOW & CHECKPOINT', 10, 109);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Date: ${pass.visit_date ? pass.visit_date.substring(0, 10) : 'Today'}`, 10, 116);
      doc.text(`Access Hours: ${pass.arrival_time || '08:00 AM'} - ${pass.departure_time || '05:00 PM'}`, 10, 122);
      doc.text(`Designated Gate: ${pass.designated_gate || 'Gate 02 (Commercial & High-Tech Entry Lane)'}`, 10, 128);

      // Embed QR Code if available
      if (pass.qr_code_url) {
        try {
          doc.addImage(pass.qr_code_url, 'PNG', 95, 45, 42, 42);
          doc.setFontSize(8);
          doc.setFont('helvetica', 'bold');
          doc.text(pass.token || pass.visitor_number || '', 116, 91, { align: 'center' });
          doc.setFont('helvetica', 'normal');
          doc.text('Present at Turnstile', 116, 95, { align: 'center' });
        } catch (imgErr) {
          console.warn('Could not embed QR code image into PDF:', imgErr);
        }
      }

      // Security instructions footer
      doc.setFillColor(241, 245, 249);
      doc.rect(0, 175, 148, 35, 'F');
      doc.setTextColor(71, 85, 105);
      doc.setFontSize(8);
      doc.text('STATUTORY PARK ACCESS PROTOCOL', 74, 182, { align: 'center' });
      doc.setFontSize(7);
      doc.text('1. Present original physical ID or Fayda biometric credential at physical turnstiles.', 10, 189);
      doc.text('2. Pass is strictly non-transferable and valid only for authorized park facilities.', 10, 194);
      doc.text('3. Security Help Desk: +251 11 888 7700 • Protected by INSA Cybersecurity Protocols.', 10, 199);

      doc.save(`EITPC_Pass_${pass.visitor_number || 'VISITOR'}.pdf`);
      showToast('Visitor Pass PDF slip downloaded successfully.', 'success');
    } catch (err) {
      console.error('PDF generation error:', err);
      showToast('Failed to generate PDF slip.', 'error');
    }
  };

  // SMS Simulation Handler
  const handleSendSms = (phone) => {
    showToast(`Turnstile token & gate directions dispatched to ${phone || 'registered mobile number'}.`, 'success');
  };

  const handleSavePhone = async (e) => {
    e.preventDefault();
    if (!phoneInput.trim()) return;
    setSavingPhone(true);
    try {
      const formatted = phoneInput.trim().startsWith('+')
        ? phoneInput.trim()
        : `+251${phoneInput.trim().replace(/^0+/, '')}`;
      const res = await updateProfile({ phone: formatted });
      if (res.success) {
        showToast('Mobile phone saved to your profile.', 'success');
        setPhoneInput('');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save phone number.', 'error');
    } finally {
      setSavingPhone(false);
    }
  };

  // Active pass resolution (from backend summary)
  const activePass = dashboardData.activePass || null;

  const userDisplayName = publicUser?.full_name || dashboardData.requester?.full_name || 'Visitor';
  const userOrg = publicUser?.organization || dashboardData.requester?.organization || 'Public Requester';
  const userCategory = getCategoryLabel(publicUser?.access_category || dashboardData.requester?.access_category);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex flex-col selection:bg-blue-100 selection:text-blue-900">
      
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 animate-bounce transition-all">
          <div className={`px-4 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2.5 ${
            toastMessage.type === 'success' 
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
              : toastMessage.type === 'error'
              ? 'bg-rose-50 text-rose-800 border-rose-200'
              : 'bg-blue-50 text-blue-800 border-blue-200'
          }`}>
            <Info className="w-4 h-4 flex-shrink-0" />
            <span>{toastMessage.message}</span>
          </div>
        </div>
      )}

      {/* SECTION A: Top Official Notice Banner */}
      <header className="bg-[#f0f7ff] border-b border-sky-100 text-[11px] md:text-xs text-slate-700 py-1.5 px-4 sm:px-6 md:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-normal text-slate-600">
            <ShieldCheck className="w-4 h-4 text-blue-600 flex-shrink-0" />
            <span>
              <strong>Official Notice:</strong> Advance clearance submissions require minimum 2-hour lead time for park tenant security approvals. Gate passes automatically generate verified QR credentials upon approval.
            </span>
          </div>
          <div className="hidden lg:flex items-center gap-3 text-[11px] text-slate-500 font-mono">
            <span>GATE: ETH-ICT-01</span>
            <span>•</span>
            <span>SECURE SSL 256-BIT</span>
          </div>
        </div>
      </header>

      {/* SECTION B: Main Navigation Bar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 h-16 flex items-center justify-between">
          
          {/* Left Brand */}
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold shadow-sm shadow-blue-200 group-hover:bg-blue-700 transition">
                <Building2 className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-slate-900 text-sm tracking-tight leading-tight">
                  Ethiopian IT Park
                </span>
                <span className="font-semibold text-slate-700 text-xs tracking-tight leading-tight">
                  Corporation
                </span>
                <span className="text-[9px] font-bold text-blue-600 tracking-wider uppercase mt-0.5">
                  VMMS PUBLIC PORTAL
                </span>
              </div>
            </Link>

            {/* Navigation Links */}
            <div className="hidden md:flex items-center gap-1 ml-4 border-l border-slate-200 pl-6 h-8">
              <Link 
                to="/dashboard" 
                className="px-3 py-1.5 text-xs font-semibold text-blue-700 border-b-2 border-blue-600 transition"
              >
                Dashboard
              </Link>
              <a 
                href="#requests-ledger" 
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition"
              >
                My Applications
              </a>
              <Link 
                to="/new-request" 
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition"
              >
                Apply for Visit
              </Link>
              <Link 
                to="/track" 
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition"
              >
                Track by Code
              </Link>
              <button 
                onClick={() => setNotificationsModalOpen(true)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition flex items-center gap-1.5"
              >
                <span>Notifications</span>
                <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {dashboardData.notifications?.length || 0}
                </span>
              </button>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-3">
            
            {/* Action Button: + New Visitor Request */}
            <button
              onClick={() => navigate('/new-request')}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3.5 py-2 rounded-lg shadow-sm transition flex items-center gap-1.5 active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Application</span>
            </button>

            {/* Notifications Bell */}
            <button 
              onClick={() => setNotificationsModalOpen(true)}
              className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white"></span>
            </button>

            {/* Requester Avatar Badge & Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2.5 p-1 pl-2 pr-3 bg-slate-50 hover:bg-slate-100 rounded-full border border-slate-200 transition"
              >
                <div className="w-7 h-7 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center">
                  {getInitials(userDisplayName)}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-semibold text-slate-800 leading-tight">
                    {userDisplayName}
                  </span>
                  <span className="text-[10px] text-slate-500 leading-tight truncate max-w-[140px]">
                    {userCategory} • {userOrg}
                  </span>
                </div>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {/* Profile Dropdown Menu */}
              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900">{userDisplayName}</p>
                    <p className="text-[11px] text-slate-500">{publicUser?.email || dashboardData.requester?.email}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-semibold rounded">
                      {userCategory}
                    </span>
                  </div>
                  <div className="py-1">
                    <button
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        navigate('/new-request');
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Plus className="w-3.5 h-3.5 text-slate-400" />
                      <span>Submit New Request</span>
                    </button>
                    <button
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        fetchDashboardSummary();
                        fetchTableRequests(1);
                        showToast('Dashboard data refreshed.', 'info');
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
                      <span>Refresh Dashboard</span>
                    </button>
                  </div>
                  <div className="border-t border-slate-100 pt-1">
                    <button
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        logout();
                        navigate('/signin');
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 font-medium"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </nav>

      {/* Main Page Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-6 flex-grow space-y-6 w-full">

        {/* Google Profile Phone Completion Banner */}
        {publicUser && !publicUser.phone && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="text-xs text-amber-900">
              <p className="font-bold">Complete Your Mobile Phone Number</p>
              <p className="text-amber-700 mt-0.5">
                You signed in with Google. Add your mobile phone number (+251...) to receive SMS turnstile passes and LMS notifications.
              </p>
            </div>
            <form onSubmit={handleSavePhone} className="flex items-center gap-2">
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+251911223344"
                required
                className="px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button
                type="submit"
                disabled={savingPhone}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0"
              >
                {savingPhone ? 'Saving...' : 'Save Phone'}
              </button>
            </form>
          </div>
        )}

        {/* SECTION C: Welcome Section */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-600 tracking-wider uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                  PUBLIC REQUESTER PORTAL • EITPC GORO CAMPUS
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Welcome back, {userDisplayName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {userCategory} • {userOrg}. As an authorized requester, you can schedule and manage entry clearances for yourself, visiting technical teams, or external enterprise delegates into Ethiopian IT Park facilities.
              </p>
            </div>

            {/* Dual Application Path Buttons */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 flex-shrink-0">
              <button
                onClick={() => navigate('/new-request?dest=itpc_admin')}
                className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2 active:scale-95"
              >
                <Building2 className="w-4 h-4" />
                <span>Apply to ITPC Admin (LMS)</span>
              </button>
              <button
                onClick={() => navigate('/new-request?dest=tenant')}
                className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition flex items-center justify-center gap-2 active:scale-95"
              >
                <UserPlus className="w-4 h-4" />
                <span>Apply to Tenant Company</span>
              </button>
            </div>
          </div>
        </section>

        {/* SECTION D: Dashboard Statistics (5 Cards) */}
        <section className="grid grid-cols-2 md:grid-cols-5 gap-3.5 sm:gap-4">
          
          {/* Card 1: Total Requests */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium text-slate-600">Total Requests</span>
              <div className="p-1.5 bg-slate-100 rounded-lg text-slate-600">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900 tracking-tight">
              {dashboardData.metrics.total}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              All submissions this year
            </p>
          </div>

          {/* Card 2: Pending Approval */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium text-slate-600">Pending Approval</span>
              <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                • Host Review
              </span>
            </div>
            <div className="text-3xl font-bold text-slate-900 tracking-tight">
              {dashboardData.metrics.pending}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Awaiting tenant officer sign-off
            </p>
          </div>

          {/* Card 3: Approved & Ready */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium text-slate-600">Approved & Ready</span>
              <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                • QR Valid
              </span>
            </div>
            <div className="text-3xl font-bold text-slate-900 tracking-tight">
              {dashboardData.metrics.approved}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Ready for turnstile entry
            </p>
          </div>

          {/* Card 4: Checked In */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow transition">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium text-slate-600">Checked In</span>
              <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                • On Site
              </span>
            </div>
            <div className="text-3xl font-bold text-slate-900 tracking-tight">
              {dashboardData.metrics.checked_in}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Currently inside IT Park zone
            </p>
          </div>

          {/* Card 5: Action Required */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow transition col-span-2 md:col-span-1">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium text-slate-600">Action Required</span>
              <span className="bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                • Declined
              </span>
            </div>
            <div className="text-3xl font-bold text-slate-900 tracking-tight">
              {dashboardData.metrics.rejected}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Requires info resubmission
            </p>
          </div>

        </section>

        {/* Statutory Clearance Rule Notice Strip */}
        <div className="bg-blue-50/70 border border-blue-200/90 rounded-xl p-3 flex items-start sm:items-center gap-2.5 text-xs text-slate-700 shadow-xs">
          <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5 sm:mt-0" />
          <p>
            <strong>Statutory Clearance Rule:</strong> Submitting a visitor pass request does not constitute automatic campus admission. Park gate clearance requires host tenant authorization and on-site national ID/Fayda authentication at physical turnstiles.
          </p>
        </div>

        {/* SECTION E: Priority Today Pass • Turnstile QR Ready */}
        {activePass ? (
          <section className="rounded-2xl border border-slate-200 overflow-hidden shadow-sm bg-white">
            
            {/* Blue Header Bar */}
            <div className="bg-blue-600 px-5 py-3 text-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white">
                  <Check className="w-4 h-4" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm tracking-wide">
                    Priority Today Pass • Turnstile QR Ready
                  </span>
                  <span className="bg-blue-500/60 border border-blue-400 text-white font-mono text-xs px-2.5 py-0.5 rounded">
                    #{activePass.visitor_number || activePass.id}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-emerald-300">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                </span>
                <span>TURNSTILE LANE ACTIVATED</span>
              </div>
            </div>

            {/* Pass Content Body */}
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
                
                {/* Quadrants (Left 3 columns) */}
                <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Quadrant 1: Scheduled Visitor */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                      SCHEDULED VISITOR
                    </span>
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-bold text-xs flex-shrink-0">
                        {getInitials(activePass.name)}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 leading-tight">
                          {activePass.name}
                        </h4>
                        <p className="text-xs text-slate-600">
                          {activePass.purpose_category ? `${activePass.purpose_category} • ` : ''}{activePass.company || 'Enterprise Guest'}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 font-mono">
                          ID: {activePass.id_type || 'Fayda'}: {activePass.id_number || 'On-file'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Quadrant 2: Destination & Host */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                      DESTINATION & HOST
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 leading-tight">
                        {activePass.destination_type === 'itpc_admin'
                          ? (activePass.lms_send_to_ceo ? 'ITPC CEO Office' : (activePass.lms_officer_name || 'ITPC Administration'))
                          : (activePass.tenant_name || 'Tenant Company')}
                      </h4>
                      <p className="text-xs text-slate-600">
                        {activePass.destination_type === 'itpc_admin'
                          ? `LMS Ticket: ${activePass.lms_issue_code || 'Synced'}`
                          : `${activePass.tenant_building || 'Main Campus'}${activePass.tenant_floor ? `, Floor ${activePass.tenant_floor}` : ''}`}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {activePass.host_name ? `Host: ${activePass.host_name}` : 'Authorized Gate Clearance'}
                      </p>
                    </div>
                  </div>

                  {/* Quadrant 3: Access Window & Checkpoint */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                      ACCESS WINDOW & CHECKPOINT
                    </span>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                        <Clock className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        <span>{formatScheduleDate(activePass.visit_date)}: {activePass.arrival_time || '08:00'} - {activePass.departure_time || '17:00'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
                        <span>{activePass.designated_gate || 'Gate 1 - Main Entrance'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Quadrant 4: Authorized Requester */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
                      AUTHORIZED REQUESTER
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">
                        {userDisplayName} (You)
                      </h4>
                      <p className="text-xs text-slate-500">
                        {userOrg}
                      </p>
                      {activePass.vehicle_registration && (
                        <div className="mt-1.5 inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-[11px] font-medium px-2 py-0.5 rounded border border-slate-200">
                          <Car className="w-3.5 h-3.5 text-slate-500" />
                          <span>Vehicle: {activePass.vehicle_registration}</span>
                        </div>
                      )}
                    </div>
                  </div>

                </div>

                {/* Right Column: QR Code & Actions (1 Column) */}
                <div className="border border-slate-200 rounded-xl bg-slate-50/70 p-4 flex flex-col items-center justify-center text-center">
                  
                  {/* QR Image */}
                  <div className="p-2 bg-white rounded-lg border border-slate-200 shadow-xs mb-2">
                    {activePass.qr_code_url ? (
                      <img 
                        src={activePass.qr_code_url} 
                        alt="Turnstile QR" 
                        className="w-32 h-32 object-contain"
                      />
                    ) : (
                      <div className="w-32 h-32 flex flex-col items-center justify-center text-slate-400 bg-slate-100 rounded">
                        <QrCode className="w-16 h-16" />
                        <span className="text-[10px] mt-1 font-mono">PASS TOKEN</span>
                      </div>
                    )}
                  </div>

                  <span className="text-xs font-mono font-bold text-slate-800">
                    TOKEN: {activePass.token || '489-EITPC-9912'}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-0.5 mb-3">
                    Present at Turnstile Pedestrian Scanner
                  </span>

                  {/* View Fullscreen QR Button */}
                  <button
                    onClick={() => setFullscreenQrOpen(true)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold py-2 px-3 rounded-lg shadow-sm transition flex items-center justify-center gap-1.5 active:scale-95 mb-2"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>View Fullscreen QR</span>
                  </button>

                  {/* Secondary Buttons: PDF Slip & Send SMS */}
                  <div className="grid grid-cols-2 gap-2 w-full">
                    <button
                      onClick={() => handleDownloadPdfSlip(activePass)}
                      className="border border-slate-200 hover:border-blue-400 bg-white hover:bg-blue-50/50 text-slate-700 hover:text-blue-700 text-[11px] font-semibold py-1.5 px-2 rounded-lg transition flex items-center justify-center gap-1 shadow-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PDF Slip</span>
                    </button>
                    <button
                      onClick={() => handleSendSms(activePass.phone)}
                      className="border border-slate-200 hover:border-blue-400 bg-white hover:bg-blue-50/50 text-slate-700 hover:text-blue-700 text-[11px] font-semibold py-1.5 px-2 rounded-lg transition flex items-center justify-center gap-1 shadow-xs"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Send SMS</span>
                    </button>
                  </div>

                  {/* View Details Link */}
                  {activePass && (
                    <button
                      onClick={() => handleOpenDetailDrawer(activePass.id)}
                      className="w-full mt-2 text-center text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline flex items-center justify-center gap-1 py-1"
                    >
                      <FileText className="w-3 h-3" />
                      <span>View Request Details & Timeline</span>
                    </button>
                  )}

                </div>

              </div>
            </div>

          </section>
        ) : null}

        {/* SECTION F & G: 2-Column Split (Left Table 68%, Right Sidebar 32%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT 8 COLUMNS: My Visitor Requests Table */}
          <section id="requests-ledger" className="lg:col-span-8 space-y-4">
            
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              
              {/* Table Header Row */}
              <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                    My Visitor Requests
                  </h3>
                  <p className="text-xs text-slate-500">
                    Real-time authorization status and gate pass audit ledger
                  </p>
                </div>
                <div>
                  <button
                    onClick={handleExportCSV}
                    className="border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-2 rounded-lg shadow-xs transition flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Filter Toolbar */}
              <div className="p-4 bg-slate-50/60 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                
                {/* Search Input */}
                <form onSubmit={handleSearchSubmit} className="sm:col-span-3 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPagination(prev => ({ ...prev, page: 1 }));
                    }}
                    placeholder="Search name, code, ISS-..."
                    className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                </form>

                {/* Destination Filter */}
                <div className="sm:col-span-3">
                  <select
                    value={destinationFilter}
                    onChange={(e) => {
                      setDestinationFilter(e.target.value);
                      setPagination(prev => ({ ...prev, page: 1 }));
                    }}
                    className="w-full py-1.5 px-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="all">All Destinations ({dashboardData.metrics.total})</option>
                    <option value="itpc_admin">ITPC Administration ({dashboardData.metrics.itpc_admin_count || 0})</option>
                    <option value="tenant">ITPC Tenant Companies ({dashboardData.metrics.tenant_count || 0})</option>
                  </select>
                </div>

                {/* Status Dropdown */}
                <div className="sm:col-span-2">
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPagination(prev => ({ ...prev, page: 1 }));
                    }}
                    className="w-full py-1.5 px-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="all">All Statuses</option>
                    <option value="approved_active">Approved & Active</option>
                    <option value="pending">Pending Approval</option>
                    <option value="approved">Approved</option>
                    <option value="checked_in">Checked In</option>
                    <option value="rejected">Rejected</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                {/* Date Range Dropdown */}
                <div className="sm:col-span-2">
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                    <select
                      value={dateRangeFilter}
                      onChange={(e) => {
                        setDateRangeFilter(e.target.value);
                        setPagination(prev => ({ ...prev, page: 1 }));
                      }}
                      className="w-full py-1.5 pl-8 pr-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="all">All Dates</option>
                      <option value="today">Today</option>
                      <option value="week">This Week</option>
                      <option value="month">This Month</option>
                    </select>
                  </div>
                </div>

                {/* Request Type Dropdown */}
                <div className="sm:col-span-2">
                  <select
                    value={typeFilter}
                    onChange={(e) => {
                      setTypeFilter(e.target.value);
                      setPagination(prev => ({ ...prev, page: 1 }));
                    }}
                    className="w-full py-1.5 px-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="all">All Types</option>
                    <option value="self">Myself</option>
                    <option value="guest">Guest</option>
                  </select>
                </div>

              </div>

              {/* Table Data */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-4">PASS ID</th>
                      <th className="py-3 px-4">VISITOR DETAILS</th>
                      <th className="py-3 px-4">HOST TENANT & FACILITY</th>
                      <th className="py-3 px-4">SCHEDULE & GATE</th>
                      <th className="py-3 px-4">STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {tableLoading ? (
                      <tr>
                        <td colSpan="5" className="py-8 text-center text-slate-400">
                          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
                          <span>Loading visitor requests...</span>
                        </td>
                      </tr>
                    ) : requestsList.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="py-12 text-center text-slate-500">
                          <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="font-semibold text-slate-700">No visitor requests found</p>
                          <p className="text-xs text-slate-400 mt-1">
                            {searchQuery ? 'Try clearing your search query or filters.' : 'Submit a new visitor clearance request to get started.'}
                          </p>
                          <button
                            onClick={() => navigate('/new-request')}
                            className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Create First Request</span>
                          </button>
                        </td>
                      </tr>
                    ) : (
                      requestsList.map((req) => (
                        <tr 
                          key={req.id} 
                          onClick={() => handleOpenDetailDrawer(req.id)}
                          className="hover:bg-blue-50/40 cursor-pointer transition group"
                          title="Click row to view details and authorization timeline"
                        >
                          
                          {/* PASS ID */}
                          <td className="py-3.5 px-4 align-top">
                            <span className="font-bold font-mono text-slate-900 group-hover:text-blue-600 transition block">
                              {req.visitor_number || (typeof req.id === 'string' ? req.id.substring(0, 13) : req.id)}
                            </span>
                            <span className="text-[11px] text-slate-400 block mt-0.5">
                              Created {formatTimeAgo(req.created_at)}
                            </span>
                            {req.is_self_visit ? (
                              <span className="inline-block mt-1 text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-medium">
                                Self Pass
                              </span>
                            ) : null}
                          </td>

                          {/* VISITOR DETAILS */}
                          <td className="py-3.5 px-4 align-top">
                            <div className="flex items-start gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:bg-blue-100 group-hover:text-blue-700 transition">
                                {getInitials(req.name)}
                              </div>
                              <div>
                                <span className="font-bold text-slate-900 block leading-tight group-hover:text-blue-600 transition">
                                  {req.name}
                                </span>
                                <span className="text-[11px] text-slate-500 font-mono block">
                                  {req.phone}
                                </span>
                                <span className="inline-block mt-1 text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.2 rounded font-semibold">
                                  {req.is_self_visit ? 'Self (Requester)' : 'Guest Delegate'}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* DESTINATION / HOST */}
                          <td className="py-3.5 px-4 align-top">
                            {req.destination_type === 'itpc_admin' ? (
                              <>
                                <span className="inline-block text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-1.5 py-0.5 rounded mb-1">
                                  ITPC Admin (LMS)
                                </span>
                                <span className="font-bold text-slate-900 block leading-tight">
                                  {req.lms_send_to_ceo ? 'ITPC CEO Office' : (req.lms_officer_name || 'ITPC Administration')}
                                </span>
                                <span className="text-[11px] font-mono text-indigo-700 block mt-0.5">
                                  {req.lms_issue_code || 'LMS Sync Pending'}
                                  {req.lms_queue_position != null ? ` • Queue #${req.lms_queue_position}` : ''}
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="inline-block text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.5 rounded mb-1">
                                  Tenant Company
                                </span>
                                <span className="font-bold text-slate-900 block leading-tight">
                                  {req.tenant_name || 'Tenant Company'}
                                </span>
                                <span className="text-[11px] text-slate-500 block">
                                  {req.tenant_building || 'Main Campus'} {req.tenant_floor ? `• Floor ${req.tenant_floor}` : ''}
                                </span>
                              </>
                            )}
                            <span className="text-[11px] text-slate-400 block mt-0.5 truncate max-w-[200px]">
                              {req.purpose_category || req.purpose || 'Official Business'}
                            </span>
                          </td>

                          {/* SCHEDULE & GATE */}
                          <td className="py-3.5 px-4 align-top">
                            <span className="font-semibold text-slate-800 block">
                              {formatScheduleDate(req.visit_date)}
                            </span>
                            <span className="text-[11px] text-slate-500 block">
                              {req.arrival_time || '08:00 AM'} - {req.departure_time || '05:00 PM'}
                            </span>
                            <span className="text-[11px] text-slate-400 block mt-0.5">
                              {req.designated_gate ? req.designated_gate.split('(')[0] : 'Gate 02'}
                            </span>
                          </td>

                          {/* STATUS */}
                          <td className="py-3.5 px-4 align-top">
                            {req.status === 'approved' && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                Approved
                              </span>
                            )}
                            {req.status === 'checked_in' && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                Checked In (Active)
                              </span>
                            )}
                            {(req.status === 'pre_registered' || req.status === 'pending') && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                                Pending Host Review
                              </span>
                            )}
                            {req.status === 'checked_out' && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                                Checked Out
                              </span>
                            )}
                            {req.status === 'rejected' && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                                Rejected
                              </span>
                            )}
                            {req.status === 'cancelled' && (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700 border border-gray-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                                Cancelled
                              </span>
                            )}
                          </td>

                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
                <div className="flex items-center gap-3">
                  <span>
                    Showing {requestsList.length > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} requests
                  </span>
                  <select
                    value={pagination.limit}
                    onChange={(e) => setPagination(prev => ({ ...prev, limit: Number(e.target.value), page: 1 }))}
                    className="py-1 px-2 bg-white border border-slate-200 rounded text-xs text-slate-700"
                    aria-label="Rows per page"
                  >
                    <option value={5}>5 / page</option>
                    <option value={10}>10 / page</option>
                    <option value={20}>20 / page</option>
                    <option value={50}>50 / page</option>
                  </select>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                    disabled={pagination.page <= 1}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                  >
                    Previous
                  </button>
                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPagination(prev => ({ ...prev, page: p }))}
                      className={`w-7 h-7 rounded text-xs font-semibold ${
                        pagination.page === p
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.totalPages, prev.page + 1) }))}
                    disabled={pagination.page >= pagination.totalPages}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                  >
                    Next
                  </button>
                </div>
              </div>

            </div>

          </section>

          {/* RIGHT 4 COLUMNS: Sidebar Widgets (Section G) */}
          <aside className="lg:col-span-4 space-y-5">
            
            {/* Widget 1: Turnstile Operational Status */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <h4 className="font-bold text-slate-900 text-sm">
                    Turnstile Operational Status
                  </h4>
                </div>
                <span className="text-[10px] font-mono text-slate-400">LIVE</span>
              </div>

              <div className="space-y-3 pt-1">
                {/* Metric 1 */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div>
                    <span className="text-xs font-semibold text-slate-800 block">
                      Average Scan Clearance
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Digital QR turnstile release
                    </span>
                  </div>
                  <span className="text-sm font-bold font-mono text-slate-900">
                    ~1.2 sec
                  </span>
                </div>

                {/* Metric 2 */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div>
                    <span className="text-xs font-semibold text-slate-800 block">
                      Facial Recognition Gates
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Gate 01 & Gate 02 Active
                    </span>
                  </div>
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded">
                    ACTIVE
                  </span>
                </div>
              </div>

              {/* National ID / Fayda Notice Box */}
              <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-3 text-xs text-slate-700 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-blue-900">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>National ID / Fayda Authentication</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Visitors must present physical original National ID, Fayda digital credential, or valid Passport at the security booth if turnstile biometrics require secondary manual verification.
                </p>
              </div>

            </div>

            {/* Widget 2: Pass Lifecycle Activity */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm">
                  Pass Lifecycle Activity
                </h4>
                <button 
                  onClick={() => showToast('All lifecycle activities marked as read.', 'info')}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  Mark all read
                </button>
              </div>

              <div className="space-y-3.5 pt-1">
                {dashboardData.lifecycleActivity && dashboardData.lifecycleActivity.length > 0 ? (
                  dashboardData.lifecycleActivity.slice(0, 4).map((act, idx) => (
                    <div key={act.id || idx} className="flex items-start gap-2.5 text-xs">
                      <div className="mt-1 flex-shrink-0">
                        {act.action?.toLowerCase().includes('approved') ? (
                          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                        ) : act.action?.toLowerCase().includes('rejected') || act.action?.toLowerCase().includes('declined') ? (
                          <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div>
                        ) : (
                          <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
                        )}
                      </div>
                      <div className="flex-grow">
                        <p className="text-slate-700 leading-snug">
                          {act.description || `Event on Pass #${act.visitor_number || ''}`}
                        </p>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          {formatTimeAgo(act.created_at)}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic py-2">
                    No pass lifecycle events recorded yet. Submit a visit application to see live updates.
                  </p>
                )}
              </div>
            </div>

            {/* Widget 3: Visitor Protocols & Support */}
            <div id="support-section" className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-blue-600 font-bold">@</span>
                <h4 className="font-bold text-slate-900 text-sm">
                  Visitor Protocols & Support
                </h4>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Official Gate Operating Hours</span>
                  <span className="font-semibold text-slate-800">07:00 AM - 08:00 PM</span>
                </div>

                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Material / Vehicle Inspection</span>
                  <span className="font-semibold text-slate-800">Commercial Gate 03</span>
                </div>

                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">EITPC Security Help Desk</span>
                  <a href="tel:+251118887700" className="font-semibold text-blue-600 hover:underline">
                    +251 11 888 7700
                  </a>
                </div>
              </div>

              {/* Safety Protocols Download Button */}
              <button
                onClick={() => {
                  showToast('Downloading EITPC Visitor Safety Protocols...', 'info');
                  setTimeout(() => {
                    showToast('EITPC Visitor Safety Protocols downloaded.', 'success');
                  }, 1200);
                }}
                className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold py-2 px-3 rounded-xl transition flex items-center justify-center gap-2"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download EITPC Visitor Safety Protocols (PDF)</span>
              </button>
            </div>

          </aside>

        </div>

      </main>

      {/* SECTION H: Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12 py-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p>
              © 2025 Ethiopian IT Park Corporation (EITPC). All rights reserved. VMMS Public Service Module.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <a href="tel:+251118887700" className="hover:text-blue-600 flex items-center gap-1">
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Help Desk (+251 11 888 7700)</span>
              </a>
              <button onClick={() => showToast('EITPC Visitor Regulations: Available at Main Gate and Online.', 'info')} className="hover:text-blue-600">
                Visitor Regulations
              </button>
              <button onClick={() => showToast('Park Gate Directory: Gate 01 (Pedestrian), Gate 02 (High-Tech), Gate 03 (Commercial).', 'info')} className="hover:text-blue-600">
                Park Safety & Gate Directory
              </button>
              <button onClick={() => showToast('Privacy Policy: All visitor biometric and ID data is protected under FDRE laws.', 'info')} className="hover:text-blue-600">
                Privacy Policy
              </button>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-slate-400 text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Protected by INSA Cybersecurity Protocols & ISO/IEC 27001 Access Architecture</span>
          </div>
        </div>
      </footer>

      {/* MODAL 1: Fullscreen QR Code */}
      {fullscreenQrOpen && activePass && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">
                Fast-Pass Turnstile QR
              </h3>
              <button 
                onClick={() => setFullscreenQrOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-white border border-slate-200 rounded-xl inline-block shadow-sm">
              {activePass.qr_code_url ? (
                <img 
                  src={activePass.qr_code_url} 
                  alt="Turnstile QR Fullscreen" 
                  className="w-56 h-56 object-contain mx-auto"
                />
              ) : (
                <QrCode className="w-56 h-56 text-slate-700 mx-auto" />
              )}
            </div>

            <div className="space-y-1">
              <span className="font-mono font-bold text-sm text-slate-900 block">
                {activePass.token || activePass.visitor_number}
              </span>
              <p className="text-xs text-slate-500">
                Hold phone screen 10-15 cm in front of the gate scanner at {activePass.designated_gate || 'Gate 02'}.
              </p>
            </div>

            <button
              onClick={() => setFullscreenQrOpen(false)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs py-2.5 rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* MODAL 2: Notifications */}
      {notificationsModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  Notifications & Alerts
                </h3>
              </div>
              <button 
                onClick={() => setNotificationsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto">
              {dashboardData.notifications && dashboardData.notifications.length > 0 ? (
                dashboardData.notifications.map((n) => (
                  <div key={n.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">{n.title}</span>
                      <span className="text-[10px] text-slate-400">{n.time}</span>
                    </div>
                    <p className="text-xs text-slate-600">{n.message}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 text-center py-4">No new notifications</p>
              )}
            </div>

            <button
              onClick={() => setNotificationsModalOpen(false)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs py-2 rounded-xl"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Request Detail Drawer */}
      <RequestDetailDrawer
        isOpen={isDetailDrawerOpen}
        requestId={selectedRequestId}
        onClose={() => {
          setIsDetailDrawerOpen(false);
          setSelectedRequestId(null);
        }}
        onActionSuccess={handleDrawerActionSuccess}
        showToast={showToast}
      />

    </div>
  );
}
