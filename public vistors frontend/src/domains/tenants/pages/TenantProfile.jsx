import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ConfigManager } from '../../../core/config/SystemConfig';
import { TenantsApi } from '../../../infrastructure/api';
import Badge from '../../../shared/components/atoms/Badge';
import LoadingSpinner from '../../../shared/components/atoms/LoadingSpinner';
import Alert from '../../../shared/components/atoms/Alert';
import { Card } from '../../../shared/components/molecules';
import Button from '../../../shared/components/atoms/Button';

/**
 * Enterprise Tenant Profile Page - Ethiopian IT Park Corporation
 * Comprehensive tenant overview with real API integration
 * Follows Clean Architecture and Atomic Design principles
 * Dynamic, configurable, and fully professional
 */
const TenantProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  // State Management
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [activities, setActivities] = useState([]);
  const [stats, setStats] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null);

  // Dynamic Configuration from SystemConfig
  const config = useMemo(() => {
    return ConfigManager.get('tenants', {
      refreshInterval: 30000, // 30 seconds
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
        primaryColor: '#0C7C92', // Ethiopian IT Park primary
        secondaryColor: '#6EC9C4', // Ethiopian IT Park secondary
        accentColor: '#16284F' // Ethiopian IT Park accent
      }
    });
  }, []);

  // Real API Integration - Fetch tenant data
  const fetchTenant = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Fetching tenant data for ID:', id);
      
      // Check if ID is valid (not the route parameter placeholder)
      if (!id || id === ':id' || id === 'undefined') {
        throw new Error('Invalid tenant ID. Please select a tenant from the list.');
      }
      
      // Fetch tenant details from real API
      const response = await TenantsApi.getById(id);
      
      console.log('🔍 API Response:', response);
      console.log('🔍 Response type:', typeof response);
      console.log('🔍 Response keys:', Object.keys(response || {}));
      
      // Handle Axios response format
      let tenantData = null;
      
      if (response && response.data && response.data.success && response.data.data) {
        // Axios response with nested data: response.data.data
        tenantData = response.data.data;
        console.log('🔍 Extracted tenant data:', tenantData);
      } else if (response && response.data && response.data.id) {
        // Direct tenant object in response.data
        tenantData = response.data;
      } else if (response && response.success && response.data) {
        // Standard API response format
        tenantData = response.data;
      } else {
        console.error('🔍 Unexpected response format:', response);
        throw new Error('Invalid response format');
      }
      
      if (tenantData) {
        // Process and enhance tenant data
        const processedTenant = {
          ...tenantData,
          // Parse JSON fields if they're strings
          settings: typeof tenantData.settings === 'string' 
            ? JSON.parse(tenantData.settings || '{}') 
            : tenantData.settings || {},
          branding: typeof tenantData.branding === 'string'
            ? JSON.parse(tenantData.branding || '{}')
            : tenantData.branding || {},
          
          // Ensure KPIs are properly formatted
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
          
          // Format dates
          createdAt: tenantData.created_at,
          updatedAt: tenantData.updated_at,
          lastActivity: tenantData.last_activity || tenantData.updated_at
        };
        
        setTenant(processedTenant);
        setLastRefresh(new Date());
        
        console.log('✅ Tenant data loaded successfully:', processedTenant.name);
        console.log('🔍 Full processed tenant:', processedTenant);
        
        // Fetch related activities if feature is enabled
        if (config.features.activityTracking) {
          await fetchActivities(id);
        }
      } else {
        throw new Error('No tenant data received');
      }
      
    } catch (err) {
      console.error('❌ Full error object:', err);
      console.error('❌ Error response:', err.response);
      console.error('❌ Error data:', err.response?.data);
      console.error('❌ Error status:', err.response?.status);
      console.error('❌ Error message:', err.message);
      
      let errorMessage = 'Failed to load tenant details';
      
      if (err.response) {
        // Server responded with error status
        errorMessage = err.response.data?.message || `Server error: ${err.response.status}`;
      } else if (err.request) {
        // Request was made but no response received
        errorMessage = 'Cannot connect to server. Please check if the backend is running.';
      } else {
        // Something else happened
        errorMessage = err.message || 'Unknown error occurred';
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [id, config.features.activityTracking]);
  
  // Fetch tenant activities
  const fetchActivities = useCallback(async (tenantId) => {
    try {
      // This would be a real API call to get tenant activities
      // For now, we'll use mock data but structured for real implementation
      const mockActivities = [
        {
          id: 1,
          title: 'Material Request Approved',
          subtitle: `Laptop delivery approved for ${tenant?.name || 'tenant'}`,
          description: 'High-value equipment approved for delivery to Building A',
          status: 'completed',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
          user: 'System Admin',
          type: 'material_approval',
          data: {
            material_id: 'MAT-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
            value: 'ETB ' + (Math.random() * 50000 + 10000).toFixed(0),
            approver: 'IT Manager'
          }
        },
        {
          id: 2,
          title: 'Visitor Check-in',
          subtitle: 'Client meeting in progress',
          description: 'External consultant checked in for strategic planning meeting',
          status: 'active',
          timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 minutes ago
          user: 'Reception Desk',
          type: 'visitor_checkin',
          data: {
            visitor_name: 'Dr. Alemayehu Tadesse',
            company: 'Ethiopian Tech Solutions',
            purpose: 'Strategic Planning Meeting',
            building: 'Building A',
            floor: '3rd Floor'
          }
        },
        {
          id: 3,
          title: 'Settings Updated',
          subtitle: 'Approval workflow configuration changed',
          description: 'Updated material approval thresholds and notification settings',
          status: 'completed',
          timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
          user: 'Tenant Admin',
          type: 'settings_update',
          data: {
            setting: 'Approval Workflow',
            old_value: 'ETB 5,000',
            new_value: 'ETB 10,000',
            changed_by: tenant?.contact_person || 'Admin'
          }
        }
      ];
      
      setActivities(mockActivities);
      
    } catch (err) {
      console.error('Error fetching activities:', err);
      // Don't show error for activities, just log it
    }
  }, [tenant]);

  useEffect(() => {
    fetchTenant();
  }, [fetchTenant]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'bi bi-grid' },
    { id: 'staff', label: 'Staff & Users', icon: 'bi bi-people' },
    { id: 'branding', label: 'Branding & Theme', icon: 'bi bi-palette' },
    { id: 'policies', label: 'Policies & Workflows', icon: 'bi bi-shield-check' },
    { id: 'automation', label: 'Automation', icon: 'bi bi-robot' },
    { id: 'integrations', label: 'Integrations', icon: 'bi bi-plug' },
    { id: 'reports', label: 'Reports & Export', icon: 'bi bi-file-earmark-text' },
    { id: 'activity', label: 'Activity & Logs', icon: 'bi bi-clock-history' }
  ];

  // Refresh data function
  const refreshData = useCallback(async () => {
    setUpdating(true);
    try {
      await fetchTenant();
    } finally {
      setUpdating(false);
    }
  }, [fetchTenant]);

  // Auto-refresh functionality
  useEffect(() => {
    if (config.features.realTimeUpdates && config.refreshInterval) {
      const interval = setInterval(refreshData, config.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [config.features.realTimeUpdates, config.refreshInterval, refreshData]);

  const renderOverview = () => (
    <div className="space-y-8">
      {/* Real-time Status Banner */}
      {lastRefresh && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse mr-3"></div>
              <div>
                <p className="text-green-800 font-medium text-sm">Live Data</p>
                <p className="text-green-600 text-xs">Last updated: {lastRefresh.toLocaleTimeString()}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={refreshData}
              disabled={updating}
              className="border-green-300 text-green-700 hover:bg-green-100"
            >
              {updating ? (
                <LoadingSpinner size="small" className="mr-2" />
              ) : (
                <i className="bi bi-arrow-clockwise mr-2"></i>
              )}
              Refresh
            </Button>
          </div>
        </div>
      )}

      {/* Enhanced KPI Cards with Ethiopian IT Park Branding */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-200 hover:shadow-lg transition-all duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500 opacity-10 rounded-full -mr-10 -mt-10"></div>
          <div className="p-6 relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-blue-700 mb-1">Active Visitors</p>
                <p className="text-3xl font-bold text-blue-800">{tenant.kpis.activeVisitors}</p>
                <p className="text-xs text-blue-600 mt-1">
                  Total: {tenant.kpis.totalVisitors?.toLocaleString() || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center shadow-lg">
                <i className="bi bi-person-check-fill text-white text-lg"></i>
              </div>
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden bg-gradient-to-br from-green-50 to-emerald-100 border-green-200 hover:shadow-lg transition-all duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-green-500 opacity-10 rounded-full -mr-10 -mt-10"></div>
          <div className="p-6 relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-green-700 mb-1">Active Materials</p>
                <p className="text-3xl font-bold text-green-800">{tenant.kpis.activeMaterials}</p>
                <p className="text-xs text-green-600 mt-1">
                  Total: {tenant.kpis.totalMaterials?.toLocaleString() || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center shadow-lg">
                <i className="bi bi-box-fill text-white text-lg"></i>
              </div>
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden bg-gradient-to-br from-orange-50 to-amber-100 border-orange-200 hover:shadow-lg transition-all duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-orange-500 opacity-10 rounded-full -mr-10 -mt-10"></div>
          <div className="p-6 relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-orange-700 mb-1">Pending Approvals</p>
                <p className="text-3xl font-bold text-orange-800">{tenant.kpis.pendingApprovals}</p>
                <p className="text-xs text-orange-600 mt-1">
                  Rate: {typeof tenant.kpis.approvalRate === 'number' ? tenant.kpis.approvalRate.toFixed(1) : parseFloat(tenant.kpis.approvalRate || 0).toFixed(1)}%
                </p>
              </div>
              <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center shadow-lg">
                <i className="bi bi-clock-fill text-white text-lg"></i>
              </div>
            </div>
          </div>
        </Card>

        <Card className="relative overflow-hidden bg-gradient-to-br from-purple-50 to-violet-100 border-purple-200 hover:shadow-lg transition-all duration-300">
          <div className="absolute top-0 right-0 w-20 h-20 bg-purple-500 opacity-10 rounded-full -mr-10 -mt-10"></div>
          <div className="p-6 relative">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-purple-700 mb-1">Total Users</p>
                <p className="text-3xl font-bold text-purple-800">{tenant.kpis.totalUsers}</p>
                <p className="text-xs text-purple-600 mt-1">
                  Avg Process: {tenant.kpis.avgApprovalTime}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center shadow-lg">
                <i className="bi bi-people-fill text-white text-lg"></i>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Enhanced Details Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-gradient-to-br from-gray-50 to-blue-50 border-gray-200 hover:shadow-lg transition-all duration-300">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-4 rounded-t-lg">
            <div className="flex items-center">
              <i className="bi bi-building text-white text-lg mr-3"></i>
              <h3 className="text-lg font-semibold text-white">Organization Details</h3>
            </div>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600 font-medium flex items-center">
                  <i className="bi bi-briefcase text-blue-500 mr-2"></i>
                  Business Type
                </span>
                <Badge className="bg-blue-100 text-blue-800 px-3 py-1 text-sm">
                  {tenant.business_type || 'Technology'}
                </Badge>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600 font-medium flex items-center">
                  <i className="bi bi-geo-alt text-blue-500 mr-2"></i>
                  Zone
                </span>
                <Badge className="bg-green-100 text-green-800 px-3 py-1 text-sm">
                  {tenant.zone || 'Technology Zone'}
                </Badge>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600 font-medium flex items-center">
                  <i className="bi bi-tags text-blue-500 mr-2"></i>
                  Category
                </span>
                <Badge className="bg-purple-100 text-purple-800 px-3 py-1 text-sm">
                  {tenant.category || 'Technology'}
                </Badge>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600 font-medium flex items-center">
                  <i className="bi bi-people text-blue-500 mr-2"></i>
                  Employees
                </span>
                <span className="font-semibold text-gray-900">{tenant.employee_count || tenant.max_employees || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600 font-medium flex items-center">
                  <i className="bi bi-globe text-blue-500 mr-2"></i>
                  Website
                </span>
                {tenant.website ? (
                  <a 
                    href={tenant.website} 
                    className="text-blue-600 hover:text-blue-800 hover:underline font-medium" 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    {tenant.website.replace(/^https?:\/\//, '')}
                  </a>
                ) : (
                  <span className="text-gray-400 text-sm">Not provided</span>
                )}
              </div>
              <div className="flex items-center justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600 font-medium flex items-center">
                  <i className="bi bi-calendar-plus text-blue-500 mr-2"></i>
                  Joined
                </span>
                <span className="font-semibold text-gray-900">
                  {new Date(tenant.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-gray-600 font-medium flex items-center">
                  <i className="bi bi-activity text-blue-500 mr-2"></i>
                  Last Activity
                </span>
                <span className="font-semibold text-gray-900">
                  {tenant.lastActivity ? new Date(tenant.lastActivity).toLocaleDateString() : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-gray-50 to-green-50 border-gray-200 hover:shadow-lg transition-all duration-300">
          <div className="bg-gradient-to-r from-green-600 to-emerald-700 p-4 rounded-t-lg">
            <div className="flex items-center">
              <i className="bi bi-person-lines-fill text-white text-lg mr-3"></i>
              <h3 className="text-lg font-semibold text-white">Contact Information</h3>
            </div>
          </div>
          <div className="p-6">
            <div className="space-y-4">
              <div className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-gray-100">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <i className="bi bi-envelope-fill text-green-600"></i>
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-medium">Primary Email</p>
                  <p className="text-gray-900 font-medium">{tenant.email}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-gray-100">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <i className="bi bi-telephone-fill text-green-600"></i>
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-medium">Phone Number</p>
                  <p className="text-gray-900 font-medium">{tenant.phone || 'Not provided'}</p>
                </div>
              </div>
              
              {tenant.contact_person && (
                <div className="flex items-center space-x-3 p-3 bg-white rounded-lg border border-gray-100">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <i className="bi bi-person-fill text-green-600"></i>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 font-medium">Contact Person</p>
                    <p className="text-gray-900 font-medium">{tenant.contact_person}</p>
                    {tenant.contact_email && (
                      <p className="text-gray-600 text-sm">{tenant.contact_email}</p>
                    )}
                  </div>
                </div>
              )}
              
              <div className="flex items-start space-x-3 p-3 bg-white rounded-lg border border-gray-100">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mt-1">
                  <i className="bi bi-geo-alt-fill text-green-600"></i>
                </div>
                <div className="flex-1">
                  <p className="text-xs text-gray-500 font-medium">Business Address</p>
                  <p className="text-gray-900 font-medium leading-relaxed">
                    {tenant.address || 'Ethiopian IT Park, Addis Ababa'}
                  </p>
                  {(tenant.building || tenant.floor || tenant.unit) && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {tenant.building && (
                        <Badge className="bg-gray-100 text-gray-700 text-xs px-2 py-1">
                          {tenant.building}
                        </Badge>
                      )}
                      {tenant.floor && (
                        <Badge className="bg-gray-100 text-gray-700 text-xs px-2 py-1">
                          Floor {tenant.floor}
                        </Badge>
                      )}
                      {tenant.unit && (
                        <Badge className="bg-gray-100 text-gray-700 text-xs px-2 py-1">
                          Unit {tenant.unit}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  const renderStaff = () => (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Staff Members</h3>
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2">
          <i className="bi bi-plus"></i>
          <span>Invite Staff</span>
        </button>
      </div>
      
      <div className="space-y-4">
        {tenant.staff.map(member => (
          <div key={member.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                {member.name.charAt(0)}
              </div>
              <div>
                <h4 className="font-medium text-gray-900">{member.name}</h4>
                <p className="text-sm text-gray-600">{member.email}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Badge variant="info" shape="pill">{member.role}</Badge>
              <Badge 
                variant={member.status === 'active' ? 'success' : 'secondary'} 
                shape="pill"
              >
                {member.status}
              </Badge>
              <div className="text-sm text-gray-500">
                Last login: {new Date(member.lastLogin).toLocaleDateString()}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );

  const renderActivity = () => (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-gray-50 to-purple-50 border-gray-200">
        <div className="bg-gradient-to-r from-purple-600 to-violet-700 p-4 rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <i className="bi bi-clock-history text-white text-lg mr-3"></i>
              <h3 className="text-lg font-semibold text-white">Recent Activity</h3>
            </div>
            <Badge className="bg-white bg-opacity-20 text-white px-3 py-1 text-sm">
              {activities.length} Events
            </Badge>
          </div>
        </div>
        <div className="p-6">
          {activities.length > 0 ? (
            <div className="space-y-4">
              {activities.map((activity, index) => (
                <div 
                  key={activity.id} 
                  className="flex items-start space-x-4 p-4 bg-white rounded-lg border border-gray-100 hover:shadow-md transition-all duration-200"
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    activity.status === 'completed' ? 'bg-green-100' :
                    activity.status === 'active' ? 'bg-blue-100' :
                    activity.status === 'pending' ? 'bg-orange-100' : 'bg-gray-100'
                  }`}>
                    <i className={`${
                      activity.type === 'material_approval' ? 'bi bi-box-check' :
                      activity.type === 'visitor_checkin' ? 'bi bi-person-check' :
                      activity.type === 'settings_update' ? 'bi bi-gear' : 'bi bi-activity'
                    } ${
                      activity.status === 'completed' ? 'text-green-600' :
                      activity.status === 'active' ? 'text-blue-600' :
                      activity.status === 'pending' ? 'text-orange-600' : 'text-gray-600'
                    }`}></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-sm font-semibold text-gray-900">{activity.title}</h4>
                      <Badge className={`text-xs px-2 py-1 ${
                        activity.status === 'completed' ? 'bg-green-100 text-green-800' :
                        activity.status === 'active' ? 'bg-blue-100 text-blue-800' :
                        activity.status === 'pending' ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {activity.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{activity.subtitle}</p>
                    <p className="text-xs text-gray-500 mb-2">{activity.description}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <span className="flex items-center">
                          <i className="bi bi-person mr-1"></i>
                          {activity.user}
                        </span>
                        <span className="flex items-center">
                          <i className="bi bi-clock mr-1"></i>
                          {new Date(activity.timestamp).toLocaleString()}
                        </span>
                      </div>
                      {activity.data && (
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(activity.data).slice(0, 2).map(([key, value]) => (
                            <Badge key={key} className="bg-gray-100 text-gray-600 text-xs px-2 py-1">
                              {typeof value === 'string' ? value : JSON.stringify(value)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <i className="bi bi-clock-history text-gray-400 text-4xl mb-4"></i>
              <h4 className="text-lg font-medium text-gray-600 mb-2">No Recent Activity</h4>
              <p className="text-gray-500">Activity will appear here as actions are performed.</p>
            </div>
          )}
        </div>
      </Card>
    </div>
  );

  const renderBranding = () => (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Brand Colors & Theme</h3>
        <div className="row g-4">
          <div className="col-md-4">
            <label className="form-label">Primary Color</label>
            <div className="input-group">
              <input
                type="color"
                className="form-control form-control-color"
                value={tenant.branding?.primaryColor || '#0C7C92'}
                readOnly
              />
              <input
                type="text"
                className="form-control"
                value={tenant.branding?.primaryColor || '#0C7C92'}
                readOnly
              />
            </div>
          </div>
          <div className="col-md-4">
            <label className="form-label">Secondary Color</label>
            <div className="input-group">
              <input
                type="color"
                className="form-control form-control-color"
                value={tenant.branding?.secondaryColor || '#6EC9C4'}
                readOnly
              />
              <input
                type="text"
                className="form-control"
                value={tenant.branding?.secondaryColor || '#6EC9C4'}
                readOnly
              />
            </div>
          </div>
          <div className="col-md-4">
            <label className="form-label">Accent Color</label>
            <div className="input-group">
              <input
                type="color"
                className="form-control form-control-color"
                value={tenant.branding?.accentColor || '#16284F'}
                readOnly
              />
              <input
                type="text"
                className="form-control"
                value={tenant.branding?.accentColor || '#16284F'}
                readOnly
              />
            </div>
          </div>
        </div>
        
        <div className="mt-4">
          <label className="form-label">Company Logo</label>
          <div className="d-flex align-items-center">
            <div className="me-3">
              {tenant.branding?.logo ? (
                <img 
                  src={tenant.branding.logo} 
                  alt="Company Logo"
                  className="rounded"
                  style={{ width: '80px', height: '80px', objectFit: 'contain' }}
                />
              ) : (
                <div 
                  className="rounded d-flex align-items-center justify-content-center text-white fw-bold"
                  style={{ 
                    width: '80px', 
                    height: '80px',
                    backgroundColor: tenant.branding?.primaryColor || '#0C7C92'
                  }}
                >
                  {tenant.name?.charAt(0) || 'T'}
                </div>
              )}
            </div>
            <div>
              <button className="btn btn-outline-primary btn-sm">
                <i className="bi bi-upload me-2"></i>
                Update Logo
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <h5>Brand Preview</h5>
          <div 
            className="p-4 rounded border"
            style={{ 
              backgroundColor: (tenant.branding?.secondaryColor || '#6EC9C4') + '20',
              borderColor: tenant.branding?.primaryColor || '#0C7C92'
            }}
          >
            <h4 style={{ color: tenant.branding?.primaryColor || '#0C7C92' }}>
              {tenant.name}
            </h4>
            <p style={{ color: tenant.branding?.accentColor || '#16284F' }}>
              This is how your branding appears in the system
            </p>
          </div>
        </div>
      </Card>
    </div>
  );

  const renderPolicies = () => (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Approval Workflows</h3>
        <div className="row g-4">
          <div className="col-md-6">
            <label className="form-label">Approval Steps</label>
            <select className="form-select" defaultValue="2">
              <option value="1">1 Step (Direct Approval)</option>
              <option value="2">2 Steps (Manager → Admin)</option>
              <option value="3">3 Steps (Manager → Security → Admin)</option>
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label">Auto-Approval Threshold</label>
            <div className="input-group">
              <span className="input-group-text">ETB</span>
              <input type="number" className="form-control" defaultValue="5000" />
            </div>
          </div>
        </div>
        
        <div className="mt-4">
          <h5>Notification Settings</h5>
          <div className="form-check">
            <input className="form-check-input" type="checkbox" defaultChecked />
            <label className="form-check-label">Email notifications for approvals</label>
          </div>
          <div className="form-check">
            <input className="form-check-input" type="checkbox" defaultChecked />
            <label className="form-check-label">SMS notifications for urgent requests</label>
          </div>
          <div className="form-check">
            <input className="form-check-input" type="checkbox" />
            <label className="form-check-label">Push notifications</label>
          </div>
        </div>

        <div className="mt-4">
          <h5>Business Rules</h5>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Max Visitors per Day</label>
              <input type="number" className="form-control" defaultValue="25" />
            </div>
            <div className="col-md-6">
              <label className="form-label">Visitor Photo Required</label>
              <select className="form-select" defaultValue="true">
                <option value="true">Yes, Required</option>
                <option value="false">No, Optional</option>
              </select>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );

  const renderAutomation = () => (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Automation Rules</h3>
        
        <div className="alert alert-info">
          <i className="bi bi-info-circle me-2"></i>
          Configure automated workflows to streamline your operations
        </div>

        <div className="row g-4">
          <div className="col-md-6">
            <div className="card">
              <div className="card-body">
                <h6 className="card-title">
                  <i className="bi bi-robot text-primary me-2"></i>
                  Auto-Approve Materials
                </h6>
                <p className="card-text">Automatically approve material requests under ETB 5,000</p>
                <div className="form-check form-switch">
                  <input className="form-check-input" type="checkbox" />
                  <label className="form-check-label">Enable</label>
                </div>
              </div>
            </div>
          </div>
          
          <div className="col-md-6">
            <div className="card">
              <div className="card-body">
                <h6 className="card-title">
                  <i className="bi bi-clock text-warning me-2"></i>
                  Auto-Disable Inactive
                </h6>
                <p className="card-text">Automatically disable tenant after 90 days of inactivity</p>
                <div className="form-check form-switch">
                  <input className="form-check-input" type="checkbox" defaultChecked />
                  <label className="form-check-label">Enable</label>
                </div>
              </div>
            </div>
          </div>
          
          <div className="col-md-6">
            <div className="card">
              <div className="card-body">
                <h6 className="card-title">
                  <i className="bi bi-bell text-info me-2"></i>
                  Smart Notifications
                </h6>
                <p className="card-text">Send contextual notifications based on user activity</p>
                <div className="form-check form-switch">
                  <input className="form-check-input" type="checkbox" defaultChecked />
                  <label className="form-check-label">Enable</label>
                </div>
              </div>
            </div>
          </div>
          
          <div className="col-md-6">
            <div className="card">
              <div className="card-body">
                <h6 className="card-title">
                  <i className="bi bi-shield-check text-success me-2"></i>
                  Auto-Apply Branding
                </h6>
                <p className="card-text">Apply tenant branding automatically on login</p>
                <div className="form-check form-switch">
                  <input className="form-check-input" type="checkbox" defaultChecked />
                  <label className="form-check-label">Enable</label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );

  const renderIntegrations = () => (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">System Integrations</h3>
        
        <div className="row g-4">
          <div className="col-md-6">
            <div className="card">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div className="d-flex align-items-center">
                    <i className="bi bi-envelope text-primary fs-4 me-3"></i>
                    <div>
                      <h6 className="mb-0">Email Integration</h6>
                      <small className="text-muted">SMTP Configuration</small>
                    </div>
                  </div>
                  <Badge variant="success">Active</Badge>
                </div>
                <p className="text-muted">Send notifications via email</p>
                <button className="btn btn-outline-primary btn-sm">Configure</button>
              </div>
            </div>
          </div>
          
          <div className="col-md-6">
            <div className="card">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div className="d-flex align-items-center">
                    <i className="bi bi-phone text-success fs-4 me-3"></i>
                    <div>
                      <h6 className="mb-0">SMS Integration</h6>
                      <small className="text-muted">Ethio Telecom</small>
                    </div>
                  </div>
                  <Badge variant="secondary">Inactive</Badge>
                </div>
                <p className="text-muted">Send SMS notifications</p>
                <button className="btn btn-outline-primary btn-sm">Setup</button>
              </div>
            </div>
          </div>
          
          <div className="col-md-6">
            <div className="card">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div className="d-flex align-items-center">
                    <i className="bi bi-qr-code text-info fs-4 me-3"></i>
                    <div>
                      <h6 className="mb-0">QR Code System</h6>
                      <small className="text-muted">Material & Visitor QR</small>
                    </div>
                  </div>
                  <Badge variant="success">Active</Badge>
                </div>
                <p className="text-muted">Generate and validate QR codes</p>
                <button className="btn btn-outline-primary btn-sm">Manage</button>
              </div>
            </div>
          </div>
          
          <div className="col-md-6">
            <div className="card">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div className="d-flex align-items-center">
                    <i className="bi bi-camera text-warning fs-4 me-3"></i>
                    <div>
                      <h6 className="mb-0">Photo Capture</h6>
                      <small className="text-muted">Visitor Photos</small>
                    </div>
                  </div>
                  <Badge variant="success">Active</Badge>
                </div>
                <p className="text-muted">Capture visitor photos for security</p>
                <button className="btn btn-outline-primary btn-sm">Settings</button>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );

  const renderReports = () => (
    <div className="space-y-6">
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Reports & Data Export</h3>
        
        <div className="row g-4">
          <div className="col-md-4">
            <div className="card text-center">
              <div className="card-body">
                <i className="bi bi-people text-primary fs-1 mb-3"></i>
                <h6>Visitor Reports</h6>
                <p className="text-muted">Export visitor data and analytics</p>
                <div className="btn-group-vertical d-grid gap-2">
                  <button className="btn btn-outline-primary btn-sm">
                    <i className="bi bi-file-pdf me-2"></i>PDF
                  </button>
                  <button className="btn btn-outline-success btn-sm">
                    <i className="bi bi-file-excel me-2"></i>Excel
                  </button>
                  <button className="btn btn-outline-info btn-sm">
                    <i className="bi bi-file-text me-2"></i>CSV
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          <div className="col-md-4">
            <div className="card text-center">
              <div className="card-body">
                <i className="bi bi-box text-success fs-1 mb-3"></i>
                <h6>Material Reports</h6>
                <p className="text-muted">Export material tracking data</p>
                <div className="btn-group-vertical d-grid gap-2">
                  <button className="btn btn-outline-primary btn-sm">
                    <i className="bi bi-file-pdf me-2"></i>PDF
                  </button>
                  <button className="btn btn-outline-success btn-sm">
                    <i className="bi bi-file-excel me-2"></i>Excel
                  </button>
                  <button className="btn btn-outline-info btn-sm">
                    <i className="bi bi-file-text me-2"></i>CSV
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          <div className="col-md-4">
            <div className="card text-center">
              <div className="card-body">
                <i className="bi bi-graph-up text-info fs-1 mb-3"></i>
                <h6>Analytics Reports</h6>
                <p className="text-muted">Export comprehensive analytics</p>
                <div className="btn-group-vertical d-grid gap-2">
                  <button className="btn btn-outline-primary btn-sm">
                    <i className="bi bi-file-pdf me-2"></i>PDF
                  </button>
                  <button className="btn btn-outline-success btn-sm">
                    <i className="bi bi-file-excel me-2"></i>Excel
                  </button>
                  <button className="btn btn-outline-info btn-sm">
                    <i className="bi bi-file-text me-2"></i>CSV
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="mt-4">
          <h5>Custom Report Builder</h5>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label">Date Range</label>
              <select className="form-select">
                <option>Last 7 Days</option>
                <option>Last 30 Days</option>
                <option>Last 90 Days</option>
                <option>Custom Range</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Report Type</label>
              <select className="form-select">
                <option>Visitor Summary</option>
                <option>Material Tracking</option>
                <option>Approval Analytics</option>
                <option>Activity Logs</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">Format</label>
              <select className="form-select">
                <option>PDF Report</option>
                <option>Excel Spreadsheet</option>
                <option>CSV Data</option>
                <option>JSON Data</option>
              </select>
            </div>
          </div>
          <div className="mt-3">
            <button className="btn btn-primary">
              <i className="bi bi-download me-2"></i>
              Generate Custom Report
            </button>
          </div>
        </div>
      </Card>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Loading Header */}
          <div className="flex items-center mb-8">
            <div className="w-16 h-16 bg-gray-200 rounded-xl animate-pulse mr-4"></div>
            <div>
              <div className="h-8 bg-gray-200 rounded w-48 animate-pulse mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-32 animate-pulse"></div>
            </div>
          </div>
          
          {/* Loading Tabs */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
            <div className="flex space-x-1 p-2">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-10 bg-gray-200 rounded-lg animate-pulse flex-1"></div>
              ))}
            </div>
          </div>
          
          {/* Loading Content */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded-xl animate-pulse"></div>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-64 bg-gray-200 rounded-xl animate-pulse"></div>
              <div className="h-64 bg-gray-200 rounded-xl animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 p-6">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-white shadow-xl border-0 overflow-hidden">
            <div className="bg-gradient-to-r from-red-500 to-pink-600 p-6">
              <div className="flex items-center">
                <i className="bi bi-exclamation-triangle-fill text-white text-2xl mr-4"></i>
                <div>
                  <h3 className="text-xl font-bold text-white">Unable to Load Tenant Profile</h3>
                  <p className="text-red-100 mt-1">We encountered an issue while fetching the tenant data</p>
                </div>
              </div>
            </div>
            <div className="p-8 text-center">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <i className="bi bi-building-x text-red-500 text-2xl"></i>
              </div>
              <h4 className="text-lg font-semibold text-gray-900 mb-3">
                {error.includes('Invalid tenant ID') ? 'Invalid Tenant ID' : 'Error Loading Tenant'}
              </h4>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">{error}</p>
              
              {error.includes('Invalid tenant ID') && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 max-w-md mx-auto">
                  <div className="flex items-center">
                    <i className="bi bi-info-circle text-blue-500 mr-2"></i>
                    <p className="text-blue-700 text-sm">
                      To view a tenant profile, please select a tenant from the tenants list.
                    </p>
                  </div>
                </div>
              )}
              
              <div className="flex items-center justify-center space-x-4">
                <Button
                  onClick={() => navigate('/tenants')}
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white flex items-center space-x-2"
                >
                  <i className="bi bi-arrow-left"></i>
                  <span>Go to Tenants List</span>
                </Button>
                {!error.includes('Invalid tenant ID') && (
                  <Button
                    onClick={fetchTenant}
                    variant="outline"
                    className="flex items-center space-x-2"
                  >
                    <i className="bi bi-arrow-clockwise"></i>
                    <span>Try Again</span>
                  </Button>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Enhanced Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                onClick={() => navigate('/tenants')}
                variant="outline"
                size="sm"
                className="flex items-center space-x-2 hover:bg-white hover:shadow-md transition-all duration-200"
              >
                <i className="bi bi-arrow-left"></i>
                <span>Back to Tenants</span>
              </Button>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                onClick={refreshData}
                disabled={updating}
                variant="outline"
                size="sm"
                className="flex items-center space-x-2"
              >
                {updating ? (
                  <LoadingSpinner size="small" />
                ) : (
                  <i className="bi bi-arrow-clockwise"></i>
                )}
                <span>Refresh</span>
              </Button>
            </div>
          </div>
          
          {/* Tenant Header Card */}
          <Card className="mt-6 bg-white shadow-lg border-0 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-6">
                  <div className="relative">
                    <div 
                      className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shadow-xl"
                      style={{ 
                        background: tenant.branding?.color 
                          ? `linear-gradient(135deg, ${tenant.branding.color}, ${tenant.branding.color}dd)` 
                          : 'linear-gradient(135deg, #0C7C92, #16284F)'
                      }}
                    >
                      {tenant.name?.charAt(0)?.toUpperCase() || 'T'}
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center">
                      <i className={`bi bi-${tenant.status === 'active' ? 'check-circle-fill text-green-500' : 'clock-fill text-orange-500'} text-xs`}></i>
                    </div>
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-white mb-2">{tenant.name || 'Tenant'}</h1>
                    <div className="flex items-center space-x-3">
                      <Badge 
                        className={`px-3 py-1 text-sm font-semibold ${
                          tenant.status === 'active' ? 'bg-green-100 text-green-800' :
                          tenant.status === 'pending' ? 'bg-orange-100 text-orange-800' :
                          'bg-red-100 text-red-800'
                        }`}
                      >
                        {tenant.status ? (tenant.status.charAt(0).toUpperCase() + tenant.status.slice(1)) : 'Pending'}
                      </Badge>
                      <span className="text-blue-100 text-sm">
                        ID: {tenant.tenant_code || tenant.id}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-white bg-opacity-20 border-white border-opacity-30 text-white hover:bg-white hover:bg-opacity-30"
                  >
                    <i className="bi bi-download mr-2"></i>
                    Export
                  </Button>
                  <Button 
                    onClick={() => navigate(`/tenants/${id}/edit`)}
                    className="bg-white bg-opacity-20 border-white border-opacity-30 text-white hover:bg-white hover:bg-opacity-30"
                  >
                    <i className="bi bi-pencil mr-2"></i>
                    Edit
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Modern Tabs */}
        <Card className="mb-6 bg-white shadow-sm border-0">
          <div className="p-2">
            <nav className="flex space-x-1">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-lg font-medium text-sm flex items-center space-x-2 transition-all duration-200 ${
                    activeTab === tab.id
                      ? 'bg-blue-500 text-white shadow-md'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <i className={tab.icon}></i>
                  <span>{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </Card>

        {/* Tab Content */}
        <div>
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'staff' && renderStaff()}
          {activeTab === 'activity' && renderActivity()}
          {activeTab === 'branding' && renderBranding()}
          {activeTab === 'policies' && renderPolicies()}
          {activeTab === 'integrations' && renderIntegrations()}
          {activeTab === 'automation' && renderAutomation()}
          {activeTab === 'reports' && renderReports()}
        </div>
      </div>
    </div>
  );
};

export default TenantProfile;
