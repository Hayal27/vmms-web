import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import httpClient from '../../../infrastructure/api/HttpClient';

const EmployeeTable = () => {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [stats, setStats] = useState({ total: 0, active: 0, departments: 0 });

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await httpClient.get('/employees');
      const data = response.data;
      const list = Array.isArray(data) ? data : (data.employees || data.data || []);
      setEmployees(list);
      // Compute stats
      const deptSet = new Set(list.map(e => e.department_id).filter(Boolean));
      setStats({
        total: list.length,
        active: list.filter(e => e.is_active !== 0).length,
        departments: deptSet.size
      });
    } catch (err) {
      console.error('Error fetching employees:', err);
      setError('Failed to load employees. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const filteredEmployees = employees.filter(emp => {
    const q = searchQuery.toLowerCase();
    return (
      (emp.name || '').toLowerCase().includes(q) ||
      (emp.email || '').toLowerCase().includes(q) ||
      (emp.department || '').toLowerCase().includes(q) ||
      (emp.role_name || '').toLowerCase().includes(q) ||
      (emp.phone || '').toLowerCase().includes(q)
    );
  });

  const totalPages = Math.ceil(filteredEmployees.length / itemsPerPage);
  const paginatedEmployees = filteredEmployees.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleDelete = async () => {
    if (!selectedEmployee) return;
    try {
      setDeleteLoading(true);
      await httpClient.delete(`/employees/${selectedEmployee.employee_id}`);
      setEmployees(prev => prev.filter(e => e.employee_id !== selectedEmployee.employee_id));
      setShowDeleteModal(false);
      setSelectedEmployee(null);
    } catch (err) {
      console.error('Error deleting employee:', err);
    } finally {
      setDeleteLoading(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const avatarColors = [
    'bg-[#0284c7]', 'bg-[#0369a1]', 'bg-[#075985]', 'bg-[#0c4a6e]',
    'bg-[#0ea5e9]', 'bg-[#38bdf8]'
  ];
  const getAvatarColor = (name) => {
    const idx = (name || '').charCodeAt(0) % avatarColors.length;
    return avatarColors[idx];
  };

  return (
    <div className="p-4 lg:p-8 min-h-screen bg-gray-50">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#0c4a6e]">Employee Management</h1>
            <p className="text-[#075985] mt-1">Manage and view all employee records</p>
          </div>
          <button
            onClick={() => navigate('/EmployeeForm')}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#0c4a6e] text-white rounded-xl hover:bg-[#075985] transition-colors font-semibold shadow-lg"
          >
            <i className="bi bi-person-plus"></i>
            Add Employee
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        <div className="bg-[#0284c7] text-white rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm font-medium">Total Employees</p>
              <p className="text-3xl font-bold">{stats.total}</p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <i className="bi bi-people text-xl"></i>
            </div>
          </div>
        </div>
        <div className="bg-[#075985] text-white rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm font-medium">Active Employees</p>
              <p className="text-3xl font-bold">{stats.active}</p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <i className="bi bi-person-check text-xl"></i>
            </div>
          </div>
        </div>
        <div className="bg-[#0c4a6e] text-white rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/80 text-sm font-medium">Departments</p>
              <p className="text-3xl font-bold">{stats.departments}</p>
            </div>
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <i className="bi bi-building text-xl"></i>
            </div>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Toolbar */}
        <div className="p-5 border-b border-gray-100 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <i className="bi bi-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
            <input
              type="text"
              placeholder="Search employees..."
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0284c7]/30 focus:border-[#0284c7]"
            />
          </div>
          <button
            onClick={fetchEmployees}
            className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 text-sm font-medium transition-colors"
          >
            <i className="bi bi-arrow-clockwise"></i>
            Refresh
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-[#0284c7] border-t-transparent rounded-full animate-spin"></div>
              <p className="text-gray-500 text-sm">Loading employees...</p>
            </div>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <i className="bi bi-exclamation-triangle text-red-500 text-2xl"></i>
            </div>
            <p className="text-red-600 font-medium">{error}</p>
            <button onClick={fetchEmployees} className="mt-3 px-4 py-2 bg-[#0c4a6e] text-white rounded-xl text-sm hover:bg-[#075985]">
              Retry
            </button>
          </div>
        ) : paginatedEmployees.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <i className="bi bi-people text-gray-400 text-3xl"></i>
            </div>
            <p className="font-semibold text-gray-600 mb-1">No employees found</p>
            <p className="text-gray-400 text-sm">
              {searchQuery ? 'Try a different search term' : 'Add an employee to get started'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-6 py-4 text-xs font-semibold text-[#075985] uppercase tracking-wider">#</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-[#075985] uppercase tracking-wider">Employee</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-[#075985] uppercase tracking-wider hidden md:table-cell">Department</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-[#075985] uppercase tracking-wider hidden lg:table-cell">Role</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-[#075985] uppercase tracking-wider hidden lg:table-cell">Phone</th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-[#075985] uppercase tracking-wider">Status</th>
                  <th className="text-right px-6 py-4 text-xs font-semibold text-[#075985] uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginatedEmployees.map((emp, idx) => (
                  <tr key={emp.employee_id || idx} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {(currentPage - 1) * itemsPerPage + idx + 1}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 ${getAvatarColor(emp.name)} rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
                          {getInitials(emp.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{emp.name || 'N/A'}</p>
                          <p className="text-xs text-gray-500 truncate">{emp.email || 'No email'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 hidden md:table-cell">
                      <span className="text-sm text-gray-700">{emp.department || emp.department_name || '—'}</span>
                    </td>
                    <td className="px-6 py-4 hidden lg:table-cell">
                      <span className="inline-flex px-2.5 py-1 bg-[#e0f2fe] text-[#0369a1] text-xs font-medium rounded-full">
                        {emp.role_name || emp.role || '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4 hidden lg:table-cell text-sm text-gray-600">
                      {emp.phone || '—'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                        emp.is_active !== 0
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${emp.is_active !== 0 ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                        {emp.is_active !== 0 ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => navigate('/EmployeeForm', { state: { employee: emp } })}
                          className="p-2 text-[#0369a1] hover:bg-[#e0f2fe] rounded-lg transition-colors"
                          title="Edit Employee"
                        >
                          <i className="bi bi-pencil text-sm"></i>
                        </button>
                        <button
                          onClick={() => { setSelectedEmployee(emp); setShowDeleteModal(true); }}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Employee"
                        >
                          <i className="bi bi-trash text-sm"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Showing {(currentPage - 1) * itemsPerPage + 1}–{Math.min(currentPage * itemsPerPage, filteredEmployees.length)} of {filteredEmployees.length}
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <i className="bi bi-chevron-left"></i>
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      currentPage === page
                        ? 'bg-[#0c4a6e] text-white'
                        : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {page}
                  </button>
                );
              })}
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <i className="bi bi-chevron-right"></i>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <i className="bi bi-exclamation-triangle text-red-500 text-2xl"></i>
            </div>
            <h3 className="text-lg font-bold text-gray-900 text-center mb-2">Delete Employee</h3>
            <p className="text-gray-500 text-sm text-center mb-6">
              Are you sure you want to delete <strong>{selectedEmployee?.name}</strong>? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => { setShowDeleteModal(false); setSelectedEmployee(null); }}
                className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleteLoading}
                className="flex-1 px-4 py-2.5 bg-red-500 text-white rounded-xl font-medium hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {deleteLoading ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeTable;
