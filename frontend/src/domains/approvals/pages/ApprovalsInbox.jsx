import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfigManager } from '../../../core/config/SystemConfig';
import { useTheme } from '../../../shared/services/ThemeService';
import { useAuth } from '../../auth/services/AuthContext';
import DataTable from '../../../shared/components/molecules/DataTable';
import Badge from '../../../shared/components/atoms/Badge';
import { Card } from '../../../shared/components/molecules';
import axios from 'axios';

/**
 * Enterprise Approvals Inbox
 * Comprehensive material approval system with real-time updates and notifications
 */
const ApprovalsInbox = () => {
  const navigate = useNavigate();
  const { getThemeClasses } = useTheme();
  const { state: authState } = useAuth();

  // API Configuration
  const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
    (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL) ||
    'https://api.vmms.ethiopianitpark.et/api';

  // State Management
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('pending');
  const [filterPriority, setFilterPriority] = useState('all');
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [showDetailPanel, setShowDetailPanel] = useState(false);
  const [materialAttachments, setMaterialAttachments] = useState([]);
  const [loadingAttachments, setLoadingAttachments] = useState(false);
  const [detailPanelMinimized, setDetailPanelMinimized] = useState(false);
  const [processingAction, setProcessingAction] = useState(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusModalData, setStatusModalData] = useState({
    material: null,
    action: null, // 'approve' or 'reject'
    reason: ''
  });
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    urgent: 0,
    overdue: 0,
    approved: 0,
    rejected: 0,
    sla_breached: 0
  });
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Fetch materials data from API
  const fetchMaterials = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Get authentication token
      const token = localStorage.getItem('token') ||
        sessionStorage.getItem('token') ||
        localStorage.getItem('vmms_auth_token');

      if (!token) {
        throw new Error('No authentication token found. Please login first.');
      }

      console.log('Fetching materials for approval from API...');

      // Fetch materials from backend
      const response = await axios.get(
        `${API_BASE_URL}/materials`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          params: {
            page: 1,
            limit: 100,
            sortBy: 'created_at',
            sortOrder: 'DESC'
          }
        }
      );

      console.log('Approvals Materials API response:', response.data);

      if (response.data.success) {
        const materialsData = response.data.data.data || response.data.data || [];
        setMaterials(materialsData);

        // Calculate approval-specific stats
        const newStats = materialsData.reduce((acc, material) => {
          acc.total++;
          const status = material.status || 'pending';
          acc[status] = (acc[status] || 0) + 1;

          // Check for overdue/SLA breach
          if (material.due_date && new Date(material.due_date) < new Date() && status === 'pending') {
            acc.overdue++;
            acc.sla_breached++;
          }

          // Priority-based stats
          const priority = material.priority || 'normal';
          if (priority === 'high' || priority === 'urgent') {
            acc.high_priority++;
          }

          if (priority === 'urgent') {
            acc.urgent++;
          }

          return acc;
        }, {
          total: 0,
          pending: 0,
          approved: 0,
          rejected: 0,
          urgent: 0,
          overdue: 0,
          high_priority: 0,
          sla_breached: 0
        });

        setStats(newStats);

        // Generate notifications for urgent items
        generateNotifications(materialsData);

      } else {
        throw new Error(response.data.message || 'Failed to fetch materials');
      }

    } catch (err) {
      console.error('Error fetching materials for approval:', err);

      if (err.response?.status === 401) {
        setError('Authentication failed. Please login again.');
      } else if (err.message.includes('No authentication token')) {
        setError('Please login to view approvals.');
      } else {
        setError(err.response?.data?.message || err.message || 'Failed to load materials for approval');
      }
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL]);

  // Generate notifications for urgent items
  const generateNotifications = (materialsData) => {
    const urgentNotifications = [];
    const now = new Date();

    materialsData.forEach(material => {
      if (material.status === 'pending') {
        // SLA breach notifications
        if (material.due_date && new Date(material.due_date) < now) {
          urgentNotifications.push({
            id: `sla-${material.id}`,
            type: 'sla_breach',
            title: 'SLA Breached',
            message: `${material.company_name || material.material_name} is overdue`,
            materialId: material.id,
            severity: 'high',
            timestamp: now
          });
        }

        // High priority notifications
        if (material.priority === 'high' || material.priority === 'urgent') {
          urgentNotifications.push({
            id: `priority-${material.id}`,
            type: 'high_priority',
            title: 'High Priority Request',
            message: `${material.company_name || material.material_name} requires urgent approval`,
            materialId: material.id,
            severity: material.priority === 'urgent' ? 'critical' : 'high',
            timestamp: now
          });
        }

        // Due soon notifications (within 2 hours)
        if (material.due_date) {
          const dueDate = new Date(material.due_date);
          const timeDiff = dueDate.getTime() - now.getTime();
          const hoursDiff = timeDiff / (1000 * 3600);

          if (hoursDiff > 0 && hoursDiff <= 2) {
            urgentNotifications.push({
              id: `due-soon-${material.id}`,
              type: 'due_soon',
              title: 'Due Soon',
              message: `${material.company_name || material.material_name} due in ${Math.round(hoursDiff * 60)} minutes`,
              materialId: material.id,
              severity: 'medium',
              timestamp: now
            });
          }
        }
      }
    });

    setNotifications(urgentNotifications);
  };

  useEffect(() => {
    fetchMaterials();

    // Set up real-time updates
    const interval = setInterval(fetchMaterials, 30000);
    return () => clearInterval(interval);
  }, [fetchMaterials]);

  // Fetch attachments when a material is selected
  useEffect(() => {
    const fetchAttachments = async () => {
      if (selectedMaterial && showDetailPanel) {
        setLoadingAttachments(true);
        try {
          const token = localStorage.getItem('token') || sessionStorage.getItem('token') || localStorage.getItem('vmms_auth_token');
          const response = await axios.get(`${API_BASE_URL}/materials/${selectedMaterial.id}/attachments`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (response.data && response.data.success) {
            setMaterialAttachments(response.data.data || []);
          }
        } catch (err) {
          console.error("Failed to fetch attachments", err);
          setMaterialAttachments([]);
        } finally {
          setLoadingAttachments(false);
        }
      }
    };
    fetchAttachments();
  }, [selectedMaterial, showDetailPanel, API_BASE_URL]);

  const handleDownloadAttachment = async (attachmentId, filename) => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token') || localStorage.getItem('vmms_auth_token');
      const response = await axios.get(`${API_BASE_URL}/materials/${selectedMaterial.id}/attachments/${attachmentId}/download`, {
        headers: { 'Authorization': `Bearer ${token}` },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Failed to download attachment', err);
      alert('Failed to download attachment');
    }
  };

  const handleViewAttachment = async (attachmentId, mimeType) => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token') || localStorage.getItem('vmms_auth_token');
      const response = await axios.get(`${API_BASE_URL}/materials/${selectedMaterial.id}/attachments/${attachmentId}/download`, {
        headers: { 'Authorization': `Bearer ${token}` },
        responseType: 'blob'
      });
      const blob = new Blob([response.data], { type: response.headers['content-type'] || mimeType });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err) {
      console.error('Failed to view attachment', err);
      alert('Failed to view attachment');
    }
  };

  // Utility functions
  const getPriorityColor = (priority) => {
    const priorityMap = {
      low: 'secondary',
      normal: 'info',
      high: 'warning',
      urgent: 'error'
    };
    return priorityMap[priority] || 'secondary';
  };

  const getTimeRemaining = (dueAt) => {
    const now = new Date();
    const due = new Date(dueAt);
    const diffMs = due - now;

    if (diffMs <= 0) return { text: 'Overdue', color: 'text-red-600', urgent: true };

    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (diffHours < 2) {
      return {
        text: `${diffHours}h ${diffMinutes}m left`,
        color: 'text-red-600',
        urgent: true
      };
    } else if (diffHours < 8) {
      return {
        text: `${diffHours}h left`,
        color: 'text-orange-600',
        urgent: false
      };
    } else {
      const days = Math.floor(diffHours / 24);
      const hours = diffHours % 24;
      return {
        text: days > 0 ? `${days}d ${hours}h left` : `${hours}h left`,
        color: 'text-green-600',
        urgent: false
      };
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  // Action handlers for material approval/rejection
  const handleApprove = async (materialId, reason = '') => {
    try {
      setProcessingAction(materialId);
      console.log('Approving material:', materialId, 'Reason:', reason);
      console.log('API URL:', `${API_BASE_URL}/materials/${materialId}/approve`);

      // Get authentication token
      const token = localStorage.getItem('token') ||
        sessionStorage.getItem('token') ||
        localStorage.getItem('vmms_auth_token');

      if (!token) {
        throw new Error('No authentication token found');
      }

      // Call API to approve material
      const response = await axios.put(
        `${API_BASE_URL}/materials/${materialId}/approve`,
        {
          action: 'approve',
          notes: reason
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        // Update local state
        setMaterials(prev => prev.map(material =>
          material.id === materialId
            ? { ...material, status: 'approved', approved_at: new Date().toISOString(), approved_by: authState.user?.name }
            : material
        ));

        // Show success notification
        alert('Material approved successfully!\n\n✅ Approval notification email sent to applicant.');

        // Refresh data
        fetchMaterials();
      } else {
        throw new Error(response.data.message || 'Failed to approve material');
      }

    } catch (error) {
      console.error('Approval failed:', error);
      console.error('Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        url: error.config?.url,
        method: error.config?.method
      });
      alert('Failed to approve material: ' + (error.response?.data?.message || error.message));
    } finally {
      setProcessingAction(null);
    }
  };

  const handleReject = async (materialId, reason) => {
    try {
      if (!reason || reason.trim() === '') {
        alert('Please provide a reason for rejection');
        return;
      }

      setProcessingAction(materialId);
      console.log('Rejecting material:', materialId, 'Reason:', reason);
      console.log('API URL:', `${API_BASE_URL}/materials/${materialId}/approve`);

      // Get authentication token
      const token = localStorage.getItem('token') ||
        sessionStorage.getItem('token') ||
        localStorage.getItem('vmms_auth_token');

      if (!token) {
        throw new Error('No authentication token found');
      }

      // Call API to reject material
      const response = await axios.put(
        `${API_BASE_URL}/materials/${materialId}/approve`,
        {
          action: 'reject',
          notes: reason
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        // Update local state
        setMaterials(prev => prev.map(material =>
          material.id === materialId
            ? { ...material, status: 'rejected', rejected_at: new Date().toISOString(), rejected_by: authState.user?.name, rejection_reason: reason }
            : material
        ));

        // Show success notification
        alert('Material rejected successfully!\n\n📧 Rejection notification email sent to applicant.');

        // Refresh data
        fetchMaterials();
      } else {
        throw new Error(response.data.message || 'Failed to reject material');
      }

    } catch (error) {
      console.error('Rejection failed:', error);
      alert('Failed to reject material: ' + (error.response?.data?.message || error.message));
    } finally {
      setProcessingAction(null);
    }
  };

  const handleEscalate = async (materialId) => {
    try {
      setProcessingAction(materialId);
      console.log('Escalating material:', materialId);

      // For now, just mark as escalated in local state
      // In real implementation, this would call an API
      setMaterials(prev => prev.map(material =>
        material.id === materialId
          ? { ...material, escalated: true, escalated_at: new Date().toISOString() }
          : material
      ));

      alert('Material escalated successfully!');

    } catch (error) {
      console.error('Escalation failed:', error);
      alert('Failed to escalate material: ' + error.message);
    } finally {
      setProcessingAction(null);
    }
  };

  // Table configuration for materials
  const columns = [
    {
      key: 'detail_status',
      label: '',
      width: '50px',
      render: (value, row) => (
        <div className="flex items-center justify-center">
          {selectedMaterial?.id === row.id && showDetailPanel ? (
            <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse" title="Details showing"></div>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setSelectedMaterial(row);
                setShowDetailPanel(true);
                setDetailPanelMinimized(false);
              }}
              className="w-6 h-6 border border-gray-300 rounded-full hover:bg-blue-50 hover:border-blue-300 flex items-center justify-center transition-colors"
              title="Show details"
            >
              <i className="bi bi-eye text-xs text-gray-400 hover:text-blue-500"></i>
            </button>
          )}
        </div>
      )
    },
    {
      key: 'company_name',
      label: 'Material/Company',
      sortable: true,
      render: (value, row) => (
        <div className="flex items-center space-x-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white ${selectedMaterial?.id === row.id && showDetailPanel
              ? 'bg-gradient-to-br from-blue-600 to-purple-700 ring-2 ring-blue-300'
              : 'bg-gradient-to-br from-blue-500 to-purple-600'
            }`}>
            <i className="bi bi-box-seam"></i>
          </div>
          <div>
            <div className={`font-semibold ${selectedMaterial?.id === row.id && showDetailPanel ? 'text-blue-900' : 'text-gray-900'
              }`}>
              {value || row.material_name || 'N/A'}
            </div>
            <div className="text-sm text-gray-600">{row.tracking_number || 'No tracking'}</div>
          </div>
        </div>
      )
    },
    {
      key: 'requester_name',
      label: 'Requester',
      sortable: true,
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900">{value || 'N/A'}</div>
          <div className="text-sm text-gray-600">{row.requester_phone || 'No phone'}</div>
        </div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (value, row) => {
        const isOverdue = row.due_date && new Date(row.due_date) < new Date() && value === 'pending';
        return (
          <div className="space-y-1">
            <Badge
              variant={isOverdue ? 'error' : value === 'pending' ? 'warning' : value === 'approved' ? 'success' : 'secondary'}
              size="small"
            >
              {isOverdue ? 'OVERDUE' : (value || 'pending').toUpperCase()}
            </Badge>
            {row.escalated && (
              <Badge variant="error" size="small">ESCALATED</Badge>
            )}
            {isOverdue && (
              <div className="text-xs text-red-600">SLA Breached</div>
            )}
          </div>
        );
      }
    },
    {
      key: 'priority',
      label: 'Priority & Due',
      sortable: true,
      render: (value, row) => {
        const priority = value || 'normal';
        const isOverdue = row.due_date && new Date(row.due_date) < new Date();
        const dueDate = row.due_date ? new Date(row.due_date) : null;

        return (
          <div className="space-y-1">
            <Badge variant={getPriorityColor(priority)} size="small">
              {priority.toUpperCase()}
            </Badge>
            {dueDate && (
              <div className={`text-xs ${isOverdue ? 'text-red-600' : 'text-gray-600'}`}>
                Due: {dueDate.toLocaleDateString()}
                {row.due_time && ` ${row.due_time}`}
              </div>
            )}
          </div>
        );
      }
    },
    {
      key: 'quantity',
      label: 'Quantity',
      sortable: true,
      render: (value, row) => (
        <div className="text-center">
          <div className="font-semibold text-gray-900">{value || 0}</div>
          <div className="text-xs text-gray-500">{row.unit || 'items'}</div>
        </div>
      )
    },
    {
      key: 'created_at',
      label: 'Requested',
      sortable: true,
      render: (value) => (
        <div className="text-sm text-gray-600">
          {value ? new Date(value).toLocaleDateString() : 'N/A'}
        </div>
      )
    }
  ];

  const rowActions = [
    {
      icon: (row) => selectedMaterial?.id === row.id && showDetailPanel ? 'bi bi-eye-slash' : 'bi bi-eye',
      label: (row) => selectedMaterial?.id === row.id && showDetailPanel ? 'Hide Details' : 'Show Details',
      onClick: (row) => {
        if (selectedMaterial?.id === row.id && showDetailPanel) {
          // Hide details if same material is selected
          setShowDetailPanel(false);
        } else {
          // Show details for this material
          setSelectedMaterial(row);
          setShowDetailPanel(true);
          setDetailPanelMinimized(false);
        }
      },
      variant: (row) => selectedMaterial?.id === row.id && showDetailPanel ? 'secondary' : 'info'
    },
    {
      icon: 'bi bi-check-circle',
      label: 'Approve',
      onClick: (row) => {
        if (row.status === 'pending') {
          setStatusModalData({
            material: row,
            action: 'approve',
            reason: ''
          });
          setShowStatusModal(true);
        }
      },
      variant: 'success',
      disabled: (row) => row.status !== 'pending' || processingAction === row.id
    },
    {
      icon: 'bi bi-x-circle',
      label: 'Reject',
      onClick: (row) => {
        if (row.status === 'pending') {
          setStatusModalData({
            material: row,
            action: 'reject',
            reason: ''
          });
          setShowStatusModal(true);
        }
      },
      variant: 'danger',
      disabled: (row) => row.status !== 'pending' || processingAction === row.id
    },
    {
      icon: 'bi bi-arrow-up-circle',
      label: 'Escalate',
      onClick: (row) => {
        if (row.status === 'pending') {
          handleEscalate(row.id);
        }
      },
      disabled: (row) => row.status !== 'pending' || row.escalated || processingAction === row.id
    }
  ];

  // Modal handlers
  const handleModalSubmit = async () => {
    if (!statusModalData.material || !statusModalData.action) return;

    const { material, action, reason } = statusModalData;

    if (action === 'reject' && (!reason || reason.trim() === '')) {
      alert('Please provide a reason for rejection');
      return;
    }

    try {
      if (action === 'approve') {
        await handleApprove(material.id, reason || 'Approved via modal');
      } else if (action === 'reject') {
        await handleReject(material.id, reason);
      }

      // Close modal on success
      setShowStatusModal(false);
      setStatusModalData({ material: null, action: null, reason: '' });

    } catch (error) {
      // Error handling is already done in handleApprove/handleReject
      console.error('Modal submit error:', error);
    }
  };

  const handleModalClose = () => {
    setShowStatusModal(false);
    setStatusModalData({ material: null, action: null, reason: '' });
  };

  // Filter materials for approval
  const filteredMaterials = useMemo(() => {
    return materials.filter(material => {
      // Filter by status
      if (filterStatus !== 'all' && material.status !== filterStatus) {
        return false;
      }

      // Filter by priority
      if (filterPriority !== 'all' && (material.priority || 'normal') !== filterPriority) {
        return false;
      }

      // Filter by search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const searchableFields = [
          material.tracking_number,
          material.company_name,
          material.material_name,
          material.requester_name
        ].filter(Boolean).map(f => f.toLowerCase());

        if (!searchableFields.some(field => field.includes(query))) {
          return false;
        }
      }

      return true;
    });
  }, [materials, filterStatus, filterPriority, searchQuery]);

  return (
    <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-6`}>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-blue-600 rounded-xl flex items-center justify-center">
                <i className="bi bi-check-circle text-white text-xl"></i>
              </div>
              <span>Approvals Inbox</span>
            </h1>
            <p className="text-gray-600 mt-2">Review and approve material requests with SLA tracking</p>
          </div>
          <div className="flex items-center space-x-4">
            {/* Detail Panel Toggle */}
            <button
              onClick={() => {
                if (selectedMaterial) {
                  setShowDetailPanel(!showDetailPanel);
                } else {
                  alert('Please select a material first to view details');
                }
              }}
              className={`px-4 py-2 border rounded-lg flex items-center space-x-2 transition-colors ${showDetailPanel
                  ? 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
            >
              <i className={`bi ${showDetailPanel ? 'bi-eye-slash' : 'bi-eye'}`}></i>
              <span>{showDetailPanel ? 'Hide Details' : 'Show Details'}</span>
              {selectedMaterial && (
                <Badge variant="info" size="small">
                  {selectedMaterial.company_name?.substring(0, 10) || 'Selected'}...
                </Badge>
              )}
            </button>
            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 relative"
              >
                <i className="bi bi-bell text-lg"></i>
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center animate-pulse">
                    {notifications.length}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              {showNotifications && notifications.length > 0 && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                  <div className="p-3 border-b border-gray-200">
                    <h3 className="font-semibold text-gray-900">Urgent Notifications</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.map(notification => (
                      <div key={notification.id} className="p-3 border-b border-gray-100 hover:bg-gray-50">
                        <div className="flex items-start space-x-2">
                          <div className={`w-2 h-2 rounded-full mt-2 ${notification.severity === 'critical' ? 'bg-red-500' :
                              notification.severity === 'high' ? 'bg-orange-500' : 'bg-yellow-500'
                            }`}></div>
                          <div className="flex-1">
                            <p className="font-medium text-sm text-gray-900">{notification.title}</p>
                            <p className="text-xs text-gray-600">{notification.message}</p>
                            <p className="text-xs text-gray-400 mt-1">
                              {new Date(notification.timestamp).toLocaleTimeString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>

            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Priority</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </select>

            <button
              onClick={fetchMaterials}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
              disabled={loading}
            >
              <i className={`bi bi-arrow-clockwise ${loading ? 'animate-spin' : ''}`}></i>
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Materials</p>
              <p className="text-3xl font-bold text-blue-600">{stats.total}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="bi bi-clock text-blue-600 text-xl"></i>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pending Approval</p>
              <p className="text-3xl font-bold text-orange-600">{stats.pending}</p>
              <p className="text-xs text-orange-600">Awaiting your decision</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="bi bi-clock-history text-orange-600 text-xl"></i>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Approved Today</p>
              <p className="text-3xl font-bold text-green-600">{stats.approved}</p>
              <p className="text-xs text-green-600">Successfully processed</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <i className="bi bi-check-circle text-green-600 text-xl"></i>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">SLA Breached</p>
              <p className="text-3xl font-bold text-red-600">{stats.sla_breached}</p>
              <p className="text-xs text-red-600">Requires urgent attention</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <i className="bi bi-exclamation-triangle text-red-600 text-xl"></i>
            </div>
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              className="p-4 border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 text-center transition-all"
              onClick={() => {
                setFilterStatus('pending');
                alert(`Showing ${stats.pending} pending materials that require approval.`);
              }}
            >
              <i className="bi bi-clock-history text-blue-600 text-2xl mb-2"></i>
              <p className="font-medium text-gray-900">View Pending</p>
              <p className="text-xs text-gray-500">{stats.pending} items</p>
            </button>

            <button
              className="p-4 border border-gray-200 rounded-lg hover:bg-red-50 hover:border-red-300 text-center transition-all"
              onClick={() => {
                const overdueMaterials = materials.filter(m =>
                  m.due_date && new Date(m.due_date) < new Date() && m.status === 'pending'
                );
                setFilterStatus('pending');
                alert(`Found ${overdueMaterials.length} overdue materials. Filter updated to show pending items.`);
              }}
            >
              <i className="bi bi-clock-history text-red-600 text-2xl mb-2"></i>
              <p className="font-medium text-gray-900">Review Overdue</p>
              <p className="text-xs text-gray-500">{stats.sla_breached} items</p>
            </button>

            <button
              className="p-4 border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 text-center transition-all"
              onClick={() => {
                const urgentMaterials = materials.filter(m =>
                  (m.priority === 'urgent' || m.priority === 'high') && m.status === 'pending'
                );
                setFilterPriority('urgent');
                alert(`Found ${urgentMaterials.length} urgent materials. Filter updated.`);
              }}
            >
              <i className="bi bi-arrow-up-circle text-blue-600 text-2xl mb-2"></i>
              <p className="font-medium text-gray-900">Filter Urgent</p>
              <p className="text-xs text-gray-500">{stats.urgent} items</p>
            </button>

            <button
              className="p-4 border border-gray-200 rounded-lg hover:bg-purple-50 hover:border-purple-300 text-center transition-all"
              onClick={() => navigate('/reports/analytics')}
            >
              <i className="bi bi-graph-up text-purple-600 text-2xl mb-2"></i>
              <p className="font-medium text-gray-900">View Analytics</p>
              <p className="text-xs text-gray-500">Performance metrics</p>
            </button>
          </div>
        </Card>
      </div>

      {/* Search and Filter Bar */}
      <Card className="p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4 items-center">
          <div className="flex-1">
            <div className="relative">
              <i className="bi bi-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
              <input
                type="text"
                placeholder="Search materials by tracking number, company, or requester..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <span>Showing {filteredMaterials.length} of {materials.length} materials</span>
          </div>
        </div>
      </Card>

      {/* Materials Approval Table */}
      <DataTable
        data={filteredMaterials}
        columns={columns}
        loading={loading}
        error={error}
        pagination={true}
        search={false} // We have custom search above
        rowActions={rowActions}
        className="shadow-lg"
        emptyMessage="No materials found for approval"
        loadingMessage="Loading materials for approval..."
        rowClassName={(row) =>
          selectedMaterial?.id === row.id && showDetailPanel
            ? 'bg-blue-50 border-l-4 border-blue-500'
            : ''
        }
        onRowClick={(row) => {
          // Toggle detail panel when clicking on a row
          if (selectedMaterial?.id === row.id && showDetailPanel) {
            setShowDetailPanel(false);
          } else {
            setSelectedMaterial(row);
            setShowDetailPanel(true);
            setDetailPanelMinimized(false);
          }
        }}
      />

      {/* Enhanced Material Detail Panel */}
      {showDetailPanel && selectedMaterial && (
        <div className="fixed top-0 right-0 h-full w-2/3 max-w-2xl bg-gray-900 bg-opacity-20 z-50 p-0">
          <div className="bg-white h-full rounded-l-2xl shadow-2xl w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="bg-[linear-gradient(100deg,rgb(22,40,79)_2%,rgb(12,124,146)_100%)] text-white p-6 flex justify-between items-start">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                  <i className="bi bi-box-seam text-2xl"></i>
                </div>
                <div>
                  <h2 className="text-2xl font-bold">Material Details & Approval</h2>
                  <p className="text-blue-100 mt-1">
                    {selectedMaterial.company_name || selectedMaterial.material_name}
                  </p>
                  <div className="flex items-center space-x-2 mt-2">
                    <Badge
                      variant={
                        selectedMaterial.status === 'pending' ? 'warning' :
                          selectedMaterial.status === 'approved' ? 'success' :
                            selectedMaterial.status === 'rejected' ? 'error' : 'secondary'
                      }
                      size="small"
                    >
                      {(selectedMaterial.status || 'pending').toUpperCase()}
                    </Badge>
                    {selectedMaterial.due_date && new Date(selectedMaterial.due_date) < new Date() && selectedMaterial.status === 'pending' && (
                      <Badge variant="error" size="small">
                        <i className="bi bi-exclamation-triangle mr-1"></i>
                        OVERDUE
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {/* Minimize/Maximize Toggle */}
                <button
                  onClick={() => setDetailPanelMinimized(!detailPanelMinimized)}
                  className="text-white hover:bg-white hover:bg-opacity-20 rounded-lg p-2 transition-colors"
                  title={detailPanelMinimized ? 'Maximize' : 'Minimize'}
                >
                  <i className={`bi ${detailPanelMinimized ? 'bi-arrows-angle-expand' : 'bi-dash-lg'} text-xl`}></i>
                </button>
                {/* Close Button */}
                <button
                  onClick={() => setShowDetailPanel(false)}
                  className="text-white hover:bg-white hover:bg-opacity-20 rounded-lg p-2 transition-colors"
                  title="Close"
                >
                  <i className="bi bi-x-lg text-xl"></i>
                </button>
              </div>
            </div>

            {/* Content - Conditionally rendered based on minimized state */}
            {!detailPanelMinimized && (
              <div className="flex-1 overflow-y-auto p-6">
                <div className="space-y-6">

                  {/* Basic Information */}
                  <div className="space-y-6">
                    <Card className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                        <i className="bi bi-info-circle text-blue-600 mr-2"></i>
                        Basic Information
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium text-gray-600">Tracking Number</label>
                          <p className="font-mono text-sm text-blue-600 font-semibold">{selectedMaterial.tracking_number || 'N/A'}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Material ID</label>
                          <p className="font-mono text-xs text-gray-500">{selectedMaterial.id?.substring(0, 8)}...</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Company/Material Name</label>
                          <p className="text-gray-900 font-medium">{selectedMaterial.company_name || selectedMaterial.material_name || 'N/A'}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Vehicle Plate</label>
                          <p className="text-gray-900 font-mono">{selectedMaterial.vehicle_plate_no || 'N/A'}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Total Quantity</label>
                          <p className="text-gray-900 font-semibold">{selectedMaterial.quantity || 0} {selectedMaterial.unit || 'items'}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Priority</label>
                          <Badge variant={getPriorityColor(selectedMaterial.priority || 'normal')} size="small">
                            {(selectedMaterial.priority || 'normal').toUpperCase()}
                          </Badge>
                        </div>
                      </div>
                    </Card>

                    {/* Material Items */}
                    {selectedMaterial.material_items && selectedMaterial.material_items.length > 0 && (
                      <Card className="p-4">
                        <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                          <i className="bi bi-list-ul text-purple-600 mr-2"></i>
                          Material Items ({selectedMaterial.material_items.length})
                        </h3>
                        <div className="space-y-3 max-h-60 overflow-y-auto">
                          {selectedMaterial.material_items.map((item, index) => (
                            <div key={item.id || index} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                              <div className="flex justify-between items-start">
                                <div className="flex-1">
                                  <p className="font-medium text-gray-900">{index + 1}. {item.item_name}</p>
                                  <p className="text-sm text-gray-600 mt-1">
                                    Quantity: <span className="font-semibold">{item.quantity} {item.measurement}</span>
                                  </p>
                                  {item.description && (
                                    <p className="text-sm text-gray-500 mt-1">{item.description}</p>
                                  )}
                                </div>
                                <div className="flex gap-2 ml-4">
                                  {item.is_returnable === 1 && (
                                    <Badge variant="success" size="sm">Returnable</Badge>
                                  )}
                                  {item.is_non_returnable === 1 && (
                                    <Badge variant="warning" size="sm">Non-Returnable</Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </Card>
                    )}

                    {/* Requester Information */}
                    <Card className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                        <i className="bi bi-person text-green-600 mr-2"></i>
                        Requester Information
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium text-gray-600">Requester Name</label>
                          <p className="text-gray-900 font-medium">{selectedMaterial.requester_name || 'N/A'}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Phone Number</label>
                          <p className="text-gray-900">{selectedMaterial.requester_phone || 'N/A'}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Created By</label>
                          <p className="text-gray-900">{selectedMaterial.created_by_name || 'System'}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Tenant</label>
                          <p className="text-gray-900">{selectedMaterial.tenant_name || 'N/A'}</p>
                        </div>
                      </div>
                    </Card>

                    {/* Timeline Information */}
                    <Card className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                        <i className="bi bi-clock-history text-orange-600 mr-2"></i>
                        Timeline & Dates
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium text-gray-600">Created Date</label>
                          <p className="text-gray-900">
                            {selectedMaterial.created_at ? new Date(selectedMaterial.created_at).toLocaleString() : 'N/A'}
                          </p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Last Updated</label>
                          <p className="text-gray-900">
                            {selectedMaterial.updated_at ? new Date(selectedMaterial.updated_at).toLocaleString() : 'N/A'}
                          </p>
                        </div>
                        {selectedMaterial.due_date && (
                          <>
                            <div>
                              <label className="text-sm font-medium text-gray-600">Due Date</label>
                              <p className={`font-medium ${new Date(selectedMaterial.due_date) < new Date() && selectedMaterial.status === 'pending'
                                  ? 'text-red-600' : 'text-gray-900'
                                }`}>
                                {new Date(selectedMaterial.due_date).toLocaleDateString()}
                                {selectedMaterial.due_time && ` at ${selectedMaterial.due_time}`}
                              </p>
                            </div>
                            <div>
                              <label className="text-sm font-medium text-gray-600">Time Remaining</label>
                              <p className={`text-sm ${new Date(selectedMaterial.due_date) < new Date() && selectedMaterial.status === 'pending'
                                  ? 'text-red-600 font-semibold' : 'text-gray-600'
                                }`}>
                                {(() => {
                                  const now = new Date();
                                  const due = new Date(selectedMaterial.due_date);
                                  const diffMs = due - now;

                                  if (diffMs <= 0 && selectedMaterial.status === 'pending') {
                                    const overdue = Math.abs(diffMs);
                                    const days = Math.floor(overdue / (1000 * 60 * 60 * 24));
                                    const hours = Math.floor((overdue % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                                    return `Overdue by ${days > 0 ? `${days}d ` : ''}${hours}h`;
                                  } else if (selectedMaterial.status !== 'pending') {
                                    return 'Completed';
                                  } else {
                                    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                                    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                                    return `${days > 0 ? `${days}d ` : ''}${hours}h remaining`;
                                  }
                                })()}
                              </p>
                            </div>
                          </>
                        )}
                        {selectedMaterial.approved_at && (
                          <div>
                            <label className="text-sm font-medium text-gray-600">Approved Date</label>
                            <p className="text-green-600 font-medium">
                              {new Date(selectedMaterial.approved_at).toLocaleString()}
                            </p>
                          </div>
                        )}
                        {selectedMaterial.rejected_at && (
                          <div>
                            <label className="text-sm font-medium text-gray-600">Rejected Date</label>
                            <p className="text-red-600 font-medium">
                              {new Date(selectedMaterial.rejected_at).toLocaleString()}
                            </p>
                          </div>
                        )}
                      </div>
                    </Card>

                    {/* Attachments */}
                    <Card className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                        <i className="bi bi-paperclip text-blue-600 mr-2"></i>
                        Attachments
                      </h3>
                      {loadingAttachments ? (
                        <p className="text-sm text-gray-500">Loading attachments...</p>
                      ) : materialAttachments.length > 0 ? (
                        <div className="grid grid-cols-1 gap-3">
                          {materialAttachments.map(attachment => (
                            <div key={attachment.id} className="flex items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                              <div className="mr-3 text-2xl">
                                {attachment.file_type === 'photo' ? (
                                  <i className="bi bi-image text-blue-500"></i>
                                ) : (
                                  <i className="bi bi-file-earmark-pdf text-red-500"></i>
                                )}
                              </div>
                              <div className="flex-1 overflow-hidden">
                                <p className="text-sm font-medium text-gray-900 truncate">{attachment.file_name}</p>
                                <p className="text-xs text-gray-500">{(attachment.file_size / 1024).toFixed(1)} KB</p>
                              </div>
                              <div className="flex gap-1 ml-2">
                                <button
                                  onClick={() => handleViewAttachment(attachment.id, attachment.mime_type)}
                                  className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                  title="View"
                                >
                                  <i className="bi bi-eye"></i>
                                </button>
                                <button
                                  onClick={() => handleDownloadAttachment(attachment.id, attachment.file_name)}
                                  className="p-2 text-green-600 hover:bg-green-50 rounded transition-colors"
                                  title="Download"
                                >
                                  <i className="bi bi-download"></i>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500">No attachments found.</p>
                      )}
                    </Card>
                  </div>

                  {/* Status Change Panel */}
                  <div className="space-y-6">
                    <Card className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                        <i className="bi bi-gear text-blue-600 mr-2"></i>
                        Status Management
                      </h3>

                      {/* Current Status */}
                      <div className="mb-4">
                        <label className="text-sm font-medium text-gray-600">Current Status</label>
                        <div className="mt-2">
                          <Badge
                            variant={
                              selectedMaterial.status === 'pending' ? 'warning' :
                                selectedMaterial.status === 'approved' ? 'success' :
                                  selectedMaterial.status === 'rejected' ? 'error' : 'secondary'
                            }
                            size="large"
                          >
                            {(selectedMaterial.status || 'pending').replace('_', ' ').toUpperCase()}
                          </Badge>
                        </div>
                      </div>

                      {/* Status Change Actions */}
                      {selectedMaterial.status === 'pending' && (
                        <div className="space-y-3">
                          <div>
                            <label className="text-sm font-medium text-gray-600">Change Status To:</label>
                          </div>

                          <button
                            onClick={() => {
                              setStatusModalData({
                                material: selectedMaterial,
                                action: 'approve',
                                reason: ''
                              });
                              setShowStatusModal(true);
                            }}
                            className="w-full p-3 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center space-x-2 transition-colors"
                            disabled={processingAction === selectedMaterial.id}
                          >
                            <i className="bi bi-check-circle"></i>
                            <span>Approve Material</span>
                          </button>

                          <button
                            onClick={() => {
                              setStatusModalData({
                                material: selectedMaterial,
                                action: 'reject',
                                reason: ''
                              });
                              setShowStatusModal(true);
                            }}
                            className="w-full p-3 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center justify-center space-x-2 transition-colors"
                            disabled={processingAction === selectedMaterial.id}
                          >
                            <i className="bi bi-x-circle"></i>
                            <span>Reject Material</span>
                          </button>

                          <button
                            onClick={() => handleEscalate(selectedMaterial.id)}
                            className="w-full p-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center justify-center space-x-2 transition-colors"
                            disabled={processingAction === selectedMaterial.id || selectedMaterial.escalated}
                          >
                            <i className="bi bi-arrow-up-circle"></i>
                            <span>{selectedMaterial.escalated ? 'Already Escalated' : 'Escalate Material'}</span>
                          </button>
                        </div>
                      )}

                      {/* Approval/Rejection Info */}
                      {selectedMaterial.status === 'approved' && (
                        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                          <div className="flex items-center space-x-2 mb-2">
                            <i className="bi bi-check-circle text-green-600"></i>
                            <span className="font-medium text-green-800">Approved</span>
                          </div>
                          {selectedMaterial.approved_by && (
                            <p className="text-sm text-green-700">By: {selectedMaterial.approved_by}</p>
                          )}
                          {selectedMaterial.approved_at && (
                            <p className="text-sm text-green-700">
                              On: {new Date(selectedMaterial.approved_at).toLocaleString()}
                            </p>
                          )}
                        </div>
                      )}

                      {selectedMaterial.status === 'rejected' && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                          <div className="flex items-center space-x-2 mb-2">
                            <i className="bi bi-x-circle text-red-600"></i>
                            <span className="font-medium text-red-800">Rejected</span>
                          </div>
                          {selectedMaterial.rejected_by && (
                            <p className="text-sm text-red-700">By: {selectedMaterial.rejected_by}</p>
                          )}
                          {selectedMaterial.rejected_at && (
                            <p className="text-sm text-red-700">
                              On: {new Date(selectedMaterial.rejected_at).toLocaleString()}
                            </p>
                          )}
                          {selectedMaterial.rejection_reason && (
                            <div className="mt-2">
                              <p className="text-sm font-medium text-red-700">Reason:</p>
                              <p className="text-sm text-red-600">{selectedMaterial.rejection_reason}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </Card>

                    {/* QR Code Section */}
                    {selectedMaterial.qr_code && (
                      <Card className="p-4">
                        <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                          <i className="bi bi-qr-code text-purple-600 mr-2"></i>
                          QR Code
                        </h3>
                        <div className="text-center">
                          <img
                            src={selectedMaterial.qr_code}
                            alt="Material QR Code"
                            className="w-32 h-32 mx-auto border-2 border-gray-200 rounded-lg"
                          />
                          <p className="text-xs text-gray-500 mt-2">Gate Pass QR Code</p>
                        </div>
                      </Card>
                    )}

                    {/* Quick Actions */}
                    <Card className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                        <i className="bi bi-lightning text-yellow-600 mr-2"></i>
                        Quick Actions
                      </h3>
                      <div className="space-y-2">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(selectedMaterial.tracking_number || '');
                            alert('Tracking number copied to clipboard!');
                          }}
                          className="w-full p-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center justify-center space-x-2"
                        >
                          <i className="bi bi-clipboard"></i>
                          <span>Copy Tracking Number</span>
                        </button>

                        <button
                          onClick={() => navigate('/materials')}
                          className="w-full p-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center justify-center space-x-2"
                        >
                          <i className="bi bi-list-ul"></i>
                          <span>View All Materials</span>
                        </button>
                      </div>
                    </Card>
                  </div>
                </div>
              </div>
            )}

            {/* Minimized Content - Show quick info when minimized */}
            {detailPanelMinimized && (
              <div className="p-4 bg-gray-50 border-t border-gray-200 flex-1 overflow-y-auto">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <i className="bi bi-hash text-gray-500"></i>
                        <span className="font-mono text-sm text-gray-700">{selectedMaterial.tracking_number}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <i className="bi bi-building text-gray-500"></i>
                        <span className="text-sm text-gray-700">{selectedMaterial.company_name || selectedMaterial.material_name}</span>
                      </div>
                      <Badge
                        variant={
                          selectedMaterial.status === 'pending' ? 'warning' :
                            selectedMaterial.status === 'approved' ? 'success' :
                              selectedMaterial.status === 'rejected' ? 'error' : 'secondary'
                        }
                        size="small"
                      >
                        {(selectedMaterial.status || 'pending').toUpperCase()}
                      </Badge>
                    </div>
                    <button
                      onClick={() => setDetailPanelMinimized(false)}
                      className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                    >
                      <i className="bi bi-arrows-angle-expand mr-1"></i>
                      Expand
                    </button>
                  </div>
                  {selectedMaterial.status === 'pending' && (
                    <div className="flex space-x-2">
                      <button
                        onClick={() => {
                          const reason = prompt('Rejection reason (required):');
                          if (reason && reason.trim()) {
                            handleReject(selectedMaterial.id, reason);
                          }
                        }}
                        className="flex-1 px-3 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                        disabled={processingAction === selectedMaterial.id}
                      >
                        <i className="bi bi-x-circle mr-1"></i>
                        Reject
                      </button>
                      <button
                        onClick={() => {
                          const reason = prompt('Approval reason (optional):') || 'Quick approved';
                          handleApprove(selectedMaterial.id, reason);
                        }}
                        className="flex-1 px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                        disabled={processingAction === selectedMaterial.id}
                      >
                        <i className="bi bi-check-circle mr-1"></i>
                        Approve
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Footer Actions */}
            <div className="border-t border-gray-200 p-4 bg-gray-50 flex flex-col space-y-3">
              <div className="flex items-center justify-between text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <i className="bi bi-info-circle"></i>
                  <span>Material ID: {selectedMaterial.id?.substring(0, 8)}...</span>
                </div>
              </div>
              <div className="flex gap-3 flex-wrap">
                <button
                  onClick={() => setShowDetailPanel(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors flex items-center"
                >
                  <i className="bi bi-x mr-2"></i>
                  Close
                </button>

                {selectedMaterial.status === 'pending' && (
                  <>
                    <button
                      onClick={() => {
                        const reason = prompt('Rejection reason (required):');
                        if (reason && reason.trim()) {
                          handleReject(selectedMaterial.id, reason);
                          setShowDetailPanel(false);
                        }
                      }}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center"
                      disabled={processingAction === selectedMaterial.id}
                    >
                      {processingAction === selectedMaterial.id ? (
                        <i className="bi bi-arrow-clockwise animate-spin mr-2"></i>
                      ) : (
                        <i className="bi bi-x-circle mr-2"></i>
                      )}
                      Reject
                    </button>
                    <button
                      onClick={() => {
                        const reason = prompt('Approval reason (optional):') || 'Approved via detail panel';
                        handleApprove(selectedMaterial.id, reason);
                        setShowDetailPanel(false);
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center"
                      disabled={processingAction === selectedMaterial.id}
                    >
                      {processingAction === selectedMaterial.id ? (
                        <i className="bi bi-arrow-clockwise animate-spin mr-2"></i>
                      ) : (
                        <i className="bi bi-check-circle mr-2"></i>
                      )}
                      Approve
                    </button>
                  </>
                )}

                {selectedMaterial.status !== 'pending' && (
                  <div className="flex items-center space-x-2 px-4 py-2 bg-gray-100 rounded-lg">
                    <i className={`bi ${selectedMaterial.status === 'approved' ? 'bi-check-circle text-green-600' :
                        selectedMaterial.status === 'rejected' ? 'bi-x-circle text-red-600' :
                          'bi-clock text-gray-600'
                      }`}></i>
                    <span className="text-sm font-medium text-gray-700">
                      {selectedMaterial.status === 'approved' ? 'Material Approved' :
                        selectedMaterial.status === 'rejected' ? 'Material Rejected' :
                          'Status Updated'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Detail Toggle Button - Shows when material is selected but panel is hidden */}
      {selectedMaterial && !showDetailPanel && (
        <div className="fixed bottom-6 left-6 z-40">
          <button
            onClick={() => setShowDetailPanel(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white rounded-full p-4 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex items-center space-x-2"
          >
            <i className="bi bi-eye text-xl"></i>
            <span className="hidden md:inline">View Details</span>
            <Badge variant="light" size="small" className="ml-2">
              {selectedMaterial.company_name?.substring(0, 8) || 'Selected'}...
            </Badge>
          </button>
        </div>
      )}

      {/* Quick Action Floating Panel - Shows when detail panel is minimized */}
      {selectedMaterial && showDetailPanel && detailPanelMinimized && (
        <div className="fixed bottom-6 right-6 z-40">
          <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-4 max-w-sm">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-gray-900 text-sm">Quick Actions</h4>
              <button
                onClick={() => setDetailPanelMinimized(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <i className="bi bi-arrows-angle-expand"></i>
              </button>
            </div>
            <div className="space-y-2">
              <div className="text-xs text-gray-600 mb-2">
                <span className="font-mono">{selectedMaterial.tracking_number}</span> •
                <span className="ml-1">{selectedMaterial.company_name?.substring(0, 15) || 'Material'}...</span>
              </div>
              {selectedMaterial.status === 'pending' && (
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      const reason = prompt('Approval reason (optional):') || 'Quick approved';
                      handleApprove(selectedMaterial.id, reason);
                    }}
                    className="flex-1 px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                    disabled={processingAction === selectedMaterial.id}
                  >
                    <i className="bi bi-check-circle mr-1"></i>
                    Approve
                  </button>
                  <button
                    onClick={() => {
                      const reason = prompt('Rejection reason (required):');
                      if (reason && reason.trim()) {
                        handleReject(selectedMaterial.id, reason);
                      }
                    }}
                    className="flex-1 px-3 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                    disabled={processingAction === selectedMaterial.id}
                  >
                    <i className="bi bi-x-circle mr-1"></i>
                    Reject
                  </button>
                </div>
              )}
              {selectedMaterial.status !== 'pending' && (
                <div className="text-center py-2">
                  <Badge
                    variant={selectedMaterial.status === 'approved' ? 'success' : 'error'}
                    size="small"
                  >
                    {selectedMaterial.status === 'approved' ? 'Already Approved' : 'Already Rejected'}
                  </Badge>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Status Change Modal */}
      {showStatusModal && statusModalData.material && (
        <div className="fixed top-0 right-0 h-full w-96 bg-gray-900 bg-opacity-20 z-50 p-0">
          <div className="bg-white h-full rounded-l-2xl shadow-2xl overflow-hidden flex flex-col">
            {/* Modal Header */}
            <div className={`p-6 rounded-t-lg ${statusModalData.action === 'approve'
                ? 'bg-[linear-gradient(100deg,rgb(22,40,79)_2%,rgb(12,124,146)_100%)]'
                : 'bg-[linear-gradient(100deg,rgb(22,40,79)_2%,rgb(12,124,146)_100%)]'
              } text-white`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                    <i className={`bi ${statusModalData.action === 'approve' ? 'bi-check-circle' : 'bi-x-circle'
                      } text-xl`}></i>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">
                      {statusModalData.action === 'approve' ? 'Approve Material' : 'Reject Material'}
                    </h3>
                    <p className="text-sm opacity-90">
                      {statusModalData.material.company_name || statusModalData.material.material_name}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleModalClose}
                  className="text-white hover:bg-white hover:bg-opacity-20 rounded-lg p-2 transition-colors"
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {/* Material Info */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Tracking Number:</span>
                    <p className="font-mono font-semibold text-gray-900">
                      {statusModalData.material.tracking_number}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Current Status:</span>
                    <p className="font-semibold text-gray-900">
                      {(statusModalData.material.status || 'pending').toUpperCase()}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Requester:</span>
                    <p className="font-semibold text-gray-900">
                      {statusModalData.material.requester_name || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Quantity:</span>
                    <p className="font-semibold text-gray-900">
                      {statusModalData.material.quantity || 0} {statusModalData.material.unit || 'items'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Reason Input */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {statusModalData.action === 'approve' ? 'Approval Reason (Optional)' : 'Rejection Reason (Required)'}
                </label>
                <textarea
                  value={statusModalData.reason}
                  onChange={(e) => setStatusModalData(prev => ({ ...prev, reason: e.target.value }))}
                  placeholder={
                    statusModalData.action === 'approve'
                      ? 'Enter approval reason or leave blank...'
                      : 'Please provide a reason for rejection...'
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                  rows={3}
                  required={statusModalData.action === 'reject'}
                />
                {statusModalData.action === 'reject' && (
                  <p className="text-xs text-red-600 mt-1">
                    * Rejection reason is required for audit purposes
                  </p>
                )}
              </div>

              {/* Confirmation Message */}
              <div className={`p-4 rounded-lg mb-6 ${statusModalData.action === 'approve'
                  ? 'bg-green-50 border border-green-200'
                  : 'bg-red-50 border border-red-200'
                }`}>
                <div className="flex items-start space-x-3">
                  <i className={`bi ${statusModalData.action === 'approve' ? 'bi-info-circle text-green-600' : 'bi-exclamation-triangle text-red-600'
                    } mt-0.5`}></i>
                  <div className="text-sm">
                    <p className={`font-medium ${statusModalData.action === 'approve' ? 'text-green-800' : 'text-red-800'
                      }`}>
                      {statusModalData.action === 'approve'
                        ? 'Confirm Material Approval'
                        : 'Confirm Material Rejection'}
                    </p>
                    <p className={statusModalData.action === 'approve' ? 'text-green-700' : 'text-red-700'}>
                      {statusModalData.action === 'approve'
                        ? 'This material will be approved and the requester will be notified. This action cannot be undone.'
                        : 'This material will be rejected and the requester will be notified with the reason provided. This action cannot be undone.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="border-t border-gray-200 p-4 bg-gray-50 rounded-b-lg flex flex-col space-y-3">
              <div className="flex justify-end space-x-3">
                <button
                  onClick={handleModalClose}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                  disabled={processingAction === statusModalData.material?.id}
                >
                  Cancel
                </button>
                <button
                  onClick={handleModalSubmit}
                  disabled={
                    processingAction === statusModalData.material?.id ||
                    (statusModalData.action === 'reject' && (!statusModalData.reason || statusModalData.reason.trim() === ''))
                  }
                  className={`px-6 py-2 rounded-lg text-white font-medium transition-colors flex items-center space-x-2 ${statusModalData.action === 'approve'
                      ? 'bg-green-600 hover:bg-green-700 disabled:bg-green-400'
                      : 'bg-red-600 hover:bg-red-700 disabled:bg-red-400'
                    } disabled:cursor-not-allowed`}
                >
                  {processingAction === statusModalData.material?.id ? (
                    <>
                      <i className="bi bi-arrow-clockwise animate-spin"></i>
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <i className={`bi ${statusModalData.action === 'approve' ? 'bi-check-circle' : 'bi-x-circle'}`}></i>
                      <span>{statusModalData.action === 'approve' ? 'Approve Material' : 'Reject Material'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApprovalsInbox;
