import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ConfigManager } from '../../../core/config/SystemConfig';
import { TenantsApi } from '../../../infrastructure/api';
import DataTable from '../../../shared/components/molecules/DataTable';
import StatsCard from '../../../shared/components/molecules/StatsCard';
import Badge from '../../../shared/components/atoms/Badge';
import Alert from '../../../shared/components/atoms/Alert';

/**
 * Enterprise Tenant Users Management System
 * Centralized view of all tenant company users across Ethiopian IT Park
 * 
 * Architecture: Clean Architecture + Domain-Driven Design + Atomic Design System
 * Uses configured components: DataTable, StatsCard, Badge, Alert
 * 
 * @version 3.0.0 - Properly Using Configured Components
 * @organization Ethiopian IT Park Corporation
 */
const TenantUsersList = React.memo(() => {
  const navigate = useNavigate();
  const { id } = useParams();
  
  // State Management
  const [users, setUsers] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    managers: 0,
    admins: 0,
    primaryContacts: 0
  });

  // Fetch all tenant users
  useEffect(() => {
    fetchAllTenantUsers();
  }, []);

  const fetchAllTenantUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all tenants
      const tenantsResponse = await TenantsApi.getAll({ limit: 1000 });
      const tenantsData = Array.isArray(tenantsResponse.data?.tenants) 
        ? tenantsResponse.data.tenants 
        : Array.isArray(tenantsResponse.data) 
        ? tenantsResponse.data 
        : [];
      setTenants(tenantsData);

      // Fetch tenant users (either all or for specific tenant)
      const usersResponse = id 
        ? await TenantsApi.getUsers(id)
        : await TenantsApi.getAllUsers();
        
      const responseData = usersResponse.data?.users || usersResponse.data?.data?.users || usersResponse.data || [];
      const usersData = Array.isArray(responseData) ? responseData : [];
      
      setUsers(usersData);
      calculateStats(usersData);
    } catch (err) {
      console.error('Error fetching tenant users:', err);
      setError(err.response?.data?.message || 'Failed to load tenant users');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = useCallback((usersData) => {
    setStats({
      total: usersData.length,
      active: usersData.filter(u => u.is_active || u.status === 'active').length,
      inactive: usersData.filter(u => !u.is_active && u.status !== 'active').length,
      managers: usersData.filter(u => parseInt(u.role_id) === 3).length,
      admins: usersData.filter(u => parseInt(u.role_id) === 4).length,
      primaryContacts: usersData.filter(u => u.is_primary).length
    });
  }, []);

  const getTenantName = (tenantId) => {
    const tenant = tenants.find(t => t.id === tenantId);
    return tenant?.name || tenant?.company_name || 'Unknown Tenant';
  };

  const getTenantCode = (tenantId) => {
    const tenant = tenants.find(t => t.id === tenantId);
    return tenant?.tenant_code || '-';
  };

  const getRoleName = (roleId) => {
    const roles = {
      1: 'Super Admin',
      2: 'Admin',
      3: 'Tenant Manager',
      4: 'Tenant Staff'
    };
    return roles[parseInt(roleId)] || 'User';
  };

  // Define columns for DataTable
  const columns = useMemo(() => [
    {
      key: 'name',
      label: 'User',
      sortable: true,
      render: (value, row) => (
        <div>
          <div className="font-semibold text-gray-900">{value || 'N/A'}</div>
          <div className="text-sm text-gray-600">{row.email || 'No email'}</div>
        </div>
      )
    },
    {
      key: 'tenant_id',
      label: 'Tenant Company',
      sortable: true,
      render: (value) => (
        <div>
          <div className="font-medium text-gray-900">{getTenantName(value)}</div>
          <div className="text-sm text-gray-600">{getTenantCode(value)}</div>
        </div>
      )
    },
    {
      key: 'position',
      label: 'Position',
      sortable: true,
      render: (value) => <span className="text-gray-700">{value || '-'}</span>
    },
    {
      key: 'role_id',
      label: 'Role',
      sortable: true,
      render: (value) => (
        <Badge variant={value === 11 ? 'primary' : 'secondary'}>
          {getRoleName(value)}
        </Badge>
      )
    },
    {
      key: 'is_active',
      label: 'Status',
      sortable: true,
      render: (value, row) => (
        <Badge variant={value || row.status === 'active' ? 'success' : 'secondary'}>
          {value || row.status === 'active' ? 'Active' : 'Inactive'}
        </Badge>
      )
    }
  ], [tenants]);

  // Define row actions
  const rowActions = useMemo(() => [
    {
      icon: 'bi bi-building',
      label: 'View Tenant',
      onClick: (row) => navigate(`/tenants/${row.tenant_id}`)
    }
  ], [navigate]);

  return (
    <div className="container-fluid px-4 py-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {id ? 'Company Users' : 'Tenant Users Management'}
        </h1>
        <p className="text-gray-600">
          {id 
            ? `Managing users for ${tenants.find(t => t.id === parseInt(id))?.name || 'Selected Tenant'}`
            : 'Centralized view of all tenant company users across Ethiopian IT Park'}
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert type="danger" dismissible onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Stats Cards using configured StatsCard component */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        <StatsCard
          title="Total Users"
          value={stats.total}
          icon="👥"
          color="blue"
          loading={loading}
        />
        <StatsCard
          title="Active"
          value={stats.active}
          icon="✓"
          color="green"
          loading={loading}
        />
        <StatsCard
          title="Inactive"
          value={stats.inactive}
          icon="○"
          color="gray"
          loading={loading}
        />
        <StatsCard
          title="Managers"
          value={stats.managers}
          icon="👔"
          color="blue"
          loading={loading}
        />
        <StatsCard
          title="Admins"
          value={stats.admins}
          icon="🛡️"
          color="yellow"
          loading={loading}
        />
        <StatsCard
          title="Primary Contacts"
          value={stats.primaryContacts}
          icon="⭐"
          color="blue"
          loading={loading}
        />
      </div>

      {/* DataTable with all built-in features */}
      <DataTable
        data={users}
        columns={columns}
        loading={loading}
        error={error}
        pagination={true}
        search={true}
        rowActions={rowActions}
        onRowClick={(row) => navigate(`/tenants/${row.tenant_id}`)}
      />

      {/* Info Note */}
      <Alert type="info" className="mt-4">
        <strong>Note:</strong> This page shows all users from all tenant companies. 
        Click "View Tenant" to manage a specific tenant's users.
      </Alert>
    </div>
  );
});

export default TenantUsersList;
