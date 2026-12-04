import React from 'react';
import { AuthProvider } from '../../domains/auth/services/AuthContext';
import { ThemeProvider } from '../../shared/services/ThemeService';

const AppProviders = ({ children }) => {
  return (
    <AuthProvider>
      <ThemeProvider>
        {children}
      </ThemeProvider>
    </AuthProvider>
  );
};

export default AppProviders;
