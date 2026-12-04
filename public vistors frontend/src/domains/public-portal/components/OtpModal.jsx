/**
 * Secure OTP Verification Modal
 * Inline modal for verifying the 6-digit email verification code on Sign Up
 * Ethiopian IT Park Corporation - VMMS Public Portal
 */

import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, Clock, RefreshCw, AlertCircle, X, CheckCircle2 } from 'lucide-react';
import { publicAuthService } from '../services/publicAuthService';

const OtpModal = ({ isOpen, email, debugOtp, onClose, onSuccess }) => {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [resendCooldown, setResendCooldown] = useState(60);
  const [expiresSeconds, setExpiresSeconds] = useState(600); // 10 minutes
  const [resendLoading, setResendLoading] = useState(false);
  const inputRefs = useRef([]);

  // Auto-focus first input when modal opens
  useEffect(() => {
    if (isOpen) {
      setDigits(['', '', '', '', '', '']);
      setError('');
      setSuccessMsg('');
      setExpiresSeconds(600);
      setResendCooldown(60);
      setTimeout(() => {
        if (inputRefs.current[0]) inputRefs.current[0].focus();
      }, 100);
    }
  }, [isOpen]);

  // Timers
  useEffect(() => {
    if (!isOpen) return;

    const timer = setInterval(() => {
      setExpiresSeconds(prev => (prev > 0 ? prev - 1 : 0));
      setResendCooldown(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDigitChange = (index, value) => {
    // Only accept numeric digit
    const cleaned = value.replace(/\D/g, '');
    if (!cleaned) {
      const newDigits = [...digits];
      newDigits[index] = '';
      setDigits(newDigits);
      return;
    }

    const digit = cleaned.slice(-1);
    const newDigits = [...digits];
    newDigits[index] = digit;
    setDigits(newDigits);
    setError('');

    // Auto-advance
    if (index < 5 && digit) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const newDigits = [...digits];
    for (let i = 0; i < 6; i++) {
      newDigits[i] = pasted[i] || '';
    }
    setDigits(newDigits);
    setError('');

    const nextIndex = Math.min(pasted.length, 5);
    inputRefs.current[nextIndex]?.focus();
  };

  const fullCode = digits.join('');

  const handleVerify = async (e) => {
    e?.preventDefault();
    if (fullCode.length !== 6) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const result = await publicAuthService.verifyOtp(email, fullCode);
      if (result.success) {
        setSuccessMsg('Account verified successfully! Redirecting...');
        setTimeout(() => {
          onSuccess(result.data);
        }, 1200);
      } else {
        setError(result.message || 'Verification failed.');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Verification failed. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || resendLoading) return;
    setResendLoading(true);
    setError('');
    try {
      const result = await publicAuthService.resendOtp(email);
      if (result.success) {
        setResendCooldown(60);
        setExpiresSeconds(600);
        setDigits(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
        setSuccessMsg('A new verification code has been dispatched!');
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend code.');
    } finally {
      setResendLoading(false);
    }
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
        {/* Header Ribbon */}
        <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 px-6 py-5 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-1.5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-md">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">Verify Your Contact Details</h3>
              <p className="text-xs text-blue-100">Step 2 of 2 • EITPC Cryptographic Identity</p>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6">
          <p className="text-sm text-gray-600 mb-1">
            A 6-digit verification code has been dispatched to:
          </p>
          <p className="text-sm font-semibold text-blue-900 bg-blue-50/80 px-3 py-1.5 rounded-lg border border-blue-100 inline-block mb-4">
            {email}
          </p>

          {/* Development helper banner if debugOtp available */}
          {debugOtp && (
            <div className="mb-4 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-center justify-between">
              <span><strong>Testing Code:</strong> {debugOtp}</span>
              <button
                type="button"
                onClick={() => {
                  const arr = debugOtp.split('');
                  setDigits(arr);
                }}
                className="text-amber-900 font-bold underline text-xs"
              >
                Auto-fill
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start space-x-2 text-xs text-red-700 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl flex items-center space-x-2 text-xs text-green-700 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* 6 Digit Inputs */}
          <div className="flex justify-center items-center gap-2 sm:gap-3 my-5" onPaste={handlePaste}>
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => (inputRefs.current[idx] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className={`w-11 h-13 sm:w-12 sm:h-14 text-center text-xl sm:text-2xl font-bold rounded-xl border-2 transition-all outline-none ${
                  digit 
                    ? 'border-blue-600 bg-blue-50/40 text-blue-900 shadow-sm' 
                    : 'border-gray-200 bg-gray-50 text-gray-800 hover:border-gray-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100'
                }`}
              />
            ))}
          </div>

          {/* Expiration Timer */}
          <div className="flex items-center justify-between text-xs text-gray-500 mb-6 px-1">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-gray-400" />
              Code expires in: <strong className={expiresSeconds < 60 ? 'text-red-600' : 'text-gray-700'}>{formatTime(expiresSeconds)}</strong>
            </span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0 || resendLoading}
              className={`flex items-center gap-1 font-semibold transition-colors ${
                resendCooldown > 0 
                  ? 'text-gray-400 cursor-not-allowed' 
                  : 'text-blue-600 hover:text-blue-800 underline'
              }`}
            >
              <RefreshCw className={`w-3 h-3 ${resendLoading ? 'animate-spin' : ''}`} />
              {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : 'Resend Code'}
            </button>
          </div>

          {/* Submit Button */}
          <button
            type="button"
            onClick={handleVerify}
            disabled={loading || fullCode.length !== 6 || expiresSeconds === 0}
            className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center space-x-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Verifying Credentials...</span>
              </>
            ) : (
              <span>Verify & Activate Account →</span>
            )}
          </button>
        </div>

        {/* Footer info */}
        <div className="bg-gray-50 px-6 py-3 border-t border-gray-100 text-[11px] text-gray-500 text-center">
          🔒 Certified by INSA Security Gateway • Ethiopian IT Park Corporation
        </div>
      </div>
    </div>
  );
};

export default OtpModal;
