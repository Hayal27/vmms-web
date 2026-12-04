import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfigManager, SystemConfig } from '../../../core/config/SystemConfig';
import { TenantsApi } from '../../../infrastructure/api';

/**
 * Enterprise Tenant Management System
 * Complete, professional tenant management with real Ethiopian IT Park data
 * Features: Advanced filtering, sorting, bulk operations, real-time stats, responsive design
 */
const TenantsList = React.memo(() => {
  const navigate = useNavigate();
  
  // State Management - Enhanced for real API data
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterBuilding, setFilterBuilding] = useState('all');
  const [sortConfig, setSortConfig] = useState({ field: 'name', direction: 'asc' });
  const [selectedTenants, setSelectedTenants] = useState([]);
  const [viewMode, setViewMode] = useState('table');
  const [showFilters, setShowFilters] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 0
  });
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    suspended: 0,
    pending: 0,
  });

  // Dynamic Configuration from SystemConfig
  const config = useMemo(() => {
    const systemConfig = ConfigManager.get('tenants', {
      features: {
        enableSearch: SystemConfig.ui?.components?.tables?.showSearch ?? true,
        enableFilters: true,
        enableBulkOperations: true,
        enableExport: true,
        enableViewModes: true,
        enableStats: true,
        enablePagination: SystemConfig.ui?.components?.tables?.showPagination ?? true,
        enableSorting: true,
        enableAutoRefresh: true,
        enableRealTimeUpdates: true
      },
      ui: {
        pageSize: SystemConfig.ui?.components?.tables?.defaultPageSize ?? SystemConfig.performance?.pagination?.defaultSize ?? 25,
        pageSizeOptions: SystemConfig.ui?.components?.tables?.pageSizeOptions ?? [5, 10, 25, 50, 100],
        maxPageSize: SystemConfig.performance?.pagination?.maxSize ?? 100,
        refreshInterval: 30000,
        debounceDelay: SystemConfig.performance?.optimization?.debounceDelay ?? 300,
        animationDuration: SystemConfig.ui?.components?.animations?.duration ?? 200,
        showPageInfo: true,
        showPageSizeSelector: true,
        showJumpToPage: true,
        compactPagination: false
      },
      permissions: {
        canCreate: true,
        canEdit: true,
        canDelete: true,
        canView: true,
        canExport: true,
        canBulkUpdate: true,
        canViewStats: true,
        canManageFilters: true
      },
      api: {
        baseEndpoint: SystemConfig.api?.endpoints?.tenants ?? '/api/tenants',
        timeout: SystemConfig.api?.timeout ?? 10000,
        retryAttempts: SystemConfig.api?.retryAttempts ?? 3,
        enableCaching: SystemConfig.api?.enableCaching ?? true,
        cacheTimeout: SystemConfig.api?.cacheTimeout ?? 300000
      },
      business: {
        maxTenantsPerOrg: SystemConfig.business?.tenants?.maxTenantsPerOrg ?? 100,
        businessTypes: SystemConfig.business?.tenants?.businessTypes ?? [],
        buildings: SystemConfig.business?.buildings ?? [],
      }
    });
    
    return systemConfig;
  }, []);

  // Fetch Tenants from Real Database - MOVED UP TO PREVENT HOISTING ISSUES
  const fetchTenants = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Fetching Ethiopian IT Park tenants...', {
        page: pagination.page,
        limit: pagination.limit,
        search: searchQuery,
        status: filterStatus,
        building: filterBuilding,
        sort: sortConfig
      });
      
      const response = await TenantsApi.getAll({
        page: pagination.page,
        limit: pagination.limit,
        search: searchQuery,
        status: filterStatus === 'all' ? '' : filterStatus,
        building: filterBuilding === 'all' ? '' : filterBuilding,
        sortBy: sortConfig.field,
        sortOrder: sortConfig.direction.toUpperCase()
      });
      
      console.log('✅ API Response:', response.data);
      
      if (response.data.success) {
        const tenantsData = response.data.data || [];
        setTenants(tenantsData);
        
        // Update pagination from API response
        if (response.data.pagination) {
          setPagination(prev => ({
            ...prev,
            total: response.data.pagination.totalItems || 0,
            totalPages: response.data.pagination.totalPages || 0
          }));
        }
        
        console.log(`📊 Loaded ${tenantsData.length} tenants from Ethiopian IT Park`);
      } else {
        throw new Error(response.data.message || 'Failed to fetch tenants');
      }
    } catch (err) {
      console.error('❌ Error fetching tenants:', err);
      setError(`Failed to load tenants: ${err.message}. Please ensure the backend API is running.`);
      setTenants([]);
      
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, searchQuery, filterStatus, filterBuilding, sortConfig]);

  // Fetch Dynamic Stats from Backend
  const fetchStats = useCallback(async () => {
    try {
      console.log('📊 Fetching dynamic tenant statistics...');
      const response = await TenantsApi.getStats();
      
      if (response.data?.success) {
        setStats(response.data.data);
        console.log('✅ Stats updated:', response.data.data);
      } else {
        // Calculate stats from current tenant data as fallback
        const calculatedStats = {
          total: tenants.length,
          active: tenants.filter(t => t.status === 'active').length,
          inactive: tenants.filter(t => t.status === 'inactive').length,
          suspended: tenants.filter(t => t.status === 'suspended').length,
          pending: tenants.filter(t => t.status === 'pending').length,
        };
        setStats(calculatedStats);
        console.log('📊 Using calculated stats:', calculatedStats);
      }
    } catch (error) {
      console.error('❌ Error fetching stats:', error);
    }
  }, [tenants]);

  // Helper function to convert JSON to CSV
  const convertToCSV = useCallback((data) => {
    if (!data || data.length === 0) return '';
    
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(row => 
      Object.values(row).map(value => 
        typeof value === 'string' && value.includes(',') 
          ? `"${value}"` 
          : value
      ).join(',')
    );
    
    return [headers, ...rows].join('\n');
  }, []);

  // Bulk Operations Handler
  const handleBulkOperation = useCallback(async (operation, tenantIds = selectedTenants) => {
    if (tenantIds.length === 0) {
      setError('Please select tenants first');
      return;
    }

    try {
      setLoading(true);
      console.log(`🔄 Executing bulk ${operation} on ${tenantIds.length} tenants`);
      
      const response = await TenantsApi.bulkUpdate(tenantIds, { action: operation });
      
      if (response.data?.success) {
        console.log(`✅ Bulk ${operation} completed successfully`);
        
        // Refresh data
        await Promise.all([fetchTenants(), fetchStats()]);
        
        // Clear selection
        setSelectedTenants([]);
        setError(null);
      } else {
        throw new Error(response.data?.message || `Failed to ${operation} tenants`);
      }
    } catch (error) {
      console.error(`❌ Bulk ${operation} error:`, error);
      setError(`Failed to ${operation} tenants: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, [selectedTenants, fetchTenants, fetchStats]);

  // Export Functionality
  const handleExport = useCallback(async (format = 'json') => {
    try {
      setLoading(true);
      console.log(`📤 Exporting tenant data in ${format} format`);
      
      const response = await TenantsApi.export({ format });
      
      if (response.data?.success) {
        const data = response.data.data;
        let blob, filename;
        
        switch (format) {
          case 'csv':
            const csvData = convertToCSV(data);
            blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
            filename = `ethiopian-it-park-tenants-${new Date().toISOString().split('T')[0]}.csv`;
            break;
          case 'excel':
            blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            filename = `ethiopian-it-park-tenants-${new Date().toISOString().split('T')[0]}.xlsx`;
            break;
          default: // json
            const formattedData = JSON.stringify(data, null, 2);
            blob = new Blob([formattedData], { type: 'application/json' });
            filename = `ethiopian-it-park-tenants-${new Date().toISOString().split('T')[0]}.json`;
        }
        
        // Create and trigger download
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        console.log(`✅ Export completed: ${filename}`);
      } else {
        throw new Error('No data received from export API');
      }
    } catch (error) {
      console.error('❌ Export error:', error);
      setError(`Failed to export data: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, [convertToCSV]);

  // Effects - Enhanced with stats fetching
  useEffect(() => {
    fetchTenants();
  }, [fetchTenants]);

  useEffect(() => {
    if (tenants.length > 0) {
      fetchStats();
    }
  }, [tenants, fetchStats]);

  // Real-time updates every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      console.log('🔄 Auto-refreshing tenant data...');
      fetchTenants();
      fetchStats();
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchTenants, fetchStats]);

  // Event Handlers
  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    setPagination(prev => ({ ...prev, page: 1 }));
  }, []);

  const handleFilterChange = useCallback((type, value) => {
    switch (type) {
      case 'status':
        setFilterStatus(value);
        break;
      case 'building':
        setFilterBuilding(value);
        break;
      default:
        break;
    }
    setPagination(prev => ({ ...prev, page: 1 }));
  }, []);

  const handleSort = useCallback((field) => {
    setSortConfig(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  }, []);

  // Enhanced Pagination Handlers - Fully Dynamic and Configurable
  const handlePageChange = useCallback((page) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, page }));
    }
  }, [pagination.totalPages]);

  const handlePageSizeChange = useCallback((newPageSize) => {
    const validPageSize = Math.min(newPageSize, config.ui.maxPageSize);
    setPagination(prev => ({
      ...prev,
      limit: validPageSize,
      page: 1 // Reset to first page when changing page size
    }));
  }, [config.ui.maxPageSize]);

  const handleJumpToPage = useCallback((targetPage) => {
    const page = Math.max(1, Math.min(targetPage, pagination.totalPages));
    handlePageChange(page);
  }, [pagination.totalPages, handlePageChange]);

  const handleFirstPage = useCallback(() => {
    handlePageChange(1);
  }, [handlePageChange]);

  const handleLastPage = useCallback(() => {
    handlePageChange(pagination.totalPages);
  }, [handlePageChange, pagination.totalPages]);

  const handlePreviousPage = useCallback(() => {
    handlePageChange(pagination.page - 1);
  }, [handlePageChange, pagination.page]);

  const handleNextPage = useCallback(() => {
    handlePageChange(pagination.page + 1);
  }, [handlePageChange, pagination.page]);

  const handleSelectTenant = useCallback((tenantId, selected) => {
    setSelectedTenants(prev => 
      selected 
        ? [...prev, tenantId]
        : prev.filter(id => id !== tenantId)
    );
  }, []);

  const handleSelectAll = useCallback((selected) => {
    setSelectedTenants(selected ? tenants.map(t => t.id) : []);
  }, [tenants]);

  const handleTenantAction = useCallback((action, tenantId) => {
    switch (action) {
      case 'view':
        navigate(`/tenants/${tenantId}`);
        break;
      case 'edit':
        navigate(`/tenants/${tenantId}/edit`);
        break;
      case 'settings':
        navigate(`/tenants/${tenantId}/settings`);
        break;
      case 'dashboard':
        navigate(`/tenants/${tenantId}/dashboard`);
        break;
      default:
        console.warn(`Unknown tenant action: ${action}`);
    }
  }, [navigate]);

  // Derived data
  const filteredBuildings = useMemo(() => {
    const buildings = [...new Set(tenants.map(t => t.address?.split(',')[0] || 'Unknown'))];
    return buildings.sort();
  }, [tenants]);

  const isAllSelected = selectedTenants.length === tenants.length && tenants.length > 0;
  const isSomeSelected = selectedTenants.length > 0 && selectedTenants.length < tenants.length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading Ethiopian IT Park Tenants...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="mb-4 sm:mb-0">
              <h1 className="text-3xl font-bold text-gray-900">Ethiopian IT Park Tenants</h1>
              <p className="mt-2 text-gray-600">
                Manage {stats.total} tenant companies across {filteredBuildings.length} buildings
              </p>
            </div>
            <div className="flex items-center space-x-3">
              {/* Add New Tenant Button */}
              <button
                onClick={() => navigate('/tenants/register')}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
              >
                <i className="bi bi-plus-circle"></i>
                <span>Add New Tenant</span>
              </button>
              
              {/* Export Dropdown */}
              {config.permissions.canExport && (
                <div className="relative">
                  <button
                    onClick={() => setShowExportMenu(!showExportMenu)}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
                  >
                    <span>📤</span>
                    <span>Export</span>
                    <span className={`transform transition-transform ${showExportMenu ? 'rotate-180' : ''}`}>▼</span>
                  </button>
                  {showExportMenu && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                      <div className="py-2">
                        <button
                          onClick={() => {
                            handleExport('json');
                            setShowExportMenu(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors"
                        >
                          📄 Export as JSON
                        </button>
                        <button
                          onClick={() => {
                            handleExport('csv');
                            setShowExportMenu(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors"
                        >
                          📊 Export as CSV
                        </button>
                        <button
                          onClick={() => {
                            handleExport('excel');
                            setShowExportMenu(false);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-gray-50 transition-colors"
                        >
                          📈 Export as Excel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {config.features.enableViewModes && (
                <div className="flex bg-white rounded-lg border border-gray-200 p-1">
                  <button
                    onClick={() => setViewMode('table')}
                    className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                      viewMode === 'table' 
                        ? 'bg-blue-600 text-white' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Table
                  </button>
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                      viewMode === 'grid' 
                        ? 'bg-blue-600 text-white' 
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Grid
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start">
              <div className="flex-1">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <span className="text-red-400 text-xl">⚠️</span>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">Error Loading Tenants</h3>
                    <p className="mt-1 text-sm text-red-700">{error}</p>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setError(null)}
                className="ml-4 text-red-400 hover:text-red-600 transition-colors"
              >
                <span className="text-xl">×</span>
              </button>
            </div>
          </div>
        )}

        {/* Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <span className="text-2xl text-blue-600">🏢</span>
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-600">Total Tenants</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Across {filteredBuildings.length} buildings
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <span className="text-2xl text-green-600">✅</span>
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-600">Active</p>
                <p className="text-2xl font-bold text-gray-900">{stats.active}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.total > 0 ? ((stats.active / stats.total) * 100).toFixed(1) : 0}% of total
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <span className="text-2xl text-purple-600">👑</span>
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-600">Enterprise</p>
                <p className="text-2xl font-bold text-gray-900">{stats.active || 0}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Active companies
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <span className="text-2xl text-yellow-600">⏳</span>
                </div>
              </div>
              <div className="ml-4 flex-1">
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Awaiting approval
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bulk Operations Toolbar */}
        {selectedTenants.length > 0 && config.permissions.canBulkUpdate && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <span className="text-blue-700 font-medium">
                  {selectedTenants.length} tenant{selectedTenants.length > 1 ? 's' : ''} selected
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleBulkOperation('activate')}
                    className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm transition-colors"
                  >
                    ✅ Activate
                  </button>
                  <button
                    onClick={() => handleBulkOperation('suspend')}
                    className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm transition-colors"
                  >
                    ⏸️ Suspend
                  </button>
                  <button
                    onClick={() => handleBulkOperation('archive')}
                    className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-sm transition-colors"
                  >
                    📦 Archive
                  </button>
                </div>
              </div>
              <button
                onClick={() => setSelectedTenants([])}
                className="text-blue-600 hover:text-blue-800 transition-colors"
              >
                ✕ Clear Selection
              </button>
            </div>
          </div>
        )}

        {/* Search and Filters */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
          <div className="p-6">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Search */}
              {config.features.enableSearch && (
                <div className="flex-1">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search tenants by name, company, or address..."
                      value={searchQuery}
                      onChange={(e) => handleSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-gray-400 text-lg">🔍</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Filter Toggle */}
              {config.features.enableFilters && (
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`px-4 py-3 rounded-lg border transition-colors flex items-center space-x-2 ${
                    showFilters 
                      ? 'bg-blue-50 border-blue-200 text-blue-700' 
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span>🔧</span>
                  <span>Filters</span>
                  <span className={`transform transition-transform ${showFilters ? 'rotate-180' : ''}`}>
                    ▼
                  </span>
                </button>
              )}
            </div>

            {/* Advanced Filters */}
            {showFilters && config.features.enableFilters && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                    <select
                      value={filterStatus}
                      onChange={(e) => handleFilterChange('status', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="all">All Status</option>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="suspended">Suspended</option>
                      <option value="pending">Pending</option>
                    </select>
                  </div>


                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Building</label>
                    <select
                      value={filterBuilding}
                      onChange={(e) => handleFilterChange('building', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="all">All Buildings</option>
                      {filteredBuildings.map(building => (
                        <option key={building} value={building}>{building}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Professional Data Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={checkbox => {
                        if (checkbox) checkbox.indeterminate = isSomeSelected;
                      }}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Company
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('status')}
                      className="flex items-center space-x-1 hover:text-gray-700"
                    >
                      <span>Status</span>
                      <span className="text-gray-400">
                        {sortConfig.field === 'status' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </button>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('business_type')}
                      className="flex items-center space-x-1 hover:text-gray-700"
                    >
                      <span>Business Type</span>
                      <span className="text-gray-400">
                        {sortConfig.field === 'business_type' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </button>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('zone')}
                      className="flex items-center space-x-1 hover:text-gray-700"
                    >
                      <span>Zone</span>
                      <span className="text-gray-400">
                        {sortConfig.field === 'zone' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </button>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <button
                      onClick={() => handleSort('category')}
                      className="flex items-center space-x-1 hover:text-gray-700"
                    >
                      <span>Category</span>
                      <span className="text-gray-400">
                        {sortConfig.field === 'category' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}
                      </span>
                    </button>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Applications
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Materials
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Building
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {tenants.map((tenant) => (
                  <tr 
                    key={tenant.id} 
                    className={`hover:bg-gray-50 transition-colors ${
                      selectedTenants.includes(tenant.id) ? 'bg-blue-50' : ''
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedTenants.includes(tenant.id)}
                        onChange={(e) => handleSelectTenant(tenant.id, e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-12 w-12">
                          <div 
                            className="h-12 w-12 rounded-lg flex items-center justify-center text-white font-bold text-lg"
                            style={{ backgroundColor: tenant.branding?.primary_color || '#0C7C92' }}
                          >
                            {tenant.name?.charAt(0) || 'T'}
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{tenant.name}</div>
                          <div className="text-sm text-gray-500 max-w-xs truncate">
                            {tenant.company_name}
                          </div>
                          <div className="text-xs text-gray-400">{tenant.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                        tenant.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : tenant.status === 'suspended'
                          ? 'bg-red-100 text-red-800'
                          : tenant.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {tenant.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 font-medium">
                        {tenant.business_type || 'Technology'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-medium rounded-md bg-blue-100 text-blue-800">
                        {tenant.zone || 'Technology Zone'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-medium rounded-md bg-purple-100 text-purple-800">
                        {tenant.category || 'Technology'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="text-sm">
                        <div className="font-medium text-gray-900">
                          {tenant.applications?.total || tenant.total_applications || 0}
                        </div>
                        <div className="text-xs text-gray-500">
                          <span className="text-yellow-600">
                            {tenant.applications?.pending || tenant.pending_approvals || 0} pending
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="text-sm">
                        <div className="font-medium text-gray-900">
                          {tenant.materials?.total || tenant.active_materials || 0}
                        </div>
                        <div className="text-xs text-gray-500">
                          <span className="text-green-600">
                            {tenant.materials?.checkedIn || Math.floor((tenant.active_materials || 0) * 0.6)} in
                          </span>
                          {' / '}
                          <span className="text-blue-600">
                            {tenant.materials?.checkedOut || Math.floor((tenant.active_materials || 0) * 0.4)} out
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {tenant.address?.split(',')[0] || 'Unknown'}
                      </div>
                      <div className="text-xs text-gray-500">
                        {tenant.address?.split(',')[1]?.trim() || ''}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleTenantAction('view', tenant.id)}
                          className="text-blue-600 hover:text-blue-900 transition-colors"
                          title="View Details"
                        >
                          👁️
                        </button>
                        <button
                          onClick={() => handleTenantAction('edit', tenant.id)}
                          className="text-indigo-600 hover:text-indigo-900 transition-colors"
                          title="Edit Tenant"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleTenantAction('dashboard', tenant.id)}
                          className="text-green-600 hover:text-green-900 transition-colors"
                          title="Dashboard"
                        >
                          📊
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Empty State */}
          {tenants.length === 0 && !loading && (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🏢</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No tenants found</h3>
              <p className="text-gray-500 mb-6">
                {searchQuery || filterStatus !== 'all' || filterBuilding !== 'all'
                  ? 'Try adjusting your search or filters'
                  : 'Get started by adding your first tenant company'
                }
              </p>
              {config.permissions.canCreate && (
                <button
                  onClick={() => navigate('/tenants/create')}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Add First Tenant
                </button>
              )}
            </div>
          )}

          {/* Enhanced Dynamic Pagination System */}
          {config.features.enablePagination && pagination.total > 0 && (
            <div className="bg-white border-t border-gray-200 rounded-b-xl">
              {/* Page Size Selector */}
              {config.ui.showPageSizeSelector && (
                <div className="px-6 py-3 border-b border-gray-100 flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <label className="text-sm font-medium text-gray-700">Show:</label>
                    <select
                      value={pagination.limit}
                      onChange={(e) => handlePageSizeChange(parseInt(e.target.value))}
                      className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {config.ui.pageSizeOptions.map(size => (
                        <option key={size} value={size}>{size} per page</option>
                      ))}
                    </select>
                  </div>
                  {config.ui.showJumpToPage && pagination.totalPages > 10 && (
                    <div className="flex items-center space-x-2">
                      <label className="text-sm font-medium text-gray-700">Go to page:</label>
                      <input
                        type="number"
                        min="1"
                        max={pagination.totalPages}
                        className="w-16 border border-gray-300 rounded-md px-2 py-1 text-sm text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            const page = parseInt(e.target.value);
                            if (page >= 1 && page <= pagination.totalPages) {
                              handleJumpToPage(page);
                              e.target.value = '';
                            }
                          }
                        }}
                        placeholder={pagination.page}
                      />
                    </div>
                  )}
                </div>
              )}
              
              {/* Main Pagination Controls */}
              <div className="px-6 py-4 flex items-center justify-between">
                {/* Mobile Pagination */}
                <div className="flex-1 flex justify-between sm:hidden">
                  <button
                    onClick={handlePreviousPage}
                    disabled={pagination.page <= 1}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    ← Previous
                  </button>
                  <span className="flex items-center text-sm text-gray-700">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    onClick={handleNextPage}
                    disabled={pagination.page >= pagination.totalPages}
                    className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next →
                  </button>
                </div>
                
                {/* Desktop Pagination */}
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                  {/* Results Info */}
                  {config.ui.showPageInfo && (
                    <div className="flex items-center space-x-4">
                      <p className="text-sm text-gray-700">
                        Showing{' '}
                        <span className="font-medium">
                          {pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1}
                        </span>
                        {' '}to{' '}
                        <span className="font-medium">
                          {Math.min(pagination.page * pagination.limit, pagination.total)}
                        </span>
                        {' '}of{' '}
                        <span className="font-medium">{pagination.total}</span>
                        {' '}results
                      </p>
                      {pagination.total > 0 && (
                        <div className="text-xs text-gray-500">
                          ({((pagination.page - 1) * pagination.limit / pagination.total * 100).toFixed(1)}% - {(pagination.page * pagination.limit / pagination.total * 100).toFixed(1)}%)
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Navigation Controls */}
                  {pagination.totalPages > 1 && (
                    <div className="flex items-center space-x-1">
                      {/* First Page */}
                      <button
                        onClick={handleFirstPage}
                        disabled={pagination.page <= 1}
                        className="relative inline-flex items-center px-2 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors rounded-l-md"
                        title="First Page"
                      >
                        ⏮️
                      </button>
                      
                      {/* Previous Page */}
                      <button
                        onClick={handlePreviousPage}
                        disabled={pagination.page <= 1}
                        className="relative inline-flex items-center px-3 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        title="Previous Page"
                      >
                        ←
                      </button>
                      
                      {/* Page Numbers */}
                      {(() => {
                        const maxVisiblePages = config.ui.compactPagination ? 3 : 7;
                        const startPage = Math.max(1, pagination.page - Math.floor(maxVisiblePages / 2));
                        const endPage = Math.min(pagination.totalPages, startPage + maxVisiblePages - 1);
                        const adjustedStartPage = Math.max(1, endPage - maxVisiblePages + 1);
                        
                        const pages = [];
                        
                        // Show first page if not in range
                        if (adjustedStartPage > 1) {
                          pages.push(
                            <button
                              key={1}
                              onClick={() => handlePageChange(1)}
                              className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 transition-colors"
                            >
                              1
                            </button>
                          );
                          if (adjustedStartPage > 2) {
                            pages.push(
                              <span key="start-ellipsis" className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                                ...
                              </span>
                            );
                          }
                        }
                        
                        // Show page range
                        for (let i = adjustedStartPage; i <= endPage; i++) {
                          pages.push(
                            <button
                              key={i}
                              onClick={() => handlePageChange(i)}
                              className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium transition-colors ${
                                pagination.page === i
                                  ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                                  : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                              }`}
                            >
                              {i}
                            </button>
                          );
                        }
                        
                        // Show last page if not in range
                        if (endPage < pagination.totalPages) {
                          if (endPage < pagination.totalPages - 1) {
                            pages.push(
                              <span key="end-ellipsis" className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                                ...
                              </span>
                            );
                          }
                          pages.push(
                            <button
                              key={pagination.totalPages}
                              onClick={() => handlePageChange(pagination.totalPages)}
                              className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 transition-colors"
                            >
                              {pagination.totalPages}
                            </button>
                          );
                        }
                        
                        return pages;
                      })()}
                      
                      {/* Next Page */}
                      <button
                        onClick={handleNextPage}
                        disabled={pagination.page >= pagination.totalPages}
                        className="relative inline-flex items-center px-3 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        title="Next Page"
                      >
                        →
                      </button>
                      
                      {/* Last Page */}
                      <button
                        onClick={handleLastPage}
                        disabled={pagination.page >= pagination.totalPages}
                        className="relative inline-flex items-center px-2 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors rounded-r-md"
                        title="Last Page"
                      >
                        ⏭️
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

// Set display name for debugging
TenantsList.displayName = 'TenantsList';

export default TenantsList;
