/**
 * StatsCard Molecule Component
 * Reusable statistics card following Atomic Design
 */

import React from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

const StatsCard = ({
  title,
  value,
  subtitle = null,
  icon = null,
  trend = null,
  color = 'blue',
  className = '',
  onClick = null,
  loading = false
}) => {
  const config = ConfigManager.get('ui.components.statsCard', {
    colors: {
      blue: {
        bg: 'bg-blue-50',
        icon: 'text-blue-600',
        value: 'text-blue-900',
        title: 'text-blue-700'
      },
      green: {
        bg: 'bg-green-50',
        icon: 'text-green-600',
        value: 'text-green-900',
        title: 'text-green-700'
      },
      yellow: {
        bg: 'bg-yellow-50',
        icon: 'text-yellow-600',
        value: 'text-yellow-900',
        title: 'text-yellow-700'
      },
      red: {
        bg: 'bg-red-50',
        icon: 'text-red-600',
        value: 'text-red-900',
        title: 'text-red-700'
      },
      gray: {
        bg: 'bg-gray-50',
        icon: 'text-gray-600',
        value: 'text-gray-900',
        title: 'text-gray-700'
      }
    },
    animations: {
      enabled: true,
      hover: 'hover:shadow-lg hover:-translate-y-1',
      transition: 'transition-all duration-200'
    }
  });

  const colorConfig = config.colors[color] || config.colors.blue;
  const animationClasses = config.animations.enabled 
    ? `${config.animations.hover} ${config.animations.transition}`
    : '';

  const cardClasses = `
    bg-white rounded-xl shadow-sm border border-gray-200 p-6 
    ${animationClasses} 
    ${onClick ? 'cursor-pointer' : ''} 
    ${className}
  `.trim();

  if (loading) {
    return (
      <div className={cardClasses}>
        <div className="animate-pulse">
          <div className="flex items-center">
            <div className={`flex-shrink-0 p-3 rounded-lg ${colorConfig.bg}`}>
              <div className="h-6 w-6 bg-gray-300 rounded"></div>
            </div>
            <div className="ml-4 flex-1">
              <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
              <div className="h-8 bg-gray-300 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cardClasses} onClick={onClick}>
      <div className="flex items-center">
        {icon && (
          <div className={`flex-shrink-0 p-3 rounded-lg ${colorConfig.bg}`}>
            <div className={`text-2xl ${colorConfig.icon}`}>
              {typeof icon === 'string' ? (
                <span>{icon}</span>
              ) : (
                icon
              )}
            </div>
          </div>
        )}
        
        <div className={`${icon ? 'ml-4' : ''} flex-1`}>
          <div className={`text-sm font-medium ${colorConfig.title}`}>
            {title}
          </div>
          <div className={`text-2xl font-bold ${colorConfig.value} mt-1`}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </div>
          
          {subtitle && (
            <div className="text-sm text-gray-500 mt-1">
              {subtitle}
            </div>
          )}
          
          {trend && (
            <div className={`text-sm mt-2 flex items-center ${
              trend.direction === 'up' ? 'text-green-600' : 
              trend.direction === 'down' ? 'text-red-600' : 
              'text-gray-600'
            }`}>
              {trend.direction === 'up' && (
                <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 17l9.2-9.2M17 17V7H7" />
                </svg>
              )}
              {trend.direction === 'down' && (
                <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 7l-9.2 9.2M7 7v10h10" />
                </svg>
              )}
              <span>{trend.value}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatsCard;
