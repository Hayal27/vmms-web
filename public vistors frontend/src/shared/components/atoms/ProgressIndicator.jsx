/**
 * ProgressIndicator Atom Component - Atomic Design System
 * Modern progress indicator for multi-step forms
 */
import React from 'react';
import PropTypes from 'prop-types';

const ProgressIndicator = ({
  steps = [],
  currentStep = 1,
  completedSteps = [],
  variant = 'horizontal',
  size = 'md',
  showLabels = true,
  showDescription = false,
  className = ''
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base'
  };

  const getStepStatus = (stepIndex) => {
    const stepNumber = stepIndex + 1;
    if (completedSteps.includes(stepNumber) || stepNumber < currentStep) {
      return 'completed';
    } else if (stepNumber === currentStep) {
      return 'current';
    } else {
      return 'pending';
    }
  };

  const getStepClasses = (status) => {
    const baseClasses = `
      flex items-center justify-center rounded-full border-2 font-semibold
      transition-all duration-300 ease-in-out ${sizeClasses[size]}
    `;

    switch (status) {
      case 'completed':
        return `${baseClasses} bg-green-500 border-green-500 text-white shadow-lg`;
      case 'current':
        return `${baseClasses} bg-blue-500 border-blue-500 text-white shadow-lg ring-4 ring-blue-200`;
      case 'pending':
        return `${baseClasses} bg-gray-100 border-gray-300 text-gray-500`;
      default:
        return baseClasses;
    }
  };

  const getConnectorClasses = (stepIndex) => {
    const isCompleted = getStepStatus(stepIndex) === 'completed' || 
                      getStepStatus(stepIndex + 1) === 'completed' || 
                      stepIndex + 1 < currentStep;
    
    return `
      flex-1 h-1 mx-2 rounded-full transition-all duration-300
      ${isCompleted ? 'bg-green-500' : 'bg-gray-200'}
    `;
  };

  if (variant === 'vertical') {
    return (
      <div className={`flex flex-col space-y-4 ${className}`}>
        {steps.map((step, index) => {
          const status = getStepStatus(index);
          const stepNumber = index + 1;
          
          return (
            <div key={step.id || index} className="flex items-start">
              <div className="flex flex-col items-center mr-4">
                <div className={getStepClasses(status)}>
                  {status === 'completed' ? (
                    <i className="bi bi-check-lg"></i>
                  ) : (
                    stepNumber
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div className={`w-1 h-12 mt-2 rounded-full transition-all duration-300 ${
                    status === 'completed' || stepNumber < currentStep ? 'bg-green-500' : 'bg-gray-200'
                  }`}></div>
                )}
              </div>
              
              {showLabels && (
                <div className="flex-1 min-w-0">
                  <h3 className={`text-sm font-semibold ${
                    status === 'current' ? 'text-blue-600' : 
                    status === 'completed' ? 'text-green-600' : 'text-gray-500'
                  }`}>
                    {step.title}
                  </h3>
                  {showDescription && step.description && (
                    <p className="text-xs text-gray-500 mt-1">{step.description}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className={`flex items-center w-full ${className}`}>
      {steps.map((step, index) => {
        const status = getStepStatus(index);
        const stepNumber = index + 1;
        
        return (
          <React.Fragment key={step.id || index}>
            <div className="flex flex-col items-center">
              <div className={getStepClasses(status)}>
                {status === 'completed' ? (
                  <i className="bi bi-check-lg"></i>
                ) : step.icon ? (
                  <i className={step.icon}></i>
                ) : (
                  stepNumber
                )}
              </div>
              
              {showLabels && (
                <div className="mt-2 text-center">
                  <p className={`text-xs font-medium ${
                    status === 'current' ? 'text-blue-600' : 
                    status === 'completed' ? 'text-green-600' : 'text-gray-500'
                  }`}>
                    {step.title}
                  </p>
                  {showDescription && step.description && (
                    <p className="text-xs text-gray-400 mt-1 max-w-20 truncate">
                      {step.description}
                    </p>
                  )}
                </div>
              )}
            </div>
            
            {index < steps.length - 1 && (
              <div className={getConnectorClasses(index)}></div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

ProgressIndicator.propTypes = {
  steps: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    title: PropTypes.string.isRequired,
    description: PropTypes.string,
    icon: PropTypes.string
  })).isRequired,
  currentStep: PropTypes.number,
  completedSteps: PropTypes.arrayOf(PropTypes.number),
  variant: PropTypes.oneOf(['horizontal', 'vertical']),
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  showLabels: PropTypes.bool,
  showDescription: PropTypes.bool,
  className: PropTypes.string
};

export default ProgressIndicator;
