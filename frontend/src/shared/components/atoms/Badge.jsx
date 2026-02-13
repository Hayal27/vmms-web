import React from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

/**
 * Enterprise Badge Component - Atomic Design System
 * Displays status, count, or category information
 */
const Badge = ({
  children,
  variant = 'primary',
  size = 'medium',
  shape = 'rounded',
  pulse = false,
  dot = false,
  className = '',
  onClick,
  ...props
}) => {
  const baseClasses = 'inline-flex items-center justify-center font-medium transition-all duration-200';
  
  const variants = {
    primary: 'bg-blue-100 text-blue-800 border-blue-200',
    secondary: 'bg-gray-100 text-gray-800 border-gray-200',
    success: 'bg-green-100 text-green-800 border-green-200',
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    error: 'bg-red-100 text-red-800 border-red-200',
    info: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    dark: 'bg-gray-800 text-white border-gray-700',
    light: 'bg-white text-gray-800 border-gray-200'
  };

  const sizes = {
    small: dot ? 'w-2 h-2' : 'px-2 py-0.5 text-xs',
    medium: dot ? 'w-2.5 h-2.5' : 'px-2.5 py-1 text-sm',
    large: dot ? 'w-3 h-3' : 'px-3 py-1.5 text-base'
  };

  const shapes = {
    rounded: 'rounded-md',
    pill: 'rounded-full',
    square: 'rounded-none'
  };

  const classes = [
    baseClasses,
    variants[variant] || variants.primary,
    sizes[size] || sizes.medium,
    shapes[shape] || shapes.rounded,
    dot ? 'border-2' : 'border',
    pulse ? 'animate-pulse' : '',
    onClick ? 'cursor-pointer hover:scale-105 hover:shadow-sm' : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <span
      className={classes}
      onClick={onClick}
      {...props}
    >
      {!dot && children}
    </span>
  );
};

export default Badge;
