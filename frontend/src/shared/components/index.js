/**
 * Enterprise-Grade Atomic Design System
 * 
 * Centralized export for the complete UI component system.
 * Provides access to all levels of the atomic design hierarchy
 * with comprehensive configuration and utility functions.
 * 
 * Architecture:
 * - Atoms: Basic building blocks (Button, Input, Label, Alert)
 * - Molecules: Simple combinations (Card, Select)
 * - Organisms: Complex components (Header, Footer, Sidebar)
 * - Templates: Page layouts (MainLayout)
 * 
 * Features:
 * - Fully configurable components
 * - Responsive design patterns
 * - Accessibility compliance
 * - Theme integration
 * - Performance optimized
 * 
 * @author VMMS Development Team
 * @version 5.0.0
 */

// Atomic Design System Exports
export * from './atoms';
export * from './molecules';
export * from './organisms';
export * from './templates';

// Import collections for convenience
import { Atoms } from './atoms';
import { Molecules } from './molecules';
import { Organisms } from './organisms';
import { Templates } from './templates';

// Design System Configuration
export const DesignSystemConfig = {
  version: '5.0.0',
  theme: 'enterprise',
  principles: [
    'Consistency',
    'Accessibility',
    'Performance',
    'Maintainability',
    'Scalability'
  ],
  hierarchy: {
    atoms: 'Basic building blocks',
    molecules: 'Simple combinations',
    organisms: 'Complex components',
    templates: 'Page layouts'
  }
};

// Component Collections
export const ComponentLibrary = {
  Atoms,
  Molecules,
  Organisms,
  Templates,
};

// Design System Utilities
export const DesignSystemUtils = {
  /**
   * Get component by type and name
   * @param {string} type - Component type (atoms, molecules, organisms, templates)
   * @param {string} name - Component name
   * @returns {React.Component} Component
   */
  getComponent: (type, name) => {
    const collections = {
      atoms: Atoms,
      molecules: Molecules,
      organisms: Organisms,
      templates: Templates,
    };
    
    return collections[type]?.[name] || null;
  },

  /**
   * Get all components of a specific type
   * @param {string} type - Component type
   * @returns {Object} Component collection
   */
  getComponentsByType: (type) => {
    const collections = {
      atoms: Atoms,
      molecules: Molecules,
      organisms: Organisms,
      templates: Templates,
    };
    
    return collections[type] || {};
  },

  /**
   * Validate component hierarchy
   * @param {string} type - Component type
   * @returns {boolean} Valid hierarchy
   */
  validateHierarchy: (type) => {
    const validTypes = ['atoms', 'molecules', 'organisms', 'templates'];
    return validTypes.includes(type);
  },

  /**
   * Get design system metrics
   * @returns {Object} Metrics
   */
  getMetrics: () => {
    return {
      totalComponents: Object.keys(Atoms).length + 
                      Object.keys(Molecules).length + 
                      Object.keys(Organisms).length + 
                      Object.keys(Templates).length,
      atomsCount: Object.keys(Atoms).length,
      moleculesCount: Object.keys(Molecules).length,
      organismsCount: Object.keys(Organisms).length,
      templatesCount: Object.keys(Templates).length,
    };
  },
};

// Export design system as default
export default {
  ...ComponentLibrary,
  config: DesignSystemConfig,
  utils: DesignSystemUtils,
};
