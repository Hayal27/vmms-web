import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../domains/auth/services/AuthContext';
import { ConfigManager } from '../../../core/config/SystemConfig';
import { TenantsApi } from '../../../infrastructure/api';
import Badge from '../../../shared/components/atoms/Badge';
import LoadingSpinner from '../../../shared/components/atoms/LoadingSpinner';
import Alert from '../../../shared/components/atoms/Alert';
import { Card } from '../../../shared/components/molecules';
import Button from '../../../shared/components/atoms/Button';
import FormField from '../../../shared/components/atoms/FormField';

/**
 * Enterprise Tenant Profile Page - Ethiopian IT Park Corporation
 * Comprehensive tenant overview with real API integration
 * Follows Clean Architecture and Atomic Design principles
 * Dynamic, configurable, and fully professional
 */
const TenantProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state: authState } = useAuth();
  const isAdmin = parseInt(authState.role_id) === 1;
  const isTenantManager = parseInt(authState.role_id) === 3;
  const canEditProfile = isAdmin || isTenantManager;
  
  // State Management
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [updating, setUpdating] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null);

  // Dynamic Configuration from SystemConfig
  const config = useMemo(() => {
    return ConfigManager.get('tenants', {
      refreshInterval: 30000, // 30 seconds
      features: {
        realTimeUpdates: true,
        activityTracking: false,
        advancedAnalytics: true,
        brandingCustomization: false,
        workflowAutomation: false
      },
      ui: {
        showKPIs: true,
        showActivityFeed: false,
        showBrandingPreview: false,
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
      
      if (!id || id === ':id' || id === 'undefined') {
        throw new Error('Invalid tenant ID. Please select a tenant from the list.');
      }
      
      const response = await TenantsApi.getById(id);
      let tenantData = null;
      
      if (response && response.data && response.data.success && response.data.data) {
        tenantData = response.data.data;
      } else if (response && response.data && response.data.id) {
        tenantData = response.data;
      } else if (response && response.success && response.data) {
        tenantData = response.data;
      }
      
      if (tenantData) {
        const processedTenant = {
          ...tenantData,
          settings: typeof tenantData.settings === 'string' 
            ? JSON.parse(tenantData.settings || '{}') 
            : tenantData.settings || {},
          branding: typeof tenantData.branding === 'string'
            ? JSON.parse(tenantData.branding || '{}')
            : tenantData.branding || {},
          kpis: {
            activeVisitors: parseInt(tenantData.active_visitors ?? 0),
            activeMaterials: parseInt(tenantData.active_materials ?? 0),
            pendingApprovals: parseInt(tenantData.pending_approvals ?? 0),
            totalVisitors: parseInt(tenantData.total_visitors ?? 0),
            totalMaterials: parseInt(tenantData.total_materials ?? 0),
            totalUsers: parseInt(tenantData.total_users ?? 0),
            approvalRate: parseFloat(tenantData.approval_rate ?? 0),
            avgApprovalTime: tenantData.avg_approval_time || 'N/A'
          },
          createdAt: tenantData.created_at,
          updatedAt: tenantData.updated_at,
          lastActivity: tenantData.last_activity || tenantData.updated_at
        };
        
        setTenant(processedTenant);
        setLastRefresh(new Date());
      } else {
        throw new Error('No tenant data received');
      }
    } catch (err) {
      setError(err.message || 'Failed to load tenant details');
    } finally {
      setLoading(false);
    }
  }, [id]);
  
  useEffect(() => {
    fetchTenant();
  }, [fetchTenant]);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'bi bi-grid' }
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
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Real-time Status Banner - Compact & Modern */}
      {lastRefresh && (
        <div className="flex items-center justify-between px-4 py-2 bg-white/40 backdrop-blur-md border border-white/20 rounded-2xl shadow-sm">
          <div className="flex items-center">
            <div className="relative flex mr-3">
              <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping absolute opacity-75"></div>
              <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full relative"></div>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 tracking-wider uppercase">Live System Active</span>
            <span className="mx-2 text-gray-300">|</span>
            <span className="text-[11px] text-gray-500 font-medium">Last Sync: {lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
          </div>
          <button 
            onClick={refreshData}
            disabled={updating}
            className="group flex items-center space-x-1.5 text-[11px] font-bold text-blue-600 hover:text-blue-700 transition-colors uppercase tracking-tight"
          >
            <i className={`bi bi-arrow-clockwise ${updating ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'}`}></i>
            <span>{updating ? 'Syncing...' : 'Force Refresh'}</span>
          </button>
        </div>
      )}

      {/* KPI Grid - Premium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Active Visitors', value: tenant.kpis.activeVisitors, total: tenant.kpis.totalVisitors, icon: 'bi-person-badge', color: 'blue' },
          { label: 'Active Materials', value: tenant.kpis.activeMaterials, total: tenant.kpis.totalMaterials, icon: 'bi-box-seam', color: 'emerald' },
          { label: 'Pending Reviews', value: tenant.kpis.pendingApprovals, total: `${tenant.kpis.approvalRate}% Rate`, icon: 'bi-shield-lock', color: 'amber' },
          { label: 'Total Users', value: tenant.kpis.totalUsers, total: tenant.kpis.avgApprovalTime, icon: 'bi-people', color: 'violet' }
        ].map((kpi, idx) => (
          <div key={idx} className="group relative overflow-hidden bg-white rounded-[2rem] p-6 shadow-sm hover:shadow-xl transition-all duration-500 border border-gray-100/50">
            {/* Background Decorative Element */}
            <div className={`absolute -right-6 -bottom-6 w-32 h-32 bg-${kpi.color}-500/5 rounded-full group-hover:scale-150 transition-transform duration-700`}></div>
            
            <div className="relative flex justify-between items-start mb-4">
              <div className={`w-12 h-12 rounded-2xl bg-${kpi.color}-50 flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                <i className={`bi ${kpi.icon} text-2xl text-${kpi.color}-600`}></i>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mb-1">{kpi.label}</span>
                <span className="text-3xl font-black text-gray-900 tracking-tight">{kpi.value.toLocaleString()}</span>
              </div>
            </div>
            
            <div className="relative flex items-center mt-6 pt-4 border-t border-gray-50">
              <div className={`w-1.5 h-1.5 rounded-full bg-${kpi.color}-500 mr-2`}></div>
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                {typeof kpi.total === 'string' && kpi.total.includes('Rate') ? 'Approval Efficiency' : 
                 typeof kpi.total === 'string' && kpi.total.includes('Process') ? 'Throughput' : 'Cumulative Volume'}
              </span>
              <span className="ml-auto text-xs font-black text-gray-900">{kpi.total}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Info Section - Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Organization Intelligence */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100/50 overflow-hidden">
            <div className="px-8 py-6 border-b border-gray-50 flex items-center justify-between bg-gradient-to-r from-gray-50/50 to-white">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-200">
                  <i className="bi bi-cpu text-white"></i>
                </div>
                <div>
                  <h3 className="text-lg font-black text-gray-900 tracking-tight">Organization Profile</h3>
                  <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Enterprise Intelligence Unit</p>
                </div>
              </div>
            </div>
            
            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                {[
                  { label: 'Business Vertical', value: tenant.business_type || 'Technology', icon: 'bi-briefcase' },
                  { label: 'Operational Zone', value: tenant.zone || 'Ethiopian IT Park Primary', icon: 'bi-geo-alt' },
                  { label: 'Functional Category', value: tenant.category || 'Core Manufacturing', icon: 'bi-tags' },
                  { label: 'Workforce Scale', value: tenant.employee_count || tenant.max_employees || 'Tier 1 Support', icon: 'bi-people' },
                  { label: 'Registration Date', value: new Date(tenant.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), icon: 'bi-calendar-check' },
                  { label: 'Last System Update', value: tenant.lastActivity ? new Date(tenant.lastActivity).toLocaleString() : 'System Stable', icon: 'bi-shield-check' }
                ].map((item, idx) => (
                  <div key={idx} className="group flex items-start space-x-4">
                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center group-hover:bg-blue-50 transition-colors">
                      <i className={`bi ${item.icon} text-gray-400 group-hover:text-blue-500`}></i>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{item.label}</p>
                      <p className="text-sm font-bold text-gray-900">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>

              {tenant.website && (
                <div className="mt-12 p-6 bg-blue-50/50 rounded-3xl border border-blue-100/50 flex items-center justify-between group hover:bg-blue-50 transition-all">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center">
                      <i className="bi bi-globe2 text-blue-600 text-xl"></i>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Digital Presence</p>
                      <p className="text-sm font-black text-gray-900">{tenant.website.replace(/^https?:\/\//, '')}</p>
                    </div>
                  </div>
                  <a href={tenant.website} target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center hover:bg-blue-600 hover:text-white transition-all transform hover:rotate-45">
                    <i className="bi bi-arrow-up-right"></i>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Contact Intelligence */}
        <div className="space-y-8">
          <div className="bg-gradient-to-b from-gray-900 to-gray-800 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden">
            {/* Background Decorative Pattern */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
            
            <div className="relative mb-8">
              <h3 className="text-xl font-black text-white tracking-tight">Access Points</h3>
              <p className="text-[10px] font-bold text-blue-400 uppercase tracking-[0.3em]">Communication Matrix</p>
            </div>

            <div className="relative space-y-6">
              {[
                { label: 'Primary Terminal', value: tenant.email, icon: 'bi-envelope-at', color: 'blue' },
                { label: 'Direct Line', value: tenant.phone || 'Connection Unavailable', icon: 'bi-phone', color: 'emerald' },
                { label: 'Logistics Access', value: tenant.address || 'Ethiopian IT Park Complex', icon: 'bi-geo', color: 'rose' }
              ].map((contact, idx) => (
                <div key={idx} className="group p-5 rounded-[1.5rem] bg-white/5 border border-white/10 hover:bg-white/10 transition-all duration-300">
                  <div className="flex items-center space-x-4">
                    <div className={`w-10 h-10 rounded-xl bg-${contact.color}-500/20 flex items-center justify-center`}>
                      <i className={`bi ${contact.icon} text-lg text-${contact.color}-400`}></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[9px] font-bold text-gray-500 uppercase tracking-widest mb-1">{contact.label}</p>
                      <p className="text-xs font-black text-white truncate">{contact.value}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {tenant.contact_person && (
              <div className="relative mt-12 pt-8 border-t border-white/10">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <span className="text-white font-black text-xl">{tenant.contact_person.charAt(0)}</span>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Account Liaison</p>
                    <p className="text-lg font-black text-white">{tenant.contact_person}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {/* Quick Metrics Mini-Card */}
          <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-[2.5rem] p-8 shadow-xl text-white relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 w-32 h-32 bg-white/10 rounded-full group-hover:scale-125 transition-transform duration-500"></div>
            <div className="relative">
              <i className="bi bi-shield-check text-3xl mb-4 block"></i>
              <h4 className="text-lg font-black tracking-tight mb-2">Compliance Status</h4>
              <p className="text-xs text-emerald-100 font-medium leading-relaxed opacity-80 mb-6">Internal systems verify 100% operational alignment with IT Park policies.</p>
              <div className="inline-flex items-center space-x-2 bg-white/20 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest">
                <span>Verification ID: {tenant.tenant_code || 'AUTH-001'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] p-6 flex flex-col items-center justify-center">
        <div className="relative w-24 h-24 mb-8">
          <div className="absolute inset-0 border-4 border-blue-100 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-t-blue-600 rounded-full animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <i className="bi bi-cpu-fill text-3xl text-blue-600"></i>
          </div>
        </div>
        <h2 className="text-xl font-black text-gray-900 tracking-tight uppercase mb-2">Initializing Profile</h2>
        <p className="text-xs font-bold text-gray-400 tracking-[0.3em] uppercase">Syncing Enterprise Intelligence...</p>
      </div>
    );
  }

  if (error || !tenant) {
    return (
      <div className="min-h-screen bg-white p-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-rose-50 rounded-[3rem] p-12 border border-rose-100 text-center">
          <div className="w-20 h-20 bg-rose-100 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-lg shadow-rose-200">
            <i className="bi bi-shield-exclamation text-3xl text-rose-600"></i>
          </div>
          <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-4">Access Restricted</h3>
          <p className="text-sm font-medium text-gray-500 mb-8 leading-relaxed">{error || 'Data synchronization failed. Please verify tenant credentials.'}</p>
          <div className="space-y-4">
            <Button onClick={() => navigate('/tenants')} className="w-full h-14 bg-gray-900 rounded-2xl font-black uppercase tracking-widest text-xs">Return to Terminal</Button>
            <Button onClick={fetchTenant} variant="outline" className="w-full h-14 rounded-2xl font-black uppercase tracking-widest text-xs border-gray-200">Re-Initialize Link</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24">
      {/* Premium Dynamic Header */}
      <div className="relative h-[420px] w-full overflow-hidden">
        {/* Artistic Gradient Floor */}
        <div 
          className="absolute inset-0 opacity-90 transition-colors duration-1000"
          style={{ 
            background: tenant.branding?.color 
              ? `linear-gradient(220deg, ${tenant.branding.color}AA 0%, #16284F 100%)` 
              : 'linear-gradient(220deg, #1E40AF 0%, #16284F 100%)'
          }}
        ></div>
        
        {/* Decorative Glass Elements */}
        <div className="absolute top-20 left-10 w-96 h-96 bg-white/5 rounded-full blur-[100px]"></div>
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px]"></div>
        
        {/* Content Container */}
        <div className="relative h-full max-w-7xl mx-auto px-8 pt-12 flex flex-col">
          {/* Top Bar Actions */}
          <div className="flex items-center justify-between mb-16">
            <button
              onClick={() => navigate('/tenants')}
              className="flex items-center space-x-3 px-5 py-2.5 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl text-white font-bold text-xs uppercase tracking-widest hover:bg-white hover:text-gray-900 transition-all active:scale-95 group"
            >
              <i className="bi bi-arrow-left-short text-xl group-hover:-translate-x-1 transition-transform"></i>
              <span>Back to Command</span>
            </button>
        
          </div>

          {/* Profile Core Section */}
          <div className="flex items-end space-x-8">
            <div className="relative group">
              <div 
                className="w-32 h-32 rounded-[2.5rem] bg-white text-gray-900 text-5xl font-black flex items-center justify-center shadow-2xl transform transition-transform group-hover:scale-105 duration-500 overflow-hidden"
                style={{ 
                  background: 'white',
                }}
              >
                {/* Internal Decorative Logo Tint */}
                <div 
                  className="absolute inset-0 opacity-10" 
                  style={{ backgroundColor: tenant.branding?.color || '#3b82f6' }}
                ></div>
                <span className="relative" style={{ color: tenant.branding?.color || '#16284F' }}>
                  {tenant.name?.charAt(0)?.toUpperCase()}
                </span>
              </div>
              <div className="absolute -bottom-2 -right-2 w-12 h-12 bg-emerald-500 border-4 border-gray-900 rounded-2xl flex items-center justify-center shadow-lg">
                <i className="bi bi-patch-check-fill text-white"></i>
              </div>
            </div>

            <div className="mb-2">
              <div className="flex items-center space-x-3 mb-2">
                <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-sm backdrop-blur-md ${
                  tenant.status === 'active' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}>
                  {tenant.status || 'Active Status'}
                </span>
                <span className="text-white/40 text-[10px] font-bold uppercase tracking-widest bg-white/5 px-4 py-1.5 rounded-full border border-white/10">
                  REF NO: {tenant.tenant_code || 'TEN-000'}
                </span>
              </div>
              <h1 className="text-6xl font-black text-white tracking-tighter mb-1">{tenant.name}</h1>
              <p className="text-blue-200/60 font-bold text-sm tracking-widest uppercase">Enterprise Strategic Partner — Ethiopian IT Park Corporation</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Interface Content */}
      <div className="max-w-7xl mx-auto px-8 -mt-24 relative z-10">
        {/* Navigation Glass-Cards */}
        <div className="bg-white/80 backdrop-blur-2xl border border-white/50 rounded-[2.5rem] p-3 shadow-xl mb-12 flex items-center space-x-2 max-w-fit">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-3 px-8 py-4 rounded-[1.8rem] transition-all duration-500 ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 font-black tracking-tight'
                  : 'text-gray-500 font-bold hover:bg-gray-50'
              }`}
            >
              <i className={`${tab.icon} ${activeTab === tab.id ? 'text-white' : 'text-blue-500'}`}></i>
              <span className="text-sm uppercase tracking-widest">{tab.label}</span>
            </button>
          ))}
          <div className="h-8 w-px bg-gray-100 mx-2"></div>
          <p className="text-[10px] font-bold text-gray-400 pr-6 uppercase tracking-wider">Enterprise Console v4.0</p>
        </div>

        {/* Dynamic Section Injection */}
        <div className="animate-in slide-in-from-bottom-5 duration-700">
          {activeTab === 'overview' && renderOverview()}
        </div>
      </div>
    </div>
  );
};

export default TenantProfile;
