/**
 * Public User Sign In (Login)
 * Exact Google Stitch Screen 1 Implementation
 * Ethiopian IT Park Corporation - VMMS Public Portal
 */

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  Calendar, 
  TrendingUp, 
  QrCode, 
  Users, 
  Headphones, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight,
  Info,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { usePublicAuth } from '../context/PublicAuthContext';
import { PORTAL_CONFIG } from '../config/portalConfig';
import GoogleAuthButton from '../components/GoogleAuthButton';

const PublicSignIn = () => {
  const navigate = useNavigate();
  const { login, loading } = usePublicAuth();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUnverifiedEmail(null);

    if (!formData.email || !formData.password) {
      setError('Please provide your email address and password.');
      return;
    }

    try {
      const res = await login(formData.email, formData.password);
      if (res.success) {
        navigate('/dashboard');
      }
    } catch (err) {
      const resp = err.response?.data;
      if (resp?.requiresVerification) {
        setUnverifiedEmail(resp.email || formData.email);
        setError('Your account is pending email verification.');
      } else {
        setError(resp?.message || 'Invalid email address or password.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col justify-between font-sans antialiased selection:bg-blue-600 selection:text-white">
      {/* Official Top Notice Banner */}
      <header className="w-full bg-[#f1f5f9] border-b border-slate-200/80 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-2">
        <div className="flex items-center space-x-2">
          <div className="w-5 h-5 rounded-full bg-blue-600/10 flex items-center justify-center text-blue-700">
            <ShieldCheck className="w-3.5 h-3.5" />
          </div>
          <span>
            <strong className="text-slate-800 font-semibold">Official Public Access Gateway</strong> — Sign in to submit, manage, and track advance gate clearances for visiting delegates, contractors, or individual visits to Ethiopian IT Park.
          </span>
        </div>
        <div className="bg-blue-100/70 text-blue-800 font-semibold px-2.5 py-0.5 rounded text-[11px] tracking-wide uppercase border border-blue-200/60">
          {PORTAL_CONFIG.portalVersion}
        </div>
      </header>

      {/* Main Two-Column Card Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Left Column: Brand & Portal Capabilities */}
          <section className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 lg:p-10 border border-slate-200/70 shadow-sm flex flex-col justify-between">
            <div>
              {/* Institution Emblem & Title */}
              <div className="flex items-start space-x-3.5 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
                  <span className="font-extrabold text-xl tracking-tighter">E</span>
                </div>
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    {PORTAL_CONFIG.fdreNotice}
                  </p>
                  <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    {PORTAL_CONFIG.orgName} (EITPC)
                  </h1>
                  <p className="text-xs text-slate-500 font-medium">
                    {PORTAL_CONFIG.orgSubTitle}
                  </p>
                </div>
              </div>

              {/* Public Portal Pill */}
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200/60 mb-4">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                <span>Public Visitor Portal</span>
              </div>

              {/* Title & Description */}
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-3">
                Welcome to EITPC Visitor Portal
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-8">
                Access your requester account to submit advance visitor manifests, track approval stages across park tenants, and obtain fast-track digital QR turnstile passes.
              </p>

              {/* 4 Feature Capability Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {/* Feature 1 */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 hover:bg-slate-50 transition-colors">
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center mb-3 shadow-sm shadow-blue-500/30">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 mb-1">Advance Gate Clearances</h3>
                  <p className="text-[11px] text-slate-600 leading-normal">
                    Schedule appointments with park tenants (Safaricom, Ethio Telecom, Wingu, Raxio) prior to arrival.
                  </p>
                </div>

                {/* Feature 2 */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 hover:bg-slate-50 transition-colors">
                  <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-3 shadow-sm shadow-emerald-500/30">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 mb-1">Real-Time Tracker</h3>
                  <p className="text-[11px] text-slate-600 leading-normal">
                    Audit submission status live from corporate security clearance to host tenant verification.
                  </p>
                </div>

                {/* Feature 3 */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 hover:bg-slate-50 transition-colors">
                  <div className="w-8 h-8 rounded-xl bg-blue-500 text-white flex items-center justify-center mb-3 shadow-sm shadow-blue-400/30">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 mb-1">Digital Gate Passes</h3>
                  <p className="text-[11px] text-slate-600 leading-normal">
                    Download cryptographically signed QR badges and SMS access tokens direct to mobile phones.
                  </p>
                </div>

                {/* Feature 4 */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 hover:bg-slate-50 transition-colors">
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-3 shadow-sm shadow-indigo-500/30">
                    <Users className="w-4 h-4" />
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 mb-1">Multi-Visitor Delegations</h3>
                  <p className="text-[11px] text-slate-600 leading-normal">
                    Batch upload visitor manifests for large corporate delegations, technical contractors, and cargo.
                  </p>
                </div>
              </div>
            </div>

            {/* Assistance Banner */}
            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-center space-x-3 text-xs text-slate-700">
              <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-700 flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-slate-900">Need Assistance or First Time Visiting?</p>
                <p className="text-[11px] text-slate-600">
                  Contact the Public Visitor Operations Desk at <span className="font-bold text-blue-700">{PORTAL_CONFIG.supportDesk.phone}</span> or email <span className="font-bold text-blue-700">{PORTAL_CONFIG.supportDesk.email}</span>
                </p>
              </div>
            </div>
          </section>

          {/* Right Column: Sign In Form */}
          <section className="lg:col-span-6 bg-white rounded-3xl p-6 sm:p-8 lg:p-10 border border-slate-200/70 shadow-sm flex flex-col justify-between">
            <div>
              {/* Form Card Header */}
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  Sign In to Your Account
                </h2>
                <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>ACTIVE PORTAL</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-5">
                Enter your registered email address and password to access the public portal.
              </p>

              {/* Requester Role Pill */}
              <div className="mb-6 px-3.5 py-2.5 rounded-xl bg-blue-50/70 border border-blue-100 flex items-center space-x-2 text-xs font-semibold text-blue-900">
                <span>🪪</span>
                <span>Registered Requester / Corporate Liaison / Visitor Account</span>
              </div>

              {/* Error Notice */}
              {error && (
                <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-semibold">{error}</p>
                    {unverifiedEmail && (
                      <Link 
                        to="/signup" 
                        state={{ pendingVerificationEmail: unverifiedEmail }}
                        className="font-bold text-red-800 underline mt-1 inline-block"
                      >
                        Click here to verify your OTP code
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {/* Google / Gmail One-Click Sign-In */}
              <div className="mb-5">
                <GoogleAuthButton
                  mode="signin"
                  onSuccess={() => navigate('/dashboard')}
                  onError={(msg) => setError(msg)}
                />
              </div>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-[11px] uppercase tracking-wider font-bold">
                  <span className="bg-white px-3 text-slate-400">OR SIGN IN WITH EMAIL</span>
                </div>
              </div>

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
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
                      placeholder="e.g. abebe.t@organization.com or personal email"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 transition-all font-medium"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Enter your account password"
                      required
                      className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 transition-all font-medium"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="flex items-center justify-between text-xs pt-1 pb-2">
                  <label className="flex items-center space-x-2 text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={formData.rememberMe}
                      onChange={(e) => setFormData({ ...formData, rememberMe: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Remember this device (30 days)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => alert('Password reset is scheduled for future enhancement. Please contact the EITPC Security Helpdesk.')}
                    className="text-blue-700 font-bold hover:underline"
                  >
                    Forgot Password?
                  </button>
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
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to Visitor Portal</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Need an account divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-[11px] uppercase tracking-wider font-bold">
                  <span className="bg-white px-3 text-slate-400">NEED AN ACCOUNT?</span>
                </div>
              </div>

              {/* Create Account Link Button */}
              <div className="space-y-2.5">
                <Link
                  to="/signup"
                  className="w-full py-3 px-4 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 font-bold text-xs transition-colors flex items-center justify-center space-x-2"
                >
                  <span>Don't have a Public User account? Create an Account</span>
                </Link>
                <Link
                  to="/track"
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-50/70 hover:bg-blue-100/70 border border-blue-200 text-blue-700 font-bold text-xs transition-colors flex items-center justify-center space-x-2"
                >
                  <span>Track Existing Application / LMS Ticket by Code</span>
                </Link>
              </div>

              {/* Immediate visit notice */}
              <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start space-x-2 text-[11px] text-slate-500 leading-relaxed">
                <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>Visiting for an emergency or immediate delegation? Report directly to North Gate Terminal 01 with valid national ID.</span>
              </div>
            </div>

            {/* Gateway ID & System Status */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-medium">
              <span>GATEWAY ID: <strong className="text-slate-600">{PORTAL_CONFIG.gatewayId}</strong></span>
              <span>SYSTEM STATUS: <strong className="text-emerald-600">OPTIMAL</strong></span>
            </div>
          </section>

        </div>
      </main>

      {/* Bottom Global Government Security Footer */}
      <footer className="w-full border-t border-slate-200/80 bg-white px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-3">
        <div className="flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-slate-400" />
          <span>Protected by <strong>INSA Cybersecurity Protocols & ISO/IEC 27001 Certified Access Architecture</strong></span>
        </div>
        <div className="flex items-center space-x-4 text-[11px]">
          <span>EITPC VMMS v2.8 • Addis Ababa, Ethiopia</span>
          <span>•</span>
          <button type="button" onClick={() => alert('Visitor Safety Regulations: All guests must wear issued visitor badges visibly and follow park security guidelines.')} className="hover:text-slate-700 underline">Visitor Safety Regulations</button>
          <span>•</span>
          <button type="button" onClick={() => alert('Privacy Policy: All data collected is strictly for security access clearances at Ethiopian IT Park.')} className="hover:text-slate-700 underline">Privacy Policy</button>
          <span>•</span>
          <button type="button" onClick={() => alert(`Park Help Desk: Phone ${PORTAL_CONFIG.supportDesk.phone} | Email ${PORTAL_CONFIG.supportDesk.supportEmail}`)} className="hover:text-slate-700 underline">Park Help Desk</button>
        </div>
      </footer>
    </div>
  );
};

export default PublicSignIn;
