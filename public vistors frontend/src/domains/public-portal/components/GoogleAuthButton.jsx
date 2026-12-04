/**
 * Google / Gmail OAuth Button Component
 * Integrates Google Identity Services (ID Token verification) with VMMS Public Portal
 */

import React, { useEffect, useRef, useState } from 'react';
import { publicAuthService } from '../services/publicAuthService';
import { usePublicAuth } from '../context/PublicAuthContext';

export default function GoogleAuthButton({
  mode = 'signin',
  onSuccess,
  onError,
  extraProfile = {}
}) {
  const { loginWithGoogle } = usePublicAuth();
  const btnContainerRef = useRef(null);
  const [clientId, setClientId] = useState(
    () => (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GOOGLE_CLIENT_ID) || ''
  );
  const [gsiReady, setGsiReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [setupInfo, setSetupInfo] = useState('');

  useEffect(() => {
    if (clientId) return;
    let active = true;
    publicAuthService
      .getGoogleConfig()
      .then((res) => {
        if (active && res?.success && res.data?.clientId) {
          setClientId(res.data.clientId);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [clientId]);

  useEffect(() => {
    if (!clientId) return;

    let attempts = 0;
    const initGsi = () => {
      if (window.google?.accounts?.id && btnContainerRef.current) {
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: async (response) => {
              if (!response?.credential) return;
              setBusy(true);
              setSetupInfo('');
              try {
                const res = await loginWithGoogle({
                  credential: response.credential,
                  ...extraProfile
                });
                if (res.success && onSuccess) {
                  onSuccess(res.data);
                }
              } catch (err) {
                const msg = err.response?.data?.message || 'Google Sign-In failed.';
                if (onError) onError(msg);
              } finally {
                setBusy(false);
              }
            }
          });

          btnContainerRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(btnContainerRef.current, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            text: mode === 'signup' ? 'signup_with' : 'continue_with',
            shape: 'rectangular',
            width: Math.min(btnContainerRef.current.offsetWidth || 380, 400)
          });
          setGsiReady(true);
        } catch (err) {
          console.warn('Google Identity Services init failed:', err);
        }
        return true;
      }
      return false;
    };

    if (initGsi()) return;
    const timer = setInterval(() => {
      attempts += 1;
      if (initGsi() || attempts > 20) {
        clearInterval(timer);
      }
    }, 300);

    return () => clearInterval(timer);
  }, [clientId, mode, loginWithGoogle, onSuccess, onError, extraProfile]);

  const handleFallbackClick = () => {
    if (!clientId) {
      setSetupInfo(
        'Google OAuth Client ID is not configured yet in environment settings (VITE_GOOGLE_CLIENT_ID / GOOGLE_CLIENT_ID). You can still sign up immediately using your @gmail.com email address and 6-digit OTP verification below.'
      );
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    }
  };

  return (
    <div className="space-y-2">
      {clientId ? (
        <div className="relative">
          <div
            ref={btnContainerRef}
            className="w-full flex justify-center min-h-[42px]"
          />
          {!gsiReady && (
            <button
              type="button"
              onClick={handleFallbackClick}
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2.5 shadow-xs transition"
            >
              <GoogleLogo />
              <span>
                {busy
                  ? 'Connecting Google Account...'
                  : mode === 'signup'
                  ? 'Sign Up with Google / Gmail'
                  : 'Continue with Google / Gmail'}
              </span>
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={handleFallbackClick}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2.5 shadow-xs transition"
        >
          <GoogleLogo />
          <span>
            {mode === 'signup'
              ? 'Sign Up with Google / Gmail Account'
              : 'Continue with Google / Gmail Account'}
          </span>
        </button>
      )}

      {setupInfo && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 leading-relaxed">
          {setupInfo}
        </div>
      )}
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}
