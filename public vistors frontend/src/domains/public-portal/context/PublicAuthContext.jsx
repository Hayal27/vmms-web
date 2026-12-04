/**
 * Public Portal Authentication Context
 * Manages client-side authentication state strictly for external visitors
 * Ethiopian IT Park Corporation - VMMS Public Portal
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { publicAuthService } from '../services/publicAuthService';

const PublicAuthContext = createContext(null);

export const PublicAuthProvider = ({ children }) => {
  const [publicUser, setPublicUser] = useState(() => publicAuthService.getCurrentUser());
  const [token, setToken] = useState(() => publicAuthService.getToken());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      publicAuthService.getProfile()
        .then((res) => {
          if (res.success && res.data) {
            setPublicUser(res.data);
            localStorage.setItem('public_user_data', JSON.stringify(res.data));
          }
        })
        .catch(() => {
          logout();
        });
    }
  }, [token]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await publicAuthService.login(email, password);
      if (res.success && res.data) {
        setToken(res.data.token);
        setPublicUser(res.data.user);
      }
      return res;
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async (googlePayload) => {
    setLoading(true);
    try {
      const res = await publicAuthService.googleAuth(googlePayload);
      if (res.success && res.data) {
        setToken(res.data.token);
        setPublicUser(res.data.user);
      }
      return res;
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (email, otp) => {
    setLoading(true);
    try {
      const res = await publicAuthService.verifyOtp(email, otp);
      if (res.success && res.data) {
        setToken(res.data.token);
        setPublicUser(res.data.user);
      }
      return res;
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (profileData) => {
    const res = await publicAuthService.updateProfile(profileData);
    if (res.success && res.data) {
      setPublicUser(res.data);
    }
    return res;
  };

  const logout = () => {
    publicAuthService.logout();
    setToken(null);
    setPublicUser(null);
  };

  return (
    <PublicAuthContext.Provider
      value={{
        publicUser,
        token,
        isAuthenticated: !!token,
        loading,
        login,
        loginWithGoogle,
        verifyOtp,
        updateProfile,
        logout
      }}
    >
      {children}
    </PublicAuthContext.Provider>
  );
};

export const usePublicAuth = () => {
  const context = useContext(PublicAuthContext);
  if (!context) {
    throw new Error('usePublicAuth must be used within a PublicAuthProvider');
  }
  return context;
};
