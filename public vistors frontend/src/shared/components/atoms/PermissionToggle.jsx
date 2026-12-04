/**
 * PermissionToggle - Smart permission toggle with loading states and animations
 * Atomic Design: Atom Component
 */
import React, { useState, useEffect } from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

const PermissionToggle = ({
  isEnabled = false,
  isLoading = false,
  isDisabled = false,
  size = 'md',
  variant = 'default',
  showLabel = false,
  label = '',
  onChange = () => {},
  className = '',
  'data-testid': testId = 'permission-toggle',
  ariaLabel = 'Toggle permission'
}) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [localEnabled, setLocalEnabled] = useState(isEnabled);

  // Configuration
  const animationsEnabled = ConfigManager.get('features.animations', true);
  const theme = ConfigManager.get('theme.current', 'light');

  useEffect(() => {
    setLocalEnabled(isEnabled);
  }, [isEnabled]);

  const handleToggle = async () => {
    if (isDisabled || isLoading) return;

    setIsAnimating(true);
    const newValue = !localEnabled;
    setLocalEnabled(newValue);

    try {
      await onChange(newValue);
    } catch (error) {
      // Revert on error
      setLocalEnabled(!newValue);
      console.error('Permission toggle error:', error);
    } finally {
      setTimeout(() => setIsAnimating(false), 200);
    }
  };

  // Size configurations
  const sizeClasses = {
    sm: {
      toggle: 'w-8 h-4',
      thumb: 'w-3 h-3',
      translate: 'translate-x-4'
    },
    md: {
      toggle: 'w-11 h-6',
      thumb: 'w-5 h-5',
      translate: 'translate-x-5'
    },
    lg: {
      toggle: 'w-14 h-7',
      thumb: 'w-6 h-6',
      translate: 'translate-x-7'
    }
  };

  // Variant configurations
  const variantClasses = {
    default: {
      enabled: 'bg-blue-600 border-blue-600',
      disabled: 'bg-gray-200 border-gray-200',
      thumb: 'bg-white'
    },
    success: {
      enabled: 'bg-green-600 border-green-600',
      disabled: 'bg-gray-200 border-gray-200',
      thumb: 'bg-white'
    },
    warning: {
      enabled: 'bg-yellow-500 border-yellow-500',
      disabled: 'bg-gray-200 border-gray-200',
      thumb: 'bg-white'
    },
    danger: {
      enabled: 'bg-red-600 border-red-600',
      disabled: 'bg-gray-200 border-gray-200',
      thumb: 'bg-white'
    }
  };

  const currentSize = sizeClasses[size] || sizeClasses.md;
  const currentVariant = variantClasses[variant] || variantClasses.default;

  const toggleClasses = [
    'relative inline-flex items-center border-2 rounded-full cursor-pointer transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500',
    currentSize.toggle,
    localEnabled ? currentVariant.enabled : currentVariant.disabled,
    isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
    isAnimating && animationsEnabled ? 'scale-105' : '',
    className
  ].filter(Boolean).join(' ');

  const thumbClasses = [
    'absolute top-0.5 left-0.5 rounded-full transition-transform duration-200 ease-in-out shadow-sm',
    currentSize.thumb,
    currentVariant.thumb,
    localEnabled ? currentSize.translate : 'translate-x-0',
    isLoading ? 'animate-pulse' : ''
  ].filter(Boolean).join(' ');

  return (
    <div className="flex items-center space-x-2">
      <button
        type="button"
        role="switch"
        aria-checked={localEnabled}
        aria-label={ariaLabel}
        data-testid={testId}
        className={toggleClasses}
        onClick={handleToggle}
        disabled={isDisabled || isLoading}
      >
        {/* Loading spinner overlay */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
        
        {/* Toggle thumb */}
        <span className={thumbClasses}>
          {/* Success checkmark */}
          {localEnabled && !isLoading && (
            <svg
              className="w-full h-full p-0.5 text-green-600"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          )}
          
          {/* Disabled X mark */}
          {!localEnabled && !isLoading && (
            <svg
              className="w-full h-full p-0.5 text-gray-400"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          )}
        </span>
      </button>

      {/* Label */}
      {showLabel && label && (
        <span className={`text-sm font-medium ${localEnabled ? 'text-gray-900' : 'text-gray-500'}`}>
          {label}
        </span>
      )}

      {/* Status indicator */}
      {isLoading && (
        <span className="text-xs text-gray-500 animate-pulse">
          Updating...
        </span>
      )}
    </div>
  );
};

export default PermissionToggle;
