/**
 * Atomic Design System - Atoms
 * 
 * Basic building blocks of the UI system.
 * Atoms are the smallest functional units that cannot be broken down further.
 * They include basic HTML elements like buttons, inputs, labels, and alerts.
 * 
 * Design Principles:
 * - Single responsibility
 * - Highly reusable
 * - Configurable through props
 * - Consistent styling
 * - Accessible by default
 * 
 * @author VMMS Development Team
 * @version 5.0.0
 */

// Core UI Atoms
export { default as Button } from './Button.jsx';
export { default as Input } from './Input.jsx';
export { default as Label } from './Label.jsx';
export { default as Alert } from './Alert.jsx';

// Import for named exports
import Button from './Button.jsx';
import Input from './Input.jsx';
import Label from './Label.jsx';
import Alert from './Alert.jsx';

// Atom configuration and utilities
export const AtomTypes = {
  BUTTON: 'button',
  INPUT: 'input',
  LABEL: 'label',
  ALERT: 'alert',
};

export const AtomSizes = {
  SMALL: 'sm',
  MEDIUM: 'md',
  LARGE: 'lg',
};

export const AtomVariants = {
  PRIMARY: 'primary',
  SECONDARY: 'secondary',
  SUCCESS: 'success',
  WARNING: 'warning',
  ERROR: 'error',
  INFO: 'info',
};

/**
 * Get atom configuration from UI config
 * @param {string} atomType - Type of atom
 * @returns {Object} Atom configuration
 */
export const getAtomConfig = (atomType) => {
  // This would integrate with UIConfig when needed
  return {
    type: atomType,
    configurable: true,
    responsive: true,
    accessible: true,
  };
};

// Export all atoms as a collection
export const Atoms = {
  Button,
  Input,
  Label,
  Alert,
};
