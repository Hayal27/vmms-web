import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../services/AuthContext";
import { ConfigManager } from "../../../core/config/SystemConfig";
import { FormUtils } from "../../../shared/utils/FormUtils.js";
import { PerformanceUtils } from "../../../shared/utils/PerformanceUtils.js";
import { HttpClient } from "../../../infrastructure/api/HttpClient.js";
import jwt_decode from 'jwt-decode';
import '../../../assets/css/Dashboard.css';

const Login = () => {
  // Configuration from centralized SystemConfig
  const authConfig = useMemo(() => ConfigManager.get('ui.pages.login', {
    title: 'VMMS - Ethiopian IT Park',
    subtitle: 'Visitor & Material Management System',
    showRememberMe: true,
    showForgotPassword: true,
    enableSocialLogin: false,
    maxLoginAttempts: 5,
    lockoutDuration: 15
  }), []);

  // Form state with configuration-driven defaults
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    rememberMe: false
  });

  // UI state
  const [uiState, setUiState] = useState({
    isLoading: false,
    showPassword: false,
    message: "",
    messageType: "info", // success, error, warning, info
    loginAttempts: 0,
    isLocked: false,
    lockoutEndTime: null,
    currentTime: new Date(),
    isFormFocused: false
  });

  // Performance optimized hooks
  const { dispatch } = useAuth();
  const navigate = useNavigate();

  // Create form validator with configuration
  const validator = useMemo(() => {
    const formValidator = FormUtils.createValidator('auth', 'login');

    // Add validation rules based on configuration
    formValidator
      .addRule('username', 'required', true, 'Username is required')
      .addRule('username', 'minLength', authConfig.validation.usernameMinLength,
        `Username must be at least ${authConfig.validation.usernameMinLength} characters`)
      .addRule('username', 'maxLength', authConfig.validation.usernameMaxLength,
        `Username must not exceed ${authConfig.validation.usernameMaxLength} characters`)
      .addRule('password', 'required', true, 'Password is required')
      .addRule('password', 'minLength', authConfig.validation.passwordMinLength,
        `Password must be at least ${authConfig.validation.passwordMinLength} characters`);

    // Add conditional validation rules
    if (authConfig.validation.requireSpecialChars) {
      formValidator.addRule('password', 'strongPassword', true,
        'Password must contain uppercase, lowercase, number and special character');
    }

    return formValidator;
  }, [authConfig.validation]);

  // Debounced validation for real-time feedback
  const debouncedValidation = useMemo(() =>
    PerformanceUtils.debounce((field, value) => {
      if (authConfig.form.enableRealTimeValidation) {
        validator.validateField(field, value);
        // Force re-render to show validation errors
        setUiState(prev => ({ ...prev, validationTrigger: Date.now() }));
      }
    }, 300), [validator, authConfig.form.enableRealTimeValidation]);

  // Auto-save functionality (if enabled)
  const autoSave = useMemo(() => {
    if (authConfig.performance.cacheCredentials) {
      return FormUtils.createAutoSave('login-form',
        (data) => {
          // Only save non-sensitive data
          const { password, ...safeData } = data;
          localStorage.setItem('login-form-cache', JSON.stringify(safeData));
        },
        { interval: 10000 } // 10 seconds
      );
    }
    return null;
  }, [authConfig.performance.cacheCredentials]);

  // Performance optimized time update
  useEffect(() => {
    const timer = setInterval(() => {
      setUiState(prev => ({ ...prev, currentTime: new Date() }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Check for existing authentication and cached data
  useEffect(() => {
    const initializeAuth = async () => {
      // Check for existing token
      const token = localStorage.getItem("token");
      if (token) {
        try {
          const decoded = jwt_decode.default(token);
          dispatch({ type: 'LOGIN', payload: decoded });
          navigate("/");
          return;
        } catch (error) {
          console.error("Invalid token:", error);
          dispatch({ type: 'LOGOUT' });
        }
      }

      // Load cached form data if enabled
      if (authConfig.performance.cacheCredentials) {
        try {
          const cached = localStorage.getItem('login-form-cache');
          if (cached) {
            const cachedData = JSON.parse(cached);
            setFormData(prev => ({ ...prev, ...cachedData }));
          }
        } catch (error) {
          console.error("Failed to load cached data:", error);
        }
      }

      // Check for lockout status
      const lockoutData = localStorage.getItem('login-lockout');
      if (lockoutData) {
        try {
          const { endTime, attempts } = JSON.parse(lockoutData);
          if (Date.now() < endTime) {
            setUiState(prev => ({
              ...prev,
              isLocked: true,
              lockoutEndTime: endTime,
              loginAttempts: attempts
            }));
          } else {
            localStorage.removeItem('login-lockout');
          }
        } catch (error) {
          localStorage.removeItem('login-lockout');
        }
      }
    };

    initializeAuth();
  }, [dispatch, navigate, authConfig.performance.cacheCredentials]);

  // Auto-save form data when it changes
  useEffect(() => {
    if (autoSave) {
      autoSave.updateData(formData);
    }
  }, [formData, autoSave]);

  // Handle form field changes with validation
  const handleFieldChange = useCallback((field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // Mark field as touched
    validator.touchField(field);

    // Trigger real-time validation if enabled
    if (authConfig.form.enableRealTimeValidation) {
      debouncedValidation(field, value);
    }

    // Clear any existing messages
    if (uiState.message) {
      setUiState(prev => ({ ...prev, message: "", messageType: "info" }));
    }
  }, [validator, authConfig.form.enableRealTimeValidation, debouncedValidation, uiState.message]);

  // Handle lockout management
  const handleFailedLogin = useCallback(() => {
    const newAttempts = uiState.loginAttempts + 1;

    if (newAttempts >= authConfig.security.maxLoginAttempts) {
      const lockoutEndTime = Date.now() + authConfig.security.lockoutDuration;

      localStorage.setItem('login-lockout', JSON.stringify({
        endTime: lockoutEndTime,
        attempts: newAttempts
      }));

      setUiState(prev => ({
        ...prev,
        isLocked: true,
        lockoutEndTime,
        loginAttempts: newAttempts,
        message: `Account locked due to too many failed attempts. Try again in ${Math.ceil(authConfig.security.lockoutDuration / 60000)} minutes.`,
        messageType: "error"
      }));
    } else {
      setUiState(prev => ({
        ...prev,
        loginAttempts: newAttempts,
        message: `Invalid credentials. ${authConfig.security.maxLoginAttempts - newAttempts} attempts remaining.`,
        messageType: "warning"
      }));
    }
  }, [uiState.loginAttempts, authConfig.security]);

  // Main login handler with comprehensive error handling
  const handleLogin = useCallback(async (e) => {
    e.preventDefault();

    // Check if account is locked
    if (uiState.isLocked && Date.now() < uiState.lockoutEndTime) {
      const remainingTime = Math.ceil((uiState.lockoutEndTime - Date.now()) / 60000);
      setUiState(prev => ({
        ...prev,
        message: `Account is locked. Try again in ${remainingTime} minutes.`,
        messageType: "error"
      }));
      return;
    }

    // Validate form
    const isValid = validator.validateForm(formData);
    if (!isValid) {
      setUiState(prev => ({
        ...prev,
        message: "Please correct the errors below.",
        messageType: "error"
      }));
      return;
    }

    setUiState(prev => ({ ...prev, isLoading: true, message: "" }));

    try {
      // Use HttpClient for login
      const httpClient = new HttpClient();
      const response = await httpClient.post('/auth/login', {
        user_name: formData.username,
        pass: formData.password,
        rememberMe: formData.rememberMe
      });

      if (response.data.success && response.data.token) {
        // Clear lockout data on successful login
        localStorage.removeItem('login-lockout');

        // Handle remember me functionality
        if (formData.rememberMe) {
          localStorage.setItem("token", response.data.token);
        } else {
          sessionStorage.setItem("token", response.data.token);
        }

        // Decode and store user data
        const decoded = jwt_decode.default(response.data.token);
        dispatch({ type: 'LOGIN', payload: decoded });

        // Clear cached form data
        if (autoSave) {
          autoSave.clearSavedData();
        }

        // Success message and redirect
        setUiState(prev => ({
          ...prev,
          message: "Login successful! Redirecting...",
          messageType: "success",
          loginAttempts: 0
        }));

        // Delayed redirect for better UX
        setTimeout(() => {
          navigate("/");
        }, 1000);

      } else {
        handleFailedLogin();
      }
    } catch (error) {
      console.error("Login error:", error);

      if (error.response?.status === 401) {
        handleFailedLogin();
      } else if (error.response?.status === 429) {
        setUiState(prev => ({
          ...prev,
          message: "Too many requests. Please try again later.",
          messageType: "error"
        }));
      } else {
        setUiState(prev => ({
          ...prev,
          message: error.response?.data?.message || "Login failed. Please try again.",
          messageType: "error"
        }));
      }
    } finally {
      setUiState(prev => ({ ...prev, isLoading: false }));
    }
  }, [formData, validator, uiState.isLocked, uiState.lockoutEndTime, handleFailedLogin, dispatch, navigate, autoSave]);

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

  // Handle forgot password flow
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
          setUiState(prev => ({
            ...prev,
            message: "Password reset successfully. Please login.",
            messageType: "success"
          }));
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
        {/* Floating geometric shapes */}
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

        {/* Right Side - Login Form */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
          <div className="w-full max-w-md">

            {/* Logo and Title */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-700 rounded-2xl mb-4 shadow-xl">
                <img src={logo} alt="Logo" className="w-10 h-10 rounded-lg" />
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
              <p className="text-slate-300">Sign in to your VMMS account</p>
            </div>

            {/* Login Form */}
            <form onSubmit={handleLogin} className={`${authConfig.layout.formClass} space-y-6`}
              onKeyDown={handleKeyDown}>

              {/* Status Messages */}
              {uiState.message && (
                <div className={`p-4 rounded-lg flex items-center space-x-2 ${uiState.messageType === 'success' ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                  uiState.messageType === 'error' ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                    uiState.messageType === 'warning' ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                      'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  }`}>
                  <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    {uiState.messageType === 'success' && (
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    )}
                    {uiState.messageType === 'error' && (
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    )}
                    {uiState.messageType === 'warning' && (
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    )}
                  </svg>
                  <span>{uiState.message}</span>
                </div>
              )}

              {/* Username Field */}
              <div className="space-y-2">
                <label htmlFor="username" className="block text-sm font-medium text-slate-200">
                  Username
                </label>
                <div className="relative">
                  <input
                    id="username"
                    type="text"
                    value={formData.username}
                    onChange={(e) => handleFieldChange('username', e.target.value)}
                    onBlur={() => validator.touchField('username')}
                    className={`w-full px-4 py-3 bg-white/10 border rounded-lg text-white placeholder-slate-400 
                               focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                               transition-all duration-200 ${getFieldError('username') ? 'border-red-500' : 'border-white/20'
                      }`}
                    placeholder="Enter your username"
                    autoComplete="username"
                    disabled={uiState.isLoading || uiState.isLocked}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                    <i className="bi bi-person text-slate-400"></i>
                  </div>
                </div>
                {renderFieldError('username')}
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <label htmlFor="password" className="block text-sm font-medium text-slate-200">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={uiState.showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => handleFieldChange('password', e.target.value)}
                    onBlur={() => validator.touchField('password')}
                    className={`w-full px-4 py-3 bg-white/10 border rounded-lg text-white placeholder-slate-400 
                               focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                               transition-all duration-200 ${getFieldError('password') ? 'border-red-500' : 'border-white/20'
                      }`}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={uiState.isLoading || uiState.isLocked}
                  />
                  <button
                    type="button"
                    onClick={togglePasswordVisibility}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white transition-colors"
                    disabled={uiState.isLoading}
                  >
                    <i className={`bi ${uiState.showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                  </button>
                </div>
                {renderFieldError('password')}
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <input
                    id="rememberMe"
                    type="checkbox"
                    checked={formData.rememberMe}
                    onChange={(e) => handleFieldChange('rememberMe', e.target.checked)}
                    className="w-4 h-4 text-blue-600 bg-white/10 border-white/20 rounded focus:ring-blue-500 focus:ring-2"
                    disabled={uiState.isLoading}
                  />
                  <label htmlFor="rememberMe" className="ml-2 text-sm text-slate-300">
                    Remember me
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => setForgotPasswordState(prev => ({ ...prev, isOpen: true, step: 1, message: "" }))}
                  className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
                  disabled={uiState.isLoading}
                >
                  Forgot password?
                </button>
              </div>

              {/* Login Button */}
              <button
                type="submit"
                disabled={uiState.isLoading || uiState.isLocked}
                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-purple-700 text-white font-semibold rounded-lg
                         hover:from-blue-700 hover:to-purple-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-900
                         disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg"
              >
                {uiState.isLoading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Signing in...</span>
                  </div>
                ) : uiState.isLocked ? (
                  `Account Locked`
                ) : (
                  'Sign In'
                )}
              </button>

            </form>
          </div>
        </div>

        {/* Left Side - Visual Content (Hidden on mobile) */}
        <div className="hidden lg:flex lg:w-1/2 items-center justify-center p-12 bg-white/5 backdrop-blur-sm border-l border-white/10">
          <div className="max-w-lg text-center">
            <div className="mb-8 relative">
              <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full"></div>
              <img src={logo} alt="VMMS" className="relative w-48 h-48 mx-auto rounded-3xl shadow-2xl transform hover:rotate-3 transition-transform duration-500" />
            </div>
            <h2 className="text-4xl font-bold text-white mb-6">Secure Access to IT Park</h2>
            <p className="text-xl text-slate-300 leading-relaxed">
              Managing visitors and materials with state-of-the-art security and efficiency.
            </p>
            <div className="mt-12 grid grid-cols-3 gap-6">
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                <i className="bi bi-shield-check text-blue-400 text-2xl mb-2 block"></i>
                <span className="text-sm text-slate-300">Secure</span>
              </div>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                <i className="bi bi-lightning-charge text-purple-400 text-2xl mb-2 block"></i>
                <span className="text-sm text-slate-300">Fast</span>
              </div>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                <i className="bi bi-graph-up-arrow text-cyan-400 text-2xl mb-2 block"></i>
                <span className="text-sm text-slate-300">Efficient</span>
              </div>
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
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>

              {forgotPasswordState.message && (
                <div className={`p-4 rounded-xl mb-6 text-sm flex items-center space-x-2 ${forgotPasswordState.messageType === 'success' ? 'bg-green-500/20 text-green-300 border border-green-500/30' : 'bg-red-500/20 text-red-300 border border-red-500/30'
                  }`}>
                  <i className={`bi ${forgotPasswordState.messageType === 'success' ? 'bi-check-circle' : 'bi-exclamation-circle'}`}></i>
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
                      <i className="bi bi-envelope absolute right-4 top-3.5 text-slate-500"></i>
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

export default Login;
