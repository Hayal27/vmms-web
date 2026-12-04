/**
 * Public Visitor Request Wizard (Screen 4)
 * Complete 5-Step Visitor Clearance Intake Wizard
 * Ethiopian IT Park Corporation (EITPC) - VMMS Public Portal
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  User,
  Building2,
  Landmark,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Upload,
  FileText,
  X,
  Info,
  Check,
  Building,
  Radio,
  FileCheck,
  Lock,
  ChevronRight,
  RefreshCw,
  Sparkles,
  HelpCircle,
  QrCode,
  Car,
  Package,
  Plus,
  Trash2,
  Download,
  Printer
} from 'lucide-react';
import { usePublicAuth } from '../context/PublicAuthContext';
import { publicRequestService } from '../services/publicRequestService';
import { PORTAL_CONFIG } from '../config/portalConfig';

// Helper to generate UUID or random key
function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `pub_req_${crypto.randomUUID()}`;
  }
  return `pub_req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

// Compute lead time in EAT (UTC+3) minutes
function calculateLeadTimeEAT(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const timeMatch = timeStr.match(/^([01]\d|2[0-3]):([0-5]\d)/);
  const dateMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!timeMatch || !dateMatch) return null;

  const year = parseInt(dateMatch[1], 10);
  const month = parseInt(dateMatch[2], 10);
  const day = parseInt(dateMatch[3], 10);
  const hours = parseInt(timeMatch[1], 10);
  const minutes = parseInt(timeMatch[2], 10);

  // EAT is UTC+3
  const scheduledUtcMs = Date.UTC(year, month - 1, day, hours - 3, minutes, 0);
  const nowUtcMs = Date.now();
  return Math.floor((scheduledUtcMs - nowUtcMs) / 60000);
}

// Helper to format date in EAT
function getTodayEatDate() {
  const eatNow = new Date(Date.now() + 3 * 3600000);
  const y = eatNow.getUTCFullYear();
  const m = String(eatNow.getUTCMonth() + 1).padStart(2, '0');
  const d = String(eatNow.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const NewVisitorRequest = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { publicUser } = usePublicAuth();

  // Wizard Step (1 to 5)
  const [currentStep, setCurrentStep] = useState(1);

  // Directory Data
  const [directoryLoading, setDirectoryLoading] = useState(true);
  const [directoryError, setDirectoryError] = useState('');
  const [tenants, setTenants] = useState([]);
  const [employees, setEmployees] = useState([]);

  // LMS Service Desk Officers Directory
  const [officers, setOfficers] = useState([]);
  const [officersLoading, setOfficersLoading] = useState(false);
  const [officersError, setOfficersError] = useState('');
  const [officerSearch, setOfficerSearch] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    // Step 1
    destination_type: searchParams.get('dest') === 'itpc_admin' ? 'itpc_admin' : 'tenant',
    is_self_visit: searchParams.get('type') !== 'guest',

    // Step 2
    visitor_name: '',
    visitor_email: '',
    visitor_phone: '',
    telegram: '',
    visitor_company: '',
    id_type: 'national_id',
    id_number: '',
    id_document: null,

    // Step 3 (Tenant vs ITPC Admin / LMS)
    tenant_id: '',
    host_id: '',
    building_wing: '',
    designated_gate: 'Gate 1 - Main Entrance',
    send_to_ceo: false,
    lms_officer_id: '',
    lms_officer_name: '',
    schedule_appointment: true,
    lms_title: '',

    // Step 4
    visit_date: '',
    arrival_time: '10:00',
    departure_time: '16:00',
    is_overnight: false,
    access_category: 'General Visitor',
    purpose_category: 'Business Meeting',
    purpose: '',
    vehicle_registration: '',
    vehicle_details: '',
    parking_requested: false,
    parking_zone: 'Visitor Parking Lot A (Main Gate)',
    declared_equipment: '',
    special_notes: '',
    group_visitors: [],
    materials: [],

    // Step 5
    terms_confirmed: false
  });

  // Draft state for accompanying group visitors (Step 2) & materials (Step 4)
  const [newCompanion, setNewCompanion] = useState({
    full_name: '',
    organization: '',
    phone: '',
    id_type: 'national_id',
    id_number: '',
    role_label: 'Accompanying Visitor'
  });
  const [companionError, setCompanionError] = useState('');

  const [newMaterial, setNewMaterial] = useState({
    item_name: '',
    category: 'Electronic Equipment',
    measurement: 'pcs',
    quantity: 1,
    serial_number: '',
    is_returnable: true,
    description: ''
  });
  const [materialError, setMaterialError] = useState('');

  // Idempotency Key (persistent per submission session, preserved across retries)
  const [idempotencyKey, setIdempotencyKey] = useState(generateIdempotencyKey());

  // Document preview state
  const [selectedFileMeta, setSelectedFileMeta] = useState(null);
  const fileInputRef = useRef(null);

  // Validation errors by step
  const [stepErrors, setStepErrors] = useState({});

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submissionResult, setSubmissionResult] = useState(null); // Stores successful response

  // Pre-fill user data when publicUser is available
  useEffect(() => {
    if (publicUser) {
      setFormData((prev) => ({
        ...prev,
        visitor_company: prev.visitor_company || publicUser.organization || '',
        access_category: publicUser.access_category ? 
          (publicUser.access_category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())) : 'General Visitor'
      }));
    }
  }, [publicUser]);

  // Load directory on mount
  useEffect(() => {
    let mounted = true;
    const loadDirectory = async () => {
      try {
        setDirectoryLoading(true);
        const res = await publicRequestService.getTenantsAndHosts();
        if (mounted && res.success && res.data) {
          setTenants(res.data.tenants || []);
          setEmployees(res.data.employees || []);
          // Default to first tenant if available
          if (res.data.tenants && res.data.tenants.length > 0) {
            setFormData(prev => ({
              ...prev,
              tenant_id: prev.tenant_id || String(res.data.tenants[0].id)
            }));
          }
        }
      } catch (err) {
        if (mounted) {
          console.error('Failed to load tenants and hosts directory:', err);
          setDirectoryError('Unable to load tech park tenants directory. Please refresh.');
        }
      } finally {
        if (mounted) setDirectoryLoading(false);
      }
    };

    loadDirectory();
    return () => { mounted = false; };
  }, []);

  // Load LMS Service Desk Officers when ITPC Administration is selected
  useEffect(() => {
    if (formData.destination_type !== 'itpc_admin') return;
    let mounted = true;
    const loadOfficers = async () => {
      try {
        setOfficersLoading(true);
        setOfficersError('');
        const res = await publicRequestService.getLmsOfficers({
          search: officerSearch.trim() || undefined,
          limit: 25
        });
        if (mounted && res.success) {
          const payload = res.data?.data || res.data?.officers || res.data || [];
          setOfficers(Array.isArray(payload) ? payload : payload.items || payload.officers || []);
        }
      } catch (err) {
        if (mounted) {
          setOfficersError(
            err.response?.data?.message ||
              'Live LMS officer directory is temporarily unreachable. You can still submit to General ITPC Administration or CEO Office.'
          );
        }
      } finally {
        if (mounted) setOfficersLoading(false);
      }
    };
    loadOfficers();
    return () => {
      mounted = false;
    };
  }, [formData.destination_type, officerSearch]);

  // Filter employees for selected tenant
  const tenantEmployees = useMemo(() => {
    if (!formData.tenant_id) return [];
    const tId = parseInt(formData.tenant_id, 10);
    return employees.filter(e => e.tenant_id === tId);
  }, [formData.tenant_id, employees]);

  // Selected Tenant details
  const selectedTenant = useMemo(() => {
    if (!formData.tenant_id) return null;
    return tenants.find(t => String(t.id) === String(formData.tenant_id)) || null;
  }, [formData.tenant_id, tenants]);

  // Calculate real-time lead time in minutes
  const leadTimeMinutes = useMemo(() => {
    return calculateLeadTimeEAT(formData.visit_date, formData.arrival_time);
  }, [formData.visit_date, formData.arrival_time]);

  // Handle generic field change
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    // Clear field-specific error
    if (stepErrors[name]) {
      setStepErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  // Handle document file change
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size (5MB max)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setStepErrors(prev => ({
        ...prev,
        id_document: 'Document file size exceeds 5MB limit. Please upload a smaller file.'
      }));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Check type
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      setStepErrors(prev => ({
        ...prev,
        id_document: 'Invalid file format. Only JPEG, PNG, and PDF files are allowed.'
      }));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setFormData(prev => ({ ...prev, id_document: file }));
    setSelectedFileMeta({
      name: file.name,
      size: (file.size / 1024).toFixed(1) + ' KB',
      type: file.type
    });
    setStepErrors(prev => ({ ...prev, id_document: null }));
  };

  const removeFile = () => {
    setFormData(prev => ({ ...prev, id_document: null }));
    setSelectedFileMeta(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Step-by-step validation
  const validateStep = (step) => {
    const errors = {};

    if (step === 1) {
      // Step 1: Who's Visiting is always valid (boolean state)
      return true;
    }

    if (step === 2) {
      if (!formData.is_self_visit) {
        if (!formData.visitor_name.trim()) {
          errors.visitor_name = 'Visitor full name is required.';
        }
        if (!formData.visitor_phone.trim()) {
          errors.visitor_phone = 'Visitor phone number is required.';
        }
      } else if (!publicUser?.phone && !formData.visitor_phone.trim()) {
        errors.visitor_phone = 'Mobile phone number is required for SMS & LMS notifications.';
      }

      if (!formData.id_number.trim()) {
        errors.id_number = 'Identification number is required.';
      }

      setStepErrors(errors);
      return Object.keys(errors).length === 0;
    }

    if (step === 3) {
      if (formData.destination_type === 'tenant' && !formData.tenant_id) {
        errors.tenant_id = 'Please select a destination tenant.';
      }
      setStepErrors(errors);
      return Object.keys(errors).length === 0;
    }

    if (step === 4) {
      if (!formData.visit_date) {
        errors.visit_date = 'Visit date is required.';
      } else {
        // Validate Gregorian format & lead time
        const todayStr = getTodayEatDate();
        if (formData.visit_date < todayStr) {
          errors.visit_date = 'Visit date cannot be in the past.';
        }
      }

      if (!formData.arrival_time) {
        errors.arrival_time = 'Arrival time is required.';
      } else if (leadTimeMinutes !== null && leadTimeMinutes < 120) {
        errors.arrival_time = `Requests must be scheduled at least 120 minutes (2 hours) in advance (EAT). Current lead time is ${leadTimeMinutes} min.`;
      }

      if (!formData.purpose.trim()) {
        errors.purpose = 'Please provide the specific purpose for the visit.';
      }

      if (formData.parking_requested && !formData.vehicle_registration.trim()) {
        errors.vehicle_registration = 'Vehicle plate number is required when requesting a parking space.';
      }

      setStepErrors(errors);
      return Object.keys(errors).length === 0;
    }

    if (step === 5) {
      if (!formData.terms_confirmed) {
        errors.terms_confirmed = 'You must confirm and accept the security terms before submitting.';
      }
      setStepErrors(errors);
      return Object.keys(errors).length === 0;
    }

    return true;
  };

  // Navigation Handlers
  const handleNext = () => {
    if (validateStep(currentStep)) {
      setStepErrors({});
      setSubmitError('');
      setCurrentStep(prev => Math.min(prev + 1, 5));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setStepErrors({});
    setSubmitError('');
    setCurrentStep(prev => Math.max(prev - 1, 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Final Submission Handler with Idempotency
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(5)) return;

    setSubmitting(true);
    setSubmitError('');

    try {
      // Build FormData payload
      const form = new FormData();
      form.append('destination_type', formData.destination_type);
      form.append('is_self_visit', formData.is_self_visit ? '1' : '0');
      
      if (!formData.is_self_visit) {
        form.append('visitor_name', formData.visitor_name.trim());
        if (formData.visitor_email) form.append('visitor_email', formData.visitor_email.trim());
        form.append('visitor_phone', formData.visitor_phone.trim());
        if (formData.visitor_company) form.append('visitor_company', formData.visitor_company.trim());
      } else {
        if (formData.visitor_phone) form.append('visitor_phone', formData.visitor_phone.trim());
        if (formData.visitor_company) form.append('visitor_company', formData.visitor_company.trim());
      }
      if (formData.telegram) form.append('telegram', formData.telegram.trim());

      form.append('id_type', formData.id_type);
      form.append('id_number', formData.id_number.trim());

      if (formData.id_document) {
        form.append('id_document', formData.id_document);
      }

      if (formData.destination_type === 'tenant') {
        form.append('tenant_id', String(formData.tenant_id));
        if (formData.host_id) form.append('host_id', String(formData.host_id));
      } else {
        form.append('send_to_ceo', formData.send_to_ceo ? '1' : '0');
        if (formData.lms_officer_id) form.append('lms_officer_id', String(formData.lms_officer_id));
        if (formData.lms_officer_name) form.append('lms_officer_name', String(formData.lms_officer_name));
        form.append('schedule_appointment', formData.schedule_appointment ? '1' : '0');
        if (formData.lms_title) form.append('lms_title', formData.lms_title.trim());
      }
      if (formData.building_wing) form.append('building_wing', formData.building_wing.trim());
      if (formData.designated_gate) form.append('designated_gate', formData.designated_gate);

      form.append('visit_date', formData.visit_date);
      form.append('arrival_time', formData.arrival_time);
      if (formData.departure_time) form.append('departure_time', formData.departure_time);
      form.append('is_overnight', formData.is_overnight ? '1' : '0');

      form.append('access_category', formData.access_category);
      form.append('purpose_category', formData.purpose_category);
      form.append('purpose', formData.purpose.trim());

      if (formData.declared_equipment) form.append('declared_equipment', formData.declared_equipment.trim());
      if (formData.special_notes) form.append('special_notes', formData.special_notes.trim());
      if (formData.vehicle_registration) form.append('vehicle_registration', formData.vehicle_registration.trim().toUpperCase());
      if (formData.vehicle_details) form.append('vehicle_details', formData.vehicle_details.trim());
      form.append('parking_requested', formData.parking_requested ? '1' : '0');
      if (formData.parking_requested && formData.parking_zone) {
        form.append('parking_zone', formData.parking_zone);
      }
      if (formData.group_visitors.length > 0) {
        form.append('group_visitors', JSON.stringify(formData.group_visitors));
      }
      if (formData.materials.length > 0) {
        form.append('materials', JSON.stringify(formData.materials));
      }

      // Send to backend with X-Idempotency-Key
      const response = await publicRequestService.createVisitorRequest(form, idempotencyKey);

      if (response.data && response.data.success) {
        setSubmissionResult({
          ...response.data.data,
          isCached: response.isCached
        });
      } else {
        setSubmitError(response.data?.message || 'Submission failed. Please check form details.');
      }
    } catch (err) {
      console.error('Request submission failed:', err);
      if (err.response) {
        if (err.response.status === 409) {
          setSubmitError('Concurrent submission conflict or identical request already processing. Please wait a moment.');
        } else if (err.response.status === 422) {
          setSubmitError(err.response.data?.message || 'Validation failed. Please verify dates, tenant approver, and lead times.');
        } else if (err.response.status === 400) {
          setSubmitError(err.response.data?.message || 'Invalid request format or file validation error.');
        } else {
          setSubmitError(err.response.data?.message || 'Server error occurred during request submission. Please retry.');
        }
      } else {
        setSubmitError('Network error. Could not connect to VMMS portal server. Please check your connection.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Reset wizard to create another request
  const handleReset = () => {
    setFormData({
      destination_type: 'tenant',
      is_self_visit: true,
      visitor_name: '',
      visitor_email: '',
      visitor_phone: '',
      telegram: '',
      visitor_company: publicUser?.organization || '',
      id_type: 'national_id',
      id_number: '',
      id_document: null,
      tenant_id: tenants.length > 0 ? String(tenants[0].id) : '',
      host_id: '',
      building_wing: '',
      designated_gate: 'Gate 1 - Main Entrance',
      send_to_ceo: false,
      lms_officer_id: '',
      lms_officer_name: '',
      schedule_appointment: true,
      lms_title: '',
      visit_date: '',
      arrival_time: '10:00',
      departure_time: '16:00',
      is_overnight: false,
      access_category: 'General Visitor',
      purpose_category: 'Business Meeting',
      purpose: '',
      vehicle_registration: '',
      vehicle_details: '',
      parking_requested: false,
      parking_zone: 'Visitor Parking Lot A (Main Gate)',
      declared_equipment: '',
      special_notes: '',
      group_visitors: [],
      materials: [],
      terms_confirmed: false
    });
    setCompanionError('');
    setMaterialError('');
    setSelectedFileMeta(null);
    setCurrentStep(1);
    setSubmissionResult(null);
    setSubmitError('');
    setIdempotencyKey(generateIdempotencyKey()); // Generate fresh key for new submission
  };

  // Steps Configuration for progress header
  const stepsMeta = [
    { number: 1, label: "Who's Visiting", icon: Users },
    { number: 2, label: "Visitor Information", icon: User },
    { number: 3, label: "Host & Destination", icon: Building2 },
    { number: 4, label: "Schedule & Purpose", icon: Calendar },
    { number: 5, label: "Review & Submit", icon: ShieldCheck }
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col justify-between font-sans text-slate-800 antialiased selection:bg-blue-600 selection:text-white">
      
      {/* ========================================================================= */}
      {/* 1. TOP HEADER / APP BAR                                                    */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          
          {/* Logo & Portal Branding */}
          <div className="flex items-center space-x-3.5">
            <Link to="/dashboard" className="flex items-center space-x-3.5 group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform duration-200">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-extrabold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                    {PORTAL_CONFIG.orgName}
                  </span>
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/60">
                    VMMS Public Portal
                  </span>
                </div>
                <p className="text-[11px] font-medium text-slate-500 hidden sm:block">
                  {PORTAL_CONFIG.fdreNotice}
                </p>
              </div>
            </Link>
          </div>

          {/* Right Header Navigation */}
          <div className="flex items-center space-x-3">
            <Link
              to="/dashboard"
              className="px-3.5 py-1.5 rounded-xl border border-slate-200/80 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Dashboard</span>
            </Link>
          </div>

        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. MAIN WIZARD CONTAINER                                                   */}
      {/* ========================================================================= */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">

        {/* Page Title & Subtitle */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200/60 pb-5">
          <div>
            <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold tracking-wide uppercase border border-blue-200/60 mb-1.5">
              <span>Security Clearance Intake</span>
              <span>•</span>
              <span>Google Stitch Screen 4</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Create New Visitor Request
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
              Submit visitor details for automated tenant approval and digital park clearance.
            </p>
          </div>

          <div className="text-right hidden sm:block">
            <span className="text-xs font-bold text-slate-500">Step {currentStep} of 5</span>
            <div className="w-24 bg-slate-200 h-1.5 rounded-full mt-1.5 overflow-hidden">
              <div 
                className="bg-blue-600 h-full rounded-full transition-all duration-300"
                style={{ width: `${(currentStep / 5) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* STEP PROGRESS INDICATOR (5 STEPS)                                         */}
        {/* ========================================================================= */}
        <nav aria-label="Progress" className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs">
          <ol className="grid grid-cols-5 gap-2 sm:gap-4">
            {stepsMeta.map((s) => {
              const Icon = s.icon;
              const isCompleted = currentStep > s.number;
              const isCurrent = currentStep === s.number;

              return (
                <li key={s.number} className="flex flex-col items-center text-center">
                  <div className="flex items-center w-full">
                    {/* Connecting line on left (except first step) */}
                    <div className={`h-0.5 flex-1 ${s.number === 1 ? 'invisible' : isCompleted || isCurrent ? 'bg-blue-600' : 'bg-slate-200'}`}></div>

                    {/* Step Icon Badge */}
                    <button
                      type="button"
                      disabled={s.number > currentStep && !isCompleted}
                      onClick={() => {
                        if (isCompleted) setCurrentStep(s.number);
                      }}
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition-all ${
                        isCurrent
                          ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30 ring-4 ring-blue-50'
                          : isCompleted
                          ? 'bg-emerald-500 text-white hover:bg-emerald-600 cursor-pointer'
                          : 'bg-slate-100 text-slate-400 border border-slate-200/80 cursor-not-allowed'
                      }`}
                    >
                      {isCompleted ? <Check className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" /> : <Icon className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </button>

                    {/* Connecting line on right (except last step) */}
                    <div className={`h-0.5 flex-1 ${s.number === 5 ? 'invisible' : isCompleted ? 'bg-blue-600' : 'bg-slate-200'}`}></div>
                  </div>

                  <span className={`text-[10px] sm:text-xs font-bold mt-2 truncate max-w-full ${
                    isCurrent ? 'text-blue-700 font-extrabold' : isCompleted ? 'text-slate-800' : 'text-slate-400'
                  }`}>
                    {s.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Global Error Banner */}
        {submitError && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start space-x-3 text-rose-800 text-xs animate-in fade-in duration-200">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Submission Notice</p>
              <p>{submitError}</p>
            </div>
          </div>
        )}

        {/* Directory Error Banner */}
        {directoryError && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start space-x-3 text-amber-800 text-xs">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Directory Synchronization Notice</p>
              <p>{directoryError}</p>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SUCCESS CONFIRMATION MODAL / SCREEN (UPON 201 CREATED)                     */}
        {/* ========================================================================= */}
        {submissionResult ? (
          <section className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-md text-center space-y-6 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-3xl mx-auto flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1.5">
              {submissionResult.isCached && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200/60 mb-1">
                  Cached Submission Verified (Idempotency Replay)
                </span>
              )}
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                Visitor Request Submitted!
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                Your request has been registered in VMMS and automatically assigned for tenant approval.
              </p>
            </div>

            {/* Request Summary Badge Card */}
            <div className="max-w-md mx-auto bg-slate-50 border border-slate-200/80 rounded-2xl p-5 text-left space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <span className="text-xs font-semibold text-slate-500">Visitor Request Number</span>
                <span className="text-xs font-mono font-extrabold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  {submissionResult.visitor_number}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Visitor Name</span>
                <span className="font-bold text-slate-800">{submissionResult.visitor_name}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Destination Tenant</span>
                <span className="font-bold text-slate-800">{submissionResult.tenant_name}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Visit Schedule</span>
                <span className="font-bold text-slate-800">{submissionResult.visit_date} at {submissionResult.arrival_time}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Approval Authority</span>
                <span className="font-bold text-emerald-700">
                  {submissionResult.assigned_approver?.name || 'Tenant Approver'} ({submissionResult.assigned_approver?.role || 'Manager'})
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200">
                <span className="text-slate-500">Status</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  Pending Approval
                </span>
              </div>
              {submissionResult.destination_type === 'itpc_admin' && (
                <div className="pt-2 border-t border-slate-200 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">LMS Service Desk Ticket</span>
                    <span className="font-mono font-bold text-indigo-700">
                      {submissionResult.lms_issue_code || (submissionResult.lms_synced ? 'Dispatched' : 'Pending Sync')}
                    </span>
                  </div>
                  {submissionResult.lms_appointment_code && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">LMS Appointment Code</span>
                      <span className="font-mono font-bold text-emerald-700">
                        {submissionResult.lms_appointment_code}
                      </span>
                    </div>
                  )}
                  {submissionResult.lms_queue_position != null && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Live Queue Position</span>
                      <span className="font-bold text-slate-900">#{submissionResult.lms_queue_position}</span>
                    </div>
                  )}
                  {submissionResult.lms_sync_error && (
                    <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
                      Note: {submissionResult.lms_sync_error}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Generated Gate Pass QR Code Preview */}
            {(submissionResult.qr_code_url || submissionResult.qr_code) && (
              <div className="max-w-md mx-auto bg-white border-2 border-slate-200 rounded-2xl p-5 flex flex-col items-center space-y-3 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  <QrCode className="w-4 h-4 text-blue-600" />
                  <span>Digital Gate Pass QR Code</span>
                </div>
                <img
                  src={submissionResult.qr_code_url || submissionResult.qr_code}
                  alt="Visitor Gate Pass QR Code"
                  className="w-44 h-44 rounded-xl border border-slate-200 p-1.5 bg-white"
                />
                {submissionResult.gate_pass_code && (
                  <span className="font-mono text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded border border-indigo-200">
                    Gate Pass: {submissionResult.gate_pass_code}
                  </span>
                )}
                <p className="text-[11px] text-slate-500 max-w-sm leading-relaxed">
                  Present this QR code at the ITPC gate. Security scans it to view your live status (<strong>Pending</strong>, <strong>Allowed</strong>, or <strong>Declined</strong>), group visitors, declared materials, and vehicle/parking details.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <a
                    href={submissionResult.qr_code_url || submissionResult.qr_code}
                    download={`EITPC-GatePass-${submissionResult.visitor_number}.png`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download QR Pass</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-bold transition"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Slip</span>
                  </button>
                </div>
              </div>
            )}

            {/* Next Steps Advice */}
            <div className="max-w-md mx-auto bg-blue-50/60 border border-blue-200/60 rounded-2xl p-4 text-left text-xs text-slate-600 flex items-start space-x-3">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <p>
                Once approved, your digital pass with QR clearance will appear in your <strong>Dashboard</strong> and can be tracked live by code.
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate(`/track/${encodeURIComponent(submissionResult.lms_issue_code || submissionResult.visitor_number)}`)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                Track Live Status
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-500/20 transition-colors"
              >
                Go to Public Dashboard
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
              >
                Create Another Request
              </button>
            </div>
          </section>
        ) : (

          /* ========================================================================= */
          /* 5-STEP FORM BODY                                                          */
          /* ========================================================================= */
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">

            {/* ----------------------------------------------------------------------- */}
            {/* STEP 1: WHO'S VISITING?                                                 */}
            {/* ----------------------------------------------------------------------- */}
            {currentStep === 1 && (
              <div className="space-y-6 animate-in fade-in duration-200">
                {/* Destination Organization Type Selector */}
                <div className="space-y-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Step 1: Select Who You Are Visiting
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Choose between Ethiopian IT Park Corporation (ITPC) Administration or a resident Tenant Company inside the park.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div
                      onClick={() => setFormData((prev) => ({ ...prev, destination_type: 'itpc_admin' }))}
                      className={`rounded-2xl p-5 border-2 cursor-pointer transition-all ${
                        formData.destination_type === 'itpc_admin'
                          ? 'border-indigo-600 bg-indigo-50/50 shadow-sm ring-2 ring-indigo-500/15'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            formData.destination_type === 'itpc_admin' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}>
                            <Landmark className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-extrabold text-slate-900">ITPC Administration</p>
                            <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">
                              LMS Service Desk Integrated
                            </span>
                          </div>
                        </div>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          formData.destination_type === 'itpc_admin' ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300'
                        }`}>
                          {formData.destination_type === 'itpc_admin' && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                        Visit ITPC Executive / CEO Office, Investment, Licensing, or Administration desks. Automatically dispatches to the Letter Management System (LMS) with live queue tracking.
                      </p>
                    </div>

                    <div
                      onClick={() => setFormData((prev) => ({ ...prev, destination_type: 'tenant' }))}
                      className={`rounded-2xl p-5 border-2 cursor-pointer transition-all ${
                        formData.destination_type === 'tenant'
                          ? 'border-blue-600 bg-blue-50/40 shadow-sm ring-2 ring-blue-500/15'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            formData.destination_type === 'tenant' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}>
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-extrabold text-slate-900">ITPC Tenant Company</p>
                            <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                              Direct Tenant Approval
                            </span>
                          </div>
                        </div>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          formData.destination_type === 'tenant' ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                        }`}>
                          {formData.destination_type === 'tenant' && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                        Visit a resident technology company inside Ethiopian IT Park. Routed directly to the tenant company's VMMS portal for host approval and QR pass issuance.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200/80">
                  <h4 className="text-sm font-bold text-slate-900">
                    Visitor Type: Who is Visiting?
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select whether this clearance request is for yourself as the account holder, or for a visiting guest, contractor, or team member.
                  </p>
                </div>

                {/* Option Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* Option A: Myself */}
                  <div
                    onClick={() => setFormData(prev => ({ ...prev, is_self_visit: true }))}
                    className={`rounded-2xl p-5 border-2 cursor-pointer transition-all ${
                      formData.is_self_visit
                        ? 'border-blue-600 bg-blue-50/40 shadow-sm ring-2 ring-blue-500/10'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                          formData.is_self_visit ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          <User className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-slate-900">Myself (Account Holder)</p>
                          <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">Option A</span>
                        </div>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        formData.is_self_visit ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                      }`}>
                        {formData.is_self_visit && <div className="w-2 h-2 rounded-full bg-white"></div>}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                      I am visiting Ethiopian IT Park myself. My verified registration credentials will be attached automatically.
                    </p>

                    {/* Auto-filled details preview */}
                    <div className="mt-4 pt-3 border-t border-slate-200/80 text-[11px] text-slate-600 space-y-1">
                      <p><span className="text-slate-400">Name:</span> <strong className="text-slate-800">{publicUser?.full_name}</strong></p>
                      <p><span className="text-slate-400">Email:</span> {publicUser?.email}</p>
                      <p><span className="text-slate-400">Phone:</span> {publicUser?.phone}</p>
                      {publicUser?.organization && <p><span className="text-slate-400">Organization:</span> {publicUser.organization}</p>}
                    </div>
                  </div>

                  {/* Option B: Someone Else */}
                  <div
                    onClick={() => setFormData(prev => ({ ...prev, is_self_visit: false }))}
                    className={`rounded-2xl p-5 border-2 cursor-pointer transition-all ${
                      !formData.is_self_visit
                        ? 'border-blue-600 bg-blue-50/40 shadow-sm ring-2 ring-blue-500/10'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                          !formData.is_self_visit ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          <Users className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-extrabold text-slate-900">Someone Else (Guest / Delegate)</p>
                          <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">Option B</span>
                        </div>
                      </div>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        !formData.is_self_visit ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                      }`}>
                        {!formData.is_self_visit && <div className="w-2 h-2 rounded-full bg-white"></div>}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                      I am requesting clearance on behalf of a foreign delegate, vendor, technical contractor, or client visiting a park tenant.
                    </p>

                    <div className="mt-4 pt-3 border-t border-slate-200/80 text-[11px] text-slate-500 space-y-1">
                      <p>✓ You will be recorded as the authorized sponsoring requester.</p>
                      <p>✓ You will enter the visitor's name, ID, and credentials in Step 2.</p>
                    </div>
                  </div>

                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-start space-x-3 text-xs text-slate-600">
                  <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <p>
                    Clearance requests can be modified or updated until approved by the destination tenant. Both options create verifiable digital passes.
                  </p>
                </div>
              </div>
            )}

            {/* ----------------------------------------------------------------------- */}
            {/* STEP 2: VISITOR INFORMATION                                             */}
            {/* ----------------------------------------------------------------------- */}
            {currentStep === 2 && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Step 2: Visitor Identification Information
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {formData.is_self_visit 
                      ? 'Your account profile details are auto-filled. Please provide your government identification number and document.' 
                      : "Enter the visitor's legal identity details and upload a copy of their official ID."}
                  </p>
                </div>

                {/* Self-Visit Auto-fill Banner */}
                {formData.is_self_visit ? (
                  <div className="space-y-4">
                    <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 flex items-start space-x-3 text-xs text-blue-900">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Verified Account Holder Credentials Attached</p>
                        <p className="text-blue-700 text-[11px] mt-0.5">
                          Visitor Name: <strong>{publicUser?.full_name}</strong> • Email: {publicUser?.email} {publicUser?.phone ? `• Phone: ${publicUser.phone}` : ''}
                        </p>
                      </div>
                    </div>
                    {!publicUser?.phone && (
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Mobile Phone Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="tel"
                          name="visitor_phone"
                          value={formData.visitor_phone}
                          onChange={handleChange}
                          placeholder="+251911223344"
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs ${
                            stepErrors.visitor_phone ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                          }`}
                        />
                        {stepErrors.visitor_phone && (
                          <p className="text-[11px] text-rose-600 font-semibold">{stepErrors.visitor_phone}</p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  /* Third-Party Visitor Inputs */
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-bold text-slate-700">
                        Visitor Full Legal Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="visitor_name"
                        value={formData.visitor_name}
                        onChange={handleChange}
                        placeholder="e.g. Dr. Almaz Kebede"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden ${
                          stepErrors.visitor_name ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                        }`}
                      />
                      {stepErrors.visitor_name && (
                        <p className="text-[11px] text-rose-600 font-semibold">{stepErrors.visitor_name}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Visitor Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        name="visitor_phone"
                        value={formData.visitor_phone}
                        onChange={handleChange}
                        placeholder="+251 9..."
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden ${
                          stepErrors.visitor_phone ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                        }`}
                      />
                      {stepErrors.visitor_phone && (
                        <p className="text-[11px] text-rose-600 font-semibold">{stepErrors.visitor_phone}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Visitor Email Address (Optional)
                      </label>
                      <input
                        type="email"
                        name="visitor_email"
                        value={formData.visitor_email}
                        onChange={handleChange}
                        placeholder="visitor@company.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label className="text-xs font-bold text-slate-700">
                        Visitor Company / Organization
                      </label>
                      <input
                        type="text"
                        name="visitor_company"
                        value={formData.visitor_company}
                        onChange={handleChange}
                        placeholder="e.g. Cisco Systems, Huawei, Ministry of Innovation"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Telegram Username (Optional — for LMS direct notifications)
                  </label>
                  <input
                    type="text"
                    name="telegram"
                    value={formData.telegram}
                    onChange={handleChange}
                    placeholder="e.g. @abebe_b"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                  />
                </div>

                {/* Identification Section (Applies to both Self and Guest) */}
                <div className="pt-4 border-t border-slate-200/80 space-y-4">
                  <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                    Government Identification
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Identification Type <span className="text-rose-500">*</span>
                      </label>
                      <select
                        name="id_type"
                        value={formData.id_type}
                        onChange={handleChange}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                      >
                        <option value="national_id">National ID / Kebele ID</option>
                        <option value="fayda_id">Ethiopian Digital ID (Fayda)</option>
                        <option value="passport">Passport</option>
                        <option value="driving_license">Driver's License</option>
                        <option value="diplomatic">Diplomatic ID</option>
                        <option value="other">Other Official Document</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        ID / Document Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="id_number"
                        value={formData.id_number}
                        onChange={handleChange}
                        placeholder="e.g. ETH-12345678"
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden ${
                          stepErrors.id_number ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                        }`}
                      />
                      {stepErrors.id_number && (
                        <p className="text-[11px] text-rose-600 font-semibold">{stepErrors.id_number}</p>
                      )}
                    </div>
                  </div>

                  {/* Document Upload Area */}
                  <div className="space-y-1.5 pt-2">
                    <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                      <span>Upload ID Document (Optional, Highly Recommended)</span>
                      <span className="text-[10px] text-slate-400 font-normal">PDF, JPEG, PNG up to 5MB</span>
                    </label>

                    {selectedFileMeta ? (
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-center justify-between">
                        <div className="flex items-center space-x-3 truncate">
                          <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                            <FileCheck className="w-5 h-5" />
                          </div>
                          <div className="truncate">
                            <p className="text-xs font-bold text-slate-900 truncate">{selectedFileMeta.name}</p>
                            <p className="text-[10px] text-slate-500">{selectedFileMeta.size}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={removeFile}
                          className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-500 hover:text-rose-600 transition-colors"
                          title="Remove attached file"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-2xl p-6 text-center cursor-pointer bg-slate-50/50 hover:bg-blue-50/20 transition-colors"
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 mx-auto flex items-center justify-center mb-2">
                          <Upload className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-bold text-slate-800">
                          Click to browse or drag and drop ID document
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Passport bio page, National ID scan, or Fayda digital card (PDF, JPG, PNG)
                        </p>
                      </div>
                    )}

                    {stepErrors.id_document && (
                      <p className="text-[11px] text-rose-600 font-semibold">{stepErrors.id_document}</p>
                    )}

                    {/* Private Storage Security Assurance */}
                    <div className="flex items-center space-x-2 text-[10px] text-slate-500 pt-1">
                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Stored in private, encrypted storage outside public web directories. Accessible only to authorized security officers.</span>
                    </div>
                  </div>

                  {/* Accompanying Visitors / Group List */}
                  <div className="pt-4 border-t border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-blue-600" />
                          <span>Accompanying Visitors / Team Members (Optional)</span>
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Add other persons arriving with you so gate security can verify every visitor's organization and ID.
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold border border-blue-200">
                        {1 + formData.group_visitors.length} Total Visitor{formData.group_visitors.length > 0 ? 's' : ''}
                      </span>
                    </div>

                    <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={newCompanion.full_name}
                          onChange={(e) => setNewCompanion(prev => ({ ...prev, full_name: e.target.value }))}
                          placeholder="Companion Full Name *"
                          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                        />
                        <input
                          type="text"
                          value={newCompanion.organization}
                          onChange={(e) => setNewCompanion(prev => ({ ...prev, organization: e.target.value }))}
                          placeholder="Organization / Company"
                          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                        />
                        <input
                          type="tel"
                          value={newCompanion.phone}
                          onChange={(e) => setNewCompanion(prev => ({ ...prev, phone: e.target.value }))}
                          placeholder="Phone Number"
                          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                        />
                        <select
                          value={newCompanion.id_type}
                          onChange={(e) => setNewCompanion(prev => ({ ...prev, id_type: e.target.value }))}
                          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                        >
                          <option value="national_id">National ID</option>
                          <option value="fayda_id">Fayda Digital ID</option>
                          <option value="passport">Passport</option>
                          <option value="driving_license">Driver's License</option>
                          <option value="diplomatic">Diplomatic ID</option>
                          <option value="other">Other ID</option>
                        </select>
                        <input
                          type="text"
                          value={newCompanion.id_number}
                          onChange={(e) => setNewCompanion(prev => ({ ...prev, id_number: e.target.value }))}
                          placeholder="ID / Passport Number *"
                          className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newCompanion.full_name.trim() || !newCompanion.id_number.trim()) {
                              setCompanionError('Companion full name and ID number are required.');
                              return;
                            }
                            setCompanionError('');
                            setFormData(prev => ({
                              ...prev,
                              group_visitors: [...prev.group_visitors, { ...newCompanion, id: Date.now() }]
                            }));
                            setNewCompanion({
                              full_name: '',
                              organization: formData.visitor_company || '',
                              phone: '',
                              id_type: 'national_id',
                              id_number: '',
                              role_label: 'Accompanying Visitor'
                            });
                          }}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Visitor</span>
                        </button>
                      </div>
                      {companionError && <p className="text-[11px] text-rose-600 font-semibold">{companionError}</p>}

                      {formData.group_visitors.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-slate-200">
                          {formData.group_visitors.map((person, idx) => (
                            <div key={person.id || idx} className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 text-xs">
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 truncate">
                                  {idx + 2}. {person.full_name}
                                  {person.organization ? <span className="text-slate-500 font-normal"> • {person.organization}</span> : null}
                                </p>
                                <p className="text-[11px] text-slate-500 font-mono">
                                  {person.id_type.toUpperCase()}: {person.id_number} {person.phone ? `• ${person.phone}` : ''}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setFormData(prev => ({
                                    ...prev,
                                    group_visitors: prev.group_visitors.filter((_, i) => i !== idx)
                                  }))
                                }
                                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                                title="Remove visitor"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* ----------------------------------------------------------------------- */}
            {/* STEP 3: HOST & DESTINATION TENANT                                       */}
            {/* ----------------------------------------------------------------------- */}
            {currentStep === 3 && formData.destination_type === 'itpc_admin' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Step 3: ITPC Administration Desk & LMS Routing
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Select an ITPC officer/desk from the live Letter Management System directory or route directly to the CEO Office.
                  </p>
                </div>

                {/* CEO Office Toggle */}
                <div className="flex items-center justify-between p-4 rounded-2xl border border-indigo-200 bg-indigo-50/50">
                  <div>
                    <p className="text-xs font-bold text-indigo-950">Route Directly to ITPC CEO Office</p>
                    <p className="text-[11px] text-indigo-700">
                      Enable for executive escalations, strategic investments, or direct CEO office meetings.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      name="send_to_ceo"
                      checked={formData.send_to_ceo}
                      onChange={handleChange}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                {!formData.send_to_ceo && (
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700">
                        Select Desk / Officer (Live LMS Queue Depth)
                      </label>
                      <input
                        type="text"
                        value={officerSearch}
                        onChange={(e) => setOfficerSearch(e.target.value)}
                        placeholder="Filter desks or officers..."
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    {officersError && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                        {officersError}
                      </div>
                    )}

                    {officersLoading ? (
                      <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
                        <span>Fetching live LMS officers & queue depth...</span>
                      </div>
                    ) : officers.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
                        {officers.map((off) => {
                          const offId = String(off.id || off.officer_id || '');
                          const offName = off.name || off.full_name || off.desk_name || 'ITPC Desk';
                          const selected = String(formData.lms_officer_id) === offId;
                          return (
                            <button
                              key={offId || offName}
                              type="button"
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  lms_officer_id: selected ? '' : offId,
                                  lms_officer_name: selected ? '' : offName
                                }))
                              }
                              className={`p-3.5 rounded-xl border text-left transition ${
                                selected
                                  ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                                  : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900">{offName}</span>
                                {off.queue_depth != null && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                    Queue: {off.queue_depth}
                                  </span>
                                )}
                              </div>
                              {(off.department || off.title || off.desk) && (
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {off.department || off.title || off.desk}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                        Your application will be routed to the <strong>General ITPC Administration Service Desk</strong>.
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Subject / Application Title (for LMS Ticket)
                  </label>
                  <input
                    type="text"
                    name="lms_title"
                    value={formData.lms_title}
                    onChange={handleChange}
                    placeholder="e.g. Investment License Follow-up, Infrastructure Inquiry..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:outline-hidden"
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-slate-50/70">
                  <div>
                    <p className="text-xs font-bold text-slate-900">Also Schedule Formal LMS Appointment</p>
                    <p className="text-[11px] text-slate-500">
                      Automatically reserve your chosen date & time in the LMS Appointment Calendar (Email/SMS/Telegram notice).
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      name="schedule_appointment"
                      checked={formData.schedule_appointment}
                      onChange={handleChange}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Designated Entry Gate</label>
                  <select
                    name="designated_gate"
                    value={formData.designated_gate}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="Gate 1 - Main Entrance">Gate 1 - Main Public & Executive Entrance</option>
                    <option value="Gate 2 - Logistics & Technical Access">Gate 2 - Logistics & Technical Access</option>
                    <option value="Gate 3 - Commercial & Pedestrian Access">Gate 3 - Commercial & Pedestrian Access</option>
                  </select>
                </div>
              </div>
            )}

            {currentStep === 3 && formData.destination_type === 'tenant' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Step 3: Destination Tenant & Host Selection
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Select the company, agency, or facility you are visiting inside the Ethiopian IT Park.
                  </p>
                </div>

                {directoryLoading ? (
                  <div className="py-8 text-center text-xs text-slate-500 flex items-center justify-center space-x-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                    <span>Loading active park tenants directory...</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Destination Tenant */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Destination Tech Park Tenant <span className="text-rose-500">*</span>
                      </label>
                      <select
                        name="tenant_id"
                        value={formData.tenant_id}
                        onChange={handleChange}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden ${
                          stepErrors.tenant_id ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                        }`}
                      >
                        <option value="">-- Select Destination Tenant --</option>
                        {tenants.map(t => (
                          <option key={t.id} value={t.id}>
                            {t.name} {t.building ? `(${t.building}${t.floor ? `, Floor ${t.floor}` : ''})` : ''}
                          </option>
                        ))}
                      </select>
                      {stepErrors.tenant_id && (
                        <p className="text-[11px] text-rose-600 font-semibold">{stepErrors.tenant_id}</p>
                      )}
                    </div>

                    {/* Tenant Info Card */}
                    {selectedTenant && (
                      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-xs text-slate-700 space-y-1.5">
                        <div className="flex items-center space-x-2">
                          <Building className="w-4 h-4 text-blue-600 shrink-0" />
                          <span className="font-extrabold text-slate-900">{selectedTenant.name}</span>
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">Active Tenant</span>
                        </div>
                        <p className="text-slate-500 text-[11px]">
                          Location: {selectedTenant.building || 'Main Campus'} {selectedTenant.floor ? `• Floor: ${selectedTenant.floor}` : ''} {selectedTenant.unit ? `• Unit: ${selectedTenant.unit}` : ''}
                        </p>
                      </div>
                    )}

                    {/* Host Employee Dropdown */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Host Employee / Contact Person (Optional)
                      </label>
                      <select
                        name="host_id"
                        value={formData.host_id}
                        onChange={handleChange}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                      >
                        <option value="">-- No specific host (General Tenant Clearance) --</option>
                        {tenantEmployees.map(emp => (
                          <option key={emp.employee_id} value={emp.employee_id}>
                            {emp.name} {emp.email ? `(${emp.email})` : ''}
                          </option>
                        ))}
                      </select>
                      <p className="text-[10px] text-slate-400">
                        If designated, your host will be notified upon arrival and security pass scanning.
                      </p>
                    </div>

                    {/* Building / Wing & Gate */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Building / Wing / Facility
                        </label>
                        <input
                          type="text"
                          name="building_wing"
                          value={formData.building_wing}
                          onChange={handleChange}
                          placeholder="e.g. Tech Center 1, Wing B"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          Designated Entry Gate
                        </label>
                        <select
                          name="designated_gate"
                          value={formData.designated_gate}
                          onChange={handleChange}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                        >
                          <option value="Gate 1 - Main Entrance">Gate 1 - Main Public & VIP Entrance</option>
                          <option value="Gate 2 - Logistics & Technical Access">Gate 2 - Logistics & Technical Access</option>
                          <option value="Gate 3 - Commercial & Pedestrian Access">Gate 3 - Commercial & Pedestrian Access</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ----------------------------------------------------------------------- */}
            {/* STEP 4: SCHEDULE & PURPOSE                                              */}
            {/* ----------------------------------------------------------------------- */}
            {currentStep === 4 && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Step 4: Visit Schedule & Purpose Details
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Set your arrival time and purpose. In accordance with park policy, requests must be scheduled at least 120 minutes in advance (EAT, UTC+3).
                  </p>
                </div>

                {/* Schedule Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  
                  {/* Visit Date */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Visit Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="visit_date"
                      min={getTodayEatDate()}
                      value={formData.visit_date}
                      onChange={handleChange}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden ${
                        stepErrors.visit_date ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                      }`}
                    />
                    {stepErrors.visit_date && (
                      <p className="text-[11px] text-rose-600 font-semibold">{stepErrors.visit_date}</p>
                    )}
                  </div>

                  {/* Arrival Time */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Estimated Arrival Time <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="time"
                      name="arrival_time"
                      value={formData.arrival_time}
                      onChange={handleChange}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden ${
                        stepErrors.arrival_time ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                      }`}
                    />
                    {stepErrors.arrival_time && (
                      <p className="text-[11px] text-rose-600 font-semibold">{stepErrors.arrival_time}</p>
                    )}
                  </div>

                  {/* Departure Time */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Estimated Departure Time
                    </label>
                    <input
                      type="time"
                      name="departure_time"
                      value={formData.departure_time}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                    />
                  </div>

                </div>

                {/* Real-Time EAT Lead Time Indicator */}
                {leadTimeMinutes !== null && (
                  <div className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between ${
                    leadTimeMinutes >= 120 
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}>
                    <div className="flex items-center space-x-2.5">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>
                        Lead Time: <strong>{Math.floor(leadTimeMinutes / 60)}h {leadTimeMinutes % 60}m</strong> in advance (Ethiopian Time, UTC+3)
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      leadTimeMinutes >= 120 ? 'bg-emerald-200/60 text-emerald-900' : 'bg-rose-200 text-rose-900'
                    }`}>
                      {leadTimeMinutes >= 120 ? 'Policy Compliant' : 'Requires >= 120 min'}
                    </span>
                  </div>
                )}

                {/* Overnight Visit Toggle */}
                <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200/80 rounded-2xl">
                  <div>
                    <p className="text-xs font-bold text-slate-900">Overnight Access Clearance</p>
                    <p className="text-[11px] text-slate-500">
                      Enable if the visitor will be working or remaining in the park past 22:00 (requires 24-hour security protocol).
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      name="is_overnight"
                      checked={formData.is_overnight}
                      onChange={handleChange}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {/* Purpose Category & Purpose Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Purpose Category <span className="text-rose-500">*</span>
                    </label>
                    <select
                      name="purpose_category"
                      value={formData.purpose_category}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                    >
                      <option value="Business Meeting">Business Meeting</option>
                      <option value="Technical Support">Technical Support / Maintenance</option>
                      <option value="Contractor Work">Contractor Work / Deployment</option>
                      <option value="Government / Official Delegation">Government / Official Delegation</option>
                      <option value="Delivery / Logistics">Delivery / Logistics</option>
                      <option value="Interview / Recruitment">Interview / Recruitment</option>
                      <option value="General Visit">General Visit</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Access Clearance Tier
                    </label>
                    <select
                      name="access_category"
                      value={formData.access_category}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                    >
                      <option value="General Visitor">General Visitor</option>
                      <option value="VIP / Diplomatic Guest">VIP / Diplomatic Guest</option>
                      <option value="Technical Contractor">Technical Contractor</option>
                      <option value="Event Attendee">Event Attendee</option>
                    </select>
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-700">
                      Visit Purpose Description <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      name="purpose"
                      rows={3}
                      value={formData.purpose}
                      onChange={handleChange}
                      placeholder="Describe the nature of the meeting, technical operations, or visitor agenda..."
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden ${
                        stepErrors.purpose ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                      }`}
                    ></textarea>
                    {stepErrors.purpose && (
                      <p className="text-[11px] text-rose-600 font-semibold">{stepErrors.purpose}</p>
                    )}
                  </div>

                  {/* Vehicle Plate & Parking Space Request */}
                  <div className="sm:col-span-2 bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Car className="w-4 h-4 text-blue-600" />
                        <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                          Vehicle & Parking Space Request (Optional)
                        </span>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          name="parking_requested"
                          checked={formData.parking_requested}
                          onChange={handleChange}
                          className="rounded text-blue-600"
                        />
                        <span>Request Parking Space</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">
                          Car Plate Number {formData.parking_requested && <span className="text-rose-500">*</span>}
                        </label>
                        <input
                          type="text"
                          name="vehicle_registration"
                          value={formData.vehicle_registration}
                          onChange={handleChange}
                          placeholder="e.g. AA-2-A12345"
                          className={`w-full px-3 py-2 rounded-xl border text-xs bg-white uppercase font-mono ${
                            stepErrors.vehicle_registration ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200'
                          }`}
                        />
                        {stepErrors.vehicle_registration && (
                          <p className="text-[11px] text-rose-600 font-semibold">{stepErrors.vehicle_registration}</p>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">
                          Vehicle Model & Color
                        </label>
                        <input
                          type="text"
                          name="vehicle_details"
                          value={formData.vehicle_details}
                          onChange={handleChange}
                          placeholder="e.g. White Toyota Corolla"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">
                          Preferred Parking Area
                        </label>
                        <select
                          name="parking_zone"
                          value={formData.parking_zone}
                          onChange={handleChange}
                          disabled={!formData.parking_requested}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white disabled:opacity-50"
                        >
                          <option value="Visitor Parking Lot A (Main Gate)">Visitor Parking Lot A (Main Gate)</option>
                          <option value="VIP / Executive Parking (Gate 1)">VIP / Executive Parking (Gate 1)</option>
                          <option value="Commercial Zone B Parking">Commercial Zone B Parking</option>
                          <option value="Loading & Delivery Bay">Loading & Delivery Bay</option>
                          <option value="Accessible / Special Needs Bay">Accessible / Special Needs Bay</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Structured Materials / Equipment Brought With Visitor */}
                  <div className="sm:col-span-2 bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-blue-600" />
                        <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                          Accompanying Materials / Hardware List (Optional)
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-slate-600">
                        {formData.materials.length} Item{formData.materials.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
                      <input
                        type="text"
                        value={newMaterial.item_name}
                        onChange={(e) => setNewMaterial(prev => ({ ...prev, item_name: e.target.value }))}
                        placeholder="Item Name (e.g. Dell Laptop) *"
                        className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      />
                      <select
                        value={newMaterial.category}
                        onChange={(e) => setNewMaterial(prev => ({ ...prev, category: e.target.value }))}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      >
                        <option value="Electronic Equipment">Electronic Equipment</option>
                        <option value="Networking / Server Gear">Networking / Server Gear</option>
                        <option value="Tools / Maintenance">Tools / Maintenance</option>
                        <option value="Documents / Samples">Documents / Samples</option>
                        <option value="Other">Other</option>
                      </select>
                      <input
                        type="number"
                        min="1"
                        value={newMaterial.quantity}
                        onChange={(e) => setNewMaterial(prev => ({ ...prev, quantity: e.target.value }))}
                        placeholder="Qty"
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      />
                      <select
                        value={newMaterial.measurement}
                        onChange={(e) => setNewMaterial(prev => ({ ...prev, measurement: e.target.value }))}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      >
                        <option value="pcs">pcs</option>
                        <option value="units">units</option>
                        <option value="boxes">boxes</option>
                        <option value="sets">sets</option>
                        <option value="kg">kg</option>
                      </select>
                      <input
                        type="text"
                        value={newMaterial.serial_number}
                        onChange={(e) => setNewMaterial(prev => ({ ...prev, serial_number: e.target.value }))}
                        placeholder="Serial # (Opt.)"
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      />
                      <input
                        type="text"
                        value={newMaterial.description}
                        onChange={(e) => setNewMaterial(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Notes / Description (Optional)"
                        className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      />
                      <label className="sm:col-span-2 inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newMaterial.is_returnable}
                          onChange={(e) => setNewMaterial(prev => ({ ...prev, is_returnable: e.target.checked }))}
                          className="rounded text-blue-600"
                        />
                        <span>Returnable at Check-Out</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newMaterial.item_name.trim()) {
                            setMaterialError('Please enter a material/item name before adding.');
                            return;
                          }
                          setMaterialError('');
                          setFormData(prev => ({
                            ...prev,
                            materials: [
                              ...prev.materials,
                              { ...newMaterial, quantity: Math.max(1, parseInt(newMaterial.quantity, 10) || 1), id: Date.now() }
                            ]
                          }));
                          setNewMaterial({
                            item_name: '',
                            category: 'Electronic Equipment',
                            measurement: 'pcs',
                            quantity: 1,
                            serial_number: '',
                            is_returnable: true,
                            description: ''
                          });
                        }}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Item</span>
                      </button>
                    </div>
                    {materialError && <p className="text-[11px] text-rose-600 font-semibold">{materialError}</p>}

                    {formData.materials.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-slate-200">
                        {formData.materials.map((mat, idx) => (
                          <div key={mat.id || idx} className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 text-xs">
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900">
                                {mat.item_name} — {mat.quantity} {mat.measurement}
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                  {mat.category}
                                </span>
                                <span className={`ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold ${mat.is_returnable ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
                                  {mat.is_returnable ? 'Returnable' : 'Non-Returnable'}
                                </span>
                              </p>
                              {(mat.serial_number || mat.description) && (
                                <p className="text-[11px] text-slate-500">
                                  {mat.serial_number ? `S/N: ${mat.serial_number}` : ''} {mat.description ? `• ${mat.description}` : ''}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setFormData(prev => ({
                                  ...prev,
                                  materials: prev.materials.filter((_, i) => i !== idx)
                                }))
                              }
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                              title="Remove material"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-700">
                      Additional Equipment Notes (Optional)
                    </label>
                    <textarea
                      name="declared_equipment"
                      rows={2}
                      value={formData.declared_equipment}
                      onChange={handleChange}
                      placeholder="List laptops, test instruments, networking gear, or cameras brought onto campus..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                    ></textarea>
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-bold text-slate-700">
                      Special Notes / Accommodations (Optional)
                    </label>
                    <input
                      type="text"
                      name="special_notes"
                      value={formData.special_notes}
                      onChange={handleChange}
                      placeholder="e.g. VIP parking near Gate 1, wheelchair ramp access"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ----------------------------------------------------------------------- */}
            {/* STEP 5: REVIEW & SUBMIT                                                 */}
            {/* ----------------------------------------------------------------------- */}
            {currentStep === 5 && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Step 5: Review & Confirm Visitor Request
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Please verify the details below before submitting. Upon submission, the request will be dispatched to the destination tenant for authorization.
                  </p>
                </div>

                {/* Structured Review Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* Card 1: Visitor Profile */}
                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4.5 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <div className="flex items-center space-x-2">
                        <User className="w-4 h-4 text-blue-600" />
                        <span className="text-xs font-bold text-slate-900">Visitor Profile</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-700"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="text-xs space-y-1.5 text-slate-600">
                      <p><span className="text-slate-400">Type:</span> <strong>{formData.is_self_visit ? 'Account Holder (Option A)' : 'Guest Delegate (Option B)'}</strong></p>
                      <p><span className="text-slate-400">Name:</span> <strong className="text-slate-900">{formData.is_self_visit ? publicUser?.full_name : formData.visitor_name}</strong></p>
                      <p><span className="text-slate-400">Phone:</span> {formData.is_self_visit ? publicUser?.phone : formData.visitor_phone}</p>
                      {(formData.is_self_visit ? publicUser?.email : formData.visitor_email) && (
                        <p><span className="text-slate-400">Email:</span> {formData.is_self_visit ? publicUser?.email : formData.visitor_email}</p>
                      )}
                      <p><span className="text-slate-400">ID:</span> {formData.id_type.toUpperCase()} ({formData.id_number})</p>
                      <p>
                        <span className="text-slate-400">Document:</span>{' '}
                        {selectedFileMeta ? (
                          <span className="text-emerald-700 font-bold">{selectedFileMeta.name}</span>
                        ) : (
                          <span className="text-slate-400">None attached</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Card 2: Destination & Host */}
                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4.5 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <div className="flex items-center space-x-2">
                        <Building2 className="w-4 h-4 text-blue-600" />
                        <span className="text-xs font-bold text-slate-900">Destination & Host</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(3)}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-700"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="text-xs space-y-1.5 text-slate-600">
                      <p>
                        <span className="text-slate-400">Path:</span>{' '}
                        <strong className={formData.destination_type === 'itpc_admin' ? 'text-indigo-700' : 'text-blue-700'}>
                          {formData.destination_type === 'itpc_admin' ? 'ITPC Administration (LMS)' : 'ITPC Tenant Company'}
                        </strong>
                      </p>
                      {formData.destination_type === 'itpc_admin' ? (
                        <>
                          <p>
                            <span className="text-slate-400">Office / Desk:</span>{' '}
                            <strong className="text-slate-900">
                              {formData.send_to_ceo ? 'ITPC CEO Office' : (formData.lms_officer_name || 'General ITPC Administration')}
                            </strong>
                          </p>
                          <p>
                            <span className="text-slate-400">LMS Appointment:</span>{' '}
                            {formData.schedule_appointment ? 'Yes (Auto-book slot)' : 'Issue Ticket Only'}
                          </p>
                        </>
                      ) : (
                        <>
                          <p><span className="text-slate-400">Tenant:</span> <strong className="text-slate-900">{selectedTenant?.name || 'Selected Tenant'}</strong></p>
                          <p><span className="text-slate-400">Location:</span> {selectedTenant?.building || 'Main Campus'} {formData.building_wing ? `• ${formData.building_wing}` : ''}</p>
                          <p>
                            <span className="text-slate-400">Host:</span>{' '}
                            {formData.host_id ? (
                              employees.find(e => String(e.employee_id) === String(formData.host_id))?.name || 'Designated Employee'
                            ) : (
                              <span className="text-slate-500 font-medium">General Tenant Approval</span>
                            )}
                          </p>
                        </>
                      )}
                      <p><span className="text-slate-400">Gate:</span> {formData.designated_gate}</p>
                    </div>
                  </div>

                  {/* Card 3: Schedule */}
                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4.5 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-blue-600" />
                        <span className="text-xs font-bold text-slate-900">Schedule</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(4)}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-700"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="text-xs space-y-1.5 text-slate-600">
                      <p><span className="text-slate-400">Date:</span> <strong className="text-slate-900">{formData.visit_date}</strong></p>
                      <p><span className="text-slate-400">Arrival:</span> {formData.arrival_time} (EAT, UTC+3)</p>
                      <p><span className="text-slate-400">Departure:</span> {formData.departure_time || 'Open'}</p>
                      <p><span className="text-slate-400">Overnight:</span> {formData.is_overnight ? <strong className="text-amber-700 font-bold">Yes (24-Hour Pass)</strong> : 'No'}</p>
                      <p><span className="text-slate-400">Tier:</span> {formData.access_category}</p>
                    </div>
                  </div>

                  {/* Card 4: Purpose & Details */}
                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4.5 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-blue-600" />
                        <span className="text-xs font-bold text-slate-900">Purpose & Declarations</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(4)}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-700"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="text-xs space-y-1.5 text-slate-600">
                      <p><span className="text-slate-400">Category:</span> {formData.purpose_category}</p>
                      <p><span className="text-slate-400">Purpose:</span> {formData.purpose}</p>
                      <p>
                        <span className="text-slate-400">Group Size:</span>{' '}
                        <strong>{1 + formData.group_visitors.length}</strong> visitor(s)
                        {formData.group_visitors.length > 0 && ` (+ ${formData.group_visitors.map(v => v.full_name).join(', ')})`}
                      </p>
                      {formData.vehicle_registration && (
                        <p>
                          <span className="text-slate-400">Vehicle / Parking:</span>{' '}
                          <strong className="font-mono">{formData.vehicle_registration}</strong>
                          {formData.vehicle_details ? ` (${formData.vehicle_details})` : ''}
                          {formData.parking_requested ? ` • Parking: ${formData.parking_zone}` : ''}
                        </p>
                      )}
                      {formData.materials.length > 0 && (
                        <p>
                          <span className="text-slate-400">Declared Materials:</span>{' '}
                          {formData.materials.map(m => `${m.item_name} (${m.quantity} ${m.measurement})`).join(', ')}
                        </p>
                      )}
                      {formData.declared_equipment && (
                        <p><span className="text-slate-400">Equipment Notes:</span> {formData.declared_equipment}</p>
                      )}
                      {formData.special_notes && (
                        <p><span className="text-slate-400">Notes:</span> {formData.special_notes}</p>
                      )}
                    </div>
                  </div>

                </div>

                {/* Terms & Conditions Checkbox */}
                <div className="pt-2">
                  <label className="flex items-start space-x-3 p-4 rounded-2xl border border-slate-200/80 hover:bg-slate-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      name="terms_confirmed"
                      checked={formData.terms_confirmed}
                      onChange={handleChange}
                      className="mt-0.5 rounded text-blue-600 focus:ring-blue-500"
                    />
                    <div className="text-xs text-slate-600 space-y-1">
                      <span className="font-bold text-slate-900">
                        I confirm the accuracy of all submitted visitor information.
                      </span>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        I certify that this clearance request complies with the Ethiopian IT Park Corporation Security Policy and the directives of the Federal Democratic Republic of Ethiopia.
                      </p>
                    </div>
                  </label>
                  {stepErrors.terms_confirmed && (
                    <p className="text-[11px] text-rose-600 font-semibold mt-1.5">{stepErrors.terms_confirmed}</p>
                  )}
                </div>

                {/* Idempotency Session Stamp */}
                <div className="text-[10px] text-slate-400 flex items-center justify-between px-1">
                  <span>Idempotency Key: <code className="font-mono text-slate-500">{idempotencyKey.slice(0, 20)}...</code></span>
                  <span>Duplicate Protection: Active</span>
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* WIZARD ACTION FOOTER (PREV / NEXT / SUBMIT BUTTONS)                       */}
            {/* ========================================================================= */}
            <div className="pt-6 border-t border-slate-200/80 flex items-center justify-between">
              {currentStep > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center space-x-1.5 transition-colors disabled:opacity-50"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous Step</span>
                </button>
              ) : (
                <div></div>
              )}

              {currentStep < 5 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm shadow-blue-500/20 transition-colors"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-2.5 rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 hover:from-blue-800 hover:to-indigo-700 text-white text-xs font-extrabold flex items-center space-x-2 shadow-md shadow-blue-500/20 transition-all disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Submitting Request...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Submit Clearance Request</span>
                    </>
                  )}
                </button>
              )}
            </div>

          </form>
        )}

      </main>

      {/* ========================================================================= */}
      {/* 3. FOOTER                                                                 */}
      {/* ========================================================================= */}
      <footer className="mt-12 border-t border-slate-200/80 bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            <span className="font-bold text-slate-800">{PORTAL_CONFIG.orgName}</span>
            <span className="mx-2">•</span>
            <span>{PORTAL_CONFIG.orgSubTitle}</span>
          </div>
          <div className="text-[11px] text-slate-400">
            {PORTAL_CONFIG.portalVersion} • {PORTAL_CONFIG.gatewayId}
          </div>
        </div>
      </footer>

    </div>
  );
};

export default NewVisitorRequest;
