import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * DEBUG VERSION - Minimal Material Registration Tenant
 * Use this to test if basic rendering works
 */
const MaterialRegistrationTenantDebug = () => {
  console.log('🐛 DEBUG: Component started rendering');
  
  const [currentStep, setCurrentStep] = useState(0);
  const [testData, setTestData] = useState({ name: 'Test' });
  
  useEffect(() => {
    console.log('🐛 DEBUG: useEffect ran');
  }, []);
  
  console.log('🐛 DEBUG: About to return JSX');
  
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          🐛 DEBUG: Material Registration - Tenant
        </h1>
        
        <div className="bg-blue-50 border border-blue-200 rounded p-4 mb-4">
          <p className="text-blue-900 font-semibold">✅ Component is rendering!</p>
          <p className="text-sm text-blue-700 mt-2">Current Step: {currentStep}</p>
          <p className="text-sm text-blue-700">Test Data: {JSON.stringify(testData)}</p>
        </div>
        
        {/* Simple Step Display */}
        <div className="mb-6">
          <div className="flex gap-4 mb-4">
            {[0, 1, 2].map(step => (
              <div
                key={step}
                className={`flex-1 h-2 rounded ${
                  step === currentStep ? 'bg-blue-500' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
          <p className="text-center text-gray-600">
            Step {currentStep + 1} of 3
          </p>
        </div>
        
        {/* Step Content */}
        <div className="bg-gray-50 rounded-lg p-6 mb-6">
          {currentStep === 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Step 1: Basic Information</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    placeholder="Enter company name"
                    onChange={(e) => setTestData({ ...testData, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}
          
          {currentStep === 1 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Step 2: Materials</h2>
              <p className="text-gray-600">Add your materials here...</p>
            </div>
          )}
          
          {currentStep === 2 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Step 3: Confirm</h2>
              <p className="text-gray-600">Review and submit...</p>
            </div>
          )}
        </div>
        
        {/* Navigation Buttons */}
        <div className="flex justify-between">
          <button
            onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
            disabled={currentStep === 0}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            ← Previous
          </button>
          
          <button
            onClick={() => setCurrentStep(Math.min(2, currentStep + 1))}
            disabled={currentStep === 2}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {currentStep === 2 ? 'Submit' : 'Next →'}
          </button>
        </div>
        
        {/* Debug Info */}
        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-sm font-semibold text-yellow-900 mb-2">🔍 Debug Info:</p>
          <pre className="text-xs text-yellow-800 overflow-auto">
            {JSON.stringify({ currentStep, testData }, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default MaterialRegistrationTenantDebug;
