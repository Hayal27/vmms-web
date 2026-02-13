import React, { useState, useEffect, useMemo } from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

const VisitorRegistration = () => {
  // State Management
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Personal Information
    name: '',
    email: '',
    phone: '',
    company: '',
    id_number: '',
    
    // Visit Details
    purpose: '',
    host_id: '',
    tenant_id: '',
    visit_date: '',
    expected_duration: 240, // 4 hours default
    
    // Additional Information
    vehicle_number: '',
    emergency_contact: '',
    special_requirements: '',
    
    // Documents
    id_document: null,
    authorization_letter: null,
    photo: null
  });

  const [hosts, setHosts] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitStatus, setSubmitStatus] = useState(null);
  const [registrationId, setRegistrationId] = useState(null);

  // Configuration
  const config = useMemo(() => ({
    features: {
      preRegistration: ConfigManager.get('business.visitors.preRegistration', {}),
      documentUpload: ConfigManager.get('business.visitors.preRegistration.documentUpload', true),
      photoCapture: ConfigManager.get('business.visitors.checkInOut.requirePhoto', true),
      hostApproval: ConfigManager.get('business.visitors.preRegistration.requireHostApproval', true)
    },
    validation: {
      requiredFields: ConfigManager.get('business.visitors.preRegistration.requiredFields', []),
      optionalFields: ConfigManager.get('business.visitors.preRegistration.optionalFields', []),
      maxDocumentSize: ConfigManager.get('business.visitors.preRegistration.maxDocumentSize', '5MB'),
      allowedDocuments: ConfigManager.get('business.visitors.preRegistration.allowedDocuments', [])
    },
    ui: {
      categories: ConfigManager.get('business.visitors.categories', []),
      colors: ConfigManager.getTheme('light')
    }
  }), []);

  // Load initial data
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [hostsResponse, tenantsResponse] = await Promise.all([
        fetch('/api/users?role=host'),
        fetch('/api/tenants?status=active')
      ]);

      const [hostsData, tenantsData] = await Promise.all([
        hostsResponse.json(),
        tenantsResponse.json()
      ]);

      setHosts(hostsData.data || []);
      setTenants(tenantsData.data || []);
    } catch (error) {
      console.error('Error loading initial data:', error);
    }
  };

  // Form validation
  const validateStep = (step) => {
    const newErrors = {};

    switch (step) {
      case 1: // Personal Information
        if (!formData.name.trim()) newErrors.name = 'Name is required';
        if (!formData.email.trim()) newErrors.email = 'Email is required';
        else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email format';
        if (!formData.phone.trim()) newErrors.phone = 'Phone number is required';
        if (!formData.company.trim()) newErrors.company = 'Company is required';
        break;

      case 2: // Visit Details
        if (!formData.purpose.trim()) newErrors.purpose = 'Purpose of visit is required';
        if (!formData.host_id) newErrors.host_id = 'Host selection is required';
        if (!formData.visit_date) newErrors.visit_date = 'Visit date is required';
        else {
          const visitDate = new Date(formData.visit_date);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          if (visitDate < today) newErrors.visit_date = 'Visit date cannot be in the past';
        }
        break;

      case 3: // Documents & Photo
        if (config.features.photoCapture && !formData.photo) {
          newErrors.photo = 'Photo is required';
        }
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form input changes
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }

    // Auto-select tenant when host is selected
    if (field === 'host_id' && value) {
      const selectedHost = hosts.find(h => h.user_id.toString() === value);
      if (selectedHost && selectedHost.tenant_id) {
        setFormData(prev => ({
          ...prev,
          tenant_id: selectedHost.tenant_id
        }));
      }
    }
  };

  // Handle file uploads
  const handleFileUpload = (field, file) => {
    if (file) {
      // Validate file size
      const maxSize = parseInt(config.validation.maxDocumentSize.replace('MB', '')) * 1024 * 1024;
      if (file.size > maxSize) {
        setErrors(prev => ({
          ...prev,
          [field]: `File size must be less than ${config.validation.maxDocumentSize}`
        }));
        return;
      }

      // Validate file type
      const allowedTypes = config.validation.allowedDocuments;
      const fileExtension = file.name.split('.').pop().toLowerCase();
      if (allowedTypes.length > 0 && !allowedTypes.includes(fileExtension)) {
        setErrors(prev => ({
          ...prev,
          [field]: `Only ${allowedTypes.join(', ')} files are allowed`
        }));
        return;
      }

      setFormData(prev => ({
        ...prev,
        [field]: file
      }));

      // Clear error
      if (errors[field]) {
        setErrors(prev => ({
          ...prev,
          [field]: null
        }));
      }
    }
  };

  // Handle photo capture
  const handlePhotoCapture = () => {
    // This would integrate with camera API or file upload
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'user'; // Use front camera
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        handleFileUpload('photo', file);
      }
    };
    input.click();
  };

  // Navigation functions
  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 4));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  // Submit registration
  const submitRegistration = async () => {
    if (!validateStep(3)) return;

    setLoading(true);
    try {
      const submitData = new FormData();
      
      // Append form data
      Object.keys(formData).forEach(key => {
        if (formData[key] !== null && formData[key] !== '') {
          if (formData[key] instanceof File) {
            submitData.append(key, formData[key]);
          } else {
            submitData.append(key, formData[key]);
          }
        }
      });

      const response = await fetch('/api/visitors/register', {
        method: 'POST',
        body: submitData
      });

      const result = await response.json();

      if (response.ok) {
        setSubmitStatus('success');
        setRegistrationId(result.data.visitor_number);
        setCurrentStep(4);
      } else {
        setSubmitStatus('error');
        setErrors({ submit: result.message || 'Registration failed' });
      }
    } catch (error) {
      console.error('Registration error:', error);
      setSubmitStatus('error');
      setErrors({ submit: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  // Step Components
  const PersonalInformationStep = () => (
    <div className="row">
      <div className="col-md-6 mb-3">
        <label className="form-label">Full Name *</label>
        <input
          type="text"
          className={`form-control ${errors.name ? 'is-invalid' : ''}`}
          value={formData.name}
          onChange={(e) => handleInputChange('name', e.target.value)}
          placeholder="Enter your full name"
        />
        {errors.name && <div className="invalid-feedback">{errors.name}</div>}
      </div>

      <div className="col-md-6 mb-3">
        <label className="form-label">Email Address *</label>
        <input
          type="email"
          className={`form-control ${errors.email ? 'is-invalid' : ''}`}
          value={formData.email}
          onChange={(e) => handleInputChange('email', e.target.value)}
          placeholder="Enter your email address"
        />
        {errors.email && <div className="invalid-feedback">{errors.email}</div>}
      </div>

      <div className="col-md-6 mb-3">
        <label className="form-label">Phone Number *</label>
        <input
          type="tel"
          className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
          value={formData.phone}
          onChange={(e) => handleInputChange('phone', e.target.value)}
          placeholder="+251-XXX-XXX-XXX"
        />
        {errors.phone && <div className="invalid-feedback">{errors.phone}</div>}
      </div>

      <div className="col-md-6 mb-3">
        <label className="form-label">Company/Organization *</label>
        <input
          type="text"
          className={`form-control ${errors.company ? 'is-invalid' : ''}`}
          value={formData.company}
          onChange={(e) => handleInputChange('company', e.target.value)}
          placeholder="Enter your company name"
        />
        {errors.company && <div className="invalid-feedback">{errors.company}</div>}
      </div>

      <div className="col-md-6 mb-3">
        <label className="form-label">ID Number</label>
        <input
          type="text"
          className="form-control"
          value={formData.id_number}
          onChange={(e) => handleInputChange('id_number', e.target.value)}
          placeholder="National ID or Passport number"
        />
      </div>

      <div className="col-md-6 mb-3">
        <label className="form-label">Emergency Contact</label>
        <input
          type="tel"
          className="form-control"
          value={formData.emergency_contact}
          onChange={(e) => handleInputChange('emergency_contact', e.target.value)}
          placeholder="Emergency contact number"
        />
      </div>
    </div>
  );

  const VisitDetailsStep = () => (
    <div className="row">
      <div className="col-md-12 mb-3">
        <label className="form-label">Purpose of Visit *</label>
        <select
          className={`form-select ${errors.purpose ? 'is-invalid' : ''}`}
          value={formData.purpose}
          onChange={(e) => handleInputChange('purpose', e.target.value)}
        >
          <option value="">Select purpose of visit</option>
          {config.ui.categories.map(category => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
        {errors.purpose && <div className="invalid-feedback">{errors.purpose}</div>}
      </div>

      <div className="col-md-6 mb-3">
        <label className="form-label">Host *</label>
        <select
          className={`form-select ${errors.host_id ? 'is-invalid' : ''}`}
          value={formData.host_id}
          onChange={(e) => handleInputChange('host_id', e.target.value)}
        >
          <option value="">Select your host</option>
          {hosts.map(host => (
            <option key={host.user_id} value={host.user_id}>
              {host.name} - {host.email}
            </option>
          ))}
        </select>
        {errors.host_id && <div className="invalid-feedback">{errors.host_id}</div>}
      </div>

      <div className="col-md-6 mb-3">
        <label className="form-label">Visit Date *</label>
        <input
          type="date"
          className={`form-control ${errors.visit_date ? 'is-invalid' : ''}`}
          value={formData.visit_date}
          onChange={(e) => handleInputChange('visit_date', e.target.value)}
          min={new Date().toISOString().split('T')[0]}
        />
        {errors.visit_date && <div className="invalid-feedback">{errors.visit_date}</div>}
      </div>

      <div className="col-md-6 mb-3">
        <label className="form-label">Expected Duration (minutes)</label>
        <select
          className="form-select"
          value={formData.expected_duration}
          onChange={(e) => handleInputChange('expected_duration', parseInt(e.target.value))}
        >
          <option value={60}>1 hour</option>
          <option value={120}>2 hours</option>
          <option value={240}>4 hours</option>
          <option value={480}>8 hours (Full day)</option>
          <option value={720}>12 hours</option>
        </select>
      </div>

      <div className="col-md-6 mb-3">
        <label className="form-label">Vehicle Number (if applicable)</label>
        <input
          type="text"
          className="form-control"
          value={formData.vehicle_number}
          onChange={(e) => handleInputChange('vehicle_number', e.target.value)}
          placeholder="License plate number"
        />
      </div>

      <div className="col-md-12 mb-3">
        <label className="form-label">Special Requirements</label>
        <textarea
          className="form-control"
          rows="3"
          value={formData.special_requirements}
          onChange={(e) => handleInputChange('special_requirements', e.target.value)}
          placeholder="Any special requirements or accessibility needs"
        />
      </div>
    </div>
  );

  const DocumentsPhotoStep = () => (
    <div className="row">
      {config.features.photoCapture && (
        <div className="col-md-12 mb-4">
          <label className="form-label">Photo *</label>
          <div className="border rounded p-4 text-center">
            {formData.photo ? (
              <div>
                <img
                  src={URL.createObjectURL(formData.photo)}
                  alt="Visitor photo"
                  className="rounded-circle mb-3"
                  width="120"
                  height="120"
                  style={{ objectFit: 'cover' }}
                />
                <div>
                  <button
                    type="button"
                    className="btn btn-outline-primary me-2"
                    onClick={handlePhotoCapture}
                  >
                    <i className="bi bi-camera me-1"></i>
                    Retake Photo
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <i className="bi bi-camera fs-1 text-muted mb-3"></i>
                <p className="text-muted mb-3">Take a photo for your visitor badge</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handlePhotoCapture}
                >
                  <i className="bi bi-camera me-1"></i>
                  Take Photo
                </button>
              </div>
            )}
            {errors.photo && <div className="text-danger mt-2">{errors.photo}</div>}
          </div>
        </div>
      )}

      {config.features.documentUpload && (
        <>
          <div className="col-md-6 mb-3">
            <label className="form-label">ID Document</label>
            <input
              type="file"
              className={`form-control ${errors.id_document ? 'is-invalid' : ''}`}
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => handleFileUpload('id_document', e.target.files[0])}
            />
            {formData.id_document && (
              <small className="text-success">
                <i className="bi bi-check-circle me-1"></i>
                {formData.id_document.name}
              </small>
            )}
            {errors.id_document && <div className="invalid-feedback">{errors.id_document}</div>}
          </div>

          <div className="col-md-6 mb-3">
            <label className="form-label">Authorization Letter (if required)</label>
            <input
              type="file"
              className="form-control"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => handleFileUpload('authorization_letter', e.target.files[0])}
            />
            {formData.authorization_letter && (
              <small className="text-success">
                <i className="bi bi-check-circle me-1"></i>
                {formData.authorization_letter.name}
              </small>
            )}
          </div>
        </>
      )}

      <div className="col-md-12">
        <div className="alert alert-info">
          <i className="bi bi-info-circle me-2"></i>
          <strong>Note:</strong> Your registration will be sent to your host for approval. 
          You will receive an email notification once approved with your QR code visitor badge.
        </div>
      </div>
    </div>
  );

  const SuccessStep = () => (
    <div className="text-center">
      <div className="mb-4">
        <i className="bi bi-check-circle-fill text-success" style={{ fontSize: '4rem' }}></i>
      </div>
      <h3 className="text-success mb-3">Registration Successful!</h3>
      <p className="lead mb-4">
        Your visitor registration has been submitted successfully.
      </p>
      
      {registrationId && (
        <div className="alert alert-success">
          <strong>Registration ID:</strong> {registrationId}
        </div>
      )}

      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card">
            <div className="card-body">
              <h5 className="card-title">What's Next?</h5>
              <div className="text-start">
                <div className="d-flex align-items-center mb-2">
                  <i className="bi bi-1-circle text-primary me-3"></i>
                  <span>Your host will receive an approval notification</span>
                </div>
                <div className="d-flex align-items-center mb-2">
                  <i className="bi bi-2-circle text-primary me-3"></i>
                  <span>You'll receive an email once approved</span>
                </div>
                <div className="d-flex align-items-center mb-2">
                  <i className="bi bi-3-circle text-primary me-3"></i>
                  <span>Your QR code badge will be included in the email</span>
                </div>
                <div className="d-flex align-items-center">
                  <i className="bi bi-4-circle text-primary me-3"></i>
                  <span>Present the QR code at the gate for entry</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <button
          className="btn btn-primary me-2"
          onClick={() => {
            setCurrentStep(1);
            setFormData({
              name: '', email: '', phone: '', company: '', id_number: '',
              purpose: '', host_id: '', tenant_id: '', visit_date: '', expected_duration: 240,
              vehicle_number: '', emergency_contact: '', special_requirements: '',
              id_document: null, authorization_letter: null, photo: null
            });
            setErrors({});
            setSubmitStatus(null);
            setRegistrationId(null);
          }}
        >
          Register Another Visitor
        </button>
        <button
          className="btn btn-outline-secondary"
          onClick={() => window.location.href = '/'}
        >
          Back to Home
        </button>
      </div>
    </div>
  );

  // Step Progress Component
  const StepProgress = () => (
    <div className="row mb-4">
      <div className="col">
        <div className="d-flex justify-content-between align-items-center">
          {[
            { step: 1, title: 'Personal Info', icon: 'bi-person' },
            { step: 2, title: 'Visit Details', icon: 'bi-calendar-event' },
            { step: 3, title: 'Documents', icon: 'bi-file-earmark' },
            { step: 4, title: 'Complete', icon: 'bi-check-circle' }
          ].map((item, index) => (
            <div key={item.step} className="d-flex flex-column align-items-center flex-fill">
              <div className={`rounded-circle d-flex align-items-center justify-content-center mb-2 ${
                currentStep >= item.step ? 'bg-primary text-white' : 'bg-light text-muted'
              }`} style={{ width: '50px', height: '50px' }}>
                <i className={item.icon}></i>
              </div>
              <small className={currentStep >= item.step ? 'text-primary fw-bold' : 'text-muted'}>
                {item.title}
              </small>
              {index < 3 && (
                <div className={`position-absolute ${
                  currentStep > item.step ? 'bg-primary' : 'bg-light'
                }`} style={{
                  height: '2px',
                  width: 'calc(25% - 25px)',
                  left: `${25 * index + 12.5}%`,
                  top: '25px',
                  zIndex: -1
                }}></div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card shadow">
            <div className="card-header bg-primary text-white">
              <h4 className="card-title mb-0">
                <i className="bi bi-person-plus me-2"></i>
                Visitor Registration
              </h4>
              <p className="card-text mb-0 opacity-75">
                Ethiopian IT Park Corporation - Pre-registration Portal
              </p>
            </div>
            
            <div className="card-body">
              <StepProgress />

              {errors.submit && (
                <div className="alert alert-danger">
                  <i className="bi bi-exclamation-triangle me-2"></i>
                  {errors.submit}
                </div>
              )}

              {currentStep === 1 && <PersonalInformationStep />}
              {currentStep === 2 && <VisitDetailsStep />}
              {currentStep === 3 && <DocumentsPhotoStep />}
              {currentStep === 4 && <SuccessStep />}

              {currentStep < 4 && (
                <div className="d-flex justify-content-between mt-4">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={prevStep}
                    disabled={currentStep === 1}
                  >
                    <i className="bi bi-arrow-left me-1"></i>
                    Previous
                  </button>

                  {currentStep < 3 ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={nextStep}
                    >
                      Next
                      <i className="bi bi-arrow-right ms-1"></i>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-success"
                      onClick={submitRegistration}
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                          Submitting...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-check-circle me-1"></i>
                          Submit Registration
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VisitorRegistration;
