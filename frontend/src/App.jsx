import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useAuth } from './domains/auth/services/AuthContext';
import { useTheme } from './shared/services/ThemeService';
import { SimpleLoginForm } from './domains/auth';
import { Sidebar, Header, Footer } from './shared/components/organisms';
import AppProviders from './app/providers/AppProviders';
import AppRouter from './app/router/AppRouter';

// Styles
import './styles/components/responsive.css';
import './styles/themes/theme.css';

function App() {
  try {
    return (
      <AppProviders>
        <AppContent />
      </AppProviders>
    );
  } catch (error) {
    console.error('App Error:', error);
    return <div>Error loading application: {error.message}</div>;
  }
}

function AppContent() {
  const { state } = useAuth();
  const { getThemeClasses } = useTheme();

  console.log('🚀 App: Rendering with auth state:', state?.isAuthenticated);
  console.log('🚀 App: User role:', state?.role_id);
  console.log('🚀 App: Full state:', state);

  // Add error boundary
  if (!state) {
    return <div>Loading authentication...</div>;
  }

  return (
    <BrowserRouter>
      {state.isAuthenticated ? (
        <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} transition-colors duration-300`}>
          <Header />
          <Sidebar />
          
          {/* Enhanced Main Content with Professional Responsive Layout */}
          <main className="main-content transition-all duration-300 ease-in-out pt-14 sm:pt-16 lg:pt-20 ml-0 lg:ml-80 min-h-screen">
            <AppRouter />
          </main>

          <Footer />
        </div>
      ) : (
        <SimpleLoginForm />
      )}
    </BrowserRouter>
  );
}

export default App;