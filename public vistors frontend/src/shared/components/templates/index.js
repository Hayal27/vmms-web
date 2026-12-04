/**
 * Atomic Design System - Templates
 * 
 * Page-level layouts that provide the structure and framework for pages.
 * Templates combine organisms, molecules, and atoms to create complete
 * page layouts that define the overall structure and content placement.
 * 
 * Design Principles:
 * - Complete page structures
 * - Composed of all atomic elements
 * - Layout and positioning focus
 * - Responsive design patterns
 * - Consistent page architecture
 * - Flexible content areas
 * 
 * @author VMMS Development Team
 * @version 5.0.0
 */

// Core UI Templates
export { default as MainLayout } from './MainLayout.jsx';

// Import for named exports
import MainLayout from './MainLayout.jsx';

// Template configuration and utilities
export const TemplateTypes = {
  MAIN: 'main',
  AUTH: 'auth',
  ERROR: 'error',
  DASHBOARD: 'dashboard',
  FORM: 'form',
};

export const TemplateLayouts = {
  SIDEBAR: 'sidebar',
  FULL_WIDTH: 'full-width',
  CENTERED: 'centered',
  SPLIT: 'split',
};

/**
 * Get template configuration from UI config
 * @param {string} templateType - Type of template
 * @returns {Object} Template configuration
 */
export const getTemplateConfig = (templateType) => {
  return {
    type: templateType,
    composedOf: ['organisms', 'molecules', 'atoms'],
    configurable: true,
    responsive: true,
    layoutFocused: true,
    pageLevel: true,
  };
};

// Export all templates as a collection
export const Templates = {
  MainLayout,
};
