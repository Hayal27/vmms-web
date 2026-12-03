import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ConfigManager, SystemConfig } from '../../../core/config/SystemConfig';
import { TenantsApi } from '../../../infrastructure/api';
import Badge from '../../../shared/components/atoms/Badge';
import LoadingSpinner from '../../../shared/components/atoms/LoadingSpinner';
import Alert from '../../../shared/components/atoms/Alert';
import Button from '../../../shared/components/atoms/Button';

import FormField from '../../../shared/components/atoms/FormField';

/**
 * Enterprise Tenant Users Management - Ethiopian IT Park Corporation
 * Complete, professional tenant user management with real API integration
 * Features: Role management, permissions, user statistics, advanced filtering
 * Follows Clean Architecture and Atomic Design principles
 * 
 * @version 2.0.0
 * @author VMMS Development Team
 */
const TenantUsers = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const tenantIdFromUrl = searchParams.get('tenant_id');

  // State Management
  const [users, setUsers] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [selectedTenant, setSelectedTenant] = useState(tenantIdFromUrl || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  
  // Staff Addition State
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [addingStaff, setAddingStaff] = useState(false);
  const [newStaff, setNewStaff] = useState({
    fname: '',
    lname: '',
    email: '',
    phone: '',
    sex: 'M',
    user_name: '',
    password: '',
    role_id: 4, // Default to staff
    position: ''
  });

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    primary: 0,
    canApprove: 0,
    canManage: 0
  });

  // Staff Addition Logic
  const handleAddStaff = async (e) => {
    if (e) e.preventDefault();
    
    if (!selectedTenant) {
      setError('Please select a tenant first');
      return;
    }

    setAddingStaff(true);
    try {
      console.log('🔄 Adding staff to tenant:', selectedTenant, newStaff);
      const response = await TenantsApi.addUser(selectedTenant, newStaff);
      
      const success = response.data?.success || response.status === 201;
      
      if (success) {
        setShowAddStaffModal(false);
        // Refresh staff list
        await fetchTenantUsers(selectedTenant);
        // Reset form
        setNewStaff({
          fname: '',
          lname: '',
          email: '',
          phone: '',
          sex: 'M',
          user_name: '',
          password: '',
          role_id: 4,
          position: ''
        });
        console.log('✅ Staff added successfully');
      }
    } catch (err) {
      console.error('❌ Failed to add staff:', err);
      setError(err.response?.data?.message || err.message || 'Failed to add staff member');
    } finally {
      setAddingStaff(false);
    }
  };

  // Dynamic Configuration from SystemConfig
  const config = useMemo(() => {
    return ConfigManager.get('tenantUsers', {
      features: {
        enableSearch: true,
        enableFilters: true,
        enableStats: true,
        enableRoleManagement: true,
        enablePermissionView: true,
        enableExport: true
      },
      ui: {
        showStats: true,
        showFilters: true,
        compactMode: false,
        animationsEnabled: true
      },
      branding: {
        primaryColor: '#0C7C92',
        secondaryColor: '#6EC9C4',
        accentColor: '#16284F'
      },
      api: {
        baseEndpoint: SystemConfig.api?.endpoints?.tenants ?? '/api/tenants',
        timeout: SystemConfig.api?.timeout ?? 10000
      }
    });
  }, []);

  // Fetch all tenants for dropdown
  const fetchTenants = useCallback(async () => {
    try {
      const response = await TenantsApi.getAll({ limit: 1000 });
      const tenantsData = response?.data?.data?.tenants || response?.data?.tenants || [];
      setTenants(tenantsData);
    } catch (error) {
      console.error('❌ Failed to fetch tenants:', error);
    }
  }, []);

  // Fetch tenant users from API
  const fetchTenantUsers = useCallback(async (tenantId) => {
    if (!tenantId) {
      setUsers([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      console.log('🔄 Fetching users for tenant:', tenantId);

      const response = await TenantsApi.getTenantUsers(tenantId);
      console.log('📊 API Response:', response);

      let usersData = [];
      if (response?.data?.success && response?.data?.data?.users) {
        usersData = response.data.data.users;
      } else if (response?.data?.users) {
        usersData = response.data.users;
      } else if (Array.isArray(response?.data)) {
        usersData = response.data;
      }

      setUsers(usersData);

      // Calculate statistics
      const newStats = {
        total: usersData.length,
        active: usersData.filter(u => u.is_active).length,
        primary: usersData.filter(u => u.is_primary).length,
        canApprove: usersData.filter(u => u.can_approve_materials).length,
        canManage: usersData.filter(u => u.can_manage_users).length
      };
      setStats(newStats);

      console.log('✅ Loaded', usersData.length, 'users');
    } catch (error) {
      console.error('❌ Failed to fetch tenant users:', error);
      setError(error.message || 'Failed to load tenant users');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchTenants();
  }, [fetchTenants]);

  // Load users when tenant changes
  useEffect(() => {
    if (selectedTenant) {
      fetchTenantUsers(selectedTenant);
    } else {
      setUsers([]);
      setLoading(false);
    }
  }, [selectedTenant, fetchTenantUsers]);

  // Filter and search users
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesSearch = !searchQuery || 
        user.fname?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.lname?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.position?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesRole = filterRole === 'all' || user.role_name === filterRole;
      const matchesStatus = filterStatus === 'all' || 
        (filterStatus === 'active' && user.is_active) ||
        (filterStatus === 'inactive' && !user.is_active) ||
        (filterStatus === 'primary' && user.is_primary);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, filterRole, filterStatus]);

  // Get unique roles for filter
  const uniqueRoles = useMemo(() => {
    return [...new Set(users.map(u => u.role_name).filter(Boolean))];
  }, [users]);

  // Status badge helper
  const getStatusBadge = (user) => {
    if (user.is_primary) {
      return <Badge variant="primary" className="me-1">Primary</Badge>;
    }
    if (user.is_active) {
      return <Badge variant="success">Active</Badge>;
    }
    return <Badge variant="secondary">Inactive</Badge>;
  };

  // Permission icons helper
  const getPermissionIcons = (user) => {
    const permissions = [];
    if (user.can_approve_materials) permissions.push({ icon: 'bi-check-circle', title: 'Can Approve Materials', color: 'text-success' });
    if (user.can_register_visitors) permissions.push({ icon: 'bi-person-plus', title: 'Can Register Visitors', color: 'text-primary' });
    if (user.can_record_materials) permissions.push({ icon: 'bi-box-seam', title: 'Can Record Materials', color: 'text-info' });
    if (user.can_view_reports) permissions.push({ icon: 'bi-file-earmark-bar-graph', title: 'Can View Reports', color: 'text-warning' });
    if (user.can_manage_users) permissions.push({ icon: 'bi-people', title: 'Can Manage Users', color: 'text-danger' });
    if (user.can_update_profile) permissions.push({ icon: 'bi-pencil-square', title: 'Can Update Profile', color: 'text-secondary' });
    return permissions;
  };

  // Format date helper
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="container-fluid py-4">
      {/* Header Section */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <h1 className="h3 mb-1 fw-bold" style={{ color: config.branding.accentColor }}>
                <i className="bi bi-people-fill me-2"></i>
                Tenant Users Management
              </h1>
              <p className="text-muted mb-0">
                Manage users, roles, and permissions for Ethiopian IT Park tenants
              </p>
            </div>
            <div className="d-flex gap-2">
              <Button
                variant="outline-primary"
                onClick={() => fetchTenantUsers(selectedTenant)}
                disabled={!selectedTenant || loading}
              >
                <i className="bi bi-arrow-clockwise me-1"></i>
                Refresh
              </Button>
              <Button
                variant="success"
                onClick={() => setShowAddStaffModal(true)}
                disabled={!selectedTenant}
                style={{ backgroundColor: '#28a745', borderColor: '#28a745' }}
              >
                <i className="bi bi-person-plus me-1"></i>
                Add User
              </Button>
              <Button
                variant="primary"
                onClick={() => navigate('/tenants')}
                style={{ backgroundColor: config.branding.primaryColor, borderColor: config.branding.primaryColor }}
              >
                <i className="bi bi-building me-1"></i>
                View Tenants
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Tenant Selection */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <div className="row align-items-center">
                <div className="col-md-6">
                  <label className="form-label fw-semibold mb-2">
                    <i className="bi bi-building me-2" style={{ color: config.branding.primaryColor }}></i>
                    Select Tenant
                  </label>
                  <select
                    className="form-select form-select-lg"
                    value={selectedTenant}
                    onChange={(e) => setSelectedTenant(e.target.value)}
                    style={{ borderColor: config.branding.secondaryColor }}
                  >
                    <option value="">-- Choose a tenant --</option>
                    {tenants.map(tenant => (
                      <option key={tenant.id} value={tenant.id}>
                        {tenant.name} ({tenant.tenant_code})
                      </option>
                    ))}
                  </select>
                </div>
                {selectedTenant && (
                  <div className="col-md-6 mt-3 mt-md-0">
                    <div className="d-flex gap-2 align-items-end h-100">
                      <div className="flex-grow-1">
                        <label className="form-label fw-semibold mb-2">
                          <i className="bi bi-search me-2" style={{ color: config.branding.primaryColor }}></i>
                          Search Users
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-lg"
                          placeholder="Search by name, email, username..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                        />
                      </div>
                      <Button
                        variant="outline-secondary"
                        onClick={() => setShowFilters(!showFilters)}
                        className="mb-0"
                      >
                        <i className="bi bi-funnel me-1"></i>
                        {showFilters ? 'Hide' : 'Show'} Filters
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      {selectedTenant && config.ui.showStats && (
        <div className="row mb-4">
          <div className="col-md-6 col-lg-3 mb-3">
            <div className="card border-0 shadow-sm h-100" style={{ background: `linear-gradient(135deg, ${config.branding.primaryColor}15 0%, ${config.branding.primaryColor}05 100%)` }}>
              <div className="card-body">
                <div className="d-flex align-items-center">
                  <div className="flex-shrink-0">
                    <div className="rounded-circle p-3" style={{ backgroundColor: `${config.branding.primaryColor}20` }}>
                      <i className="bi bi-people-fill fs-4" style={{ color: config.branding.primaryColor }}></i>
                    </div>
                  </div>
                  <div className="flex-grow-1 ms-3">
                    <h6 className="text-muted mb-1 small">Total Users</h6>
                    <h3 className="mb-0 fw-bold" style={{ color: config.branding.accentColor }}>{stats.total}</h3>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-3 mb-3">
            <div className="card border-0 shadow-sm h-100" style={{ background: 'linear-gradient(135deg, #28a74515 0%, #28a74505 100%)' }}>
              <div className="card-body">
                <div className="d-flex align-items-center">
                  <div className="flex-shrink-0">
                    <div className="rounded-circle p-3" style={{ backgroundColor: '#28a74520' }}>
                      <i className="bi bi-check-circle-fill fs-4 text-success"></i>
                    </div>
                  </div>
                  <div className="flex-grow-1 ms-3">
                    <h6 className="text-muted mb-1 small">Active Users</h6>
                    <h3 className="mb-0 fw-bold text-success">{stats.active}</h3>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-3 mb-3">
            <div className="card border-0 shadow-sm h-100" style={{ background: 'linear-gradient(135deg, #0d6efd15 0%, #0d6efd05 100%)' }}>
              <div className="card-body">
                <div className="d-flex align-items-center">
                  <div className="flex-shrink-0">
                    <div className="rounded-circle p-3" style={{ backgroundColor: '#0d6efd20' }}>
                      <i className="bi bi-star-fill fs-4 text-primary"></i>
                    </div>
                  </div>
                  <div className="flex-grow-1 ms-3">
                    <h6 className="text-muted mb-1 small">Primary Users</h6>
                    <h3 className="mb-0 fw-bold text-primary">{stats.primary}</h3>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-6 col-lg-3 mb-3">
            <div className="card border-0 shadow-sm h-100" style={{ background: 'linear-gradient(135deg, #fd7e1415 0%, #fd7e1405 100%)' }}>
              <div className="card-body">
                <div className="d-flex align-items-center">
                  <div className="flex-shrink-0">
                    <div className="rounded-circle p-3" style={{ backgroundColor: '#fd7e1420' }}>
                      <i className="bi bi-shield-check fs-4 text-warning"></i>
                    </div>
                  </div>
                  <div className="flex-grow-1 ms-3">
                    <h6 className="text-muted mb-1 small">Can Approve</h6>
                    <h3 className="mb-0 fw-bold text-warning">{stats.canApprove}</h3>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters Panel */}
      {showFilters && selectedTenant && (
        <div className="row mb-4">
          <div className="col-12">
            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <h6 className="fw-semibold mb-3">
                  <i className="bi bi-funnel me-2" style={{ color: config.branding.primaryColor }}></i>
                  Advanced Filters
                </h6>
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label small fw-semibold">Filter by Role</label>
                    <select
                      className="form-select"
                      value={filterRole}
                      onChange={(e) => setFilterRole(e.target.value)}
                    >
                      <option value="all">All Roles</option>
                      {uniqueRoles.map(role => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label small fw-semibold">Filter by Status</label>
                    <select
                      className="form-select"
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                    >
                      <option value="all">All Status</option>
                      <option value="active">Active Only</option>
                      <option value="inactive">Inactive Only</option>
                      <option value="primary">Primary Users Only</option>
                    </select>
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => {
                      setFilterRole('all');
                      setFilterStatus('all');
                      setSearchQuery('');
                    }}
                  >
                    <i className="bi bi-x-circle me-1"></i>
                    Clear Filters
                  </Button>
                  <span className="text-muted small align-self-center ms-2">
                    Showing {filteredUsers.length} of {users.length} users
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="row">
        <div className="col-12">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-bottom">
              <div className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0 fw-semibold" style={{ color: config.branding.accentColor }}>
                  <i className="bi bi-list-ul me-2"></i>
                  Users List
                  {selectedTenant && (
                    <span className="badge bg-secondary ms-2">{filteredUsers.length}</span>
                  )}
                </h5>
              </div>
            </div>
            <div className="card-body p-0">
              {/* Loading State */}
              {loading && (
                <div className="text-center py-5">
                  <LoadingSpinner size="lg" />
                  <p className="text-muted mt-3">Loading tenant users...</p>
                </div>
              )}

              {/* Error State */}
              {error && (
                <div className="p-4">
                  <Alert variant="danger" dismissible onClose={() => setError(null)}>
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {error}
                  </Alert>
                </div>
              )}

              {/* No Tenant Selected */}
              {!loading && !selectedTenant && (
                <div className="text-center py-5">
                  <div className="mb-3">
                    <i className="bi bi-building" style={{ fontSize: '4rem', color: config.branding.secondaryColor }}></i>
                  </div>
                  <h5 className="text-muted">No Tenant Selected</h5>
                  <p className="text-muted">Please select a tenant from the dropdown above to view their users.</p>
                </div>
              )}

              {/* Empty State */}
              {!loading && selectedTenant && filteredUsers.length === 0 && (
                <div className="text-center py-5">
                  <div className="mb-3">
                    <i className="bi bi-people" style={{ fontSize: '4rem', color: config.branding.secondaryColor }}></i>
                  </div>
                  <h5 className="text-muted">No Users Found</h5>
                  <p className="text-muted">
                    {users.length === 0 
                      ? 'This tenant has no users assigned yet.'
                      : 'No users match your current filters. Try adjusting your search criteria.'}
                  </p>
                </div>
              )}

              {/* Users Table */}
              {!loading && selectedTenant && filteredUsers.length > 0 && (
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead className="table-light">
                      <tr>
                        <th className="fw-semibold" style={{ color: config.branding.accentColor }}>User</th>
                        <th className="fw-semibold" style={{ color: config.branding.accentColor }}>Role & Position</th>
                        <th className="fw-semibold" style={{ color: config.branding.accentColor }}>Contact</th>
                        <th className="fw-semibold" style={{ color: config.branding.accentColor }}>Permissions</th>
                        <th className="fw-semibold" style={{ color: config.branding.accentColor }}>Status</th>
                        <th className="fw-semibold" style={{ color: config.branding.accentColor }}>Assigned Date</th>
                        <th className="fw-semibold text-center" style={{ color: config.branding.accentColor }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((user) => (
                        <tr key={user.id}>
                          <td>
                            <div className="d-flex align-items-center">
                              <div className="rounded-circle bg-light d-flex align-items-center justify-content-center me-3" 
                                   style={{ width: '40px', height: '40px', backgroundColor: `${config.branding.primaryColor}20` }}>
                                <i className="bi bi-person-fill" style={{ color: config.branding.primaryColor }}></i>
                              </div>
                              <div>
                                <div className="fw-semibold">{user.fname} {user.lname}</div>
                                <div className="small text-muted">@{user.user_name}</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div>
                              <Badge variant="info" className="mb-1">{user.role_name}</Badge>
                              {user.position && (
                                <div className="small text-muted mt-1">{user.position}</div>
                              )}
                            </div>
                          </td>
                          <td>
                            <div className="small">
                              <div className="mb-1">
                                <i className="bi bi-envelope me-1 text-muted"></i>
                                {user.email}
                              </div>
                              {user.phone && (
                                <div>
                                  <i className="bi bi-telephone me-1 text-muted"></i>
                                  {user.phone}
                                </div>
                              )}
                            </div>
                          </td>
                          <td>
                            <div className="d-flex flex-wrap gap-1">
                              {getPermissionIcons(user).map((perm, idx) => (
                                <span
                                  key={idx}
                                  className={`${perm.color}`}
                                  title={perm.title}
                                  style={{ cursor: 'help' }}
                                >
                                  <i className={`bi ${perm.icon}`}></i>
                                </span>
                              ))}
                              {getPermissionIcons(user).length === 0 && (
                                <span className="text-muted small">No permissions</span>
                              )}
                            </div>
                          </td>
                          <td>
                            {getStatusBadge(user)}
                          </td>
                          <td>
                            <div className="small text-muted">
                              {formatDate(user.assigned_date || user.assigned_at)}
                            </div>
                          </td>
                          <td className="text-center">
                            <div className="btn-group btn-group-sm" role="group">
                              <button
                                className="btn btn-outline-primary"
                                title="View Details"
                                onClick={() => console.log('View user:', user.id)}
                              >
                                <i className="bi bi-eye"></i>
                              </button>
                              <button
                                className="btn btn-outline-secondary"
                                title="Edit User"
                                onClick={() => console.log('Edit user:', user.id)}
                              >
                                <i className="bi bi-pencil"></i>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      {selectedTenant && filteredUsers.length > 0 && (
        <div className="row mt-3">
          <div className="col-12">
            <div className="text-muted small text-center">
              <i className="bi bi-info-circle me-1"></i>
              Displaying {filteredUsers.length} of {users.length} users
              {(searchQuery || filterRole !== 'all' || filterStatus !== 'all') && ' (filtered)'}
            </div>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {showAddStaffModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <h3 className="text-xl font-bold text-gray-900 flex items-center">
                <i className="bi bi-person-plus-fill mr-3 text-blue-600"></i>
                Add New Staff Member
              </h3>
              <button 
                onClick={() => setShowAddStaffModal(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            <form onSubmit={handleAddStaff} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  label="First Name"
                  required
                  value={newStaff.fname}
                  onChange={(e) => setNewStaff({ ...newStaff, fname: e.target.value })}
                  placeholder="John"
                />
                <FormField
                  label="Last Name"
                  required
                  value={newStaff.lname}
                  onChange={(e) => setNewStaff({ ...newStaff, lname: e.target.value })}
                  placeholder="Doe"
                />
                <FormField
                  label="Email Address"
                  required
                  type="email"
                  value={newStaff.email}
                  onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                  placeholder="john.doe@company.com"
                />
                <FormField
                  label="Phone Number"
                  value={newStaff.phone}
                  onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                  placeholder="+251 ..."
                />
                
                <div className="flex flex-col">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Gender</label>
                  <select
                    className="form-select"
                    value={newStaff.sex}
                    onChange={(e) => setNewStaff({ ...newStaff, sex: e.target.value })}
                  >
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                  </select>
                </div>

                <FormField
                  label="Username"
                  required
                  value={newStaff.user_name}
                  onChange={(e) => setNewStaff({ ...newStaff, user_name: e.target.value })}
                  placeholder="johndoe"
                />
                <FormField
                  label="Password"
                  required
                  type="password"
                  value={newStaff.password}
                  onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                  placeholder="••••••••"
                />
                
                <div className="flex flex-col">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Role</label>
                  <select
                    className="form-select"
                    value={newStaff.role_id}
                    onChange={(e) => setNewStaff({ ...newStaff, role_id: parseInt(e.target.value) })}
                  >
                    <option value={3}>Tenant Manager</option>
                    <option value={4}>Tenant Staff</option>
                  </select>
                </div>

                <FormField
                  label="Position"
                  value={newStaff.position}
                  onChange={(e) => setNewStaff({ ...newStaff, position: e.target.value })}
                  placeholder="e.g. IT Support, Accountant"
                  containerClass="md:col-span-2"
                />
              </div>

              <div className="mt-8 pt-6 border-t border-gray-100 flex justify-end space-x-3">
                <Button
                  variant="outline-secondary"
                  onClick={() => setShowAddStaffModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="success"
                  type="submit"
                  disabled={addingStaff}
                  loading={addingStaff}
                >
                  {addingStaff ? 'Adding...' : 'Add Member'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TenantUsers;