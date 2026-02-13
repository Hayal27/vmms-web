import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/services/AuthContext';
import { ConfigManager } from '../../../core/config/SystemConfig';
import { TenantsApi } from '../../../infrastructure/api';
import Badge from '../../../shared/components/atoms/Badge';
import LoadingSpinner from '../../../shared/components/atoms/LoadingSpinner';
import Alert from '../../../shared/components/atoms/Alert';
import { Card, CardHeader, CardTitle, CardContent } from '../../../shared/components/molecules/Card';
import Button from '../../../shared/components/atoms/Button';
import Stepper, { StepContent } from '../../../shared/components/molecules/Stepper';

/**
 * 🎯 PROFESSIONAL TENANT PROFILE - Ethiopian IT Park Corporation
 * 
 * MAIN FOCUS: WHO IS LOGGED IN (Administrator/Manager Account)
 * 
 * Features:
 * - Beautiful Hero Section with Administrator Profile
 * - Comprehensive User Information from all DB tables
 * - Atomic Design Components (Card, Badge, Button)
 * - Professional Layout & Data Arrangement
 * - Real-time Data from Backend API
 * - Fully Dynamic & Configurable
 * 
 * Database Tables Used:
 * - users (user_id, user_name, role_id, tenant_id, avatar_url, last_login, status, online_flag)
 * - employees (fname, lname, email, phone, sex, department_id)
 * - tenant_users (tenant_role, position, permissions, can_* flags, is_primary)
 * - tenants (name, company_name, business_type, zone, category, building, branding)
 * - roles (role_name)
 * - departments (department_name)
 */
const CurrentTenantProfile = () => {
  const { state: authState } = useAuth();
  const navigate = useNavigate();
  
  // State Management
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [updating, setUpdating] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null);

  // Dynamic Configuration
  const config = useMemo(() => {
    return ConfigManager.get('tenants', {
      refreshInterval: 30000,
      features: {
        realTimeUpdates: true,
        activityTracking: true,
        advancedAnalytics: true,
        brandingCustomization: true,
        workflowAutomation: true
      },
      ui: {
        showKPIs: true,
        showActivityFeed: true,
        showBrandingPreview: true,
        compactMode: false,
        animationsEnabled: true
      },
      branding: {
        primaryColor: '#0C7C92',
        secondaryColor: '#6EC9C4',
        accentColor: '#16284F'
      }
    });
  }, []);

  // Fetch current user's tenant data
  const fetchCurrentTenant = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Fetching current user tenant data for user:', authState.user);
      
      if (!authState.user) {
        throw new Error('User not authenticated');
      }

      // Call API to get current user's tenant
      const response = await TenantsApi.getCurrentUserTenant();
      
      const apiResponse = response.data;
      
      if (apiResponse.success && apiResponse.data) {
        const tenantData = apiResponse.data;
        
        // Process tenant data with full user information
        const processedTenant = {
          ...tenantData,
          settings: typeof tenantData.settings === 'string' 
            ? JSON.parse(tenantData.settings || '{}') 
            : tenantData.settings || {},
          branding: typeof tenantData.branding === 'string'
            ? JSON.parse(tenantData.branding || '{}')
            : tenantData.branding || {},
          
          // Current logged-in user information (HERO DATA)
          currentUser: {
            userId: authState.user,
            firstName: authState.name || tenantData.user_fname || 'User',
            lastName: authState.lname || tenantData.user_lname || '',
            fullName: `${authState.name || tenantData.user_fname || 'User'} ${authState.lname || tenantData.user_lname || ''}`.trim(),
            userName: authState.user_name || tenantData.user_name || '',
            email: tenantData.user_email || '',
            phone: tenantData.user_phone || '',
            roleId: authState.role_id || tenantData.role_id,
            roleName: tenantData.role_name || 'User',
            tenantRole: tenantData.tenant_role || 'viewer',
            position: tenantData.position || '',
            department: tenantData.department_name || '',
            avatar: tenantData.avatar_url || null,
            lastLogin: tenantData.last_login || null,
            isOnline: tenantData.online_flag || false,
            isPrimary: tenantData.is_primary || false,
            permissions: typeof tenantData.permissions === 'string' 
              ? JSON.parse(tenantData.permissions || '{}') 
              : tenantData.permissions || {},
            canApproveMaterials: tenantData.can_approve_materials || false,
            canRegisterVisitors: tenantData.can_register_visitors || false,
            canRecordMaterials: tenantData.can_record_materials || false,
            canViewReports: tenantData.can_view_reports || false,
            canManageUsers: tenantData.can_manage_users || false,
            canUpdateProfile: tenantData.can_update_profile || false
          },
          
          kpis: {
            activeVisitors: parseInt(tenantData.active_visitors) || 0,
            activeMaterials: parseInt(tenantData.active_materials) || 0,
            pendingApprovals: parseInt(tenantData.pending_approvals) || 0,
            totalVisitors: parseInt(tenantData.total_visitors) || 0,
            totalMaterials: parseInt(tenantData.total_materials) || 0,
            totalUsers: parseInt(tenantData.total_users) || 0,
            approvalRate: parseFloat(tenantData.approval_rate) || 0,
            avgApprovalTime: tenantData.avg_approval_time || 'N/A'
          },
          
          createdAt: tenantData.created_at,
          updatedAt: tenantData.updated_at,
          lastActivity: tenantData.last_activity || tenantData.updated_at
        };
        
        setTenant(processedTenant);
        setLastRefresh(new Date());
        
        console.log('✅ Current tenant data loaded successfully:', processedTenant.name);
        console.log('👤 Current User:', processedTenant.currentUser);
        
      } else {
        throw new Error(apiResponse.message || 'Failed to fetch current tenant data');
      }
      
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to load tenant profile';
      console.error('❌ Error fetching current tenant:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [authState.user, authState.name, authState.lname, authState.role_id, authState.user_name]);

  useEffect(() => {
    fetchCurrentTenant();
  }, [fetchCurrentTenant]);

  // Refresh data function
  const refreshData = useCallback(async () => {
    setUpdating(true);
    try {
      await fetchCurrentTenant();
    } finally {
      setUpdating(false);
    }
  }, [fetchCurrentTenant]);

  // Auto-refresh functionality
  useEffect(() => {
    if (config.features.realTimeUpdates && config.refreshInterval) {
      const interval = setInterval(refreshData, config.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [config.features.realTimeUpdates, config.refreshInterval, refreshData]);

  // Profile sections using Stepper for modern layout
  const profileSections = [
    { id: 0, title: 'Administrator', description: 'Who is logged in', icon: 'bi bi-person-badge' },
    { id: 1, title: 'Organization', description: 'Company details', icon: 'bi bi-building' },
    { id: 2, title: 'Materials', description: 'Company materials', icon: 'bi bi-box-seam' },
    { id: 3, title: 'Activity', description: 'Recent actions', icon: 'bi bi-clock-history' }
  ];

  const [currentSection, setCurrentSection] = useState(0);
  const [materials, setMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);

  if (loading) {
    return (
      <div className="container-fluid py-4">
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
          <div className="text-center">
            <LoadingSpinner size="large" className="mb-3" />
            <h4 className="text-muted">Loading Your Tenant Profile...</h4>
            <p className="text-muted">Fetching your organization details</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-fluid py-4">
        <div className="alert alert-danger" role="alert">
          <h4 className="alert-heading">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            Unable to Load Tenant Profile
          </h4>
          <p className="mb-3">{error}</p>
          <hr />
          <p className="mb-0 small">
            <strong>Troubleshooting:</strong> Make sure the backend server is running and you are assigned to a tenant.
          </p>
        </div>
        <div className="text-center mt-4">
          <Button onClick={refreshData} disabled={updating}>
            {updating ? <LoadingSpinner size="small" className="me-2" /> : <i className="bi bi-arrow-clockwise me-2"></i>}
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="container-fluid py-4">
        <div className="alert alert-warning" role="alert">
          <h4 className="alert-heading">
            <i className="bi bi-info-circle-fill me-2"></i>
            No Tenant Associated
          </h4>
          <p className="mb-0">Your account is not associated with any tenant organization. Please contact your administrator.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(to bottom, #f8f9fa 0%, #e9ecef 100%)' }}>
      <div className="container-fluid py-4">
        
        {/* Modern Stepper Navigation */}
        <div className="mb-4">
          <Stepper
            steps={profileSections}
            currentStep={currentSection}
            showNumbers={false}
            clickable={true}
            onStepClick={setCurrentSection}
          />
        </div>

        {/* 🎯 SECTION 0: ADMINISTRATOR - WHO IS LOGGED IN */}
        {currentSection === 0 && (
          <Card className="border-0 shadow-sm mb-4 overflow-hidden bg-white">
          <div 
            className="position-relative"
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              padding: '1.5rem'
            }}
          >
            
            <div className="row align-items-center position-relative">
              {/* Avatar Section */}
              <div className="col-lg-2 col-md-3 text-center mb-3 mb-md-0">
                <div className="position-relative d-inline-block">
                  {tenant.currentUser?.avatar ? (
                    <img 
                      src={tenant.currentUser.avatar} 
                      alt={tenant.currentUser.fullName}
                      className="rounded-circle border border-4 border-white shadow-lg"
                      style={{ width: '140px', height: '140px', objectFit: 'cover' }}
                    />
                  ) : (
                    <div 
                      className="rounded-circle border border-4 border-white shadow-lg d-inline-flex align-items-center justify-content-center text-white fw-bold"
                      style={{ 
                        width: '140px', 
                        height: '140px',
                        fontSize: '3.5rem',
                        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                        letterSpacing: '2px'
                      }}
                    >
                      {tenant.currentUser?.firstName?.charAt(0) || 'U'}{tenant.currentUser?.lastName?.charAt(0) || ''}
                    </div>
                  )}
                  {tenant.currentUser?.isOnline && (
                    <div 
                      className="position-absolute bottom-0 end-0 bg-success border border-3 border-white rounded-circle"
                      style={{ width: '30px', height: '30px' }}
                      title="Online"
                    ></div>
                  )}
                </div>
                <div className="mt-3">
                  <Badge className="bg-success px-3 py-2">
                    <i className="bi bi-circle-fill me-2" style={{ fontSize: '8px' }}></i>
                    {tenant.currentUser?.isOnline ? 'Online' : 'Offline'}
                  </Badge>
                </div>
              </div>
              
              {/* Administrator Information */}
              <div className="col-lg-6 col-md-5 mb-3 mb-md-0">
                <div className="text-white">
                  <h2 className="mb-2 fw-bold text-white d-flex align-items-center">
                    <i className="bi bi-person-badge-fill me-3" style={{ fontSize: '2rem' }}></i>
                    {tenant.currentUser?.fullName || `${authState.name} ${authState.lname}`.trim() || 'Administrator'}
                  </h2>
                  
                  {/* Role Badges */}
                  <div className="d-flex flex-wrap gap-2 mb-3">
                    <Badge className="bg-warning text-dark px-3 py-2 fw-semibold" style={{ fontSize: '1rem' }}>
                      <i className="bi bi-shield-fill-check me-2"></i>
                      {(tenant.currentUser?.tenantRole || 'user').toUpperCase()}
                    </Badge>
                    <Badge className="bg-info px-3 py-2 fw-semibold" style={{ fontSize: '1rem' }}>
                      <i className="bi bi-briefcase-fill me-2"></i>
                      {tenant.currentUser?.roleName || 'User Role'}
                    </Badge>
                    {tenant.currentUser?.isPrimary && (
                      <Badge className="bg-danger px-3 py-2 fw-semibold" style={{ fontSize: '1rem' }}>
                        <i className="bi bi-star-fill me-2"></i>
                        PRIMARY ADMIN
                      </Badge>
                    )}
                    {tenant.currentUser?.position && (
                      <Badge className="bg-white bg-opacity-25 text-white px-3 py-2" style={{ fontSize: '0.9rem' }}>
                        <i className="bi bi-person-workspace me-2"></i>
                        {tenant.currentUser.position}
                      </Badge>
                    )}
                  </div>
                  
                  {/* Contact Information */}
                  <div className="row g-2 small">
                    <div className="col-md-6">
                      <div className="d-flex align-items-center text-white-50">
                        <i className="bi bi-envelope-fill me-2" style={{ fontSize: '1.1rem' }}></i>
                        <span>{tenant.currentUser?.email || authState.user_name || 'No email'}</span>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="d-flex align-items-center text-white-50">
                        <i className="bi bi-telephone-fill me-2" style={{ fontSize: '1.1rem' }}></i>
                        <span>{tenant.currentUser?.phone || 'No phone'}</span>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="d-flex align-items-center text-white-50">
                        <i className="bi bi-person-circle me-2" style={{ fontSize: '1.1rem' }}></i>
                        <span>@{tenant.currentUser?.userName || authState.user_name || 'username'}</span>
                      </div>
                    </div>
                    {tenant.currentUser?.department && (
                      <div className="col-md-6">
                        <div className="d-flex align-items-center text-white-50">
                          <i className="bi bi-building me-2" style={{ fontSize: '1.1rem' }}></i>
                          <span>{tenant.currentUser.department}</span>
                        </div>
                      </div>
                    )}
                    {tenant.currentUser?.lastLogin && (
                      <div className="col-12 mt-2 pt-2 border-top border-white border-opacity-25">
                        <div className="d-flex align-items-center text-white-50">
                          <i className="bi bi-clock-history me-2" style={{ fontSize: '1.1rem' }}></i>
                          <span>Last Login: {new Date(tenant.currentUser.lastLogin).toLocaleString('en-US', { 
                            dateStyle: 'medium', 
                            timeStyle: 'short' 
                          })}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
            </div>
          </div>
        </Card>
        )}

        {/* SECTION 1: ORGANIZATION DETAILS */}
        {currentSection === 1 && (
          <Card className="border-0 shadow-lg mb-4 overflow-hidden">
          <div 
            style={{
              background: `linear-gradient(135deg, ${tenant.branding?.primaryColor || '#0C7C92'} 0%, ${tenant.branding?.secondaryColor || '#6EC9C4'} 100%)`,
              padding: '1.5rem'
            }}
          >
            <div className="row align-items-center">
              <div className="col-md-8">
                <div className="d-flex align-items-center">
                  {tenant.branding?.logo ? (
                    <img 
                      src={tenant.branding.logo} 
                      alt={tenant.name}
                      className="rounded-3 bg-white p-2 me-3 shadow"
                      style={{ width: '80px', height: '80px', objectFit: 'contain' }}
                    />
                  ) : (
                    <div 
                      className="rounded-3 d-flex align-items-center justify-content-center text-white fw-bold me-3 shadow"
                      style={{ 
                        width: '80px', 
                        height: '80px',
                        fontSize: '2.5rem',
                        backgroundColor: 'rgba(255,255,255,0.2)',
                        backdropFilter: 'blur(10px)'
                      }}
                    >
                      {tenant.name?.charAt(0) || 'T'}
                    </div>
                  )}
                  <div className="text-white">
                    <h3 className="mb-1 fw-bold">{tenant.name}</h3>
                    <p className="mb-2 opacity-75">
                      <i className="bi bi-building me-2"></i>
                      {tenant.company_name || tenant.name}
                    </p>
                    <div className="d-flex flex-wrap gap-2">
                      <Badge className={`px-3 py-2 ${
                        tenant.status === 'active' ? 'bg-success' :
                        tenant.status === 'pending' ? 'bg-warning text-dark' : 'bg-secondary'
                      }`}>
                        <i className="bi bi-circle-fill me-2" style={{ fontSize: '8px' }}></i>
                        {(tenant.status || 'unknown').toUpperCase()}
                      </Badge>
                      <Badge className="bg-white bg-opacity-25 text-white px-3 py-2">
                        <i className="bi bi-building me-2"></i>
                        {tenant.building || 'Building A'}
                      </Badge>
                      <Badge className="bg-white bg-opacity-25 text-white px-3 py-2">
                        <i className="bi bi-geo-alt me-2"></i>
                        {tenant.zone || 'Technology Zone'}
                      </Badge>
                      <Badge className="bg-white bg-opacity-25 text-white px-3 py-2">
                        <i className="bi bi-tag me-2"></i>
                        {tenant.business_type || 'Technology'}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-md-4 text-md-end mt-3 mt-md-0">
                <div className="text-white">
                  <div className="small opacity-75 mb-1">Tenant Code</div>
                  <div className="h4 fw-bold mb-0">{tenant.tenant_code || 'TEN-001'}</div>
                </div>
              </div>
            </div>
          </div>
          <CardContent className="p-4">
            <div className="row g-4">
              <div className="col-lg-6">
                <Card className="border-0 bg-light h-100">
                  <CardHeader className="bg-primary text-white">
                    <CardTitle className="mb-0 text-white"><i className="bi bi-building me-2"></i>Organization Details</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="d-flex flex-column gap-3">
                      <div className="d-flex justify-content-between align-items-center border-bottom pb-2">
                        <span className="text-muted fw-semibold">Business Type:</span>
                        <Badge variant="primary">{tenant.business_type || 'Technology'}</Badge>
                      </div>
                      <div className="d-flex justify-content-between align-items-center border-bottom pb-2">
                        <span className="text-muted fw-semibold">Zone:</span>
                        <Badge variant="success">{tenant.zone || 'Technology Zone'}</Badge>
                      </div>
                      <div className="d-flex justify-content-between align-items-center">
                        <span className="text-muted fw-semibold">Employees:</span>
                        <span className="fw-bold">{tenant.employee_count || tenant.max_employees || 'N/A'}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <div className="col-lg-6">
                <Card className="border-0 bg-light h-100">
                  <CardHeader className="bg-success text-white">
                    <CardTitle className="mb-0 text-white"><i className="bi bi-person-lines-fill me-2"></i>Contact Information</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="d-flex flex-column gap-3">
                      <div className="d-flex align-items-center border-bottom pb-2">
                        <i className="bi bi-envelope-fill text-primary me-3" style={{ fontSize: '1.2rem' }}></i>
                        <div className="flex-grow-1">
                          <div className="text-muted small">Email</div>
                          <div className="fw-medium">{tenant.email}</div>
                        </div>
                      </div>
                      <div className="d-flex align-items-center border-bottom pb-2">
                        <i className="bi bi-telephone-fill text-success me-3" style={{ fontSize: '1.2rem' }}></i>
                        <div className="flex-grow-1">
                          <div className="text-muted small">Phone</div>
                          <div className="fw-medium">{tenant.phone || 'Not provided'}</div>
                        </div>
                      </div>
                      <div className="d-flex align-items-center">
                        <i className="bi bi-geo-alt-fill text-danger me-3" style={{ fontSize: '1.2rem' }}></i>
                        <div className="flex-grow-1">
                          <div className="text-muted small">Location</div>
                          <div className="fw-medium">
                            {tenant.building && <Badge variant="secondary" className="me-1">{tenant.building}</Badge>}
                            {tenant.floor && <Badge variant="secondary" className="me-1">Floor {tenant.floor}</Badge>}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </CardContent>
        </Card>
        )}

        {/* SECTION 2: MATERIALS LIST */}
        {currentSection === 2 && (
          <Card className="border-0 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white">
              <div className="d-flex justify-content-between align-items-center">
                <CardTitle className="text-white mb-0">
                  <i className="bi bi-box-seam me-2"></i>
                  Company Materials
                </CardTitle>
                <div className="d-flex gap-2">
                  <Badge variant="light" className="px-3 py-2">
                    <i className="bi bi-box-seam me-1"></i>
                    Total: {tenant.kpis?.totalMaterials || 0}
                  </Badge>
                  <Badge variant="success" className="px-3 py-2">
                    <i className="bi bi-check-circle me-1"></i>
                    Active: {tenant.kpis?.activeMaterials || 0}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {/* Summary Cards */}
              <div className="row g-3 mb-4">
                <div className="col-md-3">
                  <div className="p-3 bg-primary bg-opacity-10 rounded-3 text-center">
                    <i className="bi bi-clock-history text-primary" style={{ fontSize: '2rem' }}></i>
                    <h4 className="mb-0 mt-2 text-primary">{tenant.kpis?.pendingApprovals || 0}</h4>
                    <small className="text-muted">Pending</small>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="p-3 bg-success bg-opacity-10 rounded-3 text-center">
                    <i className="bi bi-check-circle text-success" style={{ fontSize: '2rem' }}></i>
                    <h4 className="mb-0 mt-2 text-success">{tenant.kpis?.approvedMaterials || 0}</h4>
                    <small className="text-muted">Approved</small>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="p-3 bg-info bg-opacity-10 rounded-3 text-center">
                    <i className="bi bi-arrow-right-circle text-info" style={{ fontSize: '2rem' }}></i>
                    <h4 className="mb-0 mt-2 text-info">{tenant.kpis?.inTransitMaterials || 0}</h4>
                    <small className="text-muted">In Transit</small>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="p-3 bg-danger bg-opacity-10 rounded-3 text-center">
                    <i className="bi bi-x-circle text-danger" style={{ fontSize: '2rem' }}></i>
                    <h4 className="mb-0 mt-2 text-danger">{tenant.kpis?.rejectedMaterials || 0}</h4>
                    <small className="text-muted">Rejected</small>
                  </div>
                </div>
              </div>

              {/* Materials Table */}
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-light">
                    <tr>
                      <th><i className="bi bi-hash me-1"></i>Tracking #</th>
                      <th><i className="bi bi-box me-1"></i>Company</th>
                      <th><i className="bi bi-calendar me-1"></i>Due Date</th>
                      <th><i className="bi bi-truck me-1"></i>Vehicle</th>
                      <th><i className="bi bi-flag me-1"></i>Status</th>
                      <th><i className="bi bi-clock me-1"></i>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tenant.materials && tenant.materials.length > 0 ? (
                      tenant.materials.slice(0, 10).map((material, index) => (
                        <tr key={material.id || index}>
                          <td>
                            <code className="text-primary">{material.tracking_number || 'N/A'}</code>
                          </td>
                          <td>
                            <strong>{material.company_name || tenant.name}</strong>
                          </td>
                          <td>
                            <i className="bi bi-calendar3 me-1 text-muted"></i>
                            {material.due_date ? new Date(material.due_date).toLocaleDateString() : 'N/A'}
                          </td>
                          <td>
                            <span className="badge bg-secondary">{material.vehicle_plate_no || 'N/A'}</span>
                          </td>
                          <td>
                            {material.status === 'approved' && <Badge variant="success"><i className="bi bi-check-circle me-1"></i>Approved</Badge>}
                            {material.status === 'pending' && <Badge variant="warning"><i className="bi bi-clock me-1"></i>Pending</Badge>}
                            {material.status === 'rejected' && <Badge variant="danger"><i className="bi bi-x-circle me-1"></i>Rejected</Badge>}
                            {material.status === 'in_transit' && <Badge variant="info"><i className="bi bi-truck me-1"></i>In Transit</Badge>}
                            {!material.status && <Badge variant="secondary">Unknown</Badge>}
                          </td>
                          <td className="text-muted small">
                            {material.created_at ? new Date(material.created_at).toLocaleDateString() : 'N/A'}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="text-center py-5">
                          <i className="bi bi-inbox text-muted" style={{ fontSize: '3rem' }}></i>
                          <p className="text-muted mt-3">No materials found for this company</p>
                          <small className="text-muted">Materials will appear here once registered</small>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {tenant.materials && tenant.materials.length > 10 && (
                <div className="text-center mt-3">
                  <small className="text-muted">Showing 10 of {tenant.materials.length} materials</small>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* SECTION 3: ACTIVITY LOG */}
        {currentSection === 3 && (
          <Card className="border-0 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-gray-700 to-gray-900 text-white">
              <CardTitle className="text-white mb-0">
                <i className="bi bi-clock-history me-2"></i>
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="alert alert-warning">
                <i className="bi bi-info-circle me-2"></i>
                Activity tracking will be available soon. Connect to backend API for real-time activity logs.
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default CurrentTenantProfile;
