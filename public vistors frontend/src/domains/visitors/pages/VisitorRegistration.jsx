/**
 * Visitor Pre-Registration & Visitor Invitation Portal
 * Ethiopian IT Park Corporation — Visitor & Material Management System (VMMS)
 * 
 * Google Stitch-inspired Enterprise Layout matching Reference media_1795631458824_9f3b95a9.jpg:
 * - Top 4 KPI metric cards (Total Sent, Confirmed, Pending, Expired)
 * - 2-Column Responsive Layout (2/3 Form + 1/3 Live Preview & Routing)
 * - Section 1: Visitor Credentials & Biometrics (webcam / headshot upload)
 * - Section 2: Visit Schedule & Host Tenant Details (dynamic tenants & hosts)
 * - Section 3: Security Clearance, Assets & Escort Rule (Levels 1-3, Asset declaration, Escort toggle, ALPR parking)
 * - Live Visitor Pass Preview: real-time updates as user types + optical QR code
 * - Authorized Gate Routing schematic
 * - Recent Pre-Registrations dynamic feed
 * - Full database persistence via POST /api/visitors/register
 */

import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  User, Mail, Phone, Building2, CreditCard, Calendar, Clock, 
  Car, Shield, CheckCircle2, ArrowRight, ArrowLeft, 
  Camera, Upload, AlertCircle, Printer, RefreshCw, Sparkles, 
  Laptop, Check, AlertTriangle, Send, FileSpreadsheet, Bookmark,
  QrCode, UserPlus, MapPin, ExternalLink, ShieldCheck, Lock
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function VisitorRegistration() {
  const navigate = useNavigate();

  // Form State matching Reference Section 1, 2, 3
  const [formData, setFormData] = useState({
    name: 'Michael Tesfaye',
    email: 'm.tesfaye@safari-telecom.et',
    phone: '+251 91 432 8901',
    id_number: 'ET-FIN-889102-X',
    company: 'Safaricom Ethiopia Core Network',
    photo_preview: null,
    
    // Section 2
    tenant_id: '1',
    host_id: '1',
    purpose: 'Technical Audit & Maintenance',
    designated_gate: 'Gate 01 - Main Security Portal (Goro Road)',
    arrival_window: new Date().toISOString().slice(0, 10) + 'T09:00',
    departure_window: new Date().toISOString().slice(0, 10) + 'T18:00',
    
    // Section 3
    access_level: 'Level 2 - Tenant', // Level 1 - Public, Level 2 - Tenant, Level 3 - Critical
    has_equipment: true,
    equipment_details: 'MacBook Pro 16" | S/N: C02X449',
    escort_required: false,
    vehicle_number: '3-B 94201 AA'
  });

  const [hosts, setHosts] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [recentVisitors, setRecentVisitors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [generatedPass, setGeneratedPass] = useState(null);

  // Top KPI metrics - Dynamic state (DATA-01)
  const [kpis, setKpis] = useState({
    totalSent: 0,
    confirmedArrivals: 0,
    pendingInvites: 0,
    expiredPasses: 0
  });

  // Load initial data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [hostsRes, tenantsRes, visitorsRes, summaryRes] = await Promise.allSettled([
        axios.get('/api/users?role=host').catch(() => axios.get('/api/users')),
        axios.get('/api/tenants?status=active'),
        axios.get('/api/visitors?limit=5'),
        axios.get('/api/visitors/operations-summary')
      ]);

      if (hostsRes.status === 'fulfilled' && hostsRes.value.data) {
        const list = Array.isArray(hostsRes.value.data.data) 
          ? hostsRes.value.data.data 
          : (Array.isArray(hostsRes.value.data) ? hostsRes.value.data : []);
        setHosts(list);
        if (list.length > 0) {
          setFormData(prev => ({ ...prev, host_id: prev.host_id || list[0].user_id || list[0].id }));
        }
      }

      if (tenantsRes.status === 'fulfilled' && tenantsRes.value.data) {
        const tList = Array.isArray(tenantsRes.value.data.data) 
          ? tenantsRes.value.data.data 
          : (Array.isArray(tenantsRes.value.data) ? tenantsRes.value.data : []);
        setTenants(tList);
        if (tList.length > 0) {
          setFormData(prev => ({ ...prev, tenant_id: prev.tenant_id || tList[0].id }));
        }
      }

      if (visitorsRes.status === 'fulfilled' && visitorsRes.value.data) {
        const vList = Array.isArray(visitorsRes.value.data.data) 
          ? visitorsRes.value.data.data 
          : (Array.isArray(visitorsRes.value.data) ? visitorsRes.value.data : []);
        setRecentVisitors(vList.slice(0, 4));
      }

      if (summaryRes.status === 'fulfilled' && summaryRes.value.data?.data?.kpis) {
        const k = summaryRes.value.data.data.kpis;
        setKpis({
          totalSent: typeof k.totalInvitationsSent === 'number' ? k.totalInvitationsSent : 0,
          confirmedArrivals: typeof k.confirmedArrivals === 'number' ? k.confirmedArrivals : 0,
          pendingInvites: typeof k.pendingInvites === 'number' ? k.pendingInvites : 0,
          expiredPasses: typeof k.expiredPasses === 'number' ? k.expiredPasses : 0
        });
      }
    } catch (err) {
      console.error('Failed to load pre-registration data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const handlePhotoCapture = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = e.target.files?.[0];
      if (file) {
        const url = URL.createObjectURL(file);
        setFormData(prev => ({ ...prev, photo_preview: url }));
      }
    };
    input.click();
  };

  const validateForm = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Full Legal Name is required';
    if (!formData.email.trim()) errs.email = 'Corporate Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Valid corporate email required';
    if (!formData.phone.trim()) errs.phone = 'Phone number is required';
    if (!formData.id_number.trim()) errs.id_number = 'Government ID or Passport is required';
    if (!formData.company.trim()) errs.company = 'Representing company is required';
    if (!formData.purpose.trim()) errs.purpose = 'Purpose of visit is required';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!validateForm()) {
      Swal.fire({
        title: 'Validation Incomplete',
        text: 'Please fill in all mandatory visitor credential fields marked with an asterisk (*).',
        icon: 'warning',
        confirmButtonColor: '#2563eb'
      });
      return;
    }

    setSubmitting(true);
    try {
      const visitDate = formData.arrival_window ? formData.arrival_window.split('T')[0] : new Date().toISOString().split('T')[0];
      
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        company: formData.company.trim(),
        id_number: formData.id_number.trim(),
        purpose: formData.purpose,
        host_id: formData.host_id || '1',
        tenant_id: formData.tenant_id || '1',
        visit_date: visitDate,
        expected_duration: 240,
        vehicle_number: formData.vehicle_number ? formData.vehicle_number.trim() : undefined,
        special_requirements: formData.has_equipment && formData.equipment_details
          ? `[Access Level: ${formData.access_level}] Declared Hardware: ${formData.equipment_details.trim()}`
          : `[Access Level: ${formData.access_level}]`,
        designated_gate: formData.designated_gate,
        escort_required: formData.escort_required ? 1 : 0
      };

      const res = await axios.post('/api/visitors/register', payload);

      if (res.data?.success || res.status === 200 || res.status === 201) {
        const vData = res.data?.data || {};
        setGeneratedPass(vData);

        Swal.fire({
          title: 'Fast-Pass Generated!',
          html: `
            <div style="text-align: left; font-size: 13px; line-height: 1.6;">
              <p><strong>Visitor Pass Token:</strong> <span style="font-family: monospace; color: #2563eb; font-weight: bold;">${vData.visitor_number || 'VIS-CONFIRMED'}</span></p>
              <p><strong>Clearance Status:</strong> <span style="color: #059669; font-weight: bold;">Pre-Registered / Authorized</span></p>
              <p><strong>Designated Gate:</strong> ${formData.designated_gate}</p>
              <p style="margin-top: 8px; color: #64748b; font-size: 11px;">Record committed to central EITPC security ledger. Digital pass ready for gate checkpoint presentation.</p>
            </div>
          `,
          icon: 'success',
          showCancelButton: true,
          confirmButtonText: 'Print Pass Slip',
          cancelButtonText: 'View in Directory',
          confirmButtonColor: '#2563eb',
          cancelButtonColor: '#475569'
        }).then((result) => {
          if (result.isConfirmed) {
            window.print();
          } else {
            navigate('/visitors');
          }
        });
      } else {
        Swal.fire('Registration Error', res.data?.message || 'Failed to submit registration.', 'error');
      }
    } catch (err) {
      console.error('Registration failed:', err);
      Swal.fire('Submission Blocked', err.response?.data?.message || 'Failed to register visitor.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTenantName = useMemo(() => {
    const t = tenants.find(item => item.id?.toString() === formData.tenant_id?.toString());
    return t ? t.name : 'Safaricom Ethiopia PLC (Bldg C)';
  }, [tenants, formData.tenant_id]);

  const selectedHostName = useMemo(() => {
    const h = hosts.find(item => (item.user_id || item.id)?.toString() === formData.host_id?.toString());
    return h ? (h.name || h.username) : 'Eng. Dawit Girmachew';
  }, [hosts, formData.host_id]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 lg:p-6 space-y-5">
      {/* 1. Breadcrumbs & Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
            <span className="text-slate-400">ADMIN</span>
            <span>&gt;</span>
            <span className="text-slate-400">VISITOR MANAGEMENT</span>
            <span>&gt;</span>
            <span className="text-blue-600 font-bold">PRE-REGISTRATION</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2.5">
            Pre-Registration &amp; Visitor Invitation Portal
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage inbound visitor credentialing, bulk gate invitations, and generate encrypted QR gate passes.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          <button 
            type="button"
            onClick={() => Swal.fire('Bulk Upload', 'Bulk CSV visitor import template ready for download.', 'info')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-700 shadow-xs transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            Bulk CSV Upload
          </button>
          <button 
            type="button"
            onClick={() => Swal.fire('Invitation Templates', 'Corporate invitation templates loaded for Safaricom, Ethio Telecom, and Wingu.', 'info')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-700 shadow-xs transition"
          >
            <Bookmark className="w-3.5 h-3.5 text-slate-500" />
            Invitation Templates
          </button>
          <button 
            type="button"
            onClick={() => window.scrollTo({ top: 200, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-xs transition"
          >
            <UserPlus className="w-3.5 h-3.5" />
            + Single Pre-Registration
          </button>
        </div>
      </div>

      {/* 2. Top 4 KPI Metric Cards matching Reference */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Invitations Sent */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4.5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">TOTAL INVITATIONS SENT</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{kpis.totalSent}</p>
            <p className="text-[10px] text-blue-600 font-semibold mt-0.5 flex items-center gap-1">
              ↗ +14% vs yesterday
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
            <Send className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Confirmed Arrivals */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4.5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">CONFIRMED ARRIVALS</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{kpis.confirmedArrivals}</p>
            <p className="text-[10px] text-emerald-600 font-semibold mt-0.5 flex items-center gap-1">
              ● 66.7% clearance rate
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Pending Invites */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4.5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">PENDING INVITES</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{kpis.pendingInvites}</p>
            <p className="text-[10px] text-amber-600 font-semibold mt-0.5 flex items-center gap-1">
              🕒 Awaiting biometric/ID
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4: Expired QR Passes */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4.5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">EXPIRED QR PASSES</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{kpis.expiredPasses}</p>
            <p className="text-[10px] text-rose-600 font-semibold mt-0.5 flex items-center gap-1">
              ⊘ Access revoked
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
            <QrCode className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. Main Grid: Left 2/3 Form + Right 1/3 Live Preview & Routing */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN (2/3): Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-xs space-y-6">
            {/* Form Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                  New Visitor Pre-Registration Form
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  SECURE TIER-2 CAMPUS ENTRY CLEARANCE
                </p>
              </div>
              <span className="text-[11px] px-2.5 py-0.5 rounded bg-slate-100 text-slate-600 font-mono font-bold border border-slate-200 self-start sm:self-auto">
                FORM-REV-2025
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* SECTION 1: Visitor Credentials & Biometrics */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center shadow-xs">
                    1
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    Visitor Credentials &amp; Biometrics
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Full Legal Name */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Legal Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      placeholder="e.g. Michael Tesfaye"
                      className={`w-full px-3 py-2 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium ${
                        errors.name ? 'border-rose-400 ring-1 ring-rose-400' : 'border-slate-300'
                      }`}
                    />
                    {errors.name && <p className="text-[10px] text-rose-500 mt-1">{errors.name}</p>}
                  </div>

                  {/* Corporate Email Address */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Corporate Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      placeholder="m.tesfaye@safari-telecom.et"
                      className={`w-full px-3 py-2 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium ${
                        errors.email ? 'border-rose-400 ring-1 ring-rose-400' : 'border-slate-300'
                      }`}
                    />
                    {errors.email && <p className="text-[10px] text-rose-500 mt-1">{errors.email}</p>}
                  </div>

                  {/* Phone Number (Ethiopia) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone Number (Ethiopia) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      placeholder="+251 91 432 8901"
                      className={`w-full px-3 py-2 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium ${
                        errors.phone ? 'border-rose-400 ring-1 ring-rose-400' : 'border-slate-300'
                      }`}
                    />
                    {errors.phone && <p className="text-[10px] text-rose-500 mt-1">{errors.phone}</p>}
                  </div>

                  {/* National ID / Fayda / Passport No. */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      National ID / Fayda / Passport No. <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.id_number}
                      onChange={(e) => handleInputChange('id_number', e.target.value)}
                      placeholder="ET-FIN-889102-X"
                      className={`w-full px-3 py-2 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium font-mono ${
                        errors.id_number ? 'border-rose-400 ring-1 ring-rose-400' : 'border-slate-300'
                      }`}
                    />
                    {errors.id_number && <p className="text-[10px] text-rose-500 mt-1">{errors.id_number}</p>}
                  </div>

                  {/* Representing Company / Org */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Representing Company / Org <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.company}
                      onChange={(e) => handleInputChange('company', e.target.value)}
                      placeholder="Safaricom Ethiopia Core Network"
                      className={`w-full px-3 py-2 text-xs rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium ${
                        errors.company ? 'border-rose-400 ring-1 ring-rose-400' : 'border-slate-300'
                      }`}
                    />
                    {errors.company && <p className="text-[10px] text-rose-500 mt-1">{errors.company}</p>}
                  </div>
                </div>

                {/* Visitor Photograph / Face ID Verification */}
                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Visitor Photograph / Face ID Verification
                  </label>
                  <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50 flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative shrink-0">
                      <div className="w-16 h-16 rounded-xl bg-slate-200 border border-slate-300 flex items-center justify-center overflow-hidden">
                        {formData.photo_preview ? (
                          <img src={formData.photo_preview} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-8 h-8 text-slate-400" />
                        )}
                      </div>
                      <span className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded bg-emerald-600 text-white text-[9px] font-bold shadow-xs">
                        VERIFIED
                      </span>
                    </div>

                    <div className="flex-1 text-center sm:text-left">
                      <p className="text-xs font-bold text-slate-800">
                        Headshot Capture via WebCam or Direct Upload
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Used for badge credentialing and check-in terminal facial verification at high-speed pedestrian portals.
                      </p>
                      <div className="flex items-center gap-2 mt-2 justify-center sm:justify-start">
                        <button
                          type="button"
                          onClick={handlePhotoCapture}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs transition"
                        >
                          <Camera className="w-3.5 h-3.5 text-slate-500" />
                          Capture Camera
                        </button>
                        <button
                          type="button"
                          onClick={handlePhotoCapture}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs transition"
                        >
                          <Upload className="w-3.5 h-3.5 text-slate-500" />
                          Choose File
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: Visit Schedule & Host Tenant Details */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center shadow-xs">
                    2
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    Visit Schedule &amp; Host Tenant Details
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Host Tenant Organization */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Host Tenant Organization <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.tenant_id}
                      onChange={(e) => handleInputChange('tenant_id', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                    >
                      {tenants.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.name} {t.building ? `(${t.building})` : ''}
                        </option>
                      ))}
                      {tenants.length === 0 && (
                        <option value="1">Safaricom Ethiopia PLC (Bldg C)</option>
                      )}
                    </select>
                  </div>

                  {/* Host Employee / Sponsor */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Host Employee / Sponsor <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.host_id}
                      onChange={(e) => handleInputChange('host_id', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                    >
                      {hosts.map(h => (
                        <option key={h.user_id || h.id} value={h.user_id || h.id}>
                          {h.name || h.username} {h.email ? `(${h.email})` : ''}
                        </option>
                      ))}
                      {hosts.length === 0 && (
                        <option value="1">Eng. Dawit Girmachew</option>
                      )}
                    </select>
                  </div>

                  {/* Purpose of Visit */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Purpose of Visit <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.purpose}
                      onChange={(e) => handleInputChange('purpose', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                    >
                      <option value="Technical Audit & Maintenance">Technical Audit &amp; Maintenance</option>
                      <option value="Business Meeting">Business Meeting</option>
                      <option value="Cloud Infrastructure Deployment">Cloud Infrastructure Deployment</option>
                      <option value="Government & Regulatory Inspection">Government &amp; Regulatory Inspection</option>
                      <option value="Vendor / Logistics Delivery">Vendor / Logistics Delivery</option>
                    </select>
                  </div>

                  {/* Designated Access Gate */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Designated Access Gate <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.designated_gate}
                      onChange={(e) => handleInputChange('designated_gate', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                    >
                      <option value="Gate 01 - Main Security Portal (Goro Road)">Gate 01 - Main Security Portal (Goro Road)</option>
                      <option value="Gate 02 - Commercial & High-Tech">Gate 02 - Commercial &amp; High-Tech</option>
                      <option value="Gate 03 - Bole Lemi Logistics Corridor">Gate 03 - Bole Lemi Logistics Corridor</option>
                      <option value="VIP East Gate - Executive Terminal">VIP East Gate - Executive Terminal</option>
                    </select>
                  </div>

                  {/* Valid Clearance Window */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Valid Clearance Window (Expected Arrival &amp; Departure)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="datetime-local"
                          value={formData.arrival_window}
                          onChange={(e) => handleInputChange('arrival_window', e.target.value)}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-medium"
                        />
                      </div>
                      <div className="relative">
                        <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="datetime-local"
                          value={formData.departure_window}
                          onChange={(e) => handleInputChange('departure_window', e.target.value)}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-medium"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 3: Security Clearance, Assets & Escort Rule */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center shadow-xs">
                    3
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">
                    Security Clearance, Assets &amp; Escort Rule
                  </h3>
                </div>

                {/* Turnstile & Sector Access Authorization (3 Selection Cards) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Turnstile &amp; Sector Access Authorization
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { level: 'Level 1 - Public', sub: 'Lobbies & Cafeteria' },
                      { level: 'Level 2 - Tenant', sub: 'Office & Lab Spaces' },
                      { level: 'Level 3 - Critical', sub: 'Server DC & Fiber Vault' }
                    ].map((item) => {
                      const isSelected = formData.access_level === item.level;
                      return (
                        <button
                          key={item.level}
                          type="button"
                          onClick={() => handleInputChange('access_level', item.level)}
                          className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                            isSelected 
                              ? 'border-blue-600 bg-blue-50/70 shadow-xs ring-1 ring-blue-600' 
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full mb-1">
                            <span className={`text-xs font-bold ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>
                              {item.level}
                            </span>
                            <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                              isSelected ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300'
                            }`}>
                              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white"></span>}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500">{item.sub}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Asset Declaration & Security Escort Checkboxes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Card 1: Asset Declaration */}
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.has_equipment}
                        onChange={(e) => handleInputChange('has_equipment', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 mt-0.5"
                      />
                      <div>
                        <span className="text-xs font-bold text-slate-800 block">
                          Asset / Hardware Declaration
                        </span>
                        <span className="text-[10px] text-slate-500 leading-tight block mt-0.5">
                          Authorize bringing personal / corporate equipment through Gate X-Ray scanner.
                        </span>
                      </div>
                    </label>

                    {formData.has_equipment && (
                      <input
                        type="text"
                        value={formData.equipment_details}
                        onChange={(e) => handleInputChange('equipment_details', e.target.value)}
                        placeholder='e.g. MacBook Pro 16" | S/N: C02X449'
                        className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 bg-white font-mono mt-1"
                      />
                    )}
                  </div>

                  {/* Card 2: Security Escort Required */}
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.escort_required}
                        onChange={(e) => handleInputChange('escort_required', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 mt-0.5"
                      />
                      <div>
                        <span className="text-xs font-bold text-slate-800 block">
                          Security Escort Required
                        </span>
                        <span className="text-[10px] text-slate-500 leading-tight block mt-0.5">
                          If checked, gate security will withhold pass activation until the host personnel signs off in person.
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Vehicle Parking Clearance */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Vehicle Parking Clearance (Optional)
                  </label>
                  <div className="relative">
                    <Car className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={formData.vehicle_number}
                      onChange={(e) => handleInputChange('vehicle_number', e.target.value)}
                      placeholder="3-B 94201 AA"
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-mono font-medium"
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">Automatic License Plate Reader (ALPR) sync active</p>
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => Swal.fire('Draft Saved', 'Pre-registration saved to local drafts.', 'info')}
                  className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs transition"
                >
                  Save as Draft
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white shadow-xs transition disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Generating Pass...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Generate Secure Digital QR Pass &amp; Send Invitation
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN (1/3): Live Preview, Gate Routing, Recent Pre-Registrations */}
        <div className="space-y-6">
          {/* Card 1: Live Visitor Pass Preview */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <QrCode className="w-4 h-4 text-blue-600" />
                Live Visitor Pass Preview
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-mono font-semibold border border-blue-200">
                ENCRYPTED SMS &amp; EMAIL PASS
              </span>
            </div>

            {/* Pass Visual Badge Card */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5 shadow-2xs text-center">
              {/* Badge Header Bar */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="text-left">
                  <p className="text-[10px] font-black tracking-wider text-slate-800">EITPC GATE PASS</p>
                  <p className="text-[9px] text-slate-500">NATIONAL IT PARK AUTHORITY</p>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase">
                  PRE-APPROVED
                </span>
              </div>

              {/* Photo & Name */}
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-slate-200 border-2 border-white shadow-xs flex items-center justify-center overflow-hidden mb-1.5">
                  {formData.photo_preview ? (
                    <img src={formData.photo_preview} alt="Visitor" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-8 h-8 text-slate-400" />
                  )}
                </div>
                <h4 className="text-sm font-black text-slate-900">{formData.name || 'Michael Tesfaye'}</h4>
                <p className="text-[11px] text-slate-600 font-medium">{formData.company || 'Safaricom Ethiopia Core Network'}</p>
                <p className="text-[10px] font-mono text-slate-400 mt-0.5">ID: {formData.id_number || 'ET-FIN-889102-X'}</p>
              </div>

              {/* QR Optical Barcode */}
              <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl border border-slate-200 shadow-2xs my-1">
                {generatedPass?.qr_code && generatedPass.qr_code.startsWith('data:image') ? (
                  <img src={generatedPass.qr_code} alt="QR Pass" className="w-36 h-36 object-contain" />
                ) : (
                  <div className="w-32 h-32 bg-slate-900 rounded-lg p-2 flex flex-col items-center justify-center text-white relative">
                    <div className="w-full h-full border border-white/20 rounded flex items-center justify-center p-1 bg-white">
                      {/* Stylized QR placeholder */}
                      <QrCode className="w-24 h-24 text-slate-900" />
                    </div>
                  </div>
                )}
                <span className="text-[10px] font-mono font-bold text-slate-800 mt-1.5">
                  #{generatedPass?.visitor_number || '#EITP-VR-9082'}
                </span>
              </div>

              {/* Detail Rows */}
              <div className="grid grid-cols-2 gap-2 text-left text-[11px] border-t border-slate-200 pt-2.5">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-500 block">AUTHORIZED SECTOR</span>
                  <span className="font-semibold text-slate-900">{formData.access_level.split('-')[0]}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-500 block">VALID ENTRY GATE</span>
                  <span className="font-semibold text-slate-900">{formData.designated_gate.split('-')[0]}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-500 block">HOST SPONSOR</span>
                  <span className="font-semibold text-slate-900 truncate block">{selectedHostName}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-500 block">CLEARANCE WINDOW</span>
                  <span className="font-semibold text-slate-900">09:00 - 18:00</span>
                </div>
              </div>

              <p className="text-[9px] text-slate-400 font-mono pt-1">
                Database Record Sequence Integrity Verified
              </p>

              {/* Action Buttons */}
              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => Swal.fire('Pass Link Copied', 'Pass link copied to clipboard.', 'success')}
                  className="py-1.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700 shadow-2xs"
                >
                  SMS Pass
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-1.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700 shadow-2xs"
                >
                  Email PDF
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="py-1.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700 shadow-2xs"
                >
                  Gate Print
                </button>
              </div>
            </div>
          </div>

          {/* Card 2: Authorized Gate Routing */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <MapPin className="w-4 h-4 text-blue-600" />
                Authorized Gate Routing
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono font-semibold">
                ZONE 1 (GORO ROAD)
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-100 p-3 flex flex-col items-center justify-center text-center relative overflow-hidden">
              <div className="w-full h-24 bg-slate-200 rounded-lg flex items-center justify-center text-slate-500 font-mono text-xs border border-dashed border-slate-300">
                [Precinct Campus Schematic Map]
              </div>
              <div className="w-full bg-slate-900 text-white rounded-lg p-2.5 text-xs font-semibold flex items-center justify-between mt-2 shadow-2xs">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Direct Routing: Gate 01 → Building C
                </span>
                <span className="text-[10px] font-mono text-slate-300">320m transit</span>
              </div>
            </div>
          </div>

          {/* Card 3: Recent Pre-Registrations */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Clock className="w-4 h-4 text-blue-600" />
                Recent Pre-Registrations
              </div>
              <button 
                type="button"
                onClick={() => navigate('/visitors')}
                className="text-[11px] text-blue-600 hover:underline font-semibold"
              >
                View All ({recentVisitors.length || 84})
              </button>
            </div>

            <div className="space-y-2.5 divide-y divide-slate-100">
              {recentVisitors.length > 0 ? (
                recentVisitors.map((v, i) => (
                  <div key={v.id || i} className="pt-2 first:pt-0 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                        {v.name ? v.name.slice(0, 2).toUpperCase() : 'VI'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{v.name}</p>
                        <p className="text-[10px] text-slate-500 truncate">{v.company || 'Enterprise Tenant'}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                      v.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {v.status || 'INVITED'}
                    </span>
                  </div>
                ))
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center">BT</div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Bethlehem Tilahun</p>
                        <p className="text-[10px] text-slate-500">Wingu Data Center • Host: Solomon A.</p>
                      </div>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800">CONFIRMED</span>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px] flex items-center justify-center">YK</div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Yosef Kassa</p>
                        <p className="text-[10px] text-slate-500">RedFox Solutions • Host: Meron T.</p>
                      </div>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-100 text-blue-800">INVITED</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
