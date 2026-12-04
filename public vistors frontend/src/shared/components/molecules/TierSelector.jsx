/**
 * TierSelector Molecule Component - Atomic Design System
 * Professional tier selection with visual cards
 */
import React from 'react';
import PropTypes from 'prop-types';

const TierSelector = ({
  tiers = [],
  selectedTier,
  onTierSelect,
  error,
  className = ''
}) => {
  const defaultTiers = [
    {
      id: 'basic',
      name: 'Basic',
      description: 'Essential features for small teams',
      price: 'Free',
      features: ['Up to 25 visitors/day', 'Up to 25 employees', 'Basic reporting', 'Email notifications'],
      maxEmployees: 25,
      maxVisitors: 25,
      color: 'blue',
      icon: 'bi-building',
      recommended: false
    },
    {
      id: 'premium',
      name: 'Premium',
      description: 'Advanced features for growing companies',
      price: 'Contact Sales',
      features: ['Up to 100 visitors/day', 'Up to 100 employees', 'Advanced reporting', 'SMS notifications', 'API access'],
      maxEmployees: 100,
      maxVisitors: 100,
      color: 'indigo',
      icon: 'bi-building-gear',
      recommended: true
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      description: 'Full features for large organizations',
      price: 'Custom',
      features: ['Unlimited visitors', 'Unlimited employees', 'Custom reporting', 'All integrations', 'Priority support'],
      maxEmployees: -1,
      maxVisitors: -1,
      color: 'green',
      icon: 'bi-buildings',
      recommended: false
    }
  ];

  const tierOptions = tiers.length > 0 ? tiers : defaultTiers;

  const getColorClasses = (color, isSelected) => {
    const colors = {
      blue: {
        border: isSelected ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-200 hover:border-blue-300',
        bg: isSelected ? 'bg-blue-50' : 'bg-white hover:bg-blue-50',
        text: isSelected ? 'text-blue-700' : 'text-gray-700',
        badge: 'bg-blue-100 text-blue-800',
        icon: isSelected ? 'text-blue-600' : 'text-gray-400'
      },
      indigo: {
        border: isSelected ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-gray-200 hover:border-indigo-300',
        bg: isSelected ? 'bg-indigo-50' : 'bg-white hover:bg-indigo-50',
        text: isSelected ? 'text-indigo-700' : 'text-gray-700',
        badge: 'bg-indigo-100 text-indigo-800',
        icon: isSelected ? 'text-indigo-600' : 'text-gray-400'
      },
      green: {
        border: isSelected ? 'border-green-500 ring-2 ring-green-200' : 'border-gray-200 hover:border-green-300',
        bg: isSelected ? 'bg-green-50' : 'bg-white hover:bg-green-50',
        text: isSelected ? 'text-green-700' : 'text-gray-700',
        badge: 'bg-green-100 text-green-800',
        icon: isSelected ? 'text-green-600' : 'text-gray-400'
      }
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {tierOptions.map((tier) => {
          const isSelected = selectedTier === tier.id;
          const colorClasses = getColorClasses(tier.color, isSelected);
          
          return (
            <div
              key={tier.id}
              className={`
                relative cursor-pointer rounded-xl border-2 p-6 transition-all duration-200
                ${colorClasses.border} ${colorClasses.bg}
                transform hover:scale-105 hover:shadow-lg
              `}
              onClick={() => onTierSelect(tier.id)}
            >
              {tier.recommended && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-4 py-1 rounded-full text-xs font-semibold shadow-lg">
                    Recommended
                  </span>
                </div>
              )}
              
              <div className="text-center">
                <div className={`inline-flex items-center justify-center w-12 h-12 rounded-full mb-4 ${colorClasses.badge}`}>
                  <i className={`${tier.icon} text-xl ${colorClasses.icon}`}></i>
                </div>
                
                <h3 className={`text-xl font-bold mb-2 ${colorClasses.text}`}>
                  {tier.name}
                </h3>
                
                <p className="text-gray-600 text-sm mb-4">
                  {tier.description}
                </p>
                
                <div className={`text-2xl font-bold mb-6 ${colorClasses.text}`}>
                  {tier.price}
                </div>
                
                <ul className="space-y-3 text-left">
                  {tier.features.map((feature, index) => (
                    <li key={index} className="flex items-start">
                      <i className={`bi bi-check-circle-fill text-green-500 mr-3 mt-0.5 flex-shrink-0`}></i>
                      <span className="text-sm text-gray-600">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                {isSelected && (
                  <div className="mt-6 flex items-center justify-center">
                    <div className={`inline-flex items-center px-4 py-2 rounded-full ${colorClasses.badge}`}>
                      <i className="bi bi-check-circle-fill mr-2"></i>
                      <span className="text-sm font-semibold">Selected</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      
      {error && (
        <div className="text-red-600 text-sm flex items-center animate-fade-in">
          <i className="bi bi-exclamation-circle mr-2"></i>
          {error}
        </div>
      )}
    </div>
  );
};

TierSelector.propTypes = {
  tiers: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    price: PropTypes.string.isRequired,
    features: PropTypes.arrayOf(PropTypes.string).isRequired,
    maxEmployees: PropTypes.number,
    maxVisitors: PropTypes.number,
    color: PropTypes.oneOf(['blue', 'indigo', 'green']),
    icon: PropTypes.string,
    recommended: PropTypes.bool
  })),
  selectedTier: PropTypes.string,
  onTierSelect: PropTypes.func.isRequired,
  error: PropTypes.string,
  className: PropTypes.string
};

export default TierSelector;
