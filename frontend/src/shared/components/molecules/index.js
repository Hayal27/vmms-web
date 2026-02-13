/**
 * Atomic Design System - Molecules
 * 
 * Simple combinations of atoms that form functional UI components.
 * Molecules are groups of atoms bonded together to create more complex,
 * reusable components with specific functionality.
 * 
 * Design Principles:
 * - Composed of multiple atoms
 * - Single functional purpose
 * - Reusable across contexts
 * - Configurable behavior
 * - Consistent interaction patterns
 * 
 * @author VMMS Development Team
 * @version 5.0.0
 */

// Core UI Molecules
export { default as Card } from './Card.jsx';
export { default as Select } from './Select.jsx';

// Import for named exports
import Card from './Card.jsx';
import Select from './Select.jsx';

// Molecule configuration and utilities
export const MoleculeTypes = {
  CARD: 'card',
  SELECT: 'select',
};

export const MoleculeVariants = {
  DEFAULT: 'default',
  OUTLINED: 'outlined',
  FILLED: 'filled',
  ELEVATED: 'elevated',
};

/**
 * Get molecule configuration from UI config
 * @param {string} moleculeType - Type of molecule
 * @returns {Object} Molecule configuration
 */
export const getMoleculeConfig = (moleculeType) => {
  return {
    type: moleculeType,
    composedOf: 'atoms',
    configurable: true,
    interactive: true,
    responsive: true,
  };
};

// Export all molecules as a collection
export const Molecules = {
  Card,
  Select,
};
