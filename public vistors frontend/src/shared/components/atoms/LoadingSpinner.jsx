/**
 * LoadingSpinner Atom Component
 * Reusable loading indicator following Atomic Design
 */

import React from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

const LoadingSpinner = ({ 
  size = 'medium', 
  color = 'primary', 
  text = null,
  className = '',
  fullScreen = false 
}) => {
  const config = ConfigManager.get('ui.components.loadingSpinner', {
    sizes: {
      small: 'h-4 w-4',
      medium: 'h-8 w-8',
      large: 'h-12 w-12',
      xlarge: 'h-16 w-16'
    },
    colors: {
      primary: 'border-blue-600',
      secondary: 'border-gray-600',
      success: 'border-green-600',
      warning: 'border-yellow-600',
      danger: 'border-red-600'
    }
  });

  const sizeClass = config.sizes[size] || config.sizes.medium;
  const colorClass = config.colors[color] || config.colors.primary;

  const spinnerElement = (
    <div className={`flex items-center justify-center ${className}`}>
      <div className={`animate-spin rounded-full border-4 border-t-transparent ${sizeClass} ${colorClass}`}></div>
      {text && (
        <span className="ml-3 text-gray-600 font-medium">{text}</span>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white bg-opacity-75 flex items-center justify-center z-50">
        {spinnerElement}
      </div>
    );
  }

  return spinnerElement;
};

export default LoadingSpinner;
