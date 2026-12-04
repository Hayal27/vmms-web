/**
 * Public User Create Account (Sign Up)
 * Exact Google Stitch Screen 2 Implementation with Inline OTP Modal
 * Ethiopian IT Park Corporation - VMMS Public Portal
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  User, 
  Building2, 
  Users, 
  Landmark, 
  Mail, 
  Phone, 
  Building, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle,
  QrCode,
  Send,
  Shield,
  HelpCircle
} from 'lucide-react';
import { publicAuthService } from '../services/publicAuthService';
import OtpModal from '../components/OtpModal';
import GoogleAuthButton from '../components/GoogleAuthButton';
import { PORTAL_CONFIG } from '../config/portalConfig';

const PublicSignUp = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    access_category: 'individual_visitor',
    full_name: '',
    email: '',
    phone: '',
    organization: '',
    password: '',
    confirmPassword: '',
    agreeSafety: false,
    agreeAudit: false
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Inline OTP modal state
  const [isOtpOpen, setIsOtpOpen] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [debugOtp, setDebugOtp] = useState('');

  // Check if routed from Sign In due to unverified status
  useEffect(() => {
    if (location.state?.pendingVerificationEmail) {
      setOtpEmail(location.state.pendingVerificationEmail);
      setIsOtpOpen(true);
    }
  }, [location.state]);

  // Password Strength Criteria Calculation
  const password = formData.password;
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  const criteriaMetCount = [hasMinLength, hasUppercase, hasNumber, hasSymbol].filter(Boolean).length;
  const strengthPercentage = (criteriaMetCount / 4) * 100;
  
  const getStrengthLabel = () => {
    if (!password) return 'Awaiting Input';
    if (criteriaMetCount <= 1) return 'Weak';
    if (criteriaMetCount === 2) return 'Moderate';
    if (criteriaMetCount === 3) return 'Strong';
    return 'Optimal Cryptographic Strength';
  };

  const getStrengthColor = () => {
    if (criteriaMetCount <= 1) return 'bg-red-500';
    if (criteriaMetCount === 2) return 'bg-amber-500';
    if (criteriaMetCount === 3) return 'bg-blue-600';
    return 'bg-emerald-600';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.full_name || !formData.email || !formData.phone || !formData.password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }

    if (criteriaMetCount < 3) {
      setError('Password is too weak. Please meet at least 3 of the security criteria.');
      return;
    }

    if (!formData.agreeSafety || !formData.agreeAudit) {
      setError('Please accept the Visitor Safety Regulations and Access Auditing policies.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        full_name: formData.full_name,
        email: formData.email,
        phone: formData.phone.startsWith('+') ? formData.phone : `+251${formData.phone.replace(/^0+/, '')}`,
        access_category: formData.access_category,
        organization: formData.organization,
        password: formData.password
      };

      const res = await publicAuthService.register(payload);
      if (res.success) {
        setOtpEmail(res.data.email);
        setDebugOtp(res.data.debugOtp || '');
        // Trigger inline OTP modal
        setIsOtpOpen(true);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please check your information.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSuccess = (verifiedData) => {
    setIsOtpOpen(false);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col justify-between font-sans antialiased selection:bg-blue-600 selection:text-white">
      {/* Top Header Bar */}
      <header className="w-full bg-white border-b border-slate-200 px-4 sm:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-blue-700 flex items-center justify-center text-white font-extrabold text-sm shadow-sm">
            E
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
              <span>EITPC VMMS</span>
              <span className="text-slate-400 font-normal">|</span>
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{PORTAL_CONFIG.fdreNotice}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-3 text-xs">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
            SECURE PUBLIC PORTAL
          </span>
          <Link
            to="/track"
            className="text-blue-700 hover:text-blue-900 font-semibold text-xs py-1 px-2.5 rounded-lg hover:bg-blue-50 transition-colors"
          >
            Track Status
          </Link>
          <Link
            to="/signin"
            className="text-slate-600 hover:text-slate-900 font-semibold text-xs py-1 px-2.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            Sign In
          </Link>
        </div>
      </header>

      {/* Sub-Banner: Official Portal Notice */}
      <div className="w-full bg-[#f1f5f9] border-b border-slate-200/80 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-2">
        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase tracking-wider border border-emerald-300/60">
            OFFICIAL PORTAL
          </span>
          <span>
            <strong className="text-slate-800 font-semibold">Public Access Gateway</strong> • New Requester Account Registration
          </span>
        </div>
        <div className="flex items-center space-x-3 text-[11px] text-slate-500 font-medium">
          <span>🔒 INSA & ISO/IEC 27001 SECURE SSL</span>
          <span>|</span>
          <span>GATE-ID: <strong className="text-slate-700">{PORTAL_CONFIG.gateCode}</strong></span>
        </div>
      </div>

      {/* Main Two-Column Card Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: System Overview & Stats */}
          <section className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/70 shadow-sm flex flex-col justify-between self-stretch">
            <div>
              {/* Emblem & Portal Info */}
              <div className="flex items-start space-x-3 mb-5">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0 font-extrabold text-lg">
                  E
                </div>
                <div>
                  <p className="text-[10px] font-bold tracking-widest text-slate-500 uppercase">
                    FDRE OFFICIAL SYSTEM
                  </p>
                  <h1 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                    EITPC Visitor & Material Portal
                  </h1>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Ethiopian IT Park Corporation • Addis Ababa
                  </p>
                </div>
              </div>

              {/* Title & Description */}
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-2.5">
                Create Your Requester Account
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed mb-6">
                Register as an authorized Public Requester to submit advance security clearances, coordinate foreign business delegations, issue material passes, and receive cryptographic turnstile QR credentials.
              </p>

              {/* 3 Metric Stats Cards */}
              <div className="grid grid-cols-3 gap-2.5 mb-7">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 text-center">
                  <div className="text-lg font-black text-blue-700 leading-tight">35+</div>
                  <div className="text-[10px] font-bold text-slate-600 uppercase tracking-tight mt-0.5">TECH TENANTS</div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 text-center">
                  <div className="text-lg font-black text-emerald-700 leading-tight">&lt; 3 min</div>
                  <div className="text-[10px] font-bold text-slate-600 uppercase tracking-tight mt-0.5">PASS APPROVAL</div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 text-center">
                  <div className="text-lg font-black text-indigo-700 leading-tight">100%</div>
                  <div className="text-[10px] font-bold text-slate-600 uppercase tracking-tight mt-0.5">ENCRYPTED</div>
                </div>
              </div>

              {/* Account Capabilities List */}
              <div className="space-y-4 mb-7">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  ACCOUNT CAPABILITIES & FEATURES
                </p>

                {/* Capability 1 */}
                <div className="flex items-start space-x-3">
                  <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                    <QrCode className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">Fast-Track Digital Passes</h3>
                    <p className="text-[11px] text-slate-600 leading-normal">
                      Instantly receive cryptographically signed QR badges to your mobile device for direct contactless turnstile entry at Park Gates 1, 2, and 4.
                    </p>
                  </div>
                </div>

                {/* Capability 2 */}
                <div className="flex items-start space-x-3">
                  <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">Multi-Visitor Delegations</h3>
                    <p className="text-[11px] text-slate-600 leading-normal">
                      Bulk register corporate delegations, diplomatic groups, and field technical teams with single-click waybill and equipment declarations.
                    </p>
                  </div>
                </div>

                {/* Capability 3 */}
                <div className="flex items-start space-x-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Send className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">Real-Time SMS & Email Dispatch</h3>
                    <p className="text-[11px] text-slate-600 leading-normal">
                      Live notification when resident park tenants (Safaricom, Ethio Telecom, Wingu, Raxio Datacenter) authorize your entry clearance.
                    </p>
                  </div>
                </div>

                {/* Capability 4 */}
                <div className="flex items-start space-x-3">
                  <div className="w-7 h-7 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Shield className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">INSA Verified Compliance</h3>
                    <p className="text-[11px] text-slate-600 leading-normal">
                      Fully mapped to Ethiopian Information Network Security Administration standards and ISO/IEC 27001 data protection governance.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Helpdesk Card */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Security Operations Helpdesk</p>
                <p className="text-xs font-bold text-slate-800">{PORTAL_CONFIG.supportDesk.phone} • {PORTAL_CONFIG.supportDesk.supportEmail}</p>
              </div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                • 24/7 Gate Active
              </span>
            </div>
          </section>

          {/* Right Column: Interactive Registration Form */}
          <section className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/70 shadow-sm flex flex-col justify-between">
            <div>
              {/* Stepper Header */}
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                  Step 1 of 2
                </span>
                <span className="text-xs font-semibold text-slate-500">50% Completed</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mb-1">
                Requester Profile & Credentials
              </h2>
              {/* Progress bar */}
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-4">
                <div className="h-full bg-blue-600 rounded-full w-1/2 transition-all duration-300" />
              </div>
              <p className="text-xs text-slate-500 mb-6">
                Provide your legal identity information to create your public requester credentials. Next step will verify your contact details via OTP.
              </p>

              {error && (
                <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-2 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Quick Google / Gmail Sign-Up */}
              <div className="mb-5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Instant Sign Up with Gmail / Google Account
                </p>
                <GoogleAuthButton
                  mode="signup"
                  extraProfile={{ access_category: formData.access_category }}
                  onSuccess={() => navigate('/dashboard')}
                  onError={(msg) => setError(msg)}
                />
              </div>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-[11px] uppercase tracking-wider font-bold">
                  <span className="bg-white px-3 text-slate-400">OR REGISTER WITH EMAIL & OTP</span>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* 1. Primary Access Category Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Primary Access Category <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {PORTAL_CONFIG.categories.map((cat) => {
                      const isSelected = formData.access_category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setFormData({ ...formData, access_category: cat.id })}
                          className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center space-y-1.5 ${
                            isSelected
                              ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-500/25 ring-2 ring-blue-600/30'
                              : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {cat.id === 'individual_visitor' && <User className="w-4 h-4" />}
                          {cat.id === 'corporate_liaison' && <Building2 className="w-4 h-4" />}
                          {cat.id === 'tech_contractor' && <Users className="w-4 h-4" />}
                          {cat.id === 'diplomatic_gov' && <Landmark className="w-4 h-4" />}
                          <span className="text-[11px] font-bold leading-tight">{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Full Legal Name */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Full Legal Name <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400">As on Fayda ID / Passport</span>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      placeholder="e.g. Abebe Bekele Tadesse"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 transition-all font-medium"
                    />
                  </div>
                </div>

                {/* 3. Email & Phone Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Email Address */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="name@company.com"
                        required
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 transition-all font-medium"
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">6-digit OTP code dispatched here</p>
                  </div>

                  {/* Mobile Phone Number */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Mobile Phone Number <span className="text-red-500">*</span>
                    </label>
                    <div className="relative flex rounded-xl border border-slate-200 bg-slate-50/50 overflow-hidden focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-100 transition-all">
                      <div className="px-3 bg-slate-100 border-r border-slate-200 flex items-center text-xs font-bold text-slate-700 select-none">
                        <span className="mr-1.5">🇪🇹</span> +251
                      </div>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="911 234 567"
                        required
                        className="w-full px-3 py-2.5 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none font-medium"
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">Direct SMS turnstile alerts</p>
                  </div>
                </div>

                {/* 4. Organization / Affiliation */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Organization / Company / Affiliation
                    </label>
                    <span className="text-[11px] text-slate-400">Optional for personal visitors</span>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Building className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={formData.organization}
                      onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                      placeholder="e.g. Safaricom Ethiopia, Ethio Telecom, Wingu DC, Freelance"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 transition-all font-medium"
                    />
                  </div>
                </div>

                {/* 5. Password & Confirm Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Create Password */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Create Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="••••••••••••"
                        required
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 transition-all font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Confirm Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                        placeholder="••••••••••••"
                        required
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 transition-all font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                      >
                        {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* 6. Cryptographic Strength Meter & Criteria Checklist */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 text-[11px]">Cryptographic Security Strength</span>
                    <span className="text-[11px] font-semibold text-slate-500">{getStrengthLabel()}</span>
                  </div>
                  {/* Strength Bar */}
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 ${getStrengthColor()}`}
                      style={{ width: `${strengthPercentage}%` }}
                    />
                  </div>
                  {/* Criteria Pills */}
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${hasMinLength ? 'bg-emerald-100 text-emerald-800 font-bold' : 'bg-slate-200/60 text-slate-500'}`}>
                      {hasMinLength ? '✓' : '○'} 8+ Chars
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${hasUppercase ? 'bg-emerald-100 text-emerald-800 font-bold' : 'bg-slate-200/60 text-slate-500'}`}>
                      {hasUppercase ? '✓' : '○'} Uppercase
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${hasNumber ? 'bg-emerald-100 text-emerald-800 font-bold' : 'bg-slate-200/60 text-slate-500'}`}>
                      {hasNumber ? '✓' : '○'} Number (0-9)
                    </span>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${hasSymbol ? 'bg-emerald-100 text-emerald-800 font-bold' : 'bg-slate-200/60 text-slate-500'}`}>
                      {hasSymbol ? '✓' : '○'} Symbol (!@#$)
                    </span>
                  </div>
                </div>

                {/* 7. Agreement Checkboxes */}
                <div className="space-y-2 pt-1">
                  <label className="flex items-start space-x-2.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.agreeSafety}
                      onChange={(e) => setFormData({ ...formData, agreeSafety: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 mt-0.5 shrink-0"
                    />
                    <span>
                      I agree to the <strong className="text-slate-800">Ethiopian IT Park Visitor Safety & Security Regulations</strong> and the National ICT Campus Code of Conduct.
                    </span>
                  </label>

                  <label className="flex items-start space-x-2.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.agreeAudit}
                      onChange={(e) => setFormData({ ...formData, agreeAudit: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 mt-0.5 shrink-0"
                    />
                    <span>
                      I acknowledge that access passes are subject to tenant verification, gate badge inspection, and INSA cyber-physical access auditing.
                    </span>
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Creating Requester Credentials...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Account & Send Verification Code</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Already have an account */}
              <div className="mt-5 text-center text-xs text-slate-600">
                Already have an active account?{' '}
                <Link to="/signin" className="font-bold text-blue-700 hover:underline">
                  Sign In to Portal
                </Link>
              </div>
            </div>

            {/* Encrypted Session Card Footer */}
            <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-medium">
              <span>🔒 End-to-End Encrypted Session</span>
              <span>{PORTAL_CONFIG.nodeInfo}</span>
            </div>
          </section>

        </div>
      </main>

      {/* Bottom Global Footer */}
      <footer className="w-full border-t border-slate-200/80 bg-white px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-3">
        <div>
          © 2024 Ethiopian IT Park Corporation (EITPC). All rights reserved.
        </div>
        <div className="flex items-center space-x-4 text-[11px]">
          <button type="button" onClick={() => alert('Security Standards: All visitor processing complies with national and international access standards.')} className="hover:text-slate-700 underline">Security Standards</button>
          <span>•</span>
          <button type="button" onClick={() => alert('Compliance & Terms: Access to park facilities is contingent on compliance with safety and security guidelines.')} className="hover:text-slate-700 underline">Compliance & Terms</button>
          <span>•</span>
          <button type="button" onClick={() => alert(`Support Desk: ${PORTAL_CONFIG.supportDesk.phone} | ${PORTAL_CONFIG.supportDesk.email}`)} className="hover:text-slate-700 underline">Support Desk</button>
        </div>
      </footer>

      {/* Inline OTP Verification Modal */}
      <OtpModal
        isOpen={isOtpOpen}
        email={otpEmail}
        debugOtp={debugOtp}
        onClose={() => setIsOtpOpen(false)}
        onSuccess={handleOtpSuccess}
      />
    </div>
  );
};

export default PublicSignUp;
