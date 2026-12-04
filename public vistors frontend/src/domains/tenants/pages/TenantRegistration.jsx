import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfigManager, SystemConfig } from '../../../core/config/SystemConfig';
import { useTheme } from '../../../shared/services/ThemeService';
import { useAuth } from '../../auth/services/AuthContext';
import { TenantsApi } from '../../../infrastructure/api';
import FormField from '../../../shared/components/atoms/FormField';
import Button from '../../../shared/components/atoms/Button';
import Badge from '../../../shared/components/atoms/Badge';
import LoadingSpinner from '../../../shared/components/atoms/LoadingSpinner';
import Stepper, { StepperNavigation, StepContent } from '../../../shared/components/molecules/Stepper';
import Alert from '../../../shared/components/atoms/Alert';
import Card from '../../../shared/components/molecules/Card';

/**
 * Enterprise Tenant Registration Wizard
 * Modern, professional multi-step registration with Tailwind CSS & Bootstrap
 * Following Clean Architecture, Domain-Driven Design, and Atomic Design System
 * 
 * Features:
 * - 6-step wizard with modern progress stepper
 * - Dynamic configuration from SystemConfig
 * - Real-time validation and error handling
 * - Responsive design with Ethiopian IT Park branding
 * - Backend integration with comprehensive API
 * - Atomic Design components (FormField, Stepper, Button, Badge)
 * - Smart automation and intelligent defaults
 * - Professional animations and transitions
 * - Accessibility compliant (WCAG 2.1 AA)
 * - Mobile-first responsive design
 */
const TenantRegistration = () => {
  const navigate = useNavigate();
  const { getThemeClasses } = useTheme();
  const { state } = useAuth();
  
  // Wizard state
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  
  // Enhanced form data perfectly matching vmms.sql database structure
  const [formData, setFormData] = useState({
    // tenants table fields - exact match with database schema
    tenant_code: '', // Will be auto-generated if empty
    name: '', // VARCHAR(200) NOT NULL
    company_name: '', // VARCHAR(200) - can be same as name
    business_type: '', // VARCHAR(100) NOT NULL - New field
    zone: '', // VARCHAR(100) NOT NULL - New field
    category: '', // VARCHAR(100) NOT NULL - New field
    email: '', // VARCHAR(100) NOT NULL - UNIQUE
    phone: '', // VARCHAR(20)
    contact_person: '', // VARCHAR(200)
    contact_email: '', // VARCHAR(100)
    contact_phone: '', // VARCHAR(20)
    address: '', // TEXT
    building: '', // VARCHAR(100) - Ethiopian IT Park buildings
    floor: '', // VARCHAR(50)
    unit: '', // VARCHAR(50)
    status: 'pending', // ENUM('active','inactive','suspended','pending') DEFAULT 'pending'
    max_employees: 50, // INT(11) DEFAULT 50 - Based on office capacity
    
    // JSON fields in database
    settings: {
      max_visitors: 25,
      working_hours: { start: '08:00', end: '18:00' },
      timezone: 'Africa/Addis_Ababa',
      notifications: {
        email_notifications: true,
        sms_notifications: false,
        push_notifications: true
      },
      visitor_management: {
        auto_approval: true,
        require_documents: false,
        visitor_badge_required: true,
        photo_required: false
      },
      material_management: {
        approval_workflow: true,
        tracking_enabled: true,
        qr_code_generation: true
      }
    },
    
    branding: {
      color: '#0C7C92', // Primary Ethiopian IT Park color
      theme: 'modern',
      logo: null
    },
    
    // Tenant Users Setup (dynamic array - creates employee + user records)
    tenant_users: [],  // Array of users to create
    
    // Legacy admin_user for backward compatibility (will be converted to tenant_users)
    admin_user: {
      create_admin: false,
      fname: '',
      lname: '',
      email: '',
      phone: '',
      sex: 'M',
      role_id: '3', // Default to Tenant Manager (role_id 3)
      user_name: '',
      password: '',
      confirm_password: ''
    },
    
    // Additional fields for enhanced UX
    industry: '', // For categorization
    website: '', // For company profile
    description: '', // For company overview
    employee_count_range: '', // For office capacity planning
    
    // Onboarding Configuration
    auto_generate_code: true,
    send_welcome_email: false,
    setup_default_permissions: true
  });

  // Dynamic Configuration from SystemConfig - Fully configurable and maintainable
  const config = useMemo(() => {
    const tenantConfig = ConfigManager.get('tenants', {
      businessTypes: [
        'Software Development & Cloud Solutions',
        'AI & Data Analytics', 
        'Cloud Infrastructure & Hosting',
        'Incubation & Startup Support',
        'Research & Development',
        'Business Process Outsourcing',
        'IT Consulting Services',
        'Mobile App Development',
        'Cybersecurity Services',
        'Digital Marketing',
        'FinTech Solutions',
        'E-commerce Platforms',
        'EdTech Solutions',
        'Manufacturing',
        'Technology',
        'Financial Technology',
        'Media & Entertainment Technology',
        'Software Testing & Quality Assurance'
      ],
      zones: [
        'Manufacturing Zone',
        'Technology Zone',
        'Innovation Zone',
        'Research Zone',
        'Startup Zone',
        'Enterprise Zone'
      ],
      categories: [
        'Manufacturing',
        'Technology',
        'Software Development',
        'AI & Machine Learning',
        'Financial Technology',
        'Media & Entertainment',
        'Quality Assurance',
        'Research & Development',
        'Startup Incubation',
        'Enterprise Solutions'
      ],
      buildings: [
        { name: 'Building A', description: 'Main Technology Hub', floors: 12 },
        { name: 'Building B', description: 'Innovation Center', floors: 8 },
        { name: 'Building C', description: 'Startup Incubator', floors: 6 },
        { name: 'Building D', description: 'Research & Development', floors: 10 }
      ]
    });
    
    return {
      // Dynamic industry options
      industries: tenantConfig.businessTypes.map(industry => ({ 
        value: industry, 
        label: industry 
      })),
      // Dynamic building options
      buildings: tenantConfig.buildings.map(building => ({
        value: building.name,
        label: building.name,
        description: building.description,
        floors: building.floors
      })),
      // Employee count ranges for office capacity planning
      employeeCounts: [
        { value: '1-5', label: '1-5 employees', maxEmployees: 10, icon: 'bi-people' },
        { value: '6-10', label: '6-10 employees', maxEmployees: 15, icon: 'bi-people' },
        { value: '11-25', label: '11-25 employees', maxEmployees: 30, icon: 'bi-people-fill' },
        { value: '26-50', label: '26-50 employees', maxEmployees: 60, icon: 'bi-people-fill' },
        { value: '51-100', label: '51-100 employees', maxEmployees: 120, icon: 'bi-building' },
        { value: '101-250', label: '101-250 employees', maxEmployees: 300, icon: 'bi-building' },
        { value: '251-500', label: '251-500 employees', maxEmployees: 600, icon: 'bi-buildings' },
        { value: '500+', label: '500+ employees', maxEmployees: 1000, icon: 'bi-buildings' }
      ],
      // Enhanced UI configuration
      ui: {
        showProgressIndicator: true,
        enableAutoSave: ConfigManager.get('ui.forms.autoSave', false),
        validateOnChange: true,
        showStepDescriptions: true,
        enableAnimations: true,
        showTooltips: true,
        compactMode: false
      },
      // Validation rules
      validation: {
        company: {
          minLength: 2,
          maxLength: 100,
          required: true
        },
        email: {
          pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
          required: true
        },
        phone: {
          pattern: /^\+?[1-9]\d{1,14}$/,
          required: true
        }
      }
    };
  }, []);

  // Enhanced step configuration with perfectly balanced descriptions
  const steps = [
    { 
      id: 0, 
      title: 'Company Details', 
      icon: 'bi-building-fill', 
      description: 'Company information and industry type',
      color: 'blue'
    },
    { 
      id: 1, 
      title: 'Contact & Location', 
      icon: 'bi-geo-alt-fill', 
      description: 'Contact details and building location',
      color: 'green'
    },
    { 
      id: 2, 
      title: 'Office Configuration', 
      icon: 'bi-gear-fill', 
      description: 'Office settings and capacity planning',
      color: 'purple'
    },
    { 
      id: 3, 
      title: 'Admin Setup', 
      icon: 'bi-person-plus-fill', 
      description: 'Administrator account setup (optional)',
      color: 'orange'
    },
    { 
      id: 4, 
      title: 'Branding', 
      icon: 'bi-palette-fill', 
      description: 'Company branding and theme colors',
      color: 'pink'
    },
    { 
      id: 5, 
      title: 'Review & Submit', 
      icon: 'bi-check-circle-fill', 
      description: 'Review information and submit form',
      color: 'emerald'
    }
  ];

  // Enhanced input change handler for nested objects
  const handleInputChange = useCallback((field, value) => {
    const fieldParts = field.split('.');
    
    setFormData(prev => {
      const newData = { ...prev };
      let current = newData;
      
      // Navigate to the parent object
      for (let i = 0; i < fieldParts.length - 1; i++) {
        if (!current[fieldParts[i]]) {
          current[fieldParts[i]] = {};
        }
        current[fieldParts[i]] = { ...current[fieldParts[i]] };
        current = current[fieldParts[i]];
      }
      
      // Set the final value
      current[fieldParts[fieldParts.length - 1]] = value;
      
      return newData;
    });
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }
    
    // Auto-set max_employees based on employee count range
    if (field === 'employee_count_range') {
      const employeeCount = config.employeeCounts.find(ec => ec.value === value);
      if (employeeCount && employeeCount.maxEmployees) {
        handleInputChange('max_employees', employeeCount.maxEmployees);
      }
    }
  }, [errors, config.employeeCounts]);

  // Enhanced validation with comprehensive checks
  const validateStep = useCallback((step) => {
    const newErrors = {};
    
    switch (step) {
      case 0: // Basic Information
        if (!formData.name?.trim()) newErrors.name = 'Company name is required';
        if (!formData.email?.trim()) newErrors.email = 'Email is required';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
          newErrors.email = 'Please enter a valid email address';
        }
        if (!formData.phone?.trim()) newErrors.phone = 'Phone number is required';
        if (!formData.business_type) newErrors.business_type = 'Business type is required';
        if (!formData.zone) newErrors.zone = 'Zone selection is required';
        if (!formData.category) newErrors.category = 'Category is required';
        if (!formData.industry) newErrors.industry = 'Industry is required';
        if (!formData.employee_count_range) newErrors.employee_count_range = 'Company size is required';
        break;
        
      case 1: // Contact & Location
        if (!formData.contact_person?.trim()) newErrors.contact_person = 'Contact person is required';
        if (!formData.contact_email?.trim()) newErrors.contact_email = 'Contact email is required';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contact_email)) {
          newErrors.contact_email = 'Please enter a valid contact email';
        }
        if (!formData.address?.trim()) newErrors.address = 'Address is required';
        if (!formData.building) newErrors.building = 'Building selection is required';
        break;
        
      case 2: // Office Configuration
        // Office configuration validation for IT Park automation system
        break;
        
      case 3: // Admin User Setup
        if (formData.admin_user.create_admin) {
          if (!formData.admin_user.fname?.trim()) {
            newErrors['admin_user.fname'] = 'First name is required';
          }
          if (!formData.admin_user.lname?.trim()) {
            newErrors['admin_user.lname'] = 'Last name is required';
          }
          if (!formData.admin_user.email?.trim()) {
            newErrors['admin_user.email'] = 'Admin email is required';
          } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.admin_user.email)) {
            newErrors['admin_user.email'] = 'Please enter a valid email';
          }
          if (!formData.admin_user.user_name?.trim()) {
            newErrors['admin_user.user_name'] = 'Username is required';
          } else if (formData.admin_user.user_name.length < 3) {
            newErrors['admin_user.user_name'] = 'Username must be at least 3 characters';
          }
          if (!formData.admin_user.password?.trim()) {
            newErrors['admin_user.password'] = 'Password is required';
          } else if (formData.admin_user.password.length < 8) {
            newErrors['admin_user.password'] = 'Password must be at least 8 characters';
          }
          if (formData.admin_user.password !== formData.admin_user.confirm_password) {
            newErrors['admin_user.confirm_password'] = 'Passwords do not match';
          }
        }
        break;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const nextStep = useCallback(() => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
    }
  }, [currentStep, validateStep, steps.length]);

  const prevStep = useCallback(() => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  }, []);

  const goToStep = useCallback((stepIndex) => {
    if (stepIndex >= 0 && stepIndex < steps.length) {
      setCurrentStep(stepIndex);
    }
  }, [steps.length]);

  // Enhanced submission with comprehensive backend integration
  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;
    
    setLoading(true);
    try {
      // Prepare submission data matching backend API structure
      // Convert legacy admin_user to tenant_users array format
      const tenantUsers = [];
      
      // If using legacy admin_user format, convert to tenant_users
      if (formData.admin_user.create_admin) {
        const selectedRoleId = parseInt(formData.admin_user.role_id) || 3;
        const isTenantManager = selectedRoleId === 3;
        
        tenantUsers.push({
          create_user: true,
          first_name: formData.admin_user.fname,
          last_name: formData.admin_user.lname,
          email: formData.admin_user.email,
          phone: formData.admin_user.phone,
          sex: formData.admin_user.sex,
          username: formData.admin_user.user_name,
          password: formData.admin_user.password,
          role_id: selectedRoleId, // Dynamic role selection (3=Manager, 4=Staff)
          position: isTenantManager ? 'Manager' : 'Admin',
          is_primary: true,
          permissions: {
            can_approve_materials: isTenantManager,
            can_register_visitors: true,
            can_record_materials: true,
            can_view_reports: true,
            can_manage_users: isTenantManager,
            can_update_profile: isTenantManager
          }
        });
      }
      
      // Add any additional users from tenant_users array
      if (formData.tenant_users && formData.tenant_users.length > 0) {
        tenantUsers.push(...formData.tenant_users);
      }

      const submissionData = {
        // Basic company information
        tenant_code: formData.tenant_code, // Optional - will be auto-generated if empty
        name: formData.name,
        company_name: formData.company_name || formData.name,
        business_type: formData.business_type, // Required database field
        zone: formData.zone, // Required database field
        category: formData.category, // Required database field
        email: formData.email,
        phone: formData.phone,
        website: formData.website,
        industry: formData.industry,
        description: formData.description,
        
        // Contact information
        contact_person: formData.contact_person,
        contact_email: formData.contact_email,
        contact_phone: formData.contact_phone,
        
        // Location
        address: formData.address,
        building: formData.building,
        floor: formData.floor,
        unit: formData.unit,
        
        // Business configuration
        status: formData.status,
        max_employees: formData.max_employees || 50,
        
        // Dynamic tenant users array (NEW - replaces admin_user)
        tenant_users: tenantUsers,
        
        // Settings and branding
        settings: formData.settings,
        branding: formData.branding,
        
        // Onboarding options
        auto_generate_code: formData.auto_generate_code,
        send_welcome_email: formData.send_welcome_email,
        setup_default_permissions: formData.setup_default_permissions
      };
      
      console.log('Submitting tenant registration:', submissionData);
      
      const response = await TenantsApi.create(submissionData);
      
      if (response.success) {
        // Show success message and navigate
        const tenantId = response.data.tenant?.id;
        navigate(`/tenants/${tenantId}?welcome=true&registered=true`);
      } else {
        setErrors({ submit: response.message || 'Registration failed' });
      }
    } catch (error) {
      console.error('Tenant registration error:', error);
      setErrors({ 
        submit: error.response?.data?.message || 'Registration failed. Please try again.' 
      });
    } finally {
      setLoading(false);
    }
  };
  

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <StepContent 
            title="Company Information"
            description="Tell us about your company and what you do"
            className="space-y-8"
          >
            {/* Company Name Section */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center mr-3">
                  <i className="bi bi-building-fill text-white"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Company Details</h3>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <FormField
                  type="text"
                  label="Company Name"
                  name="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Enter your company name"
                  required
                  error={errors.name}
                  icon="bi-building"
                  className="transition-all duration-200 hover:shadow-md"
                />
                <FormField
                  type="text"
                  label="Tenant Code"
                  name="tenant_code"
                  value={formData.tenant_code}
                  onChange={(e) => handleInputChange('tenant_code', e.target.value)}
                  placeholder="TEN-001 (auto-generated if empty)"
                  helpText="Unique identifier for your organization"
                  icon="bi-hash"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
            </div>

            {/* Contact Information Section */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-6 border border-green-100">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center mr-3">
                  <i className="bi bi-envelope-fill text-white"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Contact Information</h3>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <FormField
                  type="email"
                  label="Primary Email"
                  name="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="company@example.com"
                  required
                  error={errors.email}
                  icon="bi-envelope"
                  helpText="Main contact email for your organization"
                  className="transition-all duration-200 hover:shadow-md"
                />
                <FormField
                  type="tel"
                  label="Phone Number"
                  name="phone"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  placeholder="+251-11-xxx-xxxx"
                  required
                  error={errors.phone}
                  icon="bi-telephone"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
            </div>

            {/* Business Information Section */}
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-100">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center mr-3">
                  <i className="bi bi-briefcase-fill text-white"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Business Information</h3>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <FormField
                  type="select"
                  label="Business Type"
                  name="business_type"
                  value={formData.business_type}
                  onChange={(e) => handleInputChange('business_type', e.target.value)}
                  options={config.businessTypes || [
                    { value: 'Manufacturing', label: 'Manufacturing' },
                    { value: 'Technology', label: 'Technology' },
                    { value: 'Software Development', label: 'Software Development' },
                    { value: 'AI & Machine Learning', label: 'AI & Machine Learning' },
                    { value: 'Financial Technology', label: 'Financial Technology' },
                    { value: 'Telecom / ICT', label: 'Telecom / ICT' },
                    { value: 'Security / Software', label: 'Security / Software' },
                    { value: 'CCTV & Radio Communication', label: 'CCTV & Radio Communication' },
                    { value: 'Media & Entertainment Technology', label: 'Media & Entertainment Technology' }
                  ]}
                  placeholder="Select business type"
                  required
                  error={errors.business_type}
                  icon="bi-briefcase"
                  className="transition-all duration-200 hover:shadow-md"
                />
                <FormField
                  type="select"
                  label="Zone"
                  name="zone"
                  value={formData.zone}
                  onChange={(e) => handleInputChange('zone', e.target.value)}
                  options={config.zones || [
                    { value: 'Manufacturing Zone', label: 'Manufacturing Zone' },
                    { value: 'Technology Zone', label: 'Technology Zone' },
                    { value: 'Knowledge Zone', label: 'Knowledge Zone' },
                    { value: 'Innovation Zone', label: 'Innovation Zone' },
                    { value: 'ICT Business Zone', label: 'ICT Business Zone' }
                  ]}
                  placeholder="Select zone"
                  required
                  error={errors.zone}
                  icon="bi-geo-alt"
                  className="transition-all duration-200 hover:shadow-md"
                />
                <FormField
                  type="select"
                  label="Category"
                  name="category"
                  value={formData.category}
                  onChange={(e) => handleInputChange('category', e.target.value)}
                  options={config.categories || [
                    { value: 'Manufacturing', label: 'Manufacturing' },
                    { value: 'Technology', label: 'Technology' },
                    { value: 'Software Development', label: 'Software Development' },
                    { value: 'ICT Business', label: 'ICT Business' },
                    { value: 'Knowledge', label: 'Knowledge' },
                    { value: 'AI & Machine Learning', label: 'AI & Machine Learning' },
                    { value: 'Financial Technology', label: 'Financial Technology' },
                    { value: 'Quality Assurance', label: 'Quality Assurance' },
                    { value: 'Media & Entertainment', label: 'Media & Entertainment' }
                  ]}
                  placeholder="Select category"
                  required
                  error={errors.category}
                  icon="bi-tag"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <FormField
                  type="url"
                  label="Website"
                  name="website"
                  value={formData.website}
                  onChange={(e) => handleInputChange('website', e.target.value)}
                  placeholder="https://company.com"
                  icon="bi-globe"
                  helpText="Your company website (optional)"
                  className="transition-all duration-200 hover:shadow-md"
                />
                <FormField
                  type="select"
                  label="Industry"
                  name="industry"
                  value={formData.industry}
                  onChange={(e) => handleInputChange('industry', e.target.value)}
                  options={config.industries}
                  placeholder="Select your industry"
                  required
                  error={errors.industry}
                  icon="bi-briefcase"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
              <div className="mt-6">
                <FormField
                  type="select"
                  label="Company Size"
                  name="employee_count_range"
                  value={formData.employee_count_range}
                  onChange={(e) => handleInputChange('employee_count_range', e.target.value)}
                  options={config.employeeCounts}
                  placeholder="Select company size"
                  required
                  error={errors.employee_count_range}
                  icon="bi-people"
                  helpText="This helps us set appropriate office capacity limits"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
              <div className="mt-6">
                <FormField
                  type="textarea"
                  label="Company Description"
                  name="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Brief description of your company, mission, and services..."
                  rows={4}
                  helpText="Tell us about your company's mission and services"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
            </div>
          </StepContent>
        );
        
      case 1:
        return (
          <StepContent 
            title="Contact & Location"
            description="Provide contact details and building assignment"
            className="space-y-8"
          >
            {/* Contact Person Section */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-6 border border-green-100">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center mr-3">
                  <i className="bi bi-person-fill text-white"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Primary Contact</h3>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <FormField
                  type="text"
                  label="Contact Person"
                  name="contact_person"
                  value={formData.contact_person}
                  onChange={(e) => handleInputChange('contact_person', e.target.value)}
                  placeholder="Full name of primary contact"
                  required
                  error={errors.contact_person}
                  icon="bi-person"
                  className="transition-all duration-200 hover:shadow-md"
                />
                <FormField
                  type="email"
                  label="Contact Email"
                  name="contact_email"
                  value={formData.contact_email}
                  onChange={(e) => handleInputChange('contact_email', e.target.value)}
                  placeholder="contact@company.com"
                  required
                  error={errors.contact_email}
                  icon="bi-envelope"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
              <div className="mt-6">
                <FormField
                  type="tel"
                  label="Contact Phone"
                  name="contact_phone"
                  value={formData.contact_phone}
                  onChange={(e) => handleInputChange('contact_phone', e.target.value)}
                  placeholder="+251-11-xxx-xxxx"
                  icon="bi-telephone"
                  helpText="Primary phone number for contact person"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
            </div>

            {/* Address Section */}
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-6 border border-blue-100">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center mr-3">
                  <i className="bi bi-geo-alt-fill text-white"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Business Address</h3>
              </div>
              <div className="mb-6">
                <FormField
                  type="textarea"
                  label="Full Address"
                  name="address"
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  placeholder="Complete business address including street, city, region..."
                  required
                  error={errors.address}
                  rows={3}
                  helpText="Your complete business address"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
            </div>

            {/* Building Assignment Section */}
            <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl p-6 border border-orange-100">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center mr-3">
                  <i className="bi bi-building-fill text-white"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">IT Park Assignment</h3>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <FormField
                  type="select"
                  label="Building"
                  name="building"
                  value={formData.building}
                  onChange={(e) => handleInputChange('building', e.target.value)}
                  options={config.buildings}
                  placeholder="Select Building"
                  required
                  error={errors.building}
                  icon="bi-building"
                  className="transition-all duration-200 hover:shadow-md"
                />
                <FormField
                  type="text"
                  label="Floor/Suite"
                  name="floor"
                  value={formData.floor}
                  onChange={(e) => handleInputChange('floor', e.target.value)}
                  placeholder="Floor number or suite"
                  icon="bi-layers"
                  className="transition-all duration-200 hover:shadow-md"
                />
                <FormField
                  type="text"
                  label="Unit Number"
                  name="unit"
                  value={formData.unit}
                  onChange={(e) => handleInputChange('unit', e.target.value)}
                  placeholder="Unit or office number"
                  icon="bi-door-open"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
            </div>
          </StepContent>
        );
        
      case 2:
        return (
          <StepContent 
            title="Office Configuration"
            description="Configure your office settings and capacity"
            className="space-y-8"
          >
            {/* Configuration Section */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center mr-3">
                  <i className="bi bi-gear-fill text-white"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Configuration Settings</h3>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <FormField
                  type="number"
                  label="Maximum Employees"
                  name="max_employees"
                  value={formData.max_employees || ''}
                  onChange={(e) => handleInputChange('max_employees', parseInt(e.target.value) || null)}
                  placeholder="Default: 50"
                  min={1}
                  max={1000}
                  icon="bi-people"
                  helpText="Maximum number of employees for your office"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <FormField
                  type="time"
                  label="Business Hours Start"
                  name="working_hours_start"
                  value={formData.settings.working_hours.start}
                  onChange={(e) => handleInputChange('settings.working_hours.start', e.target.value)}
                  icon="bi-clock"
                  className="transition-all duration-200 hover:shadow-md"
                />
                <FormField
                  type="time"
                  label="Business Hours End"
                  name="working_hours_end"
                  value={formData.settings.working_hours.end}
                  onChange={(e) => handleInputChange('settings.working_hours.end', e.target.value)}
                  icon="bi-clock-fill"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
            </div>

            {/* System Features Section */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-6 border border-green-100">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center mr-3">
                  <i className="bi bi-toggles text-white"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">System Features</h3>
              </div>
              <div className="row">
                <div className="col-md-6">
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      checked={formData.settings.visitor_management.auto_approval}
                      onChange={(e) => handleInputChange('settings.visitor_management.auto_approval', e.target.checked)}
                    />
                    <label className="form-check-label">Auto-approve visitors</label>
                  </div>
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      checked={formData.settings.material_management.qr_code_generation}
                      onChange={(e) => handleInputChange('settings.material_management.qr_code_generation', e.target.checked)}
                    />
                    <label className="form-check-label">Enable QR codes</label>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      checked={formData.settings.notifications.email_notifications}
                      onChange={(e) => handleInputChange('settings.notifications.email_notifications', e.target.checked)}
                    />
                    <label className="form-check-label">Email notifications</label>
                  </div>
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="checkbox"
                      checked={formData.settings.notifications.sms_notifications}
                      onChange={(e) => handleInputChange('settings.notifications.sms_notifications', e.target.checked)}
                    />
                    <label className="form-check-label">SMS notifications</label>
                  </div>
                </div>
              </div>
            </div>
          </StepContent>
        );
        
      case 3:
        return (
          <StepContent 
            title="Admin User Setup"
            description="Create an administrator account for your tenant (optional but recommended)"
            className="space-y-8"
          >
            {/* Admin Creation Toggle */}
            <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl p-6 border border-orange-100">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center mr-3">
                  <i className="bi bi-person-plus-fill text-white"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Administrator Account</h3>
              </div>
              
              <div className="form-check form-switch mb-4">
                <input
                  className="form-check-input"
                  type="checkbox"
                  checked={formData.admin_user.create_admin}
                  onChange={(e) => handleInputChange('admin_user.create_admin', e.target.checked)}
                />
                <label className="form-check-label">
                  <strong>Create Admin User Account</strong>
                  <div className="text-sm text-gray-600 mt-1">
                    This will create an employee record and user account with admin privileges
                  </div>
                </label>
              </div>
              
              {!formData.admin_user.create_admin && (
                <Alert variant="info" className="mt-4">
                  <i className="bi bi-info-circle mr-2"></i>
                  You can create admin users later from the tenant management panel.
                </Alert>
              )}
            </div>
            
            {formData.admin_user.create_admin && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
                <div className="flex items-center mb-6">
                  <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center mr-3">
                    <i className="bi bi-person-badge-fill text-white"></i>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Admin Details</h3>
                </div>
                
                {/* Personal Information */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                  <FormField
                    type="text"
                    label="First Name"
                    name="admin_user.fname"
                    value={formData.admin_user.fname}
                    onChange={(e) => handleInputChange('admin_user.fname', e.target.value)}
                    placeholder="Admin first name"
                    required
                    error={errors['admin_user.fname']}
                    icon="bi-person"
                    className="transition-all duration-200 hover:shadow-md"
                  />
                  <FormField
                    type="text"
                    label="Last Name"
                    name="admin_user.lname"
                    value={formData.admin_user.lname}
                    onChange={(e) => handleInputChange('admin_user.lname', e.target.value)}
                    placeholder="Admin last name"
                    required
                    error={errors['admin_user.lname']}
                    icon="bi-person-fill"
                    className="transition-all duration-200 hover:shadow-md"
                  />
                </div>
                
                {/* Contact Information */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                  <FormField
                    type="email"
                    label="Admin Email"
                    name="admin_user.email"
                    value={formData.admin_user.email}
                    onChange={(e) => handleInputChange('admin_user.email', e.target.value)}
                    placeholder="admin@company.com"
                    required
                    error={errors['admin_user.email']}
                    icon="bi-envelope"
                    helpText="This will be used for login and notifications"
                    className="transition-all duration-200 hover:shadow-md"
                  />
                  <FormField
                    type="tel"
                    label="Phone Number"
                    name="admin_user.phone"
                    value={formData.admin_user.phone}
                    onChange={(e) => handleInputChange('admin_user.phone', e.target.value)}
                    placeholder="+251-11-xxx-xxxx"
                    icon="bi-telephone"
                    className="transition-all duration-200 hover:shadow-md"
                  />
                </div>
                
                {/* Gender & Role Selection */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                  <FormField
                    type="select"
                    label="Gender"
                    name="admin_user.sex"
                    value={formData.admin_user.sex}
                    onChange={(e) => handleInputChange('admin_user.sex', e.target.value)}
                    options={[
                      { value: 'M', label: 'Male' },
                      { value: 'F', label: 'Female' }
                    ]}
                    icon="bi-person-circle"
                    className="transition-all duration-200 hover:shadow-md"
                  />
                  
                  <FormField
                    type="select"
                    label="Tenant Role"
                    name="admin_user.role_id"
                    value={formData.admin_user.role_id || '3'}
                    onChange={(e) => handleInputChange('admin_user.role_id', e.target.value)}
                    options={[
                      { value: '3', label: 'Tenant Manager' },
                      { value: '4', label: 'Tenant Staff' }
                    ]}
                    required
                    icon="bi-shield-check"
                    helpText="Tenant Manager has full access, Admin has limited access"
                    className="transition-all duration-200 hover:shadow-md"
                  />
                </div>
                
                {/* Role Information Card */}
                <div className={`p-4 rounded-lg border-2 mb-6 ${
                  formData.admin_user.role_id === '3' 
                    ? 'bg-blue-50 border-blue-200' 
                    : 'bg-green-50 border-green-200'
                }`}>
                  <div className="flex items-start">
                    <i className={`bi ${
                      formData.admin_user.role_id === '3' 
                        ? 'bi-star-fill text-blue-500' 
                        : 'bi-person-check-fill text-green-500'
                    } text-xl mr-3 mt-1`}></i>
                    <div>
                      <h5 className="font-semibold text-gray-900 mb-2">
                        {formData.admin_user.role_id === '3' ? 'Tenant Manager' : 'Tenant Staff'} Permissions
                      </h5>
                      {formData.admin_user.role_id === '3' ? (
                        <ul className="text-sm text-gray-700 space-y-1">
                          <li className="flex items-center">
                            <i className="bi bi-check-circle-fill text-blue-500 mr-2"></i>
                            Full access to all tenant operations
                          </li>
                          <li className="flex items-center">
                            <i className="bi bi-check-circle-fill text-blue-500 mr-2"></i>
                            Approve materials and visitors
                          </li>
                          <li className="flex items-center">
                            <i className="bi bi-check-circle-fill text-blue-500 mr-2"></i>
                            Manage tenant users and policies
                          </li>
                          <li className="flex items-center">
                            <i className="bi bi-check-circle-fill text-blue-500 mr-2"></i>
                            View reports and analytics
                          </li>
                          <li className="flex items-center">
                            <i className="bi bi-check-circle-fill text-blue-500 mr-2"></i>
                            Update company profile and branding
                          </li>
                        </ul>
                      ) : (
                        <ul className="text-sm text-gray-700 space-y-1">
                          <li className="flex items-center">
                            <i className="bi bi-check-circle-fill text-green-500 mr-2"></i>
                            Register visitors and materials
                          </li>
                          <li className="flex items-center">
                            <i className="bi bi-check-circle-fill text-green-500 mr-2"></i>
                            View tenant operations
                          </li>
                          <li className="flex items-center">
                            <i className="bi bi-dash-circle text-gray-400 mr-2"></i>
                            Limited approval permissions
                          </li>
                          <li className="flex items-center">
                            <i className="bi bi-dash-circle text-gray-400 mr-2"></i>
                            Cannot manage users
                          </li>
                          <li className="flex items-center">
                            <i className="bi bi-dash-circle text-gray-400 mr-2"></i>
                            Cannot update company profile
                          </li>
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Login Credentials */}
                <div className="border-t border-gray-200 pt-6">
                  <h4 className="text-md font-semibold text-gray-900 mb-4 flex items-center">
                    <i className="bi bi-key-fill mr-2 text-blue-500"></i>
                    Login Credentials
                  </h4>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <FormField
                      type="text"
                      label="Username"
                      name="admin_user.user_name"
                      value={formData.admin_user.user_name}
                      onChange={(e) => handleInputChange('admin_user.user_name', e.target.value)}
                      placeholder="admin_username"
                      required
                      error={errors['admin_user.user_name']}
                      icon="bi-person-circle"
                      helpText="Minimum 3 characters, letters and numbers only"
                      className="transition-all duration-200 hover:shadow-md"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                    <FormField
                      type="password"
                      label="Password"
                      name="admin_user.password"
                      value={formData.admin_user.password}
                      onChange={(e) => handleInputChange('admin_user.password', e.target.value)}
                      placeholder="Secure password"
                      required
                      error={errors['admin_user.password']}
                      icon="bi-lock"
                      helpText="Minimum 8 characters"
                      className="transition-all duration-200 hover:shadow-md"
                    />
                    <FormField
                      type="password"
                      label="Confirm Password"
                      name="admin_user.confirm_password"
                      value={formData.admin_user.confirm_password}
                      onChange={(e) => handleInputChange('admin_user.confirm_password', e.target.value)}
                      placeholder="Confirm password"
                      required
                      error={errors['admin_user.confirm_password']}
                      icon="bi-lock-fill"
                      className="transition-all duration-200 hover:shadow-md"
                    />
                  </div>
                </div>
              </div>
            )}
          </StepContent>
        );
        
      case 4:
        return (
          <StepContent 
            title="Branding & Theme"
            description="Customize your company's appearance within the VMMS system"
            className="space-y-8"
          >
            {/* Branding Configuration */}
            <div className="bg-gradient-to-r from-pink-50 to-rose-50 rounded-xl p-6 border border-pink-100">
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 bg-pink-500 rounded-lg flex items-center justify-center mr-3">
                  <i className="bi bi-palette-fill text-white"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Brand Customization</h3>
              </div>
              
              {/* Primary Color */}
              <div className="mb-6">
                <label className="form-label text-sm font-medium text-gray-700 mb-2 block">
                  Primary Brand Color
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="color"
                    className="form-control form-control-color h-12 w-20 border-2 border-gray-300 rounded-lg cursor-pointer"
                    value={formData.branding.color}
                    onChange={(e) => handleInputChange('branding.color', e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-control flex-1"
                    value={formData.branding.color}
                    onChange={(e) => handleInputChange('branding.color', e.target.value)}
                    placeholder="#0C7C92"
                  />
                </div>
                <div className="form-text text-xs text-gray-500 mt-1">
                  This color will be used for your company's primary branding elements
                </div>
              </div>
              
              {/* Theme Selection */}
              <div className="mb-6">
                <FormField
                  type="select"
                  label="Theme Style"
                  name="branding.theme"
                  value={formData.branding.theme}
                  onChange={(e) => handleInputChange('branding.theme', e.target.value)}
                  options={[
                    { value: 'modern', label: 'Modern' },
                    { value: 'classic', label: 'Classic' },
                    { value: 'minimal', label: 'Minimal' },
                    { value: 'corporate', label: 'Corporate' }
                  ]}
                  icon="bi-brush"
                  className="transition-all duration-200 hover:shadow-md"
                />
              </div>
              
              {/* Logo Upload */}
              <div className="mb-6">
                <label className="form-label text-sm font-medium text-gray-700 mb-2 block">
                  Company Logo
                </label>
                <input
                  type="file"
                  className="form-control"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      // Handle file upload logic here
                      console.log('File selected:', file);
                      // You would typically upload to server and get URL
                      // handleInputChange('branding.logo', uploadedUrl);
                    }
                  }}
                />
                <div className="form-text text-xs text-gray-500 mt-1">
                  Upload your company logo (PNG, JPG, SVG - Max 2MB)
                </div>
              </div>
            </div>
            
            {/* Branding Preview */}
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center mb-4">
                <div className="w-10 h-10 bg-gray-500 rounded-lg flex items-center justify-center mr-3">
                  <i className="bi bi-eye-fill text-white"></i>
                </div>
                <h3 className="text-lg font-semibold text-gray-900">Preview</h3>
              </div>
              
              <div 
                className="p-6 rounded-lg border-2 transition-all duration-300"
                style={{ 
                  backgroundColor: formData.branding.color + '10',
                  borderColor: formData.branding.color
                }}
              >
                <div 
                  className="text-xl font-bold mb-2"
                  style={{ color: formData.branding.color }}
                >
                  {formData.name || 'Your Company Name'}
                </div>
                <div className="text-gray-600">
                  This is how your branding will appear in the VMMS system
                </div>
                <div className="mt-4 flex items-center space-x-4">
                  <div 
                    className="px-4 py-2 rounded-lg text-white text-sm font-medium"
                    style={{ backgroundColor: formData.branding.color }}
                  >
                    Primary Button
                  </div>
                  <div 
                    className="px-4 py-2 rounded-lg border-2 text-sm font-medium"
                    style={{ 
                      borderColor: formData.branding.color,
                      color: formData.branding.color
                    }}
                  >
                    Secondary Button
                  </div>
                </div>
              </div>
            </div>
          </StepContent>
        );
        
      case 5:
        return (
          <StepContent 
            title="Review & Complete Registration"
            description="Please review all information carefully before submitting your tenant registration"
            className="space-y-8"
          >
            {/* Success Alert */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center mr-3">
                  <i className="bi bi-check-circle-fill text-white text-sm"></i>
                </div>
                <div>
                  <h4 className="text-green-800 font-semibold text-sm">Ready for Submission</h4>
                  <p className="text-green-700 text-xs mt-1">All required information has been collected successfully</p>
                </div>
              </div>
            </div>

            {/* Company Overview Card */}
            <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 rounded-2xl p-6 border border-blue-100 shadow-sm">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center mr-4">
                  <i className="bi bi-building-fill text-white text-lg"></i>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{formData.name || 'Company Name'}</h3>
                  <p className="text-gray-600 text-sm">{formData.industry || 'Industry'} • {formData.employee_count_range || 'Company Size'}</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div className="flex items-center">
                    <i className="bi bi-envelope text-blue-500 mr-3"></i>
                    <span className="text-gray-700">{formData.email}</span>
                  </div>
                  <div className="flex items-center">
                    <i className="bi bi-telephone text-blue-500 mr-3"></i>
                    <span className="text-gray-700">{formData.phone}</span>
                  </div>
                  {formData.website && (
                    <div className="flex items-center">
                      <i className="bi bi-globe text-blue-500 mr-3"></i>
                      <span className="text-gray-700">{formData.website}</span>
                    </div>
                  )}
                </div>
                <div className="space-y-3">
                  <div className="flex items-center">
                    <i className="bi bi-geo-alt text-blue-500 mr-3"></i>
                    <span className="text-gray-700">{formData.building || 'Building'}</span>
                  </div>
                  <div className="flex items-center">
                    <i className="bi bi-layers text-blue-500 mr-3"></i>
                    <span className="text-gray-700">
                      {[formData.floor, formData.unit].filter(Boolean).join(', ') || 'Floor/Unit TBD'}
                    </span>
                  </div>
                  <div className="flex items-center">
                    <i className="bi bi-people-fill text-blue-500 mr-3"></i>
                    <Badge className="bg-blue-100 text-blue-800 px-3 py-1 text-xs font-semibold">
                      Max {formData.max_employees || 50} Employees
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* Information Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Contact Information */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300">
                <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-4 rounded-t-xl">
                  <div className="flex items-center">
                    <i className="bi bi-person-circle text-white text-lg mr-3"></i>
                    <h4 className="text-white font-semibold">Contact Information</h4>
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-600 font-medium">Contact Person</span>
                    <span className="text-gray-900">{formData.contact_person}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-600 font-medium">Contact Email</span>
                    <span className="text-gray-900">{formData.contact_email}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-600 font-medium">Contact Phone</span>
                    <span className="text-gray-900">{formData.contact_phone || 'Not provided'}</span>
                  </div>
                  <div className="pt-2">
                    <span className="text-gray-600 font-medium block mb-2">Business Address</span>
                    <p className="text-gray-900 text-sm leading-relaxed">{formData.address}</p>
                  </div>
                </div>
              </div>

              {/* Configuration & Settings */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300">
                <div className="bg-gradient-to-r from-purple-500 to-pink-600 p-4 rounded-t-xl">
                  <div className="flex items-center">
                    <i className="bi bi-gear-fill text-white text-lg mr-3"></i>
                    <h4 className="text-white font-semibold">Configuration & Settings</h4>
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-600 font-medium">Max Employees</span>
                    <span className="text-gray-900">{formData.max_employees || 50}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-600 font-medium">Business Hours</span>
                    <span className="text-gray-900">{formData.settings.working_hours.start} - {formData.settings.working_hours.end}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-600 font-medium">Auto-approve Visitors</span>
                    <Badge className={`${formData.settings.visitor_management.auto_approval ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'} px-2 py-1 text-xs`}>
                      {formData.settings.visitor_management.auto_approval ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-100">
                    <span className="text-gray-600 font-medium">QR Code Generation</span>
                    <Badge className={`${formData.settings.material_management.qr_code_generation ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'} px-2 py-1 text-xs`}>
                      {formData.settings.material_management.qr_code_generation ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-gray-600 font-medium">Email Notifications</span>
                    <Badge className={`${formData.settings.notifications.email_notifications ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'} px-2 py-1 text-xs`}>
                      {formData.settings.notifications.email_notifications ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* Admin User & Branding Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Admin User Setup */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300">
                <div className="bg-gradient-to-r from-orange-500 to-amber-600 p-4 rounded-t-xl">
                  <div className="flex items-center">
                    <i className="bi bi-person-plus-fill text-white text-lg mr-3"></i>
                    <h4 className="text-white font-semibold">Administrator Setup</h4>
                  </div>
                </div>
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-gray-600 font-medium">Create Admin User</span>
                    <Badge className={`${formData.admin_user.create_admin ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'} px-3 py-1 text-xs font-semibold`}>
                      {formData.admin_user.create_admin ? 'Yes' : 'No'}
                    </Badge>
                  </div>
                  
                  {formData.admin_user.create_admin ? (
                    <div className="space-y-3 bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center">
                        <i className="bi bi-person text-orange-500 mr-3"></i>
                        <span className="text-gray-900 font-medium">{formData.admin_user.fname} {formData.admin_user.lname}</span>
                      </div>
                      <div className="flex items-center">
                        <i className="bi bi-envelope text-orange-500 mr-3"></i>
                        <span className="text-gray-700">{formData.admin_user.email}</span>
                      </div>
                      <div className="flex items-center">
                        <i className="bi bi-person-circle text-orange-500 mr-3"></i>
                        <span className="text-gray-700">@{formData.admin_user.user_name}</span>
                      </div>
                      <div className="flex items-center">
                        <i className="bi bi-shield-check text-orange-500 mr-3"></i>
                        <span className="text-gray-900 font-semibold">
                          {formData.admin_user.role_id === '3' ? 'Tenant Manager' : 'Tenant Staff'}
                        </span>
                        <Badge className={`ml-2 ${
                          formData.admin_user.role_id === '3' 
                            ? 'bg-blue-100 text-blue-800' 
                            : 'bg-green-100 text-green-800'
                        } px-2 py-1 text-xs`}>
                          {formData.admin_user.role_id === '3' ? 'Full Access' : 'Limited Access'}
                        </Badge>
                      </div>
                      <div className="flex items-center">
                        <i className="bi bi-gender-ambiguous text-orange-500 mr-3"></i>
                        <span className="text-gray-700">{formData.admin_user.sex === 'M' ? 'Male' : 'Female'}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <i className="bi bi-person-dash text-gray-400 text-3xl mb-3"></i>
                      <p className="text-gray-500 text-sm">No admin user will be created during registration</p>
                      <p className="text-gray-400 text-xs mt-1">You can add administrators later from the tenant management panel</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Branding & Theme */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300">
                <div className="bg-gradient-to-r from-pink-500 to-rose-600 p-4 rounded-t-xl">
                  <div className="flex items-center">
                    <i className="bi bi-palette-fill text-white text-lg mr-3"></i>
                    <h4 className="text-white font-semibold">Branding & Theme</h4>
                  </div>
                </div>
                <div className="p-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600 font-medium">Primary Color</span>
                      <div className="flex items-center space-x-2">
                        <div 
                          className="w-6 h-6 rounded-full border-2 border-gray-300" 
                          style={{ backgroundColor: formData.branding.color }}
                        ></div>
                        <span className="text-gray-900 text-sm font-mono">{formData.branding.color}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600 font-medium">Theme Style</span>
                      <Badge className="bg-pink-100 text-pink-800 px-3 py-1 text-xs font-semibold">
                        {formData.branding.theme.charAt(0).toUpperCase() + formData.branding.theme.slice(1)}
                      </Badge>
                    </div>
                    
                    {/* Brand Preview */}
                    <div className="mt-4 p-4 rounded-lg border-2" style={{ borderColor: formData.branding.color, backgroundColor: formData.branding.color + '10' }}>
                      <div className="text-center">
                        <h5 className="font-bold mb-2" style={{ color: formData.branding.color }}>
                          {formData.name || 'Company Name'}
                        </h5>
                        <p className="text-gray-600 text-xs">Brand Preview</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Onboarding Options */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="bg-gradient-to-r from-indigo-500 to-blue-600 p-4 rounded-t-xl">
                <div className="flex items-center">
                  <i className="bi bi-rocket-takeoff text-white text-lg mr-3"></i>
                  <h4 className="text-white font-semibold">Onboarding Options</h4>
                </div>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      <input
                        className="form-check-input h-4 w-4"
                        type="checkbox"
                        checked={formData.auto_generate_code}
                        onChange={(e) => handleInputChange('auto_generate_code', e.target.checked)}
                      />
                    </div>
                    <div>
                      <label className="text-gray-900 font-medium text-sm">Auto-generate tenant code</label>
                      <p className="text-gray-500 text-xs mt-1">System will create a unique tenant identifier</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      <input
                        className="form-check-input h-4 w-4"
                        type="checkbox"
                        checked={formData.send_welcome_email}
                        onChange={(e) => handleInputChange('send_welcome_email', e.target.checked)}
                      />
                    </div>
                    <div>
                      <label className="text-gray-900 font-medium text-sm">Send welcome email</label>
                      <p className="text-gray-500 text-xs mt-1">Email onboarding instructions to contact person</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      <input
                        className="form-check-input h-4 w-4"
                        type="checkbox"
                        checked={formData.setup_default_permissions}
                        onChange={(e) => handleInputChange('setup_default_permissions', e.target.checked)}
                      />
                    </div>
                    <div>
                      <label className="text-gray-900 font-medium text-sm">Setup default permissions</label>
                      <p className="text-gray-500 text-xs mt-1">Configure standard access permissions</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Error Display */}
            {errors.submit && (
              <Alert variant="error" className="bg-red-50 border-red-200">
                <div className="flex items-center">
                  <i className="bi bi-exclamation-triangle text-red-500 mr-3"></i>
                  <div>
                    <h4 className="text-red-800 font-medium">Registration Error</h4>
                    <p className="text-red-700 text-sm mt-1">{errors.submit}</p>
                  </div>
                  <button 
                    onClick={() => setErrors(prev => ({ ...prev, submit: null }))}
                    className="ml-auto text-red-500 hover:text-red-700"
                  >
                    <i className="bi bi-x-lg"></i>
                  </button>
                </div>
              </Alert>
            )}
          </StepContent>
        );
        
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Modern Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                  <i className="bi bi-building-add text-white text-xl"></i>
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Tenant Registration</h1>
                  <p className="text-gray-600">Join the Ethiopian IT Park ecosystem</p>
                </div>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => navigate('/tenants')}
              className="flex items-center space-x-2 hover:bg-gray-100 transition-colors"
            >
              <i className="bi bi-arrow-left"></i>
              <span>Back to Tenants</span>
            </Button>
          </div>
        </div>

        {/* Compact Progress Stepper */}
        <div className="mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 backdrop-blur-sm bg-white/95">
            {/* Single Line Progress Header */}
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-gray-800">Registration Progress</h2>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <span className="font-medium">Step {currentStep + 1} of {steps.length}</span>
                <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                <span className="font-medium">{Math.round(((currentStep + 1) / steps.length) * 100)}% Complete</span>
              </div>
            </div>
            
            <Stepper
              steps={steps}
              currentStep={currentStep}
              orientation="horizontal"
              showLabels={true}
              showNumbers={false}
              clickable={true}
              onStepClick={goToStep}
              className="w-full"
            />
            
            {/* Compact Progress Bar */}
            <div className="mt-3">
              <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 h-1.5 rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Modern Form Container */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {/* Step Header */}
          <div className="bg-gradient-to-r from-gray-50 to-blue-50 px-8 py-6 border-b border-gray-200">
            <div className="flex items-center space-x-4">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-r ${steps[currentStep]?.color === 'blue' ? 'from-blue-500 to-blue-600' : steps[currentStep]?.color === 'green' ? 'from-green-500 to-green-600' : steps[currentStep]?.color === 'purple' ? 'from-purple-500 to-purple-600' : steps[currentStep]?.color === 'orange' ? 'from-orange-500 to-orange-600' : steps[currentStep]?.color === 'pink' ? 'from-pink-500 to-pink-600' : 'from-emerald-500 to-emerald-600'} flex items-center justify-center`}>
                <i className={`${steps[currentStep]?.icon} text-white text-lg`}></i>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">{steps[currentStep]?.title}</h2>
                <p className="text-gray-600 text-sm">{steps[currentStep]?.description}</p>
              </div>
            </div>
          </div>

          {/* Step Content */}
          <div className="p-8">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <LoadingSpinner size="large" />
                <span className="ml-3 text-gray-600">Processing registration...</span>
              </div>
            ) : (
              renderStepContent()
            )}
          </div>

          {/* Enhanced Navigation */}
          <div className="bg-gradient-to-r from-gray-50 to-blue-50 px-8 py-6 border-t border-gray-200">
            <div className="flex items-center justify-between">
              {/* Previous Button */}
              <div>
                {currentStep > 0 && (
                  <button
                    type="button"
                    onClick={prevStep}
                    disabled={loading}
                    className="group flex items-center space-x-3 px-6 py-3 text-gray-700 bg-white border-2 border-gray-300 rounded-xl hover:border-gray-400 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
                  >
                    <i className="bi bi-chevron-left text-lg group-hover:-translate-x-1 transition-transform duration-200"></i>
                    <span className="font-medium">Back</span>
                  </button>
                )}
              </div>

              {/* Step Indicator */}
              <div className="hidden md:flex items-center space-x-2 text-sm text-gray-600">
                <span className="px-3 py-1 bg-white rounded-full border border-gray-200 font-medium">
                  {currentStep + 1} / {steps.length}
                </span>
              </div>

              {/* Next/Submit Button */}
              <div>
                {currentStep === steps.length - 1 ? (
                  <button
                    type="submit"
                    onClick={handleSubmit}
                    disabled={loading}
                    className="group flex items-center space-x-3 px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    {loading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span className="font-semibold">Processing...</span>
                      </>
                    ) : (
                      <>
                        <span className="font-semibold">Complete Registration</span>
                        <i className="bi bi-check-circle text-lg group-hover:scale-110 transition-transform duration-200"></i>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={nextStep}
                    disabled={loading}
                    className="group flex items-center space-x-3 px-8 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    <span className="font-semibold">Continue</span>
                    <i className="bi bi-chevron-right text-lg group-hover:translate-x-1 transition-transform duration-200"></i>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {errors.submit && (
          <div className="mt-6">
            <Alert variant="error" className="bg-red-50 border-red-200">
              <div className="flex items-center">
                <i className="bi bi-exclamation-triangle text-red-500 mr-3"></i>
                <div>
                  <h4 className="text-red-800 font-medium">Registration Error</h4>
                  <p className="text-red-700 text-sm mt-1">{errors.submit}</p>
                </div>
                <button 
                  onClick={() => setErrors(prev => ({ ...prev, submit: null }))}
                  className="ml-auto text-red-500 hover:text-red-700"
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>
            </Alert>
          </div>
        )}
      </div>
    </div>
  );
};

export default TenantRegistration;
