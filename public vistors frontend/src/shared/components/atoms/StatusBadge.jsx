/**
 * StatusBadge - Professional status indicators with configurable styles
 * Atomic Design: Atom Component
 */
import React from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

const StatusBadge = ({
  status = 'default',
  variant = 'filled',
  size = 'md',
  icon = null,
  pulse = false,
  className = '',
  children,
  'data-testid': testId = 'status-badge'
}) => {
  // Configuration
  const theme = ConfigManager.get('theme.current', 'light');
  const animationsEnabled = ConfigManager.get('features.animations', true);

  // Status configurations
  const statusConfig = {
    active: {
      label: 'Active',
      icon: 'check-circle',
      colors: {
        filled: 'bg-green-100 text-green-800 border-green-200',
        outlined: 'bg-transparent text-green-600 border-green-300',
        ghost: 'bg-transparent text-green-600 hover:bg-green-50'
      }
    },
    inactive: {
      label: 'Inactive',
      icon: 'x-circle',
      colors: {
        filled: 'bg-gray-100 text-gray-800 border-gray-200',
        outlined: 'bg-transparent text-gray-600 border-gray-300',
        ghost: 'bg-transparent text-gray-600 hover:bg-gray-50'
      }
    },
    pending: {
      label: 'Pending',
      icon: 'clock',
      colors: {
        filled: 'bg-yellow-100 text-yellow-800 border-yellow-200',
        outlined: 'bg-transparent text-yellow-600 border-yellow-300',
        ghost: 'bg-transparent text-yellow-600 hover:bg-yellow-50'
      }
    },
    approved: {
      label: 'Approved',
      icon: 'check-circle',
      colors: {
        filled: 'bg-green-100 text-green-800 border-green-200',
        outlined: 'bg-transparent text-green-600 border-green-300',
        ghost: 'bg-transparent text-green-600 hover:bg-green-50'
      }
    },
    rejected: {
      label: 'Rejected',
      icon: 'x-circle',
      colors: {
        filled: 'bg-red-100 text-red-800 border-red-200',
        outlined: 'bg-transparent text-red-600 border-red-300',
        ghost: 'bg-transparent text-red-600 hover:bg-red-50'
      }
    },
    warning: {
      label: 'Warning',
      icon: 'exclamation-triangle',
      colors: {
        filled: 'bg-orange-100 text-orange-800 border-orange-200',
        outlined: 'bg-transparent text-orange-600 border-orange-300',
        ghost: 'bg-transparent text-orange-600 hover:bg-orange-50'
      }
    },
    error: {
      label: 'Error',
      icon: 'exclamation-circle',
      colors: {
        filled: 'bg-red-100 text-red-800 border-red-200',
        outlined: 'bg-transparent text-red-600 border-red-300',
        ghost: 'bg-transparent text-red-600 hover:bg-red-50'
      }
    },
    success: {
      label: 'Success',
      icon: 'check',
      colors: {
        filled: 'bg-green-100 text-green-800 border-green-200',
        outlined: 'bg-transparent text-green-600 border-green-300',
        ghost: 'bg-transparent text-green-600 hover:bg-green-50'
      }
    },
    info: {
      label: 'Info',
      icon: 'info-circle',
      colors: {
        filled: 'bg-blue-100 text-blue-800 border-blue-200',
        outlined: 'bg-transparent text-blue-600 border-blue-300',
        ghost: 'bg-transparent text-blue-600 hover:bg-blue-50'
      }
    },
    default: {
      label: 'Default',
      icon: 'circle',
      colors: {
        filled: 'bg-gray-100 text-gray-800 border-gray-200',
        outlined: 'bg-transparent text-gray-600 border-gray-300',
        ghost: 'bg-transparent text-gray-600 hover:bg-gray-50'
      }
    }
  };

  // Size configurations
  const sizeConfig = {
    xs: {
      padding: 'px-2 py-0.5',
      text: 'text-xs',
      icon: 'w-3 h-3'
    },
    sm: {
      padding: 'px-2.5 py-0.5',
      text: 'text-xs',
      icon: 'w-3 h-3'
    },
    md: {
      padding: 'px-3 py-1',
      text: 'text-sm',
      icon: 'w-4 h-4'
    },
    lg: {
      padding: 'px-4 py-1.5',
      text: 'text-sm',
      icon: 'w-4 h-4'
    },
    xl: {
      padding: 'px-5 py-2',
      text: 'text-base',
      icon: 'w-5 h-5'
    }
  };

  const currentStatus = statusConfig[status] || statusConfig.default;
  const currentSize = sizeConfig[size] || sizeConfig.md;
  const currentColors = currentStatus.colors[variant] || currentStatus.colors.filled;

  // Icon mapping for Bootstrap Icons
  const iconMap = {
    'check-circle': 'bi-check-circle-fill',
    'x-circle': 'bi-x-circle-fill',
    'clock': 'bi-clock-fill',
    'check': 'bi-check-lg',
    'exclamation-triangle': 'bi-exclamation-triangle-fill',
    'exclamation-circle': 'bi-exclamation-circle-fill',
    'info-circle': 'bi-info-circle-fill',
    'circle': 'bi-circle-fill'
  };

  const displayIcon = icon || currentStatus.icon;
  const iconClass = iconMap[displayIcon] || iconMap.circle;

  const badgeClasses = [
    'inline-flex items-center font-medium rounded-full border transition-all duration-200',
    currentSize.padding,
    currentSize.text,
    currentColors,
    pulse && animationsEnabled ? 'animate-pulse' : '',
    variant === 'ghost' ? 'border-transparent' : '',
    'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500',
    className
  ].filter(Boolean).join(' ');

  const content = children || currentStatus.label;

  return (
    <span
      className={badgeClasses}
      data-testid={testId}
      role="status"
      aria-label={`Status: ${content}`}
    >
      {/* Icon */}
      {displayIcon && (
        <i 
          className={`${iconClass} ${currentSize.icon} ${content ? 'mr-1.5' : ''}`}
          aria-hidden="true"
        />
      )}
      
      {/* Content */}
      {content && (
        <span className="font-medium">
          {content}
        </span>
      )}
      
      {/* Pulse indicator for active states */}
      {pulse && status === 'active' && (
        <span className="relative ml-1.5">
          <span className="absolute inline-flex h-2 w-2 rounded-full bg-green-400 opacity-75 animate-ping"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
        </span>
      )}
    </span>
  );
};

// Predefined status badge components for common use cases
export const ActiveBadge = (props) => <StatusBadge status="active" {...props} />;
export const InactiveBadge = (props) => <StatusBadge status="inactive" {...props} />;
export const PendingBadge = (props) => <StatusBadge status="pending" pulse {...props} />;
export const ApprovedBadge = (props) => <StatusBadge status="approved" {...props} />;
export const RejectedBadge = (props) => <StatusBadge status="rejected" {...props} />;
export const WarningBadge = (props) => <StatusBadge status="warning" {...props} />;
export const ErrorBadge = (props) => <StatusBadge status="error" {...props} />;
export const SuccessBadge = (props) => <StatusBadge status="success" {...props} />;
export const InfoBadge = (props) => <StatusBadge status="info" {...props} />;

export default StatusBadge;
