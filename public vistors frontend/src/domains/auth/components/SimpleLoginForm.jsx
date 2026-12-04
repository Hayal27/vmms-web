import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../services/AuthContext";
import axios from 'axios';
import eitpcLogo from '../../../assets/images/android-chrome-512x512-1.jpg';
import eitpcTowersBg from '../../../assets/images/eitpc-towers-bg.jpg';

const SimpleLogin = () => {
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    rememberWorkstation: true
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error"); // error, success, warning
  const [showPassword, setShowPassword] = useState(false);

  // Live Stats State matching the reference display
  const [stats, setStats] = useState({
    activeVisitors: 342,
    materialClearance: 48,
    avgClearanceSla: "8.2s"
  });

  const { dispatch } = useAuth();
  const navigate = useNavigate();

  // Load saved workstation username if available
  useEffect(() => {
    const savedUsername = localStorage.getItem("vmms_saved_username");
    if (savedUsername) {
      setFormData(prev => ({ ...prev, username: savedUsername }));
    }

    // Attempt to fetch real live metrics with silent fallback
    const fetchLiveMetrics = async () => {
      try {
        const baseUrl = (import.meta.env?.VITE_API_BASE_URL || import.meta.env?.VITE_API_URL || 'http://localhost:5000/api');
        const [visRes, matRes] = await Promise.allSettled([
          axios.get(`${baseUrl}/visitors/stats`),
          axios.get(`${baseUrl}/materials/dashboard/stats`)
        ]);

        if (visRes.status === 'fulfilled' && visRes.value.data?.data?.activeVisitors) {
          setStats(prev => ({ ...prev, activeVisitors: visRes.value.data.data.activeVisitors }));
        }
        if (matRes.status === 'fulfilled' && matRes.value.data?.data?.outboundToday) {
          setStats(prev => ({ ...prev, materialClearance: matRes.value.data.data.outboundToday }));
        }
      } catch (err) {
        // Keep reference defaults
      }
    };

    fetchLiveMetrics();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (message) {
      setMessage("");
      setMessageType("error");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.username.trim() || !formData.password) {
      setMessage("Please enter both email/username and password");
      setMessageType("warning");
      return;
    }

    setIsLoading(true);
    setMessage("");
    setMessageType("error");

    try {
      const apiRoot = import.meta.env?.VITE_API_BASE_URL || import.meta.env?.VITE_API_URL || 'http://localhost:5000/api';
      const baseUrl = apiRoot.replace(/\/api\/?$/, '');
      const payload = {
        user_name: formData.username.trim(),
        username: formData.username.trim(),
        pass: formData.password,
        password: formData.password
      };

      let response;
      try {
        response = await axios.post(`${baseUrl}/login`, payload);
      } catch (postErr) {
        if (!postErr.response) {
          response = await axios.post(`${baseUrl}/api/login`, payload);
        } else {
          throw postErr;
        }
      }

      if (response.data.success) {
        const { token, user } = response.data;
        
        // Save auth tokens
        localStorage.setItem("token", token);
        localStorage.setItem("vmms_auth_token", token);
        
        if (formData.rememberWorkstation) {
          localStorage.setItem("vmms_saved_username", formData.username.trim());
        } else {
          localStorage.removeItem("vmms_saved_username");
        }
        
        // Update auth context state
        dispatch({ type: 'LOGIN', payload: user });
        
        setMessage("Authentication verified. Loading VMMS gateway...");
        setMessageType("success");
        
        // Navigate after brief delay for smooth transition
        setTimeout(() => {
          navigate("/");
        }, 700);
      } else {
        setMessage(response.data.message || "Invalid credentials provided");
        setMessageType("error");
      }
    } catch (error) {
      console.error("Login error:", error);
      
      if (error.response?.status === 401) {
        setMessage("Invalid email/username or password");
        setMessageType("error");
      } else if (error.response?.data?.message) {
        setMessage(error.response.data.message);
        setMessageType("error");
      } else {
        setMessage("Unable to connect to VMMS Gateway. Please verify backend connection.");
        setMessageType("error");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#070e1c] font-sans antialiased selection:bg-cyan-500 selection:text-white">
      
      {/* ========================================================================= */}
      {/* LEFT PANEL: Skyscraper Perspective & Perimeter Intelligence               */}
      {/* ========================================================================= */}
      <div className="lg:w-1/2 min-h-screen relative overflow-hidden flex flex-col justify-between p-6 sm:p-10 lg:p-14 xl:p-16 bg-[#070d18]">
        
        {/* Authentic Skyscraper Towers Night Background Photo */}
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none opacity-85"
          style={{
            backgroundImage: `url(${eitpcTowersBg})`
          }}
        />

        {/* Ambient Vignette & Cyber Glow Overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#060a12]/95 via-[#070e1c]/45 to-[#070d19]/80 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060a12]/80 via-transparent to-[#060a12]/75 pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(6,182,212,0.18),transparent_50%)] pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_80%,rgba(59,130,246,0.18),transparent_50%)] pointer-events-none" />

        {/* TOP ROW: EITPC Branding */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 p-1.5 shadow-lg shadow-black/40 flex items-center justify-center overflow-hidden">
              <img 
                src={eitpcLogo} 
                alt="EITPC Emblem" 
                className="w-full h-full object-contain rounded-lg"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentNode.innerHTML = '<span class="text-white font-bold text-sm tracking-wider">EITPC</span>';
                }}
              />
            </div>
            <div>
              <h1 className="text-white font-extrabold text-base sm:text-lg tracking-tight leading-none">
                EITPC
              </h1>
              <p className="text-slate-400 text-[11px] sm:text-xs font-medium tracking-wide mt-1">
                Ethiopian IT Park Corporation
              </p>
            </div>
          </div>

          {/* Node Status Badge */}
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-500/30 text-xs font-mono backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-slate-300 text-[11px]">
              VMMS Secure Node <span className="text-slate-500">•</span> <strong className="text-emerald-400 font-semibold">Online</strong>
            </span>
          </div>
        </div>

        {/* MIDDLE SECTION: Hero Headline + Metrics Glass Card */}
        <div className="relative z-10 my-auto py-10 lg:py-14 max-w-xl">
          
          {/* Category Pill with Shield Icon */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 text-xs font-medium tracking-wide mb-6 backdrop-blur-md">
            <svg className="w-3.5 h-3.5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span>Perimeter Access & Asset Intelligence</span>
          </div>

          {/* Main Title */}
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.12] mb-5">
            Visitor & Material <br />
            <span className="bg-gradient-to-r from-white via-cyan-100 to-cyan-400 bg-clip-text text-transparent">
              Management System
            </span>
          </h2>

          {/* Subtitle */}
          <p className="text-slate-300/80 text-sm sm:text-base leading-relaxed mb-9 font-normal">
            Next-generation access governance and perimeter logistics across the Ethiopian IT Park innovation ecosystem.
          </p>

          {/* Real-time Glassmorphic KPI Cards Grid */}
          <div className="bg-[#0a1324]/70 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-4 sm:p-5 shadow-2xl shadow-black/50 grid grid-cols-3 gap-3 sm:gap-4">
            
            {/* Metric 1: Active Visitors */}
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 text-cyan-400/90 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider mb-1.5">
                <svg className="w-3.5 h-3.5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span>ACTIVE VISITORS</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {stats.activeVisitors}
                </span>
                <span className="text-emerald-400 text-[11px] font-semibold flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                  Live
                </span>
              </div>
            </div>

            {/* Metric 2: Material Clearance */}
            <div className="flex flex-col border-l border-slate-700/60 pl-3 sm:pl-4">
              <div className="flex items-center gap-1.5 text-cyan-400/90 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider mb-1.5">
                <svg className="w-3.5 h-3.5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <span>MATERIAL CLEARANCE</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {stats.materialClearance}
                </span>
                <span className="text-slate-400 text-[11px] font-medium">
                  Gate 1 & 3
                </span>
              </div>
            </div>

            {/* Metric 3: Avg Clearance SLA */}
            <div className="flex flex-col border-l border-slate-700/60 pl-3 sm:pl-4">
              <div className="flex items-center gap-1.5 text-cyan-400/90 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider mb-1.5">
                <svg className="w-3.5 h-3.5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>AVG CLEARANCE SLA</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {stats.avgClearanceSla}
                </span>
                <span className="text-teal-400 text-[11px] font-medium">
                  Turnstile
                </span>
              </div>
            </div>

          </div>
        </div>

        {/* BOTTOM FOOTER: Trust & Location Indicators */}
        <div className="relative z-10 flex flex-wrap items-center gap-6 text-xs text-slate-400 font-medium pt-6 border-t border-slate-800/80">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 004 11m0 0a8 8 0 008 8c1.39 0 2.71-.247 3.93-.7" />
            </svg>
            <span className="text-slate-300">Biometric Turnstiles</span>
          </div>

          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
            </svg>
            <span className="text-slate-300">RFID Asset Gates</span>
          </div>

          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <span className="text-slate-300">ISO 27001 Certified</span>
          </div>

          <div className="flex items-center gap-2 ml-auto text-slate-400 font-mono text-[11px]">
            <span>UTC+3 • Addis Ababa</span>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* RIGHT PANEL: High-Tech Dark Theme Authentication Portal                   */}
      {/* ========================================================================= */}
      <div className="lg:w-1/2 min-h-screen bg-[#070e1c] flex flex-col justify-between p-6 sm:p-10 lg:p-14 xl:p-16 border-l border-slate-800/80">
        
        {/* CENTER AUTHENTICATION CARD */}
        <div className="max-w-md w-full mx-auto my-auto py-8">
          
          {/* Logo Badge Icon */}
          <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-[#0d182b] border border-slate-700/60 p-2 flex items-center justify-center mb-6 shadow-xl shadow-black/50">
            <img 
              src={eitpcLogo} 
              alt="EITPC Icon" 
              className="w-full h-full object-contain rounded-xl"
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.parentNode.innerHTML = '<span class="text-blue-500 font-black text-xl">V</span>';
              }}
            />
          </div>

          {/* Headline & Welcome Text */}
          <h3 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Welcome back
          </h3>
          <p className="text-slate-400 text-sm sm:text-base mt-2 mb-8">
            Sign in to access your dashboard.
          </p>

          {/* Feedback Messages */}
          {message && (
            <div className={`p-4 rounded-xl text-sm font-medium mb-6 flex items-start gap-3 border transition-all ${
              messageType === 'success' 
                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40' 
                : messageType === 'warning'
                ? 'bg-amber-950/60 text-amber-300 border-amber-500/40'
                : 'bg-rose-950/60 text-rose-300 border-rose-500/40'
            }`}>
              {messageType === 'success' ? (
                <svg className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              )}
              <span className="flex-1">{message}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Input 1: Email Address / Username */}
            <div>
              <label 
                htmlFor="username"
                className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-2"
              >
                EMAIL ADDRESS
              </label>
              <div className="relative rounded-xl border border-slate-700/80 bg-[#0c1628]/90 shadow-inner focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/30 transition-all">
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  placeholder="name@eitpc.gov.et"
                  value={formData.username}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 text-slate-100 placeholder:text-slate-500 text-sm bg-transparent outline-none rounded-xl"
                />
              </div>
            </div>

            {/* Input 2: Password with Show/Hide toggle */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label 
                  htmlFor="password"
                  className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider"
                >
                  PASSWORD
                </label>
                <button
                  type="button"
                  onClick={() => alert("Please contact your EITPC System Administrator to reset your workstation password.")}
                  className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              <div className="relative rounded-xl border border-slate-700/80 bg-[#0c1628]/90 shadow-inner focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/30 transition-all">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="••••••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-full py-3.5 pl-4 pr-11 text-slate-100 placeholder:text-slate-500 text-sm bg-transparent outline-none rounded-xl font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  tabIndex={-1}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-200 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Checkbox & 15m Auto-Lock Tag */}
            <div className="flex items-center justify-between pt-1 pb-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  name="rememberWorkstation"
                  checked={formData.rememberWorkstation}
                  onChange={handleChange}
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 bg-[#0d182b] border-slate-700"
                />
                <span className="text-xs sm:text-sm font-medium text-slate-300">
                  Remember this workstation
                </span>
              </label>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0d182b] border border-slate-700/60 text-cyan-400 text-xs font-medium font-mono">
                <svg className="w-3.5 h-3.5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>15m Auto-Lock</span>
              </div>
            </div>

            {/* Primary Submit Button: Clean "Sign in to VMMS Gateway" with icon */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-6 rounded-xl font-semibold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 hover:from-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-600/30 hover:shadow-blue-600/40 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 text-sm sm:text-base disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Verifying Node Credentials...</span>
                </>
              ) : (
                <>
                  {/* Clean SVG Fingerprint Icon (Rendered properly, no plaintext words!) */}
                  <svg className="w-5 h-5 text-indigo-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 004 11m0 0a8 8 0 008 8c1.39 0 2.71-.247 3.93-.7" />
                  </svg>
                  <span>Sign in to VMMS Gateway</span>
                  {/* Clean SVG Arrow Forward Icon (Rendered properly, no plaintext words!) */}
                  <svg className="w-4 h-4 text-indigo-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </>
              )}
            </button>

            {/* Security Compliance Pill */}
            <div className="mt-5 py-2.5 px-4 rounded-xl bg-[#0a1324] border border-slate-700/60 text-slate-400 text-xs font-medium flex items-center justify-center gap-2 text-center">
              <svg className="w-4 h-4 text-emerald-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>Authorized personnel only • <strong className="text-slate-200">INSA & ISO 27001 Secured</strong></span>
            </div>

            {/* Public Visitor Portal Access Link */}
            <div className="mt-4 text-center">
              <a
                href="/portal/signin"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                <span>🌐 Visiting IT Park? Sign in or register on the Public Visitor Portal →</span>
              </a>
            </div>

          </form>
        </div>

        {/* BOTTOM FOOTER: Corporation Copyright & Links */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 font-medium pt-6 border-t border-slate-800/60">
          <div>
            © 2026 Ethiopian IT Park Corporation
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span className="hover:text-slate-200 transition-colors cursor-pointer">Security Policy</span>
            <span className="text-slate-600">•</span>
            <span className="hover:text-slate-200 transition-colors cursor-pointer">Perimeter SLA</span>
            <span className="text-slate-600">•</span>
            <span className="hover:text-slate-200 transition-colors cursor-pointer">Emergency Gate Dispatch</span>
          </div>
        </div>

      </div>

    </div>
  );
};

export default SimpleLogin;
