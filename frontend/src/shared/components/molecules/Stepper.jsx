import React from 'react';
import Badge from '../atoms/Badge';

/**
 * Enterprise Stepper Component - Molecular Design System
 * Multi-step form navigation with progress indication
 */
const Stepper = ({
  steps = [],
  currentStep = 0,
  orientation = 'horizontal',
  variant = 'default',
  showNumbers = true,
  showLabels = true,
  clickable = false,
  onStepClick,
  className = '',
  ...props
}) => {
  const baseClasses = orientation === 'horizontal' 
    ? 'flex items-center justify-between w-full' 
    : 'flex flex-col space-y-4';

  const classes = [baseClasses, className].filter(Boolean).join(' ');

  const getStepStatus = (stepIndex) => {
    if (stepIndex < currentStep) return 'completed';
    if (stepIndex === currentStep) return 'current';
    return 'pending';
  };

  const getStepColor = (status) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'current':
        return 'primary';
      case 'pending':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  const handleStepClick = (stepIndex) => {
    if (clickable && onStepClick) {
      onStepClick(stepIndex);
    }
  };

  return (
    <div className={classes} {...props}>
      {steps.map((step, index) => {
        const status = getStepStatus(index);
        const isLast = index === steps.length - 1;
        
        return (
          <div
            key={step.id || index}
            className={`flex items-start ${orientation === 'horizontal' ? 'flex-1' : 'w-full'}`}
          >
            {/* Step Circle and Label Container - Equal Width */}
            <div
              className={`flex ${
                orientation === 'horizontal' ? 'flex-col items-center w-full' : 'flex-row items-center space-x-4'
              }`}
            >
              <div
                className={`relative flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all duration-300 flex-shrink-0 ${
                  status === 'completed'
                    ? 'bg-gradient-to-r from-green-500 to-emerald-600 border-green-500 text-white shadow-md'
                    : status === 'current'
                    ? 'bg-gradient-to-r from-blue-500 to-indigo-600 border-blue-500 text-white shadow-md ring-2 ring-blue-100'
                    : 'bg-white border-gray-300 text-gray-500 hover:border-gray-400'
                } ${
                  clickable ? 'cursor-pointer hover:scale-105 hover:shadow-md' : ''
                }`}
                onClick={() => handleStepClick(index)}
              >
                {status === 'completed' ? (
                  <i className="bi bi-check-lg text-sm font-bold"></i>
                ) : showNumbers ? (
                  <span className="text-xs font-bold">{index + 1}</span>
                ) : (
                  step.icon && <i className={`${step.icon} text-sm`}></i>
                )}
                
                {/* Pulse animation for current step */}
                {status === 'current' && (
                  <div className="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-20"></div>
                )}
              </div>

              {/* Step Label - Fixed Height and Width */}
              {showLabels && (
                <div className={`${
                  orientation === 'horizontal' 
                    ? 'mt-2 text-center w-full h-[3.5rem] flex flex-col justify-start px-1' 
                    : 'flex-1'
                }`}>
                  <div className={`text-xs font-semibold transition-colors duration-300 leading-tight mb-1 h-[1rem] flex items-center justify-center ${
                    status === 'current' 
                      ? 'text-blue-600' 
                      : status === 'completed'
                      ? 'text-green-600'
                      : 'text-gray-500'
                  }`}>
                    {step.title}
                  </div>
                  {step.description && orientation === 'horizontal' && (
                    <div className={`text-xs transition-colors duration-300 leading-tight break-words h-[2.5rem] flex items-start justify-center ${
                      status === 'current' 
                        ? 'text-blue-400' 
                        : status === 'completed'
                        ? 'text-green-400'
                        : 'text-gray-400'
                    }`}>
                      <span className="text-center">{step.description}</span>
                    </div>
                  )}
                  {step.status && (
                    <Badge 
                      variant={getStepColor(step.status)} 
                      size="small" 
                      className="mt-1"
                    >
                      {step.status}
                    </Badge>
                  )}
                </div>
              )}
            </div>

            {/* Enhanced Connector Line */}
            {!isLast && (
              <div className={`${
                orientation === 'horizontal' 
                  ? 'w-full max-w-[60px] h-0.5 mx-2 mt-5 flex-shrink-0' 
                  : 'w-0.5 h-8 ml-5'
              } ${
                index < currentStep 
                  ? 'bg-gradient-to-r from-green-500 to-emerald-600' 
                  : index === currentStep
                  ? 'bg-gradient-to-r from-blue-500 to-indigo-600'
                  : 'bg-gray-200'
              } rounded-full transition-all duration-500`}></div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/**
 * Stepper Navigation Component
 * Provides navigation buttons for stepper
 */
export const StepperNavigation = ({
  currentStep,
  totalSteps,
  onNext,
  onPrevious,
  onSubmit,
  nextLabel = 'Next',
  previousLabel = 'Previous',
  submitLabel = 'Submit',
  nextDisabled = false,
  previousDisabled = false,
  submitDisabled = false,
  showSkip = false,
  onSkip,
  skipLabel = 'Skip',
  className = ''
}) => {
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === totalSteps - 1;

  return (
    <div className={`flex items-center justify-between pt-6 border-t border-gray-200 ${className}`}>
      <div>
        {!isFirstStep && (
          <button
            type="button"
            onClick={onPrevious}
            disabled={previousDisabled}
            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <i className="bi bi-chevron-left"></i>
            <span>{previousLabel}</span>
          </button>
        )}
      </div>

      <div className="flex items-center space-x-3">
        {showSkip && !isLastStep && (
          <button
            type="button"
            onClick={onSkip}
            className="px-4 py-2 text-gray-500 hover:text-gray-700 text-sm"
          >
            {skipLabel}
          </button>
        )}

        {isLastStep ? (
          <button
            type="submit"
            onClick={onSubmit}
            disabled={submitDisabled}
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <span>{submitLabel}</span>
            <i className="bi bi-check-circle"></i>
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            disabled={nextDisabled}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <span>{nextLabel}</span>
            <i className="bi bi-chevron-right"></i>
          </button>
        )}
      </div>
    </div>
  );
};

/**
 * Step Content Wrapper
 * Wraps step content with consistent styling
 */
export const StepContent = ({ 
  children, 
  title, 
  description, 
  className = '',
  ...props 
}) => {
  return (
    <div className={`py-6 ${className}`} {...props}>
      {(title || description) && (
        <div className="mb-6">
          {title && (
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {title}
            </h3>
          )}
          {description && (
            <p className="text-gray-600">
              {description}
            </p>
          )}
        </div>
      )}
      {children}
    </div>
  );
};

export default Stepper;
