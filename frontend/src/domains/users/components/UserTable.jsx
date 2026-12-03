import Axios from 'axios';
import React, { useEffect, useState } from 'react';
import '../../../assets/css/Dashboard.css';

const UserTable = ({ sidebarState: propSidebarState }) => {
  // State for users, roles, departments, and supervisors
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sidebar state management
  const [sidebarState, setSidebarState] = useState({
    isCollapsed: false,
    sidebarWidth: 50,
    mainContentMargin: 280
  });

  // State for modal feedback (for status changes)
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState('');

  // State for update modal
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [updateData, setUpdateData] = useState({
    fname: '',
    lname: '',
    user_name: '',
    phone: '',
    department_id: '',
    role_id: '',
    supervisor_id: ''
  });

  // Enhanced pagination and searching state
  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');

  // Sorting state
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  // Bulk actions state
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectAll, setSelectAll] = useState(false);

  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    fname: true,
    lname: true,
    user_name: true,
    phone: true,
    role: true,
    department: true,
    supervisor: true,
    status: true
  });

  // Listen for sidebar state changes
  useEffect(() => {
    if (propSidebarState) {
      setSidebarState(propSidebarState);
    }
  }, [propSidebarState]);

  useEffect(() => {
    const handleSidebarChange = (event) => {
      setSidebarState({
        isCollapsed: event.detail.isCollapsed,
        sidebarWidth: event.detail.sidebarWidth,
        mainContentMargin: event.detail.mainContentMargin
      });
    };

    window.addEventListener('sidebarStateChange', handleSidebarChange);
    return () => {
      window.removeEventListener('sidebarStateChange', handleSidebarChange);
    };
  }, []);

  // Enhanced fetch users function with loading and error handling
  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get authentication token
      const token = localStorage.getItem('token') ||
        sessionStorage.getItem('token') ||
        localStorage.getItem('vmms_auth_token');

      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await Axios.get("https://api.vmms.ethiopianitpark.et/api/users", {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      console.log("Fetched users data:", response.data);

      // Extract users array from the response structure
      const usersData = response.data.data || response.data || [];
      setUsers(Array.isArray(usersData) ? usersData : []);
    } catch (err) {
      console.error("Error fetching users:", err);
      if (err.message === 'No authentication token found') {
        setError("Authentication required. Please log in to continue.");
      } else {
        setError("Failed to fetch users. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch roles from backend
  const fetchRoles = async () => {
    try {
      const response = await Axios.get("https://api.vmms.ethiopianitpark.et/api/roles");
      console.log("Fetched roles data:", response.data);

      // Extract roles array from the response structure
      const rolesData = response.data.data || response.data || [];
      setRoles(Array.isArray(rolesData) ? rolesData : []);
    } catch (err) {
      console.error("Error fetching roles:", err);
    }
  };

  // Fetch departments from backend
  const fetchDepartments = async () => {
    try {
      const response = await Axios.get("https://api.vmms.ethiopianitpark.et/api/departments");
      console.log("Fetched departments data:", response.data);

      // Extract departments array from the response structure
      const departmentsData = response.data.data || response.data || [];
      setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
    } catch (err) {
      console.error("Error fetching departments:", err);
    }
  };

  // Fetch supervisors from backend
  const fetchSupervisors = async () => {
    try {
      const response = await Axios.get("https://api.vmms.ethiopianitpark.et/api/supervisors");
      console.log("Fetched supervisors data:", response.data);

      // Extract supervisors array from the response structure
      const supervisorsData = response.data.data || response.data || [];
      setSupervisors(Array.isArray(supervisorsData) ? supervisorsData : []);
    } catch (err) {
      console.error("Error fetching supervisors:", err);
    }
  };

  // Change user status and log response/error to console
  const changeStatus = async (status, user_id) => {
    try {
      // Get authentication token
      const token = localStorage.getItem('token') ||
        sessionStorage.getItem('token') ||
        localStorage.getItem('vmms_auth_token');

      if (!token) {
        setModalMessage('Authentication required. Please log in to continue.');
        setShowModal(true);
        return;
      }

      const response = await fetch(`https://api.vmms.ethiopianitpark.et/api/users/${user_id}/status`, {
        method: "PUT",
        headers: {
          "Content-type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      console.log('Change status response:', data);
      if (response.ok) {
        const action = status === 1 ? 'activated' : 'deactivated';
        setModalMessage(`User has been successfully ${action}.`);
        setShowModal(true);
        fetchUsers(); // Refresh users list
      } else {
        setModalMessage(data.message || 'Error changing user status. Please try again.');
        setShowModal(true);
      }
    } catch (error) {
      console.error("Error changing status:", error);
      setModalMessage('Error changing user status. Please try again.');
      setShowModal(true);
    }
  };

  // Open update modal and pre-fill form with selected user's data
  const openUpdateModal = (user) => {
    setSelectedUser(user);
    setUpdateData({
      fname: user.fname || '',
      lname: user.lname || '',
      user_name: user.user_name || '',
      phone: user.phone || '',
      department_id: user.department_id || '', // Optional update
      role_id: user.role_id || '', // Updated to use role_id from user object
      supervisor_id: user.supervisor_id || '' // Added supervisor update field
    });
    setShowUpdateModal(true);
  };

  // Handle update form field changes
  const handleUpdateChange = (e) => {
    setUpdateData({ ...updateData, [e.target.name]: e.target.value });
  };

  // Submit updated user data
  const submitUpdate = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    try {
      // Get authentication token
      const token = localStorage.getItem('token') ||
        sessionStorage.getItem('token') ||
        localStorage.getItem('vmms_auth_token');

      if (!token) {
        setModalMessage('Authentication required. Please log in to continue.');
        setShowModal(true);
        return;
      }

      const response = await Axios.put(`https://api.vmms.ethiopianitpark.et/api/updateUser/${selectedUser.user_id}`, updateData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      console.log("Update response:", response.data);
      setModalMessage(response.data.message || "User updated successfully.");
      setShowModal(true);
      setShowUpdateModal(false);
      fetchUsers(); // Refresh users list
    } catch (error) {
      console.error("Error updating user:", error);
      setModalMessage("Error updating user. Please try again.");
      setShowModal(true);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchRoles();
    fetchDepartments();
    fetchSupervisors();
  }, []);

  // Create lookup object for roles and departments for easy display
  const roleLookup = {};
  roles.forEach(role => {
    roleLookup[role.role_id] = role.role_name;
  });

  const departmentLookup = {};
  departments.forEach(dept => {
    departmentLookup[dept.department_id] = dept.name;
  });

  // Create lookup object for supervisors
  const supervisorLookup = {};
  supervisors.forEach((supervisor) => {
    supervisorLookup[supervisor.employee_id] = supervisor.name;
  });

  // Handle search input change
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(0); // Reset to first page on search change
  };

  // Handle sorting of the table columns
  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Enhanced filtering function
  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = !searchTerm || (
      user.fname?.toLowerCase().includes(searchLower) ||
      user.lname?.toLowerCase().includes(searchLower) ||
      user.user_name?.toLowerCase().includes(searchLower)
    );

    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'active' && user.status === 1) ||
      (statusFilter === 'inactive' && user.status === 0);

    const matchesDepartment = departmentFilter === 'all' ||
      user.department_id === parseInt(departmentFilter);

    const matchesRole = roleFilter === 'all' ||
      user.role_id === parseInt(roleFilter);

    return matchesSearch && matchesStatus && matchesDepartment && matchesRole;
  });

  // Bulk action functions
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(paginatedUsers.map(user => user.user_id));
    }
    setSelectAll(!selectAll);
  };

  const handleSelectUser = (userId) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  const handleBulkStatusChange = async (newStatus) => {
    try {
      // Get authentication token
      const token = localStorage.getItem('token') ||
        sessionStorage.getItem('token') ||
        localStorage.getItem('vmms_auth_token');

      if (!token) {
        setModalMessage('Authentication required. Please log in to continue.');
        setShowModal(true);
        return;
      }

      const promises = selectedUsers.map(userId =>
        Axios.put(`https://api.vmms.ethiopianitpark.et/api/users/${userId}/status`, { status: newStatus }, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })
      );
      await Promise.all(promises);

      setModalMessage(`Successfully updated ${selectedUsers.length} users`);
      setShowModal(true);
      setSelectedUsers([]);
      setSelectAll(false);
      fetchUsers();
    } catch (error) {
      console.error('Error updating users:', error);
      setModalMessage('Error updating users');
      setShowModal(true);
    }
  };

  // Export function
  const handleExportData = () => {
    const csvContent = [
      ['Name', 'Username', 'Phone', 'Role', 'Department', 'Status'],
      ...filteredUsers.map(user => [
        `${user.fname} ${user.lname}`,
        user.user_name,
        user.phone,
        roleLookup[user.role_id] || 'N/A',
        departmentLookup[user.department_id] || 'N/A',
        user.status === 1 ? 'Active' : 'Inactive'
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'users_export.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Sort the filtered users
  const sortedUsers = React.useMemo(() => {
    if (sortConfig.key) {
      const sorted = [...filteredUsers].sort((a, b) => {
        let aValue = a[sortConfig.key] ? a[sortConfig.key].toString().toLowerCase() : '';
        let bValue = b[sortConfig.key] ? b[sortConfig.key].toString().toLowerCase() : '';
        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
      return sorted;
    }
    return filteredUsers;
  }, [filteredUsers, sortConfig]);

  // Determine paginated users
  const paginatedUsers = sortedUsers.slice(currentPage * itemsPerPage, (currentPage + 1) * itemsPerPage);
  const totalPages = Math.ceil(sortedUsers.length / itemsPerPage);

  // Pagination handlers
  const goToPrevious = () => {
    setCurrentPage(prev => Math.max(prev - 1, 0));
  };

  const goToNext = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages - 1));
  };

  const goToPage = (page) => {
    setCurrentPage(page);
  };

  // Column toggle function
  const toggleColumn = (columnName) => {
    setVisibleColumns(prev => ({
      ...prev,
      [columnName]: !prev[columnName]
    }));
  };

  // Dynamic styles based on sidebar state
  const dynamicStyles = propSidebarState ? {} : {
    marginLeft: sidebarState.isCollapsed ? '0' : `${sidebarState.sidebarWidth || 280}px`,
    transition: 'margin-left 0.3s ease-in-out',
    minHeight: '100vh'
  };

  // Mobile responsive - no margin on mobile
  if (typeof window !== 'undefined' && window.innerWidth <= 768) {
    dynamicStyles.marginLeft = '0';
  }

  if (loading) {
    return (
      <div
        className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center"
        style={dynamicStyles}
      >
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600"></div>
          <p className="text-slate-600 font-medium text-lg">Loading users...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center p-6"
        style={dynamicStyles}
      >
        <div className="max-w-md w-full">
          <div className="bg-red-50 border-l-4 border-red-400 p-6 rounded-xl shadow-lg">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <i className="bi bi-exclamation-triangle-fill text-red-400 text-2xl"></i>
              </div>
              <div className="ml-4">
                <h3 className="text-red-800 font-semibold text-lg">Error</h3>
                <p className="text-red-700 mt-1">{error}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 transition-all duration-300 ease-in-out"
      style={dynamicStyles}
      data-sidebar-collapsed={sidebarState.isCollapsed}
    >
      <div className="px-4 py-6 max-w-full">
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 mb-8 overflow-hidden">
          <div className="px-8 py-6 border-b border-slate-200 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-3">
                  <div className="p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                    <i className="bi bi-people-fill text-white text-2xl"></i>
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-slate-900 mb-1">
                      User Management
                    </h1>
                    <p className="text-slate-600">
                      Manage user accounts, roles, and permissions with enterprise-level controls
                    </p>
                  </div>
                  {sidebarState.isCollapsed && (
                    <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-amber-100 text-amber-800 border border-amber-200">
                      <i className="bi bi-layout-sidebar-inset mr-2"></i>
                      Compact View
                    </span>
                  )}
                </div>

                {/* Enhanced Breadcrumb */}
                <nav className="flex" aria-label="Breadcrumb">
                  <ol className="inline-flex items-center space-x-2">
                    <li className="inline-flex items-center">
                      <a href="/" className="inline-flex items-center text-sm font-medium text-slate-700 hover:text-blue-600 transition-colors duration-200 px-2 py-1 rounded-md hover:bg-blue-50">
                        <i className="bi bi-house-door mr-2"></i>
                        Admin
                      </a>
                    </li>
                    <li>
                      <div className="flex items-center">
                        <i className="bi bi-chevron-right text-slate-400 mx-1"></i>
                        <span className="text-sm font-medium text-slate-500 px-2 py-1">User Management</span>
                      </div>
                    </li>
                    <li aria-current="page">
                      <div className="flex items-center">
                        <i className="bi bi-chevron-right text-slate-400 mx-1"></i>
                        <span className="text-sm font-medium text-slate-900 px-2 py-1 bg-slate-100 rounded-md">
                          Manage Accounts
                        </span>
                      </div>
                    </li>
                  </ol>
                </nav>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-4">
                <button
                  className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
                  onClick={handleExportData}
                >
                  <i className="bi bi-download mr-2 text-lg"></i>
                  Export Data
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Controls Section */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 mb-6 overflow-hidden">
          <div className="px-8 py-6 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <i className="bi bi-funnel text-blue-600 text-lg"></i>
              </div>
              <h3 className="text-lg font-semibold text-slate-900">Search & Filter Users</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
              {/* Search */}
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-2">Search</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i className="bi bi-search text-slate-400"></i>
                  </div>
                  <input
                    type="text"
                    className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                    placeholder="Search by name or username..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                  />
                </div>
              </div>

              {/* Status Filter */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
                <select
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              {/* Department Filter */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Department</label>
                <select
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                >
                  <option value="all">All Departments</option>
                  {departments.map(dept => (
                    <option key={dept.department_id} value={dept.department_id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Role Filter */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Role</label>
                <select
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="all">All Roles</option>
                  {roles.map(role => (
                    <option key={role.role_id} value={role.role_id}>
                      {role.role_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Items per page */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Show</label>
                <select
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(parseInt(e.target.value))}
                >
                  <option value={5}>5 per page</option>
                  <option value={10}>10 per page</option>
                  <option value={25}>25 per page</option>
                  <option value={50}>50 per page</option>
                </select>
              </div>
            </div>

            {/* Bulk Actions */}
            {selectedUsers.length > 0 && (
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <i className="bi bi-check-square text-blue-600"></i>
                    </div>
                    <span className="font-medium text-blue-900">
                      {selectedUsers.length} user(s) selected
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors duration-200"
                      onClick={() => handleBulkStatusChange(1)}
                    >
                      <i className="bi bi-check-circle mr-2"></i>
                      Activate
                    </button>
                    <button
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-lg transition-colors duration-200"
                      onClick={() => handleBulkStatusChange(0)}
                    >
                      <i className="bi bi-x-circle mr-2"></i>
                      Deactivate
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
          <div className="px-8 py-6 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-indigo-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-100 rounded-lg">
                  <i className="bi bi-table text-indigo-600 text-lg"></i>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    Users Table ({filteredUsers.length} total)
                  </h3>
                  <p className="text-sm text-slate-600">Manage user accounts and permissions</p>
                </div>
              </div>

              {/* Column Visibility Toggle */}
              <div className="relative">
                <button
                  className="inline-flex items-center px-4 py-2 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors duration-200"
                  onClick={() => {/* Toggle dropdown logic */ }}
                >
                  <i className="bi bi-columns-gap mr-2"></i>
                  Columns
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-800 text-white">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={selectAll}
                      onChange={handleSelectAll}
                      className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold">No</th>
                  {visibleColumns.fname && (
                    <th
                      onClick={() => handleSort('fname')}
                      className="px-6 py-4 text-left text-sm font-semibold cursor-pointer hover:bg-slate-700 transition-colors duration-200"
                    >
                      <div className="flex items-center gap-2">
                        First Name
                        {sortConfig.key === 'fname' && (
                          <i className={`bi bi-arrow-${sortConfig.direction === 'asc' ? 'up' : 'down'}`}></i>
                        )}
                      </div>
                    </th>
                  )}
                  {visibleColumns.lname && (
                    <th
                      onClick={() => handleSort('lname')}
                      className="px-6 py-4 text-left text-sm font-semibold cursor-pointer hover:bg-slate-700 transition-colors duration-200"
                    >
                      <div className="flex items-center gap-2">
                        Last Name
                        {sortConfig.key === 'lname' && (
                          <i className={`bi bi-arrow-${sortConfig.direction === 'asc' ? 'up' : 'down'}`}></i>
                        )}
                      </div>
                    </th>
                  )}
                  {visibleColumns.user_name && (
                    <th
                      onClick={() => handleSort('user_name')}
                      className="px-6 py-4 text-left text-sm font-semibold cursor-pointer hover:bg-slate-700 transition-colors duration-200"
                    >
                      <div className="flex items-center gap-2">
                        Username
                        {sortConfig.key === 'user_name' && (
                          <i className={`bi bi-arrow-${sortConfig.direction === 'asc' ? 'up' : 'down'}`}></i>
                        )}
                      </div>
                    </th>
                  )}
                  {visibleColumns.phone && (
                    <th
                      onClick={() => handleSort('phone')}
                      className="px-6 py-4 text-left text-sm font-semibold cursor-pointer hover:bg-slate-700 transition-colors duration-200"
                    >
                      <div className="flex items-center gap-2">
                        Phone
                        {sortConfig.key === 'phone' && (
                          <i className={`bi bi-arrow-${sortConfig.direction === 'asc' ? 'up' : 'down'}`}></i>
                        )}
                      </div>
                    </th>
                  )}
                  {visibleColumns.role && <th className="px-6 py-4 text-left text-sm font-semibold">Role</th>}
                  {visibleColumns.department && <th className="px-6 py-4 text-left text-sm font-semibold">Department</th>}
                  {visibleColumns.supervisor && <th className="px-6 py-4 text-left text-sm font-semibold">Supervisor</th>}
                  {visibleColumns.status && <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>}
                  <th className="px-6 py-4 text-left text-sm font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {paginatedUsers.map((user, i) => (
                  <tr
                    key={user.user_id}
                    className={`hover:bg-slate-50 transition-colors duration-200 ${selectedUsers.includes(user.user_id) ? 'bg-blue-50' : ''
                      }`}
                  >
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(user.user_id)}
                        onChange={() => handleSelectUser(user.user_id)}
                        className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-900 font-medium">
                      {currentPage * itemsPerPage + i + 1}
                    </td>
                    {visibleColumns.fname && (
                      <td className="px-6 py-4 text-sm text-slate-900">{user.fname}</td>
                    )}
                    {visibleColumns.lname && (
                      <td className="px-6 py-4 text-sm text-slate-900">{user.lname}</td>
                    )}
                    {visibleColumns.user_name && (
                      <td className="px-6 py-4 text-sm text-slate-900 font-medium">{user.user_name}</td>
                    )}
                    {visibleColumns.phone && (
                      <td className="px-6 py-4 text-sm text-slate-600">{user.phone || 'N/A'}</td>
                    )}
                    {visibleColumns.role && (
                      <td className="px-6 py-4 text-sm text-slate-900">{roleLookup[user.role_id] || "N/A"}</td>
                    )}
                    {visibleColumns.department && (
                      <td className="px-6 py-4 text-sm text-slate-900">{departmentLookup[user.department_id] || "N/A"}</td>
                    )}
                    {visibleColumns.supervisor && (
                      <td className="px-6 py-4 text-sm text-slate-900">{supervisorLookup[user.supervisor_id] || "N/A"}</td>
                    )}
                    {visibleColumns.status && (
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${user.status === 1
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                          }`}>
                          {user.status === 1 ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    )}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openUpdateModal(user)}
                          className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded-lg transition-colors duration-200"
                          title="Edit User"
                        >
                          <i className="bi bi-pencil"></i>
                        </button>
                        <button
                          onClick={() => changeStatus(user.status === 1 ? 0 : 1, user.user_id)}
                          className={`p-2 rounded-lg transition-colors duration-200 ${user.status === 1
                              ? 'text-amber-600 hover:text-amber-800 hover:bg-amber-100'
                              : 'text-emerald-600 hover:text-emerald-800 hover:bg-emerald-100'
                            }`}
                          title={user.status === 1 ? 'Deactivate' : 'Activate'}
                        >
                          <i className={`bi bi-${user.status === 1 ? 'x-circle' : 'check-circle'}`}></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {paginatedUsers.length === 0 && (
                  <tr>
                    <td colSpan={Object.values(visibleColumns).filter(Boolean).length + 3} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="p-4 bg-slate-100 rounded-full">
                          <i className="bi bi-inbox text-slate-400 text-3xl"></i>
                        </div>
                        <p className="text-slate-600 font-medium">No users found matching your criteria</p>
                        <p className="text-slate-500 text-sm">Try adjusting your search or filter settings</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-8 py-6 border-t border-slate-200 bg-slate-50">
              <div className="flex items-center justify-between">
                <div className="text-sm text-slate-600">
                  Showing {currentPage * itemsPerPage + 1} to {Math.min((currentPage + 1) * itemsPerPage, filteredUsers.length)} of {filteredUsers.length} entries
                </div>

                <div className="flex items-center gap-2">
                  <button
                    className="px-3 py-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg border border-slate-300 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={goToPrevious}
                    disabled={currentPage === 0}
                  >
                    <i className="bi bi-chevron-left"></i>
                  </button>

                  {Array.from({ length: Math.min(5, totalPages) }, (_, index) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = index;
                    } else if (currentPage < 3) {
                      pageNum = index;
                    } else if (currentPage > totalPages - 4) {
                      pageNum = totalPages - 5 + index;
                    } else {
                      pageNum = currentPage - 2 + index;
                    }

                    return (
                      <button
                        key={pageNum}
                        className={`px-3 py-2 rounded-lg border transition-colors duration-200 ${currentPage === pageNum
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-white border-slate-300'
                          }`}
                        onClick={() => goToPage(pageNum)}
                      >
                        {pageNum + 1}
                      </button>
                    );
                  })}

                  <button
                    className="px-3 py-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg border border-slate-300 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={goToNext}
                    disabled={currentPage === totalPages - 1}
                  >
                    <i className="bi bi-chevron-right"></i>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modals */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4">
              <div className="px-6 py-4 border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-900">Status Update</h3>
                  <button
                    className="p-2 text-slate-400 hover:text-slate-600 rounded-lg transition-colors duration-200"
                    onClick={() => setShowModal(false)}
                  >
                    <i className="bi bi-x-lg"></i>
                  </button>
                </div>
              </div>
              <div className="px-6 py-4">
                <p className="text-slate-700">{modalMessage}</p>
              </div>
              <div className="px-6 py-4 border-t border-slate-200 flex justify-end">
                <button
                  className="px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded-lg transition-colors duration-200"
                  onClick={() => setShowModal(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {showUpdateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <form onSubmit={submitUpdate}>
                <div className="px-6 py-4 border-b border-slate-200">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-slate-900">Update User</h3>
                    <button
                      type="button"
                      className="p-2 text-slate-400 hover:text-slate-600 rounded-lg transition-colors duration-200"
                      onClick={() => setShowUpdateModal(false)}
                    >
                      <i className="bi bi-x-lg"></i>
                    </button>
                  </div>
                </div>

                <div className="px-6 py-6 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">First Name</label>
                      <input
                        type="text"
                        name="fname"
                        value={updateData.fname}
                        onChange={handleUpdateChange}
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Last Name</label>
                      <input
                        type="text"
                        name="lname"
                        value={updateData.lname}
                        onChange={handleUpdateChange}
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Username</label>
                      <input
                        type="text"
                        name="user_name"
                        value={updateData.user_name}
                        onChange={handleUpdateChange}
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Phone</label>
                      <input
                        type="text"
                        name="phone"
                        value={updateData.phone}
                        onChange={handleUpdateChange}
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Department</label>
                      <select
                        name="department_id"
                        value={updateData.department_id}
                        onChange={handleUpdateChange}
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                      >
                        <option value="">Select Department (Optional)</option>
                        {departments.map(dept => (
                          <option key={dept.department_id} value={dept.department_id}>{dept.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Role</label>
                      <select
                        name="role_id"
                        value={updateData.role_id}
                        onChange={handleUpdateChange}
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                        required
                      >
                        <option value="">Select Role</option>
                        {roles.map(role => (
                          <option key={role.role_id} value={role.role_id}>{role.role_name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Supervisor</label>
                    <select
                      name="supervisor_id"
                      value={updateData.supervisor_id}
                      onChange={handleUpdateChange}
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                    >
                      <option value="">Select Supervisor (Optional)</option>
                      {supervisors.map(sup => (
                        <option key={sup.employee_id} value={sup.employee_id}>{sup.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-slate-200 flex justify-end gap-3">
                  <button
                    type="button"
                    className="px-6 py-3 text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors duration-200"
                    onClick={() => setShowUpdateModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors duration-200"
                  >
                    Update User
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserTable;
