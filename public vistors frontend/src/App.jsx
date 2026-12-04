/**
 * Independent Public Visitors Portal Application Entry Point
 * Ethiopian IT Park Corporation (EITPC)
 */

import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import PublicPortalRoutes from './domains/public-portal/PublicPortalRouter';

// Styles
import './styles/components/responsive.css';
import './styles/themes/theme.css';

function App() {
  return (
    <BrowserRouter>
      <PublicPortalRoutes />
    </BrowserRouter>
  );
}

export default App;
