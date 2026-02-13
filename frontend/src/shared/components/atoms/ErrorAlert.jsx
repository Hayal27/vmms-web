/**
 * ErrorAlert Atom Component
 * Reusable error display following Atomic Design
 */

import React from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

const ErrorAlert = ({ 
  error, 
  title = 'Error', 
  onDismiss = null,
  type = 'error',
  className = '',
  showIcon = true 
}) => {
  const config = ConfigManager.get('ui.components.errorAlert', {
    types: {
      error: {
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        textColor: 'text-red-800',
        titleColor: 'text-red-800',
        icon: '⚠️'
      },
      warning: {
        bgColor: 'bg-yellow-50',
        borderColor: 'border-yellow-200',
        textColor: 'text-yellow-800',
        titleColor: 'text-yellow-800',
        icon: '⚠️'
      },
      info: {
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
        textColor: 'text-blue-800',
        titleColor: 'text-blue-800',
        icon: 'ℹ️'
      }
    }
  });

  if (!error) return null;

  const typeConfig = config.types[type] || config.types.error;
  const errorMessage = typeof error === 'string' ? error : error.message || 'An unexpected error occurred';

  return (
    <div className={`${typeConfig.bgColor} border ${typeConfig.borderColor} rounded-lg p-4 ${className}`}>
      <div className="flex items-start">
        <div className="flex-1">
          <div className="flex">
            {showIcon && (
              <div className="flex-shrink-0">
                <span className="text-xl">{typeConfig.icon}</span>
              </div>
            )}
            <div className={showIcon ? 'ml-3' : ''}>
              <h3 className={`text-sm font-medium ${typeConfig.titleColor}`}>
                {title}
              </h3>
              <p className={`mt-1 text-sm ${typeConfig.textColor}`}>
                {errorMessage}
              </p>
            </div>
          </div>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className={`ml-4 ${typeConfig.textColor} hover:opacity-75 transition-opacity`}
          >
            <span className="text-xl">×</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorAlert;
