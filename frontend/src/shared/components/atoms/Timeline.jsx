import React from 'react';
import Badge from './Badge';

/**
 * Enterprise Timeline Component - Atomic Design System
 * Displays chronological events with status and details
 */
const Timeline = ({ 
  items = [], 
  orientation = 'vertical',
  showTime = true,
  showStatus = true,
  className = '',
  ...props 
}) => {
  const baseClasses = orientation === 'vertical' 
    ? 'relative space-y-6' 
    : 'relative flex space-x-6 overflow-x-auto pb-4';

  const classes = [baseClasses, className].filter(Boolean).join(' ');

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const getStatusColor = (status) => {
    const statusColors = {
      pending: 'warning',
      approved: 'success',
      rejected: 'error',
      in_progress: 'info',
      completed: 'success',
      cancelled: 'error',
      default: 'secondary'
    };
    return statusColors[status] || statusColors.default;
  };

  const getStatusIcon = (status) => {
    const statusIcons = {
      pending: 'bi-clock',
      approved: 'bi-check-circle',
      rejected: 'bi-x-circle',
      in_progress: 'bi-arrow-clockwise',
      completed: 'bi-check-circle-fill',
      cancelled: 'bi-x-circle-fill',
      default: 'bi-circle'
    };
    return statusIcons[status] || statusIcons.default;
  };

  if (!items || items.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <i className="bi bi-clock-history text-3xl mb-2 block"></i>
        <p>No timeline events available</p>
      </div>
    );
  }

  return (
    <div className={classes} {...props}>
      {orientation === 'vertical' && (
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>
      )}
      
      {items.map((item, index) => (
        <div
          key={item.id || index}
          className={`relative ${orientation === 'vertical' ? 'pl-10' : 'flex-shrink-0'}`}
        >
          {/* Timeline Node */}
          <div className={`absolute ${
            orientation === 'vertical' 
              ? 'left-0 top-0 w-8 h-8' 
              : 'top-0 left-1/2 transform -translate-x-1/2 w-8 h-8'
          } bg-white border-2 border-gray-300 rounded-full flex items-center justify-center z-10`}>
            <i className={`${getStatusIcon(item.status)} text-sm ${
              item.status === 'completed' || item.status === 'approved' 
                ? 'text-green-600' 
                : item.status === 'rejected' || item.status === 'cancelled'
                ? 'text-red-600'
                : item.status === 'in_progress'
                ? 'text-blue-600'
                : 'text-gray-600'
            }`}></i>
          </div>

          {/* Timeline Content */}
          <div className={`bg-white rounded-lg border border-gray-200 shadow-sm p-4 ${
            orientation === 'horizontal' ? 'mt-12 min-w-64' : ''
          }`}>
            {/* Header */}
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900 text-sm">
                  {item.title}
                </h4>
                {item.subtitle && (
                  <p className="text-xs text-gray-600 mt-1">
                    {item.subtitle}
                  </p>
                )}
              </div>
              
              {showStatus && item.status && (
                <Badge 
                  variant={getStatusColor(item.status)}
                  size="small"
                  shape="pill"
                >
                  {item.status.replace('_', ' ').toUpperCase()}
                </Badge>
              )}
            </div>

            {/* Description */}
            {item.description && (
              <p className="text-sm text-gray-700 mb-3">
                {item.description}
              </p>
            )}

            {/* Metadata */}
            <div className="flex items-center justify-between text-xs text-gray-500">
              <div className="flex items-center space-x-3">
                {showTime && item.timestamp && (
                  <span className="flex items-center">
                    <i className="bi bi-clock mr-1"></i>
                    {formatTime(item.timestamp)}
                  </span>
                )}
                
                {item.user && (
                  <span className="flex items-center">
                    <i className="bi bi-person mr-1"></i>
                    {item.user}
                  </span>
                )}
              </div>

              {item.duration && (
                <span className="flex items-center">
                  <i className="bi bi-stopwatch mr-1"></i>
                  {item.duration}
                </span>
              )}
            </div>

            {/* Additional Data */}
            {item.data && Object.keys(item.data).length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-100">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {Object.entries(item.data).map(([key, value]) => (
                    <div key={key} className="flex justify-between">
                      <span className="text-gray-500 capitalize">
                        {key.replace('_', ' ')}:
                      </span>
                      <span className="text-gray-700 font-medium">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            {item.actions && item.actions.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-100 flex space-x-2">
                {item.actions.map((action, actionIndex) => (
                  <button
                    key={actionIndex}
                    onClick={action.onClick}
                    className={`px-2 py-1 text-xs rounded transition-colors ${
                      action.variant === 'primary'
                        ? 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                        : action.variant === 'danger'
                        ? 'bg-red-100 text-red-700 hover:bg-red-200'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {action.icon && <i className={`${action.icon} mr-1`}></i>}
                    {action.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Connector Line for Horizontal */}
          {orientation === 'horizontal' && index < items.length - 1 && (
            <div className="absolute top-4 left-8 w-full h-0.5 bg-gray-200 z-0"></div>
          )}
        </div>
      ))}
    </div>
  );
};

export default Timeline;
