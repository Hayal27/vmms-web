import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTheme } from '../../../shared/services/ThemeService';
import { TenantsApi } from '../../../infrastructure/api';
import Stepper, { StepperNavigation, StepContent } from '../../../shared/components/molecules/Stepper';
import Badge from '../../../shared/components/atoms/Badge';
import QRCode from '../../../shared/components/atoms/QRCode';
import { Card } from '../../../shared/components/molecules';
import { HttpClient } from '../../../infrastructure/api';
import { SystemConfig } from '../../../core/config/SystemConfig';

/**
 * Tenant Material Entry Application Form
 * Simplified 2-step form for tenant companies
 */
const MaterialRegistrationTenant = () => {
  console.log('🎨 MaterialRegistrationTenant: Component rendering...');
  const navigate = useNavigate();
  const { getThemeClasses } = useTheme();
  console.log('🎨 MaterialRegistrationTenant: Hooks initialized');

  // Configuration
  const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
    (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL) ||
    'https://api.vmms.ethiopianitpark.et/api';

  // Stepper Configuration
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
      description: 'Add materials to register',
      icon: 'bi-box-seam'
    },
    {
      id: 'confirm',
      title: 'Confirm & Submit',
      description: 'Review and submit',
      icon: 'bi-check-circle'
    }
  ];

  // State Management
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    company_name: '',
    due_date: '',
    due_time: '',
    vehicle_plate_no: '',
    material_items: [],
    tenant_id: null
  });

  // Current material item being added
  const [currentItem, setCurrentItem] = useState({
    item_name: '',
    category: '',
    measurement: '',
    quantity: '',
    is_returnable: false,
    is_non_returnable: false,
    description: ''
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadingTenantData, setLoadingTenantData] = useState(true);
  const [submittedData, setSubmittedData] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [attachment, setAttachment] = useState(null);

  // Auto-fill from logged-in user's tenant
  useEffect(() => {
    const fetchTenantData = async () => {
      setLoadingTenantData(true);
      try {
        console.log('🔄 Fetching tenant data for auto-fill...');

        // Use the same API method as MaterialRegistration
        const response = await TenantsApi.getCurrentUserTenant();

        if (response.data && response.data.success) {
          const tenantData = response.data.data;

          // Extract company name from tenant data
          const companyName = tenantData.company_name || tenantData.name || '';
          const tenantId = tenantData.id || '';

          console.log('✅ Tenant data loaded successfully!');
          console.log('   Company Name:', companyName);
          console.log('   Tenant ID:', tenantId);

          // Set form data - auto-fill Company Name and Tenant ID
          setFormData(prev => ({
            ...prev,
            company_name: companyName,
            tenant_id: tenantId
          }));

          // Also set userInfo for consistency
          setUserInfo({ tenant_name: companyName, tenant_id: tenantId });
        } else {
          console.warn('⚠️ API returned unsuccessful response');
          console.log('Response:', response.data);
        }
      } catch (error) {
        console.error('❌ Error fetching tenant data:', error);
        console.error('   Error message:', error.message);
        console.error('   Error response:', error.response?.data);

        // Show user-friendly error
        if (error.response?.status === 401) {
          console.error('   Authentication error - Please login again');
        } else if (error.response?.status === 404) {
          console.error('   No tenant found for current user');
        }
      } finally {
        setLoadingTenantData(false);
      }
    };

    fetchTenantData();
  }, []);

  // Form Handlers
  const updateFormData = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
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
        break;

      case 1: // List of Materials
        if (formData.material_items.length === 0) {
          stepErrors.material_items = 'At least one material item is required';
        }
        break;

      case 2: // Confirm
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
      const token = localStorage.getItem('token') ||
        sessionStorage.getItem('token') ||
        localStorage.getItem('vmms_auth_token');

      if (!token) {
        throw new Error('No authentication token found. Please login first.');
      }

      // Prepare data for tenant material registration
      const materialData = {
        company_name: formData.company_name,
        due_date: formData.due_date,
        due_time: formData.due_time || null,
        vehicle_plate_no: formData.vehicle_plate_no || null,
        tenant_id: formData.tenant_id,
        material_items: formData.material_items,
        is_tenant_entry: true // Flag to indicate this is a tenant self-registration
      };

      console.log('Tenant material data being sent:', materialData);

      // Call backend API
      const response = await axios.post(
        `${API_BASE_URL}/materials/tenant`,
        materialData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      console.log('API response:', response.data);

      if (response.data.success) {
        const { id, tracking_number, qr_code } = response.data.data;

        // Upload attachment if present
        if (attachment) {
          try {
            const formDataUpload = new FormData();
            
            // Backend expects images in 'photos' and pdfs in 'documents'
            if (attachment.type.startsWith('image/')) {
              formDataUpload.append('photos', attachment);
            } else {
              formDataUpload.append('documents', attachment);
            }

            await axios.post(
              `${API_BASE_URL}/materials/${id}/attachments`,
              formDataUpload,
              {
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'multipart/form-data'
                }
              }
            );
          } catch (uploadError) {
            console.error('Failed to upload attachment:', uploadError);
            alert('Material registered, but attachment upload failed.');
          }
        }

        setSubmittedData({
          id,
          tracking_number,
          qr_code,
          ...materialData,
          status: 'pending'
        });
      } else {
        throw new Error(response.data.message || 'Backend returned unsuccessful response');
      }

    } catch (error) {
      console.error('Registration failed:', error);

      if (error.response) {
        const status = error.response.status;
        const message = error.response.data?.message || error.response.data?.error || 'Server error';

        if (status === 401) {
          alert('Authentication failed. Please login again.');
        } else if (status === 403) {
          alert('Access denied. You do not have permission to register materials.');
        } else if (status === 400) {
          alert(`Invalid data: ${message}`);
        } else {
          alert(`Request failed (${status}): ${message}`);
        }
      } else if (error.request) {
        alert('Network error. Please check your internet connection and try again.');
      } else {
        alert(`Error: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Material Item Management
  const updateCurrentItem = (field, value) => {
    setCurrentItem(prev => ({ ...prev, [field]: value }));
  };

  const addMaterialItem = () => {
    if (!currentItem.item_name || !currentItem.category || !currentItem.measurement || !currentItem.quantity) {
      alert('Please fill in all required fields: Name, Category, Measurement, and Quantity');
      return;
    }

    const newItem = {
      ...currentItem,
      id: Date.now(),
      quantity: parseInt(currentItem.quantity)
    };

    updateFormData('material_items', [...formData.material_items, newItem]);

    setCurrentItem({
      item_name: '',
      category: '',
      measurement: '',
      quantity: '',
      is_returnable: false,
      is_non_returnable: false,
      description: ''
    });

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
  const renderBasicInfo = () => {
    const materialConfig = SystemConfig.business.materials;

    return (
      <StepContent title="Basic Information" description="Company details and schedule">
        {/* Prohibited Items Warning */}
        <div className="mb-8 p-6 bg-red-50 border-l-4 border-red-500 rounded-r-xl shadow-sm">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <i className="bi bi-exclamation-octagon-fill text-red-500 text-2xl"></i>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-bold text-red-800 mb-2">Prohibited Items Notice</h3>
              <p className="text-sm text-red-700 mb-4">
                The following items are strictly prohibited and cannot be registered or brought into the IT Park facility:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
                {materialConfig.prohibitedItems.map((item, index) => (
                  <div key={index} className="flex items-center text-sm text-red-600">
                    <i className="bi bi-dash-circle-fill mr-2 text-[10px]"></i>
                    {item}
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs font-semibold text-red-800 uppercase tracking-wider">
                Violation of this policy may lead to legal action and immediate revocation of access.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Company Name
            </label>
            <div className="relative">
              <input
                type="text"
                value={loadingTenantData ? 'Loading...' : formData.company_name}
                readOnly
                className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 text-gray-600 font-medium cursor-not-allowed"
                placeholder={loadingTenantData ? "Loading tenant data..." : "Auto-filled from your account"}
              />
              {loadingTenantData && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <i className="bi bi-arrow-repeat animate-spin text-blue-600"></i>
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              <i className="bi bi-info-circle me-1"></i>
              {loadingTenantData ? 'Fetching your company information...' : 'Auto-filled from your logged-in tenant account'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Due Date *
            </label>
            <input
              type="date"
              value={formData.due_date}
              onChange={(e) => updateFormData('due_date', e.target.value)}
              className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 transition-all ${errors.due_date ? 'border-red-500 bg-red-50' : 'border-gray-300'
                }`}
            />
            {errors.due_date && <p className="text-red-500 text-xs mt-1 font-medium">{errors.due_date}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Due Time
            </label>
            <input
              type="time"
              value={formData.due_time}
              onChange={(e) => updateFormData('due_time', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Vehicle Plate Number (Optional)
            </label>
            <input
              type="text"
              value={formData.vehicle_plate_no}
              onChange={(e) => updateFormData('vehicle_plate_no', e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all"
              placeholder="e.g., AA-12345"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Attachment (Optional, Image or PDF)
            </label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setAttachment(e.target.files[0] || null)}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all bg-white"
            />
            {attachment && (
              <p className="mt-2 text-sm text-gray-600">Selected file: {attachment.name}</p>
            )}
          </div>
        </div>
      </StepContent>
    );
  };

  const renderMaterialsList = () => {
    const materialConfig = SystemConfig.business.materials;

    return (
      <StepContent title="List of Materials" description="Add materials to be registered">
        <div className="space-y-6">
          {/* Add Material Item Form */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center mb-6">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center mr-4">
                <i className="bi bi-plus-circle-fill text-blue-600 text-xl"></i>
              </div>
              <h4 className="font-bold text-gray-900 text-lg">Add Material Item</h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Name of Material *
                </label>
                <input
                  type="text"
                  value={currentItem.item_name}
                  onChange={(e) => updateCurrentItem('item_name', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all"
                  placeholder="e.g., Dell Latitude Laptop"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Category *
                </label>
                <select
                  value={currentItem.category}
                  onChange={(e) => updateCurrentItem('category', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                >
                  <option value="">Select Category</option>
                  {materialConfig.categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Measurement (Unit) *
                </label>
                <select
                  value={currentItem.measurement}
                  onChange={(e) => updateCurrentItem('measurement', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                >
                  <option value="">Select Unit</option>
                  {materialConfig.measurements.map(unit => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Quantity *
                </label>
                <input
                  type="number"
                  value={currentItem.quantity}
                  onChange={(e) => updateCurrentItem('quantity', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all"
                  placeholder="Enter quantity"
                  min="1"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type (Optional)
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={currentItem.is_returnable}
                      onChange={(e) => updateCurrentItem('is_returnable', e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Returnable</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={currentItem.is_non_returnable}
                      onChange={(e) => updateCurrentItem('is_non_returnable', e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Non-Returnable</span>
                  </label>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={currentItem.description}
                  onChange={(e) => updateCurrentItem('description', e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Additional details about this material"
                />
              </div>

              <div className="md:col-span-2">
                <button
                  type="button"
                  onClick={addMaterialItem}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500"
                >
                  <i className="bi bi-plus-circle mr-2"></i>
                  Add Material Item
                </button>
              </div>
            </div>
          </div>

          {/* Display Added Materials */}
          {errors.material_items && (
            <p className="text-red-500 text-sm">{errors.material_items}</p>
          )}

          {formData.material_items.length > 0 && (
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Added Materials ({formData.material_items.length})</h4>
              <div className="space-y-2">
                {formData.material_items.map((item, index) => (
                  <div key={item.id} className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">{index + 1}. {item.item_name}</span>
                        {item.is_returnable && (
                          <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">Returnable</span>
                        )}
                        {item.is_non_returnable && (
                          <span className="px-2 py-1 text-xs bg-orange-100 text-orange-800 rounded">Non-Returnable</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        Quantity: {item.quantity} {item.measurement}
                      </p>
                      {item.description && (
                        <p className="text-sm text-gray-500 mt-1">{item.description}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => editMaterialItem(item.id)}
                        className="px-3 py-1 text-sm text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <i className="bi bi-pencil"></i>
                      </button>
                      <button
                        onClick={() => removeMaterialItem(item.id)}
                        className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded"
                      >
                        <i className="bi bi-trash"></i>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </StepContent>
    );
  };

  const renderConfirmation = () => {
    console.log('✅ Rendering Confirmation step');
    return (
      <StepContent title="Review & Confirm" description="Review all information before submitting">
        <div className="space-y-6">
          <Card className="p-4">
            <h4 className="font-semibold text-gray-900 mb-3">Basic Information</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Company Name:</span>
                <span className="font-medium">{formData.company_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Due Date:</span>
                <span>{formData.due_date} {formData.due_time && `at ${formData.due_time}`}</span>
              </div>
              {formData.vehicle_plate_no && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Vehicle Plate No:</span>
                  <span className="font-mono">{formData.vehicle_plate_no}</span>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <h4 className="font-semibold text-gray-900 mb-3">Materials ({formData.material_items.length})</h4>
            <div className="space-y-2">
              {formData.material_items.map((item, index) => (
                <div key={item.id} className="p-3 bg-gray-50 rounded-lg">
                  <p className="font-medium text-gray-900">{index + 1}. {item.item_name}</p>
                  <p className="text-sm text-gray-600">Quantity: {item.quantity} {item.measurement}</p>
                  {(item.is_returnable || item.is_non_returnable) && (
                    <div className="flex gap-2 mt-1">
                      {item.is_returnable && (
                        <span className="px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded">Returnable</span>
                      )}
                      {item.is_non_returnable && (
                        <span className="px-2 py-0.5 text-xs bg-orange-100 text-orange-800 rounded">Non-Returnable</span>
                      )}
                    </div>
                  )}
                  {item.description && (
                    <p className="text-sm text-gray-500 mt-1">{item.description}</p>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </StepContent>
    );
  };

  const renderSuccessView = () => {
    console.log('🎉 Rendering Success View');
    return (
      <div className="space-y-6">
        <div className="bg-green-50 border-2 border-green-200 rounded-lg p-6 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center">
              <i className="bi bi-check-lg text-white text-3xl"></i>
            </div>
          </div>
          <h2 className="text-2xl font-bold text-green-900 mb-2">Material Registered Successfully!</h2>
          <p className="text-green-700">Your material entry has been registered in the system.</p>
        </div>

        <Card className="p-6 bg-blue-50 border-blue-200">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">Tracking Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-600">Material ID</label>
              <p className="text-lg font-mono font-semibold text-gray-900">{submittedData.id}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Tracking Number</label>
              <p className="text-lg font-mono font-semibold text-blue-600">{submittedData.tracking_number}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Status</label>
              <Badge variant="warning" className="mt-1">Pending Approval</Badge>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-600">Submitted At</label>
              <p className="text-gray-900">{new Date().toLocaleString()}</p>
            </div>
          </div>

          <div className="mt-6 text-center">
            <label className="text-sm font-medium text-gray-600 block mb-2">QR Code for Gate Pass</label>
            <QRCode
              value={JSON.stringify({
                id: submittedData.id,
                tracking_number: submittedData.tracking_number,
                company_name: submittedData.company_name,
                due_date: submittedData.due_date,
                vehicle_plate_no: submittedData.vehicle_plate_no,
                material_count: submittedData.material_items?.length || 0,
                status: submittedData.status,
                type: 'tenant'
              })}
              size={200}
            />
          </div>
        </Card>

        <div className="flex gap-4 justify-center">
          <button
            onClick={() => {
              setSubmittedData(null);
              setCurrentStep(0);
              setFormData({
                company_name: userInfo?.tenant_name || '',
                due_date: '',
                due_time: '',
                vehicle_plate_no: '',
                material_items: [],
                tenant_id: userInfo?.tenant_id || null
              });
              setAttachment(null);
            }}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500"
          >
            <i className="bi bi-plus-circle mr-2"></i>
            Register Another Material
          </button>

        </div>
      </div>
    );
  };

  // Main Render
  console.log('🎨 MaterialRegistrationTenant: Rendering main component', {
    currentStep,
    submittedData: !!submittedData,
    formDataValid: !!formData,
    materialItemsCount: formData.material_items.length
  });

  if (submittedData) {
    console.log('✅ Rendering success view');
    return (
      <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-6`}>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Material Registration - Tenant</h1>
          <p className="text-gray-600 mt-2">Tenant material entry application</p>
        </div>
        <Card className="p-6">
          {renderSuccessView()}
        </Card>
      </div>
    );
  }

  console.log('📝 Rendering form view - Step:', currentStep);

  return (
    <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-6`}>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Material Registration - Tenant</h1>
        <p className="text-gray-600 mt-2">Register materials for your company</p>
      </div>

      {/* Stepper - Separate Card */}
      <Card className="p-6 mb-8">
        <Stepper
          steps={steps}
          currentStep={currentStep}
          showNumbers={true}
          showLabels={true}
        />
      </Card>

      {/* Step Content - Separate Card */}
      <Card className="p-6">
        {currentStep === 0 && renderBasicInfo()}
        {currentStep === 1 && renderMaterialsList()}
        {currentStep === 2 && renderConfirmation()}

        {/* Navigation */}
        <StepperNavigation
          currentStep={currentStep}
          totalSteps={steps.length}
          onPrevious={handlePrevious}
          onNext={handleNext}
          onSubmit={handleSubmit}
          nextDisabled={loading}
          submitDisabled={loading}
          submitLabel={loading ? 'Submitting...' : 'Submit Application'}
        />
      </Card>
    </div>
  );
};

export default MaterialRegistrationTenant;
