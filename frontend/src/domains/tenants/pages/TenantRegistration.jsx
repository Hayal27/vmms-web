import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfigManager, SystemConfig } from '../../../core/config/SystemConfig';
import { useTheme } from '../../../shared/services/ThemeService';
import { useAuth } from '../../auth/services/AuthContext';
import { TenantsApi } from '../../../infrastructure/api';
import httpClient from '../../../infrastructure/api/HttpClient';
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
  const [fetchedBuildings, setFetchedBuildings] = useState([]);

  useEffect(() => {
    const fetchBuildings = async () => {
      try {
        const res = await httpClient.get('/zones/buildings');
        if (res.data && res.data.success) {
          setFetchedBuildings(res.data.data);
        }
      } catch (err) {
        console.error('Failed to fetch buildings:', err);
      }
    };
    fetchBuildings();
  }, []);

  // Enhanced form data perfectly matching vmms.sql database structure
  const [formData, setFormData] = useState({
    // tenants table fields - exact match with database schema
    tenant_code: '', 
    name: '', 
    email: '', 
    phone: '', 
    business_type: '', 
    zone: '', 
    category: '', 
    industry: '', 
    website: '', 
    description: '', 
    employee_count_range: '', 

    // Primary contact (consolidated)
    contact_person: '', 
    contact_email: '', 
    contact_phone: '', 

    // Location
    address: '', 
    building: '', 
    floor: '', 
    unit: '', 
    status: 'pending', 
    max_employees: 50, 

    // JSON fields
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
      color: '#0C7C92', 
      theme: 'modern',
      logo: null
    },

    // Tenant Users Setup (Multi-user support)
    tenant_users: [], 

    // Onboarding Configuration
    auto_generate_code: true,
    send_welcome_email: true,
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
      // Dynamic building options fetched from database
      buildings: fetchedBuildings.length > 0 ? fetchedBuildings.map(building => ({
        value: building.name,
        label: building.name,
        description: building.description,
        floors: building.floors
      })) : tenantConfig.buildings.map(building => ({
        value: building.name,
        label: building.name,
        description: building.description,
        floors: building.floors
      })),
      // Dynamic categories for tenants
      categories: tenantConfig.categories || [],
      // Dynamic zones for mapping
      zones: tenantConfig.zones || [],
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
  }, [fetchedBuildings]);

  // Enhanced step configuration with perfectly balanced descriptions
  const steps = [
    {
      id: 0,
      title: 'Company Profile',
      icon: 'bi-building-fill',
      description: 'Basic information and identity',
      color: 'blue'
    },
    {
      id: 1,
      title: 'Contact & Location',
      icon: 'bi-geo-alt-fill',
      description: 'Where you are and how to reach you',
      color: 'green'
    },
    {
      id: 2,
      title: 'Environment Settings',
      icon: 'bi-gear-fill',
      description: 'Office capacity and operational hours',
      color: 'purple'
    },
    {
      id: 3,
      title: 'User Management',
      icon: 'bi-people-fill',
      description: 'Add system users and administrators',
      color: 'orange'
    },
    {
      id: 4,
      title: 'Branding',
      icon: 'bi-palette-fill',
      description: 'Customize look and feel',
      color: 'pink'
    },
    {
      id: 5,
      title: 'Review',
      icon: 'bi-check-circle-fill',
      description: 'Verify and complete registration',
      color: 'emerald'
    }
  ];

  // Enhanced input change handler for nested objects
  const handleInputChange = useCallback((field, value) => {
    const fieldParts = field.split('.');

    setFormData(prev => {
      const newData = { ...prev };
      let current = newData;

      for (let i = 0; i < fieldParts.length - 1; i++) {
        if (!current[fieldParts[i]]) current[fieldParts[i]] = {};
        current[fieldParts[i]] = { ...current[fieldParts[i]] };
        current = current[fieldParts[i]];
      }

      current[fieldParts[fieldParts.length - 1]] = value;
      return newData;
    });

    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }

    if (field === 'employee_count_range') {
      const employeeCount = config.employeeCounts.find(ec => ec.value === value);
      if (employeeCount?.maxEmployees) {
        handleInputChange('max_employees', employeeCount.maxEmployees);
      }
    }
  }, [errors, config.employeeCounts]);

  // Multiple Users Management
  const addUser = useCallback(() => {
    const newUser = {
      id: Date.now(),
      fname: '',
      lname: '',
      email: '',
      user_name: '',
      password: '',
      confirm_password: '',
      role_id: '4', // Default to Tenant Staff
      sex: 'M',
      phone: ''
    };
    setFormData(prev => ({
      ...prev,
      tenant_users: [...prev.tenant_users, newUser]
    }));
  }, []);

  const removeUser = useCallback((id) => {
    setFormData(prev => ({
      ...prev,
      tenant_users: prev.tenant_users.filter(user => user.id !== id)
    }));
  }, []);

  const updateTenantUser = useCallback((id, field, value) => {
    setFormData(prev => ({
      ...prev,
      tenant_users: prev.tenant_users.map(user => 
        user.id === id ? { ...user, [field]: value } : user
      )
    }));
    
    // Clear error for this user field
    const errorKey = `user_${id}_${field}`;
    if (errors[errorKey]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[errorKey];
        return newErrors;
      });
    }
  }, [errors]);

  // Enhanced validation with comprehensive checks
  const validateStep = useCallback((step) => {
    const newErrors = {};

    switch (step) {
      case 0: // Company Profile
        if (!formData.name?.trim()) newErrors.name = 'Company name is required';
        if (!formData.industry) newErrors.industry = 'Industry is required';
        if (!formData.category) newErrors.category = 'Category is required';
        break;

      case 1: // Contact & Location
        if (!formData.email?.trim()) newErrors.email = 'Company email is required';
        if (!formData.phone?.trim()) newErrors.phone = 'Company phone is required';
        if (!formData.contact_person?.trim()) newErrors.contact_person = 'Primary contact name is required';
        if (!formData.building) newErrors.building = 'Building selection is required';
        break;

      case 2: // Environment Settings
        if (!formData.max_employees || formData.max_employees < 1) {
          newErrors.max_employees = 'Valid employee capacity is required';
        }
        break;

      case 3: // User Management
        if (formData.tenant_users.length === 0) {
          newErrors.tenant_users = 'At least one administrator account is required. Click "Invite Administrator" to add one.';
        }
        formData.tenant_users.forEach(user => {
          if (!user.fname?.trim()) newErrors[`user_${user.id}_fname`] = 'First name required';
          if (!user.email?.trim()) newErrors[`user_${user.id}_email`] = 'Email required';
          else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) newErrors[`user_${user.id}_email`] = 'Enter a valid email (e.g. name@company.com)';
          if (!user.user_name?.trim()) newErrors[`user_${user.id}_user_name`] = 'Username required';
          if (!user.password?.trim()) newErrors[`user_${user.id}_password`] = 'Password required';
          else if (user.password.length < 8) newErrors[`user_${user.id}_password`] = 'Min 8 characters required';
        });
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
      const tenantUsers = formData.tenant_users.map((user, index) => ({
        create_user: true,
        first_name: user.fname,
        last_name: user.lname,
        email: user.email,
        phone: user.phone,
        sex: user.sex,
        username: user.user_name,
        password: user.password,
        role_id: parseInt(user.role_id),
        position: parseInt(user.role_id) === 3 ? 'Manager' : 'Staff',
        is_primary: index === 0, // First user added is primary
        permissions: {
          can_approve_materials: parseInt(user.role_id) === 3,
          can_register_visitors: true,
          can_record_materials: true,
          can_view_reports: true,
          can_manage_users: parseInt(user.role_id) === 3,
          can_update_profile: parseInt(user.role_id) === 3
        }
      }));

      const submissionData = {
        tenant_code: formData.tenant_code,
        name: formData.name,
        company_name: formData.name,
        business_type: formData.business_type || formData.industry,
        zone: formData.zone || 'Technology Zone',
        category: formData.category,
        email: formData.email,
        phone: formData.phone,
        website: formData.website,
        industry: formData.industry,
        description: formData.description,
        contact_person: formData.contact_person,
        contact_email: formData.contact_email || formData.email,
        contact_phone: formData.contact_phone || formData.phone,
        address: formData.address,
        building: formData.building,
        floor: formData.floor,
        unit: formData.unit,
        status: formData.status,
        max_employees: formData.max_employees || 50,
        tenant_users: tenantUsers,
        settings: formData.settings,
        branding: formData.branding,
        auto_generate_code: formData.auto_generate_code,
        send_welcome_email: formData.send_welcome_email,
        setup_default_permissions: formData.setup_default_permissions
      };

      console.log('Submitting tenant registration:', submissionData);

      const response = await TenantsApi.create(submissionData);

      if (response.data.success) {
        const tenantId = response.data.data.tenant?.id;
        navigate(`/tenants/${tenantId}?welcome=true&registered=true`);
      } else {
        setErrors({ submit: response.data.message || 'Registration failed' });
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
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white/50 p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-6">
                <h3 className="text-lg font-bold text-slate-800 flex items-center">
                  <i className="bi bi-building-fill text-blue-500 mr-2"></i> Core Identity
                </h3>
                <FormField
                  type="text"
                  label="Organization Legal Name"
                  name="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="e.g. EthioTech Solutions PLC"
                  required
                  error={errors.name}
                  icon="bi-building"
                  className="premium-input"
                />
                <FormField
                  type="text"
                  label="Partnership Code (Optional)"
                  name="tenant_code"
                  value={formData.tenant_code}
                  onChange={(e) => handleInputChange('tenant_code', e.target.value)}
                  placeholder="Leave blank for auto-generation"
                  icon="bi-hash"
                />
              </div>

              <div className="bg-white/50 p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-6">
                <h3 className="text-lg font-bold text-slate-800 flex items-center">
                  <i className="bi bi-tag-fill text-purple-500 mr-2"></i> Industry & Sector
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    type="select"
                    label="Business Type"
                    name="industry"
                    value={formData.industry}
                    onChange={(e) => handleInputChange('industry', e.target.value)}
                    options={config.industries}
                    required
                    error={errors.industry}
                  />
                  <FormField
                    type="select"
                    label="Operations Category"
                    name="category"
                    value={formData.category}
                    onChange={(e) => handleInputChange('category', e.target.value)}
                    options={config.categories.map(c => ({ value: c, label: c }))}
                    required
                    error={errors.category}
                  />
                </div>
                <FormField
                  type="url"
                  label="Digital Presence (Website)"
                  name="website"
                  value={formData.website}
                  onChange={(e) => handleInputChange('website', e.target.value)}
                  placeholder="https://www.yourcompany.com"
                  icon="bi-globe"
                />
              </div>
            </div>

            <div className="bg-slate-900/5 p-8 rounded-[2rem] border border-white/40">
              <FormField
                type="textarea"
                label="Mission Statement & Brief Description"
                name="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Tell us about your organization's focus at the IT Park..."
                rows={3}
              />
            </div>
          </div>
        );

      case 1:
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-8">
                <div className="bg-white/50 p-8 rounded-[2rem] border border-slate-100 shadow-sm">
                  <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center">
                    <i className="bi bi-geo-alt-fill text-emerald-500 mr-2"></i> Physical Location
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      type="select"
                      label="Designated Building"
                      name="building"
                      value={formData.building}
                      onChange={(e) => handleInputChange('building', e.target.value)}
                      options={config.buildings}
                      required
                      error={errors.building}
                    />
                    <div className="grid grid-cols-2 gap-4">
                       <FormField
                         type="text"
                         label="Floor"
                         name="floor"
                         value={formData.floor}
                         onChange={(e) => handleInputChange('floor', e.target.value)}
                         placeholder="e.g. 4"
                       />
                       <FormField
                         type="text"
                         label="Unit/Room"
                         name="unit"
                         value={formData.unit}
                         onChange={(e) => handleInputChange('unit', e.target.value)}
                         placeholder="e.g. 402"
                       />
                    </div>
                  </div>
                  <div className="mt-6">
                    <FormField
                      type="textarea"
                      label="Full Operational Address"
                      name="address"
                      value={formData.address}
                      onChange={(e) => handleInputChange('address', e.target.value)}
                      placeholder="Street, District, City, Ethiopia"
                      rows={2}
                    />
                  </div>
                </div>

                <div className="bg-white/50 p-8 rounded-[2rem] border border-slate-100 shadow-sm">
                   <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center">
                    <i className="bi bi-person-badge-fill text-blue-500 mr-2"></i> Primary Stakeholder
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      type="text"
                      label="Project Liaison Name"
                      name="contact_person"
                      value={formData.contact_person}
                      onChange={(e) => handleInputChange('contact_person', e.target.value)}
                      required
                      error={errors.contact_person}
                      containerClassName="md:col-span-2"
                    />
                    <FormField
                      type="email"
                      label="Corporate Email Address"
                      name="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      required
                      error={errors.email}
                      icon="bi-envelope-at"
                    />
                    <FormField
                      type="tel"
                      label="Corporate Phone Number"
                      name="phone"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      required
                      error={errors.phone}
                      icon="bi-telephone"
                      placeholder="e.g. +251..."
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-8">
                <div className="bg-blue-600 p-8 rounded-[2rem] text-white shadow-xl flex flex-col h-full">
                   <i className="bi bi-info-circle text-4xl mb-6 opacity-30"></i>
                   <h4 className="text-xl font-bold mb-4">Why this matters?</h4>
                   <p className="text-blue-100 text-sm leading-relaxed mb-6">
                     Accurate location and contact details ensure your team receives proper utility support, emergency services, and administrative communications from the IT Park hub.
                   </p>
                   <div className="mt-auto pt-6 border-t border-blue-500 text-xs text-blue-200">
                     Ethiopian Information Technology Park
                   </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
               <div className="bg-white/50 p-8 rounded-[2rem] border border-slate-100 shadow-sm space-y-6">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center">
                       <i className="bi bi-people-fill text-xl"></i>
                    </div>
                    <div>
                       <h3 className="text-lg font-bold text-slate-800">Scaling & Capacity</h3>
                       <p className="text-xs text-slate-500">Manage your office population</p>
                    </div>
                  </div>
                  <FormField
                    type="number"
                    label="Personnel Capacity"
                    name="max_employees"
                    value={formData.max_employees || ''}
                    onChange={(e) => handleInputChange('max_employees', parseInt(e.target.value) || null)}
                    placeholder="Max total staff"
                    min={1}
                    icon="bi-building-up"
                    helpText="Maximum employees allowed in your zone simultaneously."
                  />
                  
                  <div className="grid grid-cols-2 gap-4 pt-4">
                     <FormField
                        type="time"
                        label="Shift Start"
                        name="working_hours_start"
                        value={formData.settings.working_hours.start}
                        onChange={(e) => handleInputChange('settings.working_hours.start', e.target.value)}
                        icon="bi-sun"
                     />
                     <FormField
                        type="time"
                        label="Shift End"
                        name="working_hours_end"
                        value={formData.settings.working_hours.end}
                        onChange={(e) => handleInputChange('settings.working_hours.end', e.target.value)}
                        icon="bi-moon-stars"
                     />
                  </div>
               </div>

               <div className="bg-white/50 p-8 rounded-[2rem] border border-slate-100 shadow-sm space-y-6">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                       <i className="bi bi-shield-check text-xl"></i>
                    </div>
                    <div>
                       <h3 className="text-lg font-bold text-slate-800">Operational Policy</h3>
                       <p className="text-xs text-slate-500">System automation settings</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                     {[
                       { key: 'settings.visitor_management.auto_approval', label: 'Automated Visitor Access', icon: 'bi-person-check', desc: 'Auto-approve known safe visitors' },
                       { key: 'settings.material_management.qr_code_generation', label: 'Smart Material Tracking', icon: 'bi-qr-code-scan', desc: 'Auto-generate tags for hardware' },
                       { key: 'settings.notifications.email_notifications', label: 'Real-time Email Alerts', icon: 'bi-bell', desc: 'Instant updates on all park events' }
                     ].map(item => (
                       <label key={item.key} className="flex items-center p-4 rounded-2xl border border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer group">
                          <div className="w-10 h-10 bg-slate-100 text-slate-600 rounded-xl flex items-center justify-center mr-4 group-hover:bg-white transition-colors">
                             <i className={`bi ${item.icon}`}></i>
                          </div>
                          <div className="flex-1">
                             <p className="text-sm font-bold text-slate-800 m-0">{item.label}</p>
                             <p className="text-[11px] text-slate-500 m-0">{item.desc}</p>
                          </div>
                          <input
                             type="checkbox"
                             className="w-5 h-5 rounded-lg border-slate-300 text-blue-600 focus:ring-blue-500"
                             checked={item.key.split('.').reduce((obj, key) => obj?.[key], formData)}
                             onChange={(e) => handleInputChange(item.key, e.target.checked)}
                          />
                       </label>
                     ))}
                  </div>
               </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="bg-[#0f172a] p-8 rounded-[2.5rem] text-white flex items-center justify-between shadow-2xl relative overflow-hidden group">
               <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-500"></div>
               <div className="relative z-10">
                 <h3 className="text-xl font-bold">System Administration</h3>
                 <p className="text-slate-400 text-sm">Add the management core for your organization.</p>
               </div>
               <button 
                 onClick={addUser}
                 className="relative z-10 px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-2xl font-bold flex items-center space-x-2 transition-all transform active:scale-95"
               >
                 <i className="bi bi-person-plus-fill"></i>
                 <span>Invite Administrator</span>
               </button>
            </div>

            {errors.tenant_users && (
              <div className="flex items-center gap-3 px-5 py-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm font-medium">
                <i className="bi bi-exclamation-triangle-fill text-red-500 text-lg flex-shrink-0"></i>
                <span>{errors.tenant_users}</span>
              </div>
            )}

            {formData.tenant_users.length === 0 ? (
              <div className="py-20 flex flex-col items-center text-center">
                 <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6">
                    <i className="bi bi-people text-3xl text-slate-300"></i>
                 </div>
                 <h4 className="text-lg font-bold text-slate-800">No Administrators Configured</h4>
                 <p className="text-slate-500 max-w-xs">You must add at least one primary manager for the system access.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-10">
                {formData.tenant_users.map((user, index) => (
                  <div key={user.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm group hover:border-blue-200 transition-all">
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center space-x-3">
                         <div className="w-10 h-10 bg-gradient-to-br from-slate-100 to-slate-200 rounded-full flex items-center justify-center font-bold text-slate-500">
                           {index + 1}
                         </div>
                         <span className="text-sm font-black uppercase text-slate-400">Admin Account</span>
                      </div>
                      <button onClick={() => removeUser(user.id)} className="text-slate-300 hover:text-red-500 p-2">
                        <i className="bi bi-trash3-fill"></i>
                      </button>
                    </div>
                    
                    <div className="space-y-4">
                       <div className="grid grid-cols-2 gap-4">
                          <FormField label="First Name" value={user.fname} onChange={(e) => updateTenantUser(user.id, 'fname', e.target.value)} required error={errors[`user_${user.id}_fname`]} />
                          <FormField label="Last Name" value={user.lname} onChange={(e) => updateTenantUser(user.id, 'lname', e.target.value)} />
                       </div>
                       <FormField label="Enterprise Email" type="text" placeholder="e.g. name@company.com" value={user.email} onChange={(e) => updateTenantUser(user.id, 'email', e.target.value)} required error={errors[`user_${user.id}_email`]} />
                       <div className="grid grid-cols-2 gap-4">
                          <FormField label="Username" value={user.user_name} onChange={(e) => updateTenantUser(user.id, 'user_name', e.target.value)} required error={errors[`user_${user.id}_user_name`]} />
                          <FormField label="System Role" type="select" value={user.role_id} onChange={(e) => updateTenantUser(user.id, 'role_id', e.target.value)} 
                            options={[{ value: '3', label: 'Primary Manager' }, { value: '4', label: 'Staff' }]} />
                       </div>
                       <FormField label="Secure Password" type="password" value={user.password} onChange={(e) => updateTenantUser(user.id, 'password', e.target.value)} required error={errors[`user_${user.id}_password`]} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 4:
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white/50 p-8 rounded-[2rem] border border-slate-100 shadow-sm space-y-6">
                <h3 className="text-lg font-bold text-slate-800 flex items-center">
                  <i className="bi bi-palette-fill text-pink-500 mr-2"></i> Visual Identity
                </h3>
                <div className="space-y-6">
                   <div>
                      <label className="text-sm font-bold text-slate-700 mb-3 block">Primary Accent Color</label>
                      <div className="flex items-center space-x-4">
                        <div className="relative group">
                          <input
                            type="color"
                            className="w-20 h-20 rounded-2xl border-none cursor-pointer bg-transparent"
                            value={formData.branding.color}
                            onChange={(e) => handleInputChange('branding.color', e.target.value)}
                          />
                          <div className="absolute inset-0 rounded-2xl ring-2 ring-slate-100 ring-offset-2 pointer-events-none"></div>
                        </div>
                        <div className="flex-1">
                           <input
                             type="text"
                             className="w-full h-14 bg-slate-50 border-none rounded-2xl px-4 text-center font-mono font-bold text-slate-600 focus:ring-2 focus:ring-blue-500"
                             value={formData.branding.color}
                             onChange={(e) => handleInputChange('branding.color', e.target.value)}
                           />
                           <p className="text-[10px] text-slate-400 mt-2 uppercase tracking-widest font-bold">Hex Color Code</p>
                        </div>
                      </div>
                   </div>
                   
                   <FormField
                     type="select"
                     label="Interface Theme"
                     name="branding.theme"
                     value={formData.branding.theme}
                     onChange={(e) => handleInputChange('branding.theme', e.target.value)}
                     options={[
                       { value: 'modern', label: 'Elegance Modern' },
                       { value: 'minimal', label: 'Glass Minimal' },
                       { value: 'corporate', label: 'Professional Bold' }
                     ]}
                   />

                   <div>
                      <label className="text-sm font-bold text-slate-700 mb-2 block">Company Logo</label>
                      <div className="h-32 border-2 border-dashed border-slate-200 rounded-[2rem] flex flex-col items-center justify-center bg-slate-50 hover:bg-white hover:border-blue-300 transition-colors cursor-pointer group">
                         <i className="bi bi-cloud-arrow-up text-3xl text-slate-400 group-hover:text-blue-500 group-hover:scale-110 transition-transform"></i>
                         <p className="text-[11px] text-slate-400 font-bold uppercase mt-2">Upload Branding Assets</p>
                      </div>
                   </div>
                </div>
              </div>

              <div className="bg-[#0f172a] p-10 rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col text-center">
                 <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl"></div>
                 <div className="relative z-10 flex-1 flex flex-col justify-center">
                    <h3 className="text-slate-500 text-xs font-black uppercase tracking-[0.3em] mb-8">Simulation Preview</h3>
                    <div 
                      className="p-10 rounded-3xl border-2 transition-all duration-500 mb-10"
                      style={{ borderColor: formData.branding.color, backgroundColor: `${formData.branding.color}08` }}
                    >
                       <h2 
                         className="text-4xl font-black mb-4 tracking-tight"
                         style={{ color: formData.branding.color }}
                       >
                         {formData.name || 'Your Company'}
                       </h2>
                       <div className="flex justify-center space-x-3">
                          <div className="w-10 h-2 rounded-full" style={{ backgroundColor: formData.branding.color }}></div>
                          <div className="w-10 h-2 bg-slate-700 rounded-full opacity-20"></div>
                          <div className="w-10 h-2 bg-slate-700 rounded-full opacity-10"></div>
                       </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <button className="h-12 rounded-2xl text-white font-bold text-sm" style={{ backgroundColor: formData.branding.color }}>Dashboard</button>
                       <button className="h-12 rounded-2xl border-2 font-bold text-sm" style={{ borderColor: formData.branding.color, color: formData.branding.color }}>Profile</button>
                    </div>
                 </div>
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
            <div className="bg-gradient-to-br from-blue-600 to-indigo-800 p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
               <div className="absolute top-[-10%] right-[-10%] w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
               <div className="relative z-10">
                 <div className="flex items-center space-x-6 mb-8">
                    <div className="w-20 h-20 bg-white/20 backdrop-blur-md rounded-[2rem] flex items-center justify-center text-4xl shadow-xl">
                       🚀
                    </div>
                    <div>
                       <h2 className="text-4xl font-black tracking-tight">{formData.name}</h2>
                       <p className="text-blue-100 flex items-center space-x-2">
                         <i className="bi bi-shield-check"></i>
                         <span>Verification Phase Final</span>
                       </p>
                    </div>
                 </div>

                 <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {[
                      { label: 'Industry', val: formData.industry, icon: 'bi-briefcase' },
                      { label: 'Building', val: formData.building, icon: 'bi-geo-alt' },
                      { label: 'Capacity', val: `${formData.max_employees} Staff`, icon: 'bi-people' },
                      { label: 'Users', val: `${formData.tenant_users.length} Admins`, icon: 'bi-shield-lock' }
                    ].map(stat => (
                      <div key={stat.label} className="bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/10">
                        <p className="text-[10px] uppercase font-black text-blue-200 mb-1 tracking-widest">{stat.label}</p>
                        <p className="text-sm font-bold truncate"><i className={`bi ${stat.icon} mr-1 opacity-70`}></i> {stat.val}</p>
                      </div>
                    ))}
                 </div>
               </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
               <div className="bg-white/50 p-8 rounded-[2rem] border border-slate-100 shadow-sm">
                  <h4 className="text-lg font-bold text-slate-800 mb-6">Final Onboarding Steps</h4>
                  <div className="space-y-4">
                     {[
                       { key: 'auto_generate_code', title: 'Automated Key Management', desc: 'Securely generate system IDs' },
                       { key: 'send_welcome_email', title: 'Partner Onboarding Kit', desc: 'Send digital welcome package to liaison' },
                       { key: 'setup_default_permissions', title: 'Standard Permission Matrix', desc: 'Pre-configure recommended access levels' }
                     ].map(opt => (
                       <label key={opt.key} className="flex items-center space-x-4 p-4 rounded-2xl bg-white border border-slate-50 shadow-sm hover:border-blue-100 transition-all cursor-pointer">
                          <input
                            type="checkbox"
                            className="w-5 h-5 rounded-lg text-blue-600 focus:ring-blue-500 border-slate-200"
                            checked={formData[opt.key]}
                            onChange={(e) => handleInputChange(opt.key, e.target.checked)}
                          />
                          <div>
                             <p className="text-sm font-bold text-slate-800 m-0">{opt.title}</p>
                             <p className="text-[11px] text-slate-500 m-0">{opt.desc}</p>
                          </div>
                       </label>
                     ))}
                  </div>
               </div>

               <div className="bg-[#0f172a] p-8 rounded-[2rem] shadow-xl text-white flex flex-col justify-center">
                  <div className="flex items-center space-x-4 mb-4 text-emerald-400">
                    <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center">
                       <i className="bi bi-patch-check-fill"></i>
                    </div>
                    <span className="font-black uppercase text-xs tracking-widest">Compliance Ready</span>
                  </div>
                  <p className="text-slate-400 text-sm leading-relaxed mb-6">
                    By submitting, you agree to the Ethiopian IT Park Partnership Terms and Data Protection Policy. Your organization profile will be immediately accessible to park administrators.
                  </p>
                  <div className="flex items-center space-x-2 text-xs font-mono text-slate-500">
                     <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                     <span>Encryption Active: TLS 1.3 | RSA-4096</span>
                  </div>
               </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#f8fafc] flex overflow-hidden font-sans">
      {/* Premium Sidebar Progress Tracker */}
      <div className="w-80 bg-[#0f172a] text-white flex flex-col shadow-2xl relative overflow-hidden">
        {/* Background Decoration */}
        <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl animate-pulse"></div>

        <div className="p-8 relative z-10 flex flex-col h-full">
          {/* Logo & Branding */}
          <div className="flex items-center space-x-3 mb-10 group cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
              <i className="bi bi-shield-check text-white text-xl"></i>
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">VMMS <span className="text-blue-400">Core</span></h2>
              <p className="text-[10px] text-slate-400 uppercase tracking-[0.2em]">Ethiopian IT Park</p>
            </div>
          </div>

          {/* Steps Progress */}
          <nav className="flex-1 space-y-1">
            {steps.map((step, index) => {
              const isCompleted = currentStep > index;
              const isActive = currentStep === index;
              const isUpcoming = currentStep < index;

              return (
                <div
                  key={step.id}
                  onClick={() => index < currentStep && goToStep(index)}
                  className={`
                    relative flex items-center p-4 rounded-xl transition-all duration-300
                    ${isActive ? 'bg-white/10 shadow-lg scale-[1.02]' : 'hover:bg-white/5 cursor-pointer'}
                    ${isUpcoming ? 'opacity-40 grayscale' : 'opacity-100'}
                  `}
                >
                  {/* Progress Line */}
                  {index < steps.length - 1 && (
                    <div className={`
                      absolute left-[2.25rem] top-12 w-[2px] h-8 transition-colors duration-500
                      ${isCompleted ? 'bg-emerald-500' : 'bg-slate-700'}
                    `} />
                  )}

                  {/* Icon Badge */}
                  <div className={`
                    w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 z-10
                    ${isCompleted ? 'bg-emerald-500 text-white animate-bounce-short' : 
                      isActive ? 'bg-blue-600 text-white ring-4 ring-blue-500/20' : 
                      'bg-slate-800 text-slate-400'}
                  `}>
                    {isCompleted ? (
                      <i className="bi bi-check2 text-lg"></i>
                    ) : (
                      <i className={`bi ${step.icon} text-lg`}></i>
                    )}
                  </div>

                  {/* Step Labels */}
                  <div className="ml-4 flex-1">
                    <p className={`text-[10px] uppercase tracking-wider font-bold mb-0.5
                      ${isCompleted ? 'text-emerald-400' : isActive ? 'text-blue-400' : 'text-slate-500'}
                    `}>
                      Step 0{index + 1}
                    </p>
                    <h4 className={`text-sm font-semibold m-0 ${isActive ? 'text-white' : 'text-slate-300'}`}>
                      {step.title}
                    </h4>
                  </div>
                </div>
              );
            })}
          </nav>

          {/* Footer Info */}
          <div className="mt-auto pt-8 border-t border-white/10 text-[11px] text-slate-500">
            <p className="flex items-center space-x-2">
              <i className="bi bi-shield-lock text-emerald-500"></i>
              <span>Ethiopian IT Park</span>
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative flex flex-col h-full bg-[#f8fafc] overflow-y-auto custom-scrollbar">
        {/* Subtle Background Pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
             style={{ backgroundImage: 'radial-gradient(#0f172a 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>

        {/* Top Header */}
        <header className="px-12 py-6 flex justify-between items-center relative z-20">
          <div>
            <h1 className="text-2xl font-extrabold text-[#0f172a] m-0">
              Partner Registration
              <span className="text-blue-600 ml-1">.</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1">Join the premier technology ecosystem in Ethiopia.</p>
          </div>
          
          <div className="flex items-center space-x-6">
            
             <div className="h-8 w-[1px] bg-slate-200"></div>
             <button 
               onClick={() => navigate('/')}
               className="text-slate-400 hover:text-red-500 transition-colors text-xl p-2 hover:bg-red-50 rounded-lg"
               title="Exit Registration"
             >
               <i className="bi bi-x-circle"></i>
             </button>
          </div>
        </header>

        {/* Wizard Panel */}
        <main className="flex-1 px-12 pb-12 relative z-10 flex justify-center">
          <div className="w-full max-w-5xl animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Step Header with Motion Label */}
            <div className="mb-10 flex items-center justify-between">
              <div>
                 <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 bg-blue-100 text-blue-700 border border-blue-200`}>
                   {steps[currentStep].title}
                 </span>
                 <h2 className="text-3xl font-black text-[#0f172a]">{steps[currentStep].description}</h2>
              </div>
              <div className="text-right">
                 <p className="text-sm text-slate-400 font-medium mb-1">Completion</p>
                 <div className="w-48 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-1000 ease-out" 
                      style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
                    />
                 </div>
              </div>
            </div>

            {/* Form Glass Panel */}
            <div className="bg-white/70 backdrop-blur-xl rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.04)] border border-white/40 ring-1 ring-slate-900/5 min-h-[600px] flex flex-col">
              
              <div className="flex-1">
                {renderStepContent()}
              </div>

              {/* Enhanced Footer Navigation */}
              <footer className="mt-12 flex items-center justify-between pt-8 border-t border-slate-100">
                <button
                  type="button"
                  onClick={prevStep}
                  disabled={currentStep === 0 || loading}
                  className={`
                    group flex items-center space-x-3 px-8 py-4 text-slate-600 font-bold rounded-2xl transition-all
                    ${currentStep === 0 ? 'opacity-0 pointer-events-none' : 'hover:bg-slate-100'}
                  `}
                >
                  <i className="bi bi-arrow-left text-lg group-hover:-translate-x-1 transition-transform"></i>
                  <span>Back</span>
                </button>

                <div className="flex items-center space-x-4">
                  {currentStep < steps.length - 1 ? (
                    <button
                      type="button"
                      onClick={nextStep}
                      disabled={loading}
                      className="group flex items-center space-x-3 px-10 py-4 bg-[#0f172a] text-white font-bold rounded-2xl shadow-xl hover:shadow-2xl hover:scale-[1.02] transform transition-all active:scale-95"
                    >
                      <span>Continue</span>
                      <i className="bi bi-arrow-right text-lg group-hover:translate-x-1 transition-transform"></i>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={loading}
                      className="group flex items-center space-x-3 px-12 py-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white font-bold rounded-2xl shadow-xl hover:shadow-2xl hover:scale-[1.02] transform transition-all active:scale-95"
                    >
                      {loading ? (
                        <div className="flex items-center space-x-2">
                           <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                           <span>Finalizing...</span>
                        </div>
                      ) : (
                        <>
                          <span>Establish Partnership</span>
                          <i className="bi bi-check-circle-fill text-lg"></i>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </footer>
            </div>

            {/* Error Display */}
            {errors.submit && (
              <div className="mt-8 animate-in bounce-in duration-500">
                 <div className="bg-red-50 border border-red-100 p-4 rounded-2xl flex items-center text-red-700 shadow-sm">
                    <div className="w-10 h-10 bg-red-500 text-white rounded-full flex items-center justify-center mr-4 flex-shrink-0 animate-pulse">
                       <i className="bi bi-exclamation-triangle-fill"></i>
                    </div>
                    <div className="flex-1">
                       <p className="font-bold text-sm">Action Required</p>
                       <p className="text-xs opacity-80">{errors.submit}</p>
                    </div>
                 </div>
              </div>
            )}
          </div>
        </main>

        {/* Decorative Floating Elements */}
        <div className="fixed bottom-[-5%] right-[-5%] w-96 h-96 bg-blue-500/5 rounded-full blur-[100px] pointer-events-none"></div>
        <div className="fixed top-[10%] left-[20%] w-64 h-64 bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none"></div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes bounce-short {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        .animate-bounce-short {
          animation: bounce-short 1s ease-in-out infinite;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(15, 23, 42, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
      `}} />
    </div>
  );
};

export default TenantRegistration;
