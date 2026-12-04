/**
 * Atomic Design System - Organisms
 * 
 * Complex UI components composed of groups of molecules and atoms.
 * Organisms are relatively complex components that form distinct sections
 * of an interface, providing specific functionality and user interactions.
 * 
 * Design Principles:
 * - Composed of molecules and atoms
 * - Complex functionality
 * - Context-specific behavior
 * - Highly configurable
 * - Responsive and accessible
 * - Business logic integration
 * 
 * @author VMMS Development Team
 * @version 5.0.0
 */

// Core UI Organisms
export { default as Header } from './Header.jsx';
export { default as Footer } from './Footer.jsx';
export { default as Sidebar } from './Sidebar.jsx';

// Import for named exports
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import Sidebar from './Sidebar.jsx';

// Organism configuration and utilities
export const OrganismTypes = {
  HEADER: 'header',
  FOOTER: 'footer',
  SIDEBAR: 'sidebar',
  NAVIGATION: 'navigation',
  CONTENT: 'content',
};

export const OrganismLayouts = {
  FIXED: 'fixed',
  STICKY: 'sticky',
  STATIC: 'static',
  FLOATING: 'floating',
};

/**
 * Get organism configuration from UI config
 * @param {string} organismType - Type of organism
 * @returns {Object} Organism configuration
 */
export const getOrganismConfig = (organismType) => {
  return {
    type: organismType,
    composedOf: ['molecules', 'atoms'],
    configurable: true,
    interactive: true,
    responsive: true,
    contextAware: true,
  };
};

// Export all organisms as a collection
export const Organisms = {
  Header,
  Footer,
  Sidebar,
};
