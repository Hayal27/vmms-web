import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfigManager } from '../../../core/config/SystemConfig';
import { useTheme } from '../../../shared/services/ThemeService';
import Stepper, { StepperNavigation, StepContent } from '../../../shared/components/molecules/Stepper';
import Badge from '../../../shared/components/atoms/Badge';
import QRCode from '../../../shared/components/atoms/QRCode';
import { Card } from '../../../shared/components/molecules';
import axios from 'axios';

/**
 * Material Registration Form with Multi-Step Process
 * Enterprise-grade material registration with stepper workflow
 */
const MaterialRegistration = () => {
  const navigate = useNavigate();
  const { getThemeClasses } = useTheme();
  
  // Configuration
  const categories = ConfigManager.get('business.materials.categories', []);
  const priorities = ConfigManager.get('business.materials.priorities', []);
  // Use import.meta.env for Vite or fallback to window for other bundlers
  const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || 
                       (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL) || 
                       'http://localhost:5000/api';

  // Stepper Configuration for Material Dispense Application
  const steps = [
    {
      id: 'basic-info',
      title: 'Basic Information',
      description: 'Company details and schedule',
      icon: 'bi-info-circle'
    },
    {
      id: 'materials',
      title: 'List of Materials',
      description: 'Add materials to dispense',
      icon: 'bi-box-seam'
    },
    {
      id: 'stakeholders',
      title: 'Stakeholder Information',
      description: 'Requester and approver details',
      icon: 'bi-people'
    },
    {
      id: 'confirm',
      title: 'Confirm & Submit',
      description: 'Review and submit application',
      icon: 'bi-check-circle'
    }
  ];

  // State Management
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    // Basic Information (Section 1)
    company_name: '',
    due_date: '',
    due_time: '',
    vehicle_plate_no: '',
    
    // List of Materials (Section 2) - Array of material items
    material_items: [],
    
    // Stakeholder Information (Section 3)
    requester_name: '',
    requester_phone: '',
    approver_name: '',
    
    // Additional fields
    tenant_id: '',
    notes: '',
    
    // Generated (will be set by backend)
    trackingNumber: '',
    qrCode: '',
    materialId: ''
  });
  
  // Current material item being added
  const [currentItem, setCurrentItem] = useState({
    item_name: '',
    measurement: '',
    quantity: '',
    is_returnable: false,
    is_non_returnable: false,
    description: ''
  });
  
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [generatedQR, setGeneratedQR] = useState(null);

  // Mock data
  const mockTenants = [
    { id: 1, name: 'Acme Corporation', department: 'IT Department' },
    { id: 2, name: 'Global Industries', department: 'Operations' },
    { id: 3, name: 'StartUp Innovations', department: 'Development' }
  ];

  // Form Handlers
  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when field is updated
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const validateStep = (stepIndex) => {
    const stepErrors = {};
    
    switch (stepIndex) {
      case 0: // Basic Information
        if (!formData.company_name) stepErrors.company_name = 'Company name is required';
        if (!formData.due_date) stepErrors.due_date = 'Due date is required';
        if (!formData.vehicle_plate_no) stepErrors.vehicle_plate_no = 'Vehicle plate number is required';
        break;
        
      case 1: // List of Materials
        if (formData.material_items.length === 0) {
          stepErrors.material_items = 'At least one material item is required';
        }
        break;
        
      case 2: // Stakeholder Information
        if (!formData.requester_name) stepErrors.requester_name = 'Requester name is required';
        if (!formData.requester_phone) stepErrors.requester_phone = 'Phone number is required';
        if (!formData.approver_name) stepErrors.approver_name = 'Internal approver is required';
        break;
        
      case 3: // Confirm
        break;
    }
    
    setErrors(stepErrors);
    return Object.keys(stepErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };


  const handleSubmit = async () => {
    setLoading(true);
    
    try {
      // Get token from localStorage and validate it
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found. Please login first.');
      }

      console.log('Token found, making API request...');
      console.log('API URL:', API_BASE_URL);

      // Prepare material dispense application data for backend
      const materialData = {
        company_name: formData.company_name,
        due_date: formData.due_date,
        due_time: formData.due_time || null,
        vehicle_plate_no: formData.vehicle_plate_no,
        requester_name: formData.requester_name,
        requester_phone: formData.requester_phone,
        approver_name: formData.approver_name,
        tenant_id: parseInt(formData.tenant_id) || null,
        notes: formData.notes || null,
        material_items: formData.material_items
      };

      console.log('Material dispense data being sent:', materialData);

      // Call backend API to create material
      const response = await axios.post(
        `${API_BASE_URL}/materials`,
        materialData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000 // 10 second timeout
        }
      );
      
      console.log('API response:', response.data);
      
      if (response.data.success) {
        const { id, tracking_number, qr_code } = response.data.data;
        
        // Update form with generated data
        updateFormData('materialId', id);
        updateFormData('trackingNumber', tracking_number);
        updateFormData('qrCode', qr_code);
        
        // Show success message
        alert(`Material dispense application submitted successfully!\nTracking Number: ${tracking_number}\nStatus: Pending Approval`);
        
        // Navigate to material detail page
        navigate(`/materials/${id}`);
      } else {
        throw new Error(response.data.message || 'Backend returned unsuccessful response');
      }
      
    } catch (error) {
      console.error('Registration failed:', error);
      
      // More specific error handling
      if (error.response) {
        // Server responded with error status
        const status = error.response.status;
        const message = error.response.data?.message || error.response.data?.error || 'Server error';
        
        if (status === 401) {
          alert('Authentication failed. Please login again.');
        } else if (status === 403) {
          alert('Access denied. You do not have permission to register materials.');
        } else if (status === 400) {
          alert(`Invalid data: ${message}`);
        } else if (status >= 500) {
          alert(`Server error (${status}): ${message}`);
        } else {
          alert(`Request failed (${status}): ${message}`);
        }
      } else if (error.request) {
        // Network error
        alert('Network error. Please check your internet connection and try again.');
      } else if (error.message.includes('No authentication token')) {
        alert('Please login first before registering materials.');
      } else {
        // Other error
        alert(`Error: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };
  
  // Material Item Management Functions
  const updateCurrentItem = (field, value) => {
    setCurrentItem(prev => ({ ...prev, [field]: value }));
  };

  const addMaterialItem = () => {
    // Validate current item
    if (!currentItem.item_name || !currentItem.measurement || !currentItem.quantity) {
      alert('Please fill in all required fields: Name, Measurement, and Quantity');
      return;
    }

    // Add to material items array
    const newItem = {
      ...currentItem,
      id: Date.now(), // Temporary ID for frontend
      quantity: parseInt(currentItem.quantity)
    };

    updateFormData('material_items', [...formData.material_items, newItem]);

    // Reset current item
    setCurrentItem({
      item_name: '',
      measurement: '',
      quantity: '',
      is_returnable: false,
      is_non_returnable: false,
      description: ''
    });

    // Clear any errors
    if (errors.material_items) {
      setErrors(prev => ({ ...prev, material_items: null }));
    }
  };

  const removeMaterialItem = (itemId) => {
    updateFormData('material_items', formData.material_items.filter(item => item.id !== itemId));
  };

  const editMaterialItem = (itemId) => {
    const item = formData.material_items.find(i => i.id === itemId);
    if (item) {
      setCurrentItem(item);
      removeMaterialItem(itemId);
    }
  };

  // Step Content Renderers
  const renderBasicInfo = () => (
    <StepContent title="Basic Information" description="Company details and delivery schedule">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Company Name *
          </label>
          <input
            type="text"
            value={formData.company_name}
            onChange={(e) => updateFormData('company_name', e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
              errors.company_name ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Enter company name"
          />
          {errors.company_name && <p className="text-red-500 text-sm mt-1">{errors.company_name}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Due Date *
          </label>
          <input
            type="date"
            value={formData.due_date}
            onChange={(e) => updateFormData('due_date', e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
              errors.due_date ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.due_date && <p className="text-red-500 text-sm mt-1">{errors.due_date}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Due Time
          </label>
          <input
            type="time"
            value={formData.due_time}
            onChange={(e) => updateFormData('due_time', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Vehicle Plate Number *
          </label>
          <input
            type="text"
            value={formData.vehicle_plate_no}
            onChange={(e) => updateFormData('vehicle_plate_no', e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
              errors.vehicle_plate_no ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="e.g., AA-12345"
          />
          {errors.vehicle_plate_no && <p className="text-red-500 text-sm mt-1">{errors.vehicle_plate_no}</p>}
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Tenant/Organization
          </label>
          <select
            value={formData.tenant_id}
            onChange={(e) => updateFormData('tenant_id', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select tenant (optional)</option>
            {mockTenants.map(tenant => (
              <option key={tenant.id} value={tenant.id}>{tenant.name}</option>
            ))}
          </select>
        </div>
      </div>
    </StepContent>
  );

  const renderAttachments = () => (
    <StepContent title="Attachments" description="Upload photos and supporting documents">
      <div className="space-y-6">
        {/* Photo Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Photos
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => handleFileUpload('photos', e.target.files)}
              className="hidden"
              id="photo-upload"
            />
            <label htmlFor="photo-upload" className="cursor-pointer">
              <i className="bi bi-camera text-3xl text-gray-400 mb-2"></i>
              <p className="text-gray-600">Click to upload photos or drag and drop</p>
              <p className="text-sm text-gray-400">PNG, JPG, GIF up to 10MB</p>
            </label>
          </div>
          
          {formData.photos.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              {formData.photos.map(photo => (
                <div key={photo.id} className="relative">
                  <img
                    src={photo.url}
                    alt={photo.name}
                    className="w-full h-24 object-cover rounded-lg border"
                  />
                  <button
                    onClick={() => removeFile('photos', photo.id)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Document Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Documents
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.txt"
              onChange={(e) => handleFileUpload('documents', e.target.files)}
              className="hidden"
              id="document-upload"
            />
            <label htmlFor="document-upload" className="cursor-pointer">
              <i className="bi bi-file-text text-3xl text-gray-400 mb-2"></i>
              <p className="text-gray-600">Click to upload documents or drag and drop</p>
              <p className="text-sm text-gray-400">PDF, DOC, DOCX, TXT up to 10MB</p>
            </label>
          </div>
          
          {formData.documents.length > 0 && (
            <div className="space-y-2 mt-4">
              {formData.documents.map(doc => (
                <div key={doc.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <i className="bi bi-file-text text-gray-500"></i>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                      <p className="text-xs text-gray-500">{(doc.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFile('documents', doc.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <i className="bi bi-trash"></i>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </StepContent>
  );

  const renderRecipient = () => (
    <StepContent title="Recipient Information" description="Select recipient and tenant details">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Recipient Name *
          </label>
          <input
            type="text"
            value={formData.recipientName}
            onChange={(e) => updateFormData('recipientName', e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
              errors.recipientName ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Enter recipient name"
          />
          {errors.recipientName && <p className="text-red-500 text-sm mt-1">{errors.recipientName}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Email Address *
          </label>
          <input
            type="email"
            value={formData.recipientEmail}
            onChange={(e) => updateFormData('recipientEmail', e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
              errors.recipientEmail ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Enter email address"
          />
          {errors.recipientEmail && <p className="text-red-500 text-sm mt-1">{errors.recipientEmail}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Phone Number
          </label>
          <input
            type="tel"
            value={formData.recipientPhone}
            onChange={(e) => updateFormData('recipientPhone', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Enter phone number"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Tenant/Organization *
          </label>
          <select
            value={formData.tenantId}
            onChange={(e) => {
              const tenant = mockTenants.find(t => t.id === parseInt(e.target.value));
              updateFormData('tenantId', e.target.value);
              updateFormData('tenantName', tenant?.name || '');
              updateFormData('department', tenant?.department || '');
            }}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
              errors.tenantId ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">Select tenant</option>
            {mockTenants.map(tenant => (
              <option key={tenant.id} value={tenant.id}>{tenant.name}</option>
            ))}
          </select>
          {errors.tenantId && <p className="text-red-500 text-sm mt-1">{errors.tenantId}</p>}
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Delivery Address
          </label>
          <textarea
            value={formData.deliveryAddress}
            onChange={(e) => updateFormData('deliveryAddress', e.target.value)}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Enter delivery address"
          />
        </div>
      </div>
    </StepContent>
  );


  const renderConfirmation = () => (
    <StepContent title="Review & Confirm" description="Review all information before submitting">
      <div className="space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-4">
            <h4 className="font-semibold text-gray-900 mb-3">Material Details</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Name:</span>
                <span className="font-medium">{formData.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Category:</span>
                <span>{formData.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Priority:</span>
                <Badge variant={formData.priority === 'urgent' ? 'error' : formData.priority === 'high' ? 'warning' : 'info'}>
                  {formData.priority?.toUpperCase()}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Value:</span>
                <span>{formData.value ? `$${formData.value}` : 'N/A'}</span>
              </div>
              {formData.serialNumber && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Serial Number:</span>
                  <span className="font-mono text-xs">{formData.serialNumber}</span>
                </div>
              )}
              {formData.model && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Model:</span>
                  <span>{formData.model}</span>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <h4 className="font-semibold text-gray-900 mb-3">Recipient Information</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Name:</span>
                <span className="font-medium">{formData.recipientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Email:</span>
                <span>{formData.recipientEmail}</span>
              </div>
              {formData.recipientPhone && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Phone:</span>
                  <span>{formData.recipientPhone}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-600">Tenant:</span>
                <span>{formData.tenantName}</span>
              </div>
              {formData.department && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Department:</span>
                  <span>{formData.department}</span>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Attachments Summary */}
        {(formData.photos.length > 0 || formData.documents.length > 0) && (
          <Card className="p-4">
            <h4 className="font-semibold text-gray-900 mb-3">Attachments</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Photos:</span>
                <span className="font-medium">{formData.photos.length} file(s)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Documents:</span>
                <span className="font-medium">{formData.documents.length} file(s)</span>
              </div>
            </div>
          </Card>
        )}

        {/* Status Notice */}
        <Card className="p-4 bg-blue-50 border-blue-200">
          <div className="flex items-start space-x-3">
            <i className="bi bi-info-circle text-blue-600 text-xl"></i>
            <div>
              <h4 className="font-semibold text-blue-900 mb-1">Application Status</h4>
              <p className="text-sm text-blue-800">
                Upon submission, your material application will be set to <strong>"Pending"</strong> status. 
                A tracking number and QR code will be automatically generated for tracking and gate pass validation.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </StepContent>
  );

  return (
    <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-6`}>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/materials')}
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              <i className="bi bi-arrow-left"></i>
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Apply for new entry and Register Material</h1>
              <p className="text-gray-600 mt-1">Create a new material entry with approval workflow</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <Card className="p-6 mb-8">
        <Stepper
          steps={steps}
          currentStep={currentStep}
          showNumbers={true}
          showLabels={true}
        />
      </Card>

      {/* Step Content */}
      <Card className="p-6">
        {currentStep === 0 && renderBasicInfo()}
        {currentStep === 1 && renderAttachments()}
        {currentStep === 2 && renderRecipient()}
        {currentStep === 3 && renderConfirmation()}

        {/* Navigation */}
        <StepperNavigation
          currentStep={currentStep}
          totalSteps={steps.length}
          onNext={handleNext}
          onPrevious={handlePrevious}
          onSubmit={handleSubmit}
          nextDisabled={loading}
          submitDisabled={loading}
          submitLabel={loading ? 'Submitting...' : 'Submit Application'}
        />
      </Card>
    </div>
  );
};

export default MaterialRegistration;
