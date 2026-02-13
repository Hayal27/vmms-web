import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../services/AuthContext";
import { HttpClient } from "../../../infrastructure/api/HttpClient.js";
import logo from "../../../assets/images/android-chrome-512x512-1.jpg";
import jwt_decode from 'jwt-decode';

const SimpleLogin = () => {
  const [formData, setFormData] = useState({
    username: "",
    password: ""
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("error"); // error, success, warning
  const [showPassword, setShowPassword] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isFormFocused, setIsFormFocused] = useState(false);

  // Forgot Password state
  const [forgotPasswordState, setForgotPasswordState] = useState({
    isOpen: false,
    step: 1, // 1: Email, 2: OTP, 3: New Password
    email: "",
    otp: "",
    newPassword: "",
    confirmPassword: "",
    isLoading: false,
    message: "",
    messageType: "info"
  });

  const { dispatch } = useAuth();
  const navigate = useNavigate();

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear message when user starts typing
    if (message) {
      setMessage("");
      setMessageType("error");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.username || !formData.password) {
      setMessage("Please enter both username and password");
      setMessageType("warning");
      return;
    }

    setIsLoading(true);
    setMessage("");
    setMessageType("error");

    try {
      const httpClient = new HttpClient();
      const response = await httpClient.post('/auth/login', {
        user_name: formData.username,
        pass: formData.password
      });

      if (response.data.success && response.data.token) {
        const { token } = response.data;
        localStorage.setItem("token", token);

        const decoded = jwt_decode(token);
        dispatch({ type: 'LOGIN', payload: decoded });

        setMessage("Login successful! Redirecting...");
        setMessageType("success");

        setTimeout(() => {
          navigate("/");
        }, 1000);
      } else {
        setMessage(response.data.message || "Login failed");
        setMessageType("error");
      }
    } catch (error) {
      console.error("Login error:", error);
      setMessage(error.response?.data?.message || "Login failed. Please check your connection and try again.");
      setMessageType("error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    if (e) e.preventDefault();

    setForgotPasswordState(prev => ({ ...prev, isLoading: true, message: "" }));

    try {
      const httpClient = new HttpClient();
      if (forgotPasswordState.step === 1) {
        // Send OTP
        const response = await httpClient.post('/auth/forgot-password', { email: forgotPasswordState.email });
        if (response.data.success) {
          setForgotPasswordState(prev => ({
            ...prev,
            step: 2,
            message: "OTP sent to your email.",
            messageType: "success"
          }));
        } else {
          setForgotPasswordState(prev => ({
            ...prev,
            message: response.data.message || "Failed to send OTP.",
            messageType: "error"
          }));
        }
      } else if (forgotPasswordState.step === 2) {
        // Verify OTP
        const response = await httpClient.post('/auth/verify-otp', {
          email: forgotPasswordState.email,
          otp: forgotPasswordState.otp
        });
        if (response.data.success) {
          setForgotPasswordState(prev => ({
            ...prev,
            step: 3,
            message: "OTP verified. Enter your new password.",
            messageType: "success"
          }));
        } else {
          setForgotPasswordState(prev => ({
            ...prev,
            message: response.data.message || "Invalid OTP.",
            messageType: "error"
          }));
        }
      } else if (forgotPasswordState.step === 3) {
        // Reset Password
        if (forgotPasswordState.newPassword !== forgotPasswordState.confirmPassword) {
          setForgotPasswordState(prev => ({
            ...prev,
            message: "Passwords do not match.",
            messageType: "error",
            isLoading: false
          }));
          return;
        }

        const response = await httpClient.post('/auth/reset-password', {
          email: forgotPasswordState.email,
          otp: forgotPasswordState.otp,
          newPassword: forgotPasswordState.newPassword
        });

        if (response.data.success) {
          setForgotPasswordState(prev => ({
            ...prev,
            isOpen: false,
            step: 1,
            message: "",
            isLoading: false
          }));
          setMessage("Password reset successfully. Please login.");
          setMessageType("success");
        } else {
          setForgotPasswordState(prev => ({
            ...prev,
            message: response.data.message || "Failed to reset password.",
            messageType: "error"
          }));
        }
      }
    } catch (error) {
      setForgotPasswordState(prev => ({
        ...prev,
        message: error.response?.data?.message || "An error occurred. Please try again.",
        messageType: "error"
      }));
    } finally {
      setForgotPasswordState(prev => ({ ...prev, isLoading: false }));
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ background: 'linear-gradient(180deg, #16284F 0%, #0C7C92 100%)' }}>
      {/* Animated Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-32 h-32 bg-blue-500/10 rounded-full blur-xl animate-pulse"></div>
        <div className="absolute top-40 right-32 w-24 h-24 bg-purple-500/10 rounded-full blur-lg animate-bounce"></div>
        <div className="absolute bottom-32 left-40 w-40 h-40 bg-indigo-500/10 rounded-full blur-2xl animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-28 h-28 bg-cyan-500/10 rounded-full blur-xl animate-bounce"></div>

        {/* Grid pattern overlay */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.15) 1px, transparent 0)`,
            backgroundSize: '20px 20px'
          }}></div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex">
        {/* Left Side - Branding & Info */}
        <div className="hidden lg:flex lg:w-1/2 flex-col justify-center px-12 xl:px-20">
          {/* Company Branding */}
          <div className="mb-12">
            <div className="mb-10">
              <img src={logo} alt="VMMS Logo" className="w-48 h-48 object-contain drop-shadow-2xl" />
            </div>

            <h2 className="text-3xl xl:text-4xl font-bold text-white mb-6 leading-tight">
              Welcome to
              <span className="block bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Visitor & Material Management System
              </span>
            </h2>

            <p className="text-xl text-slate-300 mb-8 leading-relaxed">
              Streamlined visitor access control and material tracking for the Ethiopian IT Park ecosystem.
            </p>
          </div>

          {/* Feature Highlights */}
          <div className="space-y-6">
            <div className="flex items-center space-x-4 group">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-white font-semibold">Visitor Management</h3>
                <p className="text-slate-400 text-sm">Secure check-in/out & access control</p>
              </div>
            </div>

            <div className="flex items-center space-x-4 group">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3 12v3c0 1.657 3.134 3 7 3s7-1.343 7-3v-3c0 1.657-3.134 3-7 3s-7-1.343-7-3z" />
                  <path d="M3 7v3c0 1.657 3.134 3 7 3s7-1.343 7-3V7c0 1.657-3.134 3-7 3S3 8.657 3 7z" />
                  <path d="M17 5c0 1.657-3.134 3-7 3S3 6.657 3 5s3.134-3 7-3 7 1.343 7 3z" />
                </svg>
              </div>
              <div>
                <h3 className="text-white font-semibold">Material Tracking</h3>
                <p className="text-slate-400 text-sm">Real-time inventory & movement logs</p>
              </div>
            </div>

            <div className="flex items-center space-x-4 group">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 7H7v6h6V7z" />
                  <path fillRule="evenodd" d="M7 2a1 1 0 012 0v1h2V2a1 1 0 112 0v1h2a2 2 0 012 2v2h1a1 1 0 110 2h-1v2h1a1 1 0 110 2h-1v2a2 2 0 01-2 2h-2v1a1 1 0 11-2 0v-1H9v1a1 1 0 11-2 0v-1H9v1a1 1 0 11-2 0v-1H5a2 2 0 01-2-2v-2H2a1 1 0 110-2h1V9H2a1 1 0 010-2h1V5a2 2 0 012-2h2V2zM5 5h10v10H5V5z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-white font-semibold">Automated Reporting</h3>
                <p className="text-slate-400 text-sm">Comprehensive analytics & audit trails</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Login Form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-md">
            {/* Login Card with Glassmorphism */}
            <div className={`bg-white/10 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/20 p-8 transition-all duration-500 ${isFormFocused ? 'scale-105' : ''}`}>
              {/* Header */}
              <div className="text-center mb-10">
                <div className="mb-2">
                  <img src={logo} alt="VMMS Logo" className="w-40 h-40 mx-auto object-contain drop-shadow-2xl" />
                </div>
              </div>

              {/* Login Form */}
              <form onSubmit={handleSubmit} className="space-y-6">

                {/* Status Message */}
                {message && (
                  <div className={`mb-6 p-4 rounded-xl backdrop-blur-sm border ${messageType === 'success' ? 'bg-green-900/30 border-green-500/50' :
                    messageType === 'warning' ? 'bg-yellow-900/30 border-yellow-500/50' :
                      'bg-red-900/30 border-red-500/50'
                    }`}>
                    <div className="flex items-center space-x-3">
                      <svg className={`w-5 h-5 flex-shrink-0 ${messageType === 'success' ? 'text-green-400' :
                        messageType === 'warning' ? 'text-yellow-400' :
                          'text-red-400'
                        }`} fill="currentColor" viewBox="0 0 20 20">
                        {messageType === 'success' && (
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        )}
                        {(messageType === 'error' || messageType === 'warning') && (
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        )}
                      </svg>
                      <div>
                        <p className={`font-medium ${messageType === 'success' ? 'text-green-300' :
                          messageType === 'warning' ? 'text-yellow-300' :
                            'text-red-300'
                          }`}>
                          {messageType === 'error' ? 'Login Failed' :
                            messageType === 'warning' ? 'Warning' :
                              'Success'}
                        </p>
                        <p className={`text-sm ${messageType === 'success' ? 'text-green-200' :
                          messageType === 'warning' ? 'text-yellow-200' :
                            'text-red-200'
                          }`}>{message}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Username Field */}
                <div>
                  <label htmlFor="username" className="block text-sm font-semibold text-slate-200 mb-2">
                    Username
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <svg className="h-5 w-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <input
                      id="username"
                      name="username"
                      type="text"
                      value={formData.username}
                      onChange={handleChange}
                      onFocus={() => setIsFormFocused(true)}
                      onBlur={() => setIsFormFocused(false)}
                      className="w-full pl-12 pr-4 py-4 bg-slate-800/50 border border-slate-600/50 focus:border-blue-500/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      placeholder="Enter your username"
                      autoComplete="username"
                      disabled={isLoading}
                      required
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div>
                  <label htmlFor="password" className="block text-sm font-semibold text-slate-200 mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <svg className="h-5 w-5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={handleChange}
                      onFocus={() => setIsFormFocused(true)}
                      onBlur={() => setIsFormFocused(false)}
                      className="w-full pl-12 pr-12 py-4 bg-slate-800/50 border border-slate-600/50 focus:border-blue-500/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      disabled={isLoading}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-white transition-colors duration-200"
                      disabled={isLoading}
                    >
                      {showPassword ? (
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                        </svg>
                      ) : (
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <input
                      id="rememberMe"
                      type="checkbox"
                      className="w-4 h-4 text-blue-600 bg-white/10 border-white/20 rounded focus:ring-blue-500 focus:ring-2"
                    />
                    <label htmlFor="rememberMe" className="ml-2 text-sm text-slate-300">
                      Remember me
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() => setForgotPasswordState(prev => ({ ...prev, isOpen: true, step: 1, message: "" }))}
                    className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
                    disabled={isLoading}
                  >
                    Forgot password?
                  </button>
                </div>

                {/* Login Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-4 px-6 rounded-xl font-semibold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Authenticating...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-2">
                      <span>Sign In</span>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                      </svg>
                    </div>
                  )}
                </button>

                {/* Security Notice */}
                <div className="mt-8 p-4 bg-slate-800/30 rounded-xl border border-slate-700/50">
                  <div className="flex items-center space-x-2 mb-2">
                    <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Security Notice</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    This is a secure enterprise system. All activities are monitored and logged. Unauthorized access attempts will be reported.
                  </p>
                </div>
              </form>
            </div>

            {/* Footer */}
            <div className="text-center mt-8 text-slate-400 text-sm">
              <p>© 2024 Ethiopian IT Park - VMMS</p>
              <p className="mt-1">Visitor & Material Management System</p>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {forgotPasswordState.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-slate-800 border border-slate-700 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-white">Reset Password</h2>
                <button
                  onClick={() => setForgotPasswordState(prev => ({ ...prev, isOpen: false }))}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {forgotPasswordState.message && (
                <div className={`p-4 rounded-xl mb-6 text-sm flex items-center space-x-2 ${forgotPasswordState.messageType === 'success' ? 'bg-green-500/20 text-green-300 border border-green-500/30' : 'bg-red-500/20 text-red-300 border border-red-500/30'
                  }`}>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span>{forgotPasswordState.message}</span>
                </div>
              )}

              <form onSubmit={handleForgotPassword} className="space-y-6">
                {forgotPasswordState.step === 1 && (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-300">Email Address</label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        value={forgotPasswordState.email}
                        onChange={(e) => setForgotPasswordState(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        placeholder="Enter your registered email"
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-2">We'll send a 6-digit OTP to this email.</p>
                  </div>
                )}

                {forgotPasswordState.step === 2 && (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-300">Enter OTP</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        maxLength="6"
                        value={forgotPasswordState.otp}
                        onChange={(e) => setForgotPasswordState(prev => ({ ...prev, otp: e.target.value }))}
                        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white text-center text-2xl tracking-[1em] font-bold focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        placeholder="000000"
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-2 text-center">Check your email for the verification code.</p>
                  </div>
                )}

                {forgotPasswordState.step === 3 && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-slate-300">New Password</label>
                      <input
                        type="password"
                        required
                        value={forgotPasswordState.newPassword}
                        onChange={(e) => setForgotPasswordState(prev => ({ ...prev, newPassword: e.target.value }))}
                        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        placeholder="••••••••"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-slate-300">Confirm New Password</label>
                      <input
                        type="password"
                        required
                        value={forgotPasswordState.confirmPassword}
                        onChange={(e) => setForgotPasswordState(prev => ({ ...prev, confirmPassword: e.target.value }))}
                        className="w-full px-4 py-3 bg-slate-900/50 border border-slate-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={forgotPasswordState.isLoading}
                  className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 shadow-lg"
                >
                  {forgotPasswordState.isLoading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Processing...</span>
                    </div>
                  ) : (
                    forgotPasswordState.step === 1 ? 'Send OTP' :
                      forgotPasswordState.step === 2 ? 'Verify OTP' : 'Reset Password'
                  )}
                </button>

                {forgotPasswordState.step > 1 && (
                  <button
                    type="button"
                    onClick={() => setForgotPasswordState(prev => ({ ...prev, step: prev.step - 1, message: "" }))}
                    className="w-full py-2 text-slate-400 hover:text-white text-sm transition-colors"
                  >
                    Go Back
                  </button>
                )}
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SimpleLogin;
