import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfigManager } from '../../../core/config/SystemConfig';
import { useTheme } from '../../../shared/services/ThemeService';
import Badge from '../../../shared/components/atoms/Badge';
import Timeline from '../../../shared/components/atoms/Timeline';
import { Card } from '../../../shared/components/molecules';
import axios from 'axios';

/**
 * Enterprise Material Management Dashboard
 * Real-time overview of material flow and operations
 */
const MaterialDashboardTenant = () => {
  const navigate = useNavigate();
  const { getThemeClasses } = useTheme();
  
  // API Configuration
  const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || 
                       (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL) || 
                       'http://localhost:5000/api';
  
  // State Management
  const [dashboardData, setDashboardData] = useState({
    kpis: {},
    recentMaterials: [],
    liveFeed: [],
    alerts: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState('today');
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [showDetailPanel, setShowDetailPanel] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);
  const [materialType, setMaterialType] = useState('all'); // 'all', 'entry', 'dispensing'
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('all'); // 'all', 'today', 'week', 'month'
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Configuration
  const materialStatuses = ConfigManager.get('business.materials.statuses', []);
  const priorities = ConfigManager.get('business.materials.priorities', []);

  // Debug function to check what's in storage
  const debugStorage = () => {
    console.log('=== STORAGE DEBUG ===');
    console.log('localStorage.user:', localStorage.getItem('user'));
    console.log('sessionStorage.user:', sessionStorage.getItem('user'));
    console.log('localStorage.token:', localStorage.getItem('token'));
    console.log('sessionStorage.token:', sessionStorage.getItem('token'));
    console.log('localStorage.vmms_auth_token:', localStorage.getItem('vmms_auth_token'));
    console.log('All localStorage keys:', Object.keys(localStorage));
    console.log('All sessionStorage keys:', Object.keys(sessionStorage));
    console.log('=== END DEBUG ===');
  };

  // Mock data for demonstration
  const mockDashboardData = {
    kpis: {
      inboundToday: 23,
      outboundToday: 18,
      overdue: 5,
      held: 2,
      totalValue: 125000,
      avgProcessingTime: '2.3 hours',
      approvalRate: 94.5,
      incidentCount: 1
    },
    recentMaterials: [
      {
        id: 'MAT-20241014-001',
        name: 'Dell Laptop - Precision 5570',
        tenant: 'Acme Corporation',
        type: 'Equipment',
        status: 'approved',
        priority: 'high',
        value: 2500,
        recipient: 'John Smith',
        createdAt: '2024-10-14T14:30:00Z',
        dueDate: '2024-10-15T17:00:00Z'
      },
      {
        id: 'MAT-20241014-002',
        name: 'Confidential Documents Package',
        tenant: 'Global Industries',
        type: 'Documents',
        status: 'in_transit',
        priority: 'urgent',
        value: 0,
        recipient: 'Sarah Johnson',
        createdAt: '2024-10-14T13:15:00Z',
        dueDate: '2024-10-14T16:00:00Z'
      },
      {
        id: 'MAT-20241014-003',
        name: 'Office Supplies Bulk Order',
        tenant: 'StartUp Innovations',
        type: 'Supplies',
        status: 'pending',
        priority: 'normal',
        value: 450,
        recipient: 'Mike Wilson',
        createdAt: '2024-10-14T12:00:00Z',
        dueDate: '2024-10-16T12:00:00Z'
      }
    ],
    liveFeed: [
      {
        id: 1,
        title: 'QR Code Scanned',
        subtitle: 'Gate Entry - Building A',
        description: 'Material MAT-20241014-001 scanned at main gate',
        status: 'completed',
        timestamp: '2024-10-14T14:45:00Z',
        user: 'Security Guard',
        data: {
          material_id: 'MAT-20241014-001',
          gate: 'Main Gate - Building A',
          action: 'Entry Approved'
        }
      },
      {
        id: 2,
        title: 'Approval Required',
        subtitle: 'High-value equipment',
        description: 'Server equipment requires manager approval',
        status: 'pending',
        timestamp: '2024-10-14T14:30:00Z',
        user: 'System',
        data: {
          material_id: 'MAT-20241014-004',
          value: '$15,000',
          approver_required: 'Department Manager'
        }
      },
      {
        id: 3,
        title: 'Material Delivered',
        subtitle: 'Successful handover',
        description: 'Documents delivered to recipient',
        status: 'completed',
        timestamp: '2024-10-14T14:15:00Z',
        user: 'Courier Service',
        data: {
          material_id: 'MAT-20241014-002',
          recipient: 'Sarah Johnson',
          signature: 'Digital signature captured'
        }
      }
    ],
    alerts: [
      {
        id: 1,
        type: 'overdue',
        title: 'Overdue Materials',
        message: '5 materials are past their due date',
        severity: 'high',
        count: 5,
        action: 'View Overdue Items'
      },
      {
        id: 2,
        type: 'security',
        title: 'Security Alert',
        message: 'Unauthorized QR scan attempt detected',
        severity: 'critical',
        count: 1,
        action: 'Review Incident'
      },
      {
        id: 3,
        type: 'approval',
        title: 'Pending Approvals',
        message: '12 materials awaiting approval',
        severity: 'medium',
        count: 12,
        action: 'Review Queue'
      }
    ]
  };

  /**
   * Determine if material is Entry (incoming) or Dispensing (outgoing)
   * Entry materials: have tenant_id (tenant bringing in materials)
   * Dispensing materials: materials being dispensed/checked out
   * 
   * Same logic as MaterialsList.jsx for consistency
   */
  const getMaterialType = (material) => {
    // Check if material name contains keywords
    const name = (material.material_name || material.company_name || '').toLowerCase();
    const description = (material.description || '').toLowerCase();
    
    if (name.includes('dispense') || name.includes('checkout') || name.includes('check-out')) {
      return 'dispensing';
    }
    
    if (name.includes('entry') || name.includes('incoming') || name.includes('registration')) {
      return 'entry';
    }
    
    // Check if it has tenant_id (tenant materials are typically entry)
    if (material.tenant_id && material.tenant_id !== null) {
      return 'entry';
    }
    
    // Default to dispensing if unclear (same as MaterialsList.jsx)
    return 'dispensing';
  };

  // Fetch dashboard data from API
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Debug storage contents
      debugStorage();
      
      // Get authentication token
      const token = localStorage.getItem('token') || 
                    sessionStorage.getItem('token') || 
                    localStorage.getItem('vmms_auth_token');
      
      if (!token) {
        throw new Error('No authentication token found. Please login first.');
      }

      // Get user information from multiple possible sources
      let userInfo = {};
      let userId = null;

      // Try to get user info from localStorage first
      try {
        const localUser = localStorage.getItem('user');
        if (localUser && localUser !== 'undefined' && localUser !== 'null') {
          userInfo = JSON.parse(localUser);
        }
      } catch (e) {
        console.log('Error parsing localStorage user:', e);
      }

      // Try sessionStorage if localStorage failed
      if (!userInfo.id && !userInfo.user_id) {
        try {
          const sessionUser = sessionStorage.getItem('user');
          if (sessionUser && sessionUser !== 'undefined' && sessionUser !== 'null') {
            userInfo = JSON.parse(sessionUser);
          }
        } catch (e) {
          console.log('Error parsing sessionStorage user:', e);
        }
      }

      // Try to get user ID from various possible field names
      userId = userInfo.id || userInfo.user_id || userInfo.userId || userInfo.ID;

      // If still no user ID, try to decode it from the token
      if (!userId && token) {
        try {
          const tokenParts = token.split('.');
          if (tokenParts.length === 3) {
            const payload = JSON.parse(atob(tokenParts[1]));
            userId = payload.id || payload.user_id || payload.userId || payload.sub;
            console.log('Extracted user ID from token:', userId);
          }
        } catch (e) {
          console.log('Error decoding token:', e);
        }
      }

      console.log('User info found:', userInfo);
      console.log('User ID extracted:', userId);
      
      if (!userId) {
        // For development/testing, use mock data if no user ID found
        console.warn('No user ID found, using mock data for development');
        setDashboardData(mockDashboardData);
        setLoading(false);
        return;
        // Uncomment the line below for production
        // throw new Error('User ID not found. Please login again.');
      }

      console.log('Fetching tenant dashboard data from API for user:', userId);
      
      // Fetch materials from backend filtered by user ID
      const response = await axios.get(
        `${API_BASE_URL}/materials-tenant`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          params: {
            user_id: userId,
            page: 1,
            limit: 100,
            sortBy: 'created_at',
            sortOrder: 'DESC'
          }
        }
      );
      
      console.log('Dashboard API response:', response.data);
      
      if (response.data.success) {
        const materials = response.data.data.data || response.data.data || [];
        
        // Log first material to see structure
        if (materials.length > 0) {
          console.log('First material structure:', materials[0]);
        }
        
        // Calculate KPIs from real data
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const todayMaterials = materials.filter(m => {
          const createdDate = new Date(m.created_at);
          createdDate.setHours(0, 0, 0, 0);
          return createdDate.getTime() === today.getTime();
        });
        
        const kpis = {
          inboundToday: todayMaterials.length,
          outboundToday: todayMaterials.filter(m => m.status === 'delivered' || m.status === 'checked_out').length,
          overdue: materials.filter(m => m.due_date && new Date(m.due_date) < new Date() && m.status !== 'delivered').length,
          held: materials.filter(m => m.status === 'pending').length,
          totalValue: materials.reduce((sum, m) => sum + (m.value || 0), 0),
          avgProcessingTime: '2.3 hours', // TODO: Calculate from actual data
          approvalRate: materials.length > 0 ? ((materials.filter(m => m.status === 'approved').length / materials.length) * 100).toFixed(1) : 0,
          incidentCount: 0 // TODO: Get from incidents table
        };
        
        // Get recent materials (paginated)
        const recentMaterials = materials.map(m => {
          return {
            id: m.id,
            name: m.company_name || m.material_name || 'N/A',
            tenant: m.tenant_name || 'N/A',
            type: m.category || 'Material',
            status: m.status || 'pending',
            priority: m.priority || 'normal',
            value: m.value || 0,
            recipient: m.requester_name || 'N/A',
            createdAt: m.created_at,
            dueDate: m.due_date || new Date().toISOString(),
            // Preserve all fields for material type detection
            material_name: m.material_name,
            company_name: m.company_name,
            tenant_id: m.tenant_id,
            description: m.description || '',
            materialType: getMaterialType(m) // Use consistent function
          };
        });
        
        console.log('Processed materials:', recentMaterials);
        
        // Generate live feed from recent materials
        const liveFeed = materials.slice(0, 5).map((m, index) => ({
          id: index + 1,
          title: `Material ${m.status === 'approved' ? 'Approved' : m.status === 'pending' ? 'Registered' : 'Updated'}`,
          subtitle: m.company_name || 'Material Application',
          description: `${m.tracking_number || 'N/A'} - ${(m.status || 'pending').replace('_', ' ')}`,
          status: m.status === 'approved' ? 'completed' : 'pending',
          timestamp: m.created_at,
          user: m.created_by_name || 'System',
          data: {
            material_id: m.tracking_number || 'N/A',
            company: m.company_name || 'N/A',
            quantity: `${m.quantity || 0} ${m.unit || 'units'}`
          }
        }));
        
        // Generate alerts based on real data
        const alerts = [];
        
        const overdueCount = materials.filter(m => m.due_date && new Date(m.due_date) < new Date() && m.status !== 'delivered').length;
        if (overdueCount > 0) {
          alerts.push({
            id: 1,
            type: 'overdue',
            title: 'Overdue Materials',
            message: `${overdueCount} materials are past their due date`,
            severity: 'high',
            count: overdueCount,
            action: 'View Overdue Items'
          });
        }
        
        const pendingCount = materials.filter(m => m.status === 'pending').length;
        if (pendingCount > 0) {
          alerts.push({
            id: 2,
            type: 'approval',
            title: 'Pending Approvals',
            message: `${pendingCount} materials awaiting approval`,
            severity: 'medium',
            count: pendingCount,
            action: 'Review Queue'
          });
        }
        
        setDashboardData({
          kpis,
          recentMaterials,
          liveFeed,
          alerts
        });
      } else {
        throw new Error(response.data.message || 'Failed to fetch dashboard data');
      }
      
    } catch (err) {
      console.error('Error fetching tenant dashboard:', err);
      
      if (err.response?.status === 401) {
        setError('Authentication failed. Please login again.');
      } else if (err.response?.status === 403) {
        setError('Access denied. You do not have permission to view this data.');
      } else if (err.message.includes('No authentication token')) {
        setError('Please login to view dashboard.');
      } else if (err.message.includes('User ID not found')) {
        setError('User session expired. Please login again.');
      } else {
        setError(err.response?.data?.message || err.message || 'Failed to load tenant dashboard data');
      }
    } finally {
      setLoading(false);
    }
  }, [timeRange, API_BASE_URL]);

  useEffect(() => {
    fetchDashboardData();
    
    // Set up real-time updates
    const interval = setInterval(fetchDashboardData, 30000); // Update every 30 seconds
    
    return () => clearInterval(interval);
  }, [fetchDashboardData]);

  // Early returns for loading and error states
  if (loading) {
    return (
      <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-6`}>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="h-96 bg-gray-200 rounded"></div>
            <div className="h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-6`}>
        <div className="max-w-md mx-auto mt-20">
          <Card className="p-6 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="bi bi-exclamation-triangle text-red-600 text-2xl"></i>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Unable to Load Dashboard</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={() => {
                setError(null);
                fetchDashboardData();
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Try Again
            </button>
          </Card>
        </div>
      </div>
    );
  }

  const getStatusColor = (status) => {
    const statusMap = {
      pending: 'warning',
      approved: 'success',
      in_transit: 'info',
      delivered: 'success',
      returned: 'secondary',
      damaged: 'error',
      lost: 'error'
    };
    return statusMap[status] || 'secondary';
  };

  const getPriorityColor = (priority) => {
    const priorityMap = {
      low: 'secondary',
      normal: 'info',
      high: 'warning',
      urgent: 'error'
    };
    return priorityMap[priority] || 'secondary';
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  /**
   * Filter materials based on search query
   */
  const filterBySearch = (materials) => {
    if (!searchQuery.trim()) return materials;
    
    const query = searchQuery.toLowerCase().trim();
    return materials.filter(material => {
      const companyName = (material.name || material.company_name || '').toLowerCase();
      const materialName = (material.material_name || '').toLowerCase();
      const trackingNumber = (material.tracking_number || '').toLowerCase();
      const recipient = (material.recipient || '').toLowerCase();
      
      return companyName.includes(query) || 
             materialName.includes(query) || 
             trackingNumber.includes(query) || 
             recipient.includes(query);
    });
  };

  /**
   * Filter materials based on date range
   */
  const filterByDate = (materials) => {
    if (dateFilter === 'all') return materials;
    
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    return materials.filter(material => {
      const createdDate = new Date(material.createdAt);
      const materialDate = new Date(createdDate.getFullYear(), createdDate.getMonth(), createdDate.getDate());
      
      switch (dateFilter) {
        case 'today':
          return materialDate.getTime() === today.getTime();
        case 'week':
          const weekAgo = new Date(today);
          weekAgo.setDate(weekAgo.getDate() - 7);
          return materialDate >= weekAgo;
        case 'month':
          const monthAgo = new Date(today);
          monthAgo.setMonth(monthAgo.getMonth() - 1);
          return materialDate >= monthAgo;
        default:
          return true;
      }
    });
  };

  /**
   * Filter materials based on status
   */
  const filterByStatus = (materials) => {
    if (statusFilter === 'all') return materials;
    return materials.filter(material => material.status === statusFilter);
  };

  /**
   * Filter materials based on selected type
   */
  const filterByType = (materials) => {
    if (materialType === 'all') return materials;
    return materials.filter(m => getMaterialType(m) === materialType);
  };

  /**
   * Apply all filters to materials
   */
  const getFilteredMaterials = (materials) => {
    let filtered = materials;
    filtered = filterBySearch(filtered);
    filtered = filterByDate(filtered);
    filtered = filterByStatus(filtered);
    filtered = filterByType(filtered);
    return filtered;
  };

  /**
   * Reset all filters
   */
  const resetFilters = () => {
    setSearchQuery('');
    setDateFilter('all');
    setStatusFilter('all');
    setMaterialType('all');
    setCurrentPage(1);
  };

  /**
   * Convert materials data to CSV format
   */
  const convertToCSV = (materials) => {
    if (!materials || materials.length === 0) {
      return 'No data available';
    }

    // Define CSV headers
    const headers = [
      'Material ID',
      'Tracking Number',
      'Company Name',
      'Material Type',
      'Status',
      'Priority',
      'Tenant',
      'Recipient',
      'Value (USD)',
      'Created Date',
      'Due Date',
      'Type Category'
    ];

    // Convert materials to CSV rows
    const csvRows = materials.map(material => {
      const materialType = getMaterialType(material);
      const createdDate = material.createdAt ? new Date(material.createdAt).toLocaleDateString() : 'N/A';
      const dueDate = material.dueDate ? new Date(material.dueDate).toLocaleDateString() : 'N/A';
      const value = material.value > 0 ? material.value.toFixed(2) : '0.00';

      return [
        material.id || 'N/A',
        material.tracking_number || 'N/A',
        material.name || material.company_name || 'N/A',
        material.type || 'Material',
        (material.status || 'pending').replace('_', ' ').toUpperCase(),
        (material.priority || 'normal').toUpperCase(),
        material.tenant || 'N/A',
        material.recipient || 'N/A',
        value,
        createdDate,
        dueDate,
        materialType.toUpperCase()
      ].map(field => {
        // Escape commas and quotes in CSV fields
        const stringField = String(field);
        if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
          return `"${stringField.replace(/"/g, '""')}"`;
        }
        return stringField;
      });
    });

    // Combine headers and rows
    const csvContent = [headers.join(','), ...csvRows.map(row => row.join(','))].join('\n');
    return csvContent;
  };

  /**
   * Download CSV report
   */
  const downloadCSVReport = () => {
    try {
      const filteredMaterials = getFilteredMaterials(dashboardData.recentMaterials);
      const csvContent = convertToCSV(filteredMaterials);
      
      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        
        // Generate filename with current date and filters
        const currentDate = new Date().toISOString().split('T')[0];
        const filterSuffix = materialType !== 'all' ? `_${materialType}` : '';
        const statusSuffix = statusFilter !== 'all' ? `_${statusFilter}` : '';
        const dateSuffix = dateFilter !== 'all' ? `_${dateFilter}` : '';
        
        const filename = `materials_report_${currentDate}${filterSuffix}${statusSuffix}${dateSuffix}.csv`;
        link.setAttribute('download', filename);
        
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Show success message
        console.log(`CSV report downloaded: ${filename}`);
      }
    } catch (error) {
      console.error('Error downloading CSV report:', error);
      alert('Failed to download CSV report. Please try again.');
    }
  };

  /**
   * Download detailed PDF report
   */
  const downloadPDFReport = () => {
    try {
      const filteredMaterials = getFilteredMaterials(dashboardData.recentMaterials);
      
      if (filteredMaterials.length === 0) {
        alert('No materials to export. Please adjust your filters.');
        return;
      }

      // Create a new window for PDF generation
      const printWindow = window.open('', '_blank');
      const currentDate = new Date().toLocaleDateString();
      const currentTime = new Date().toLocaleTimeString();
      
      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <title>Materials Dashboard Report</title>
            <style>
              @page { size: A4 landscape; margin: 15mm; }
              body { font-family: Arial, sans-serif; font-size: 12px; margin: 0; padding: 0; }
              .header { text-align: center; border-bottom: 3px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; }
              .header h1 { color: #1e40af; margin: 0 0 10px 0; font-size: 24px; }
              .filters { background: #f3f4f6; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
              .filters h3 { margin: 0 0 10px 0; color: #374151; }
              .filter-item { display: inline-block; margin-right: 20px; }
              .filter-label { font-weight: bold; color: #6b7280; }
              .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 30px; }
              .summary-card { background: #f9fafb; border: 1px solid #e5e7eb; padding: 15px; border-radius: 8px; text-align: center; }
              .summary-number { font-size: 24px; font-weight: bold; color: #1f2937; }
              .summary-label { color: #6b7280; font-size: 12px; margin-top: 5px; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
              th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; font-size: 11px; }
              th { background-color: #f3f4f6; font-weight: bold; color: #374151; }
              tr:nth-child(even) { background-color: #f9fafb; }
              .type-entry { color: #059669; font-weight: bold; }
              .type-dispensing { color: #2563eb; font-weight: bold; }
              .status-pending { background: #fef3c7; color: #92400e; padding: 2px 6px; border-radius: 4px; }
              .status-approved { background: #d1fae5; color: #065f46; padding: 2px 6px; border-radius: 4px; }
              .status-in_transit { background: #dbeafe; color: #1e40af; padding: 2px 6px; border-radius: 4px; }
              .footer { margin-top: 40px; padding-top: 20px; border-top: 2px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 10px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Materials Dashboard Report</h1>
              <p>Ethiopian IT Park Corporation - VMMS</p>
              <p>Generated on ${currentDate} at ${currentTime}</p>
                        </div>

            <div class="filters">
              <h3>Applied Filters</h3>
              <div class="filter-item"><span class="filter-label">Material Type:</span> ${materialType === 'all' ? 'All Types' : materialType.toUpperCase()}            </div>
              <div class="filter-item"><span class="filter-label">Status:</span> ${statusFilter === 'all' ? 'All Status' : statusFilter.replace('_', ' ').toUpperCase()}            </div>
              <div class="filter-item"><span class="filter-label">Date Range:</span> ${dateFilter === 'all' ? 'All Dates' : dateFilter.charAt(0).toUpperCase() + dateFilter.slice(1)}            </div>
              ${searchQuery ? `<div class="filter-item"><span class="filter-label">Search:</span> "${searchQuery}"            </div>` : ''}
                        </div>

            <div class="summary">
              <div class="summary-card">
                <div class="summary-number">${filteredMaterials.length}            </div>
                <div class="summary-label">Total Materials            </div>
                          </div>
              <div class="summary-card">
                <div class="summary-number">${filteredMaterials.filter(m => getMaterialType(m) === 'entry').length}            </div>
                <div class="summary-label">Entry Materials            </div>
                          </div>
              <div class="summary-card">
                <div class="summary-number">${filteredMaterials.filter(m => getMaterialType(m) === 'dispensing').length}            </div>
                <div class="summary-label">Dispensing Materials            </div>
                          </div>
              <div class="summary-card">
                <div class="summary-number">$${filteredMaterials.reduce((sum, m) => sum + (m.value || 0), 0).toLocaleString()}            </div>
                <div class="summary-label">Total Value            </div>
                          </div>
                        </div>

            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tracking #</th>
                  <th>Company</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Tenant</th>
                  <th>Recipient</th>
                  <th>Value</th>
                  <th>Created</th>
                  <th>Due Date</th>
                </tr>
              </thead>
              <tbody>
                ${filteredMaterials.map(material => {
                  const materialType = getMaterialType(material);
                  const typeClass = materialType === 'entry' ? 'type-entry' : 'type-dispensing';
                  const statusClass = `status-${material.status || 'pending'}`;
                  
                  return `
                    <tr>
                      <td>${(material.id || '').substring(0, 8)}...</td>
                      <td>${material.tracking_number || 'N/A'}</td>
                      <td>${material.name || material.company_name || 'N/A'}</td>
                      <td><span class="${typeClass}">${materialType.toUpperCase()}</span></td>
                      <td><span class="${statusClass}">${(material.status || 'pending').replace('_', ' ').toUpperCase()}</span></td>
                      <td>${material.tenant || 'N/A'}</td>
                      <td>${material.recipient || 'N/A'}</td>
                      <td>${material.value > 0 ? '$' + material.value.toLocaleString() : '$0'}</td>
                      <td>${material.createdAt ? new Date(material.createdAt).toLocaleDateString() : 'N/A'}</td>
                      <td>${material.dueDate ? new Date(material.dueDate).toLocaleDateString() : 'No due date'}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>

            <div class="footer">
              <p>This report contains ${filteredMaterials.length} materials based on the applied filters.</p>
              <p>Ethiopian IT Park Corporation - Visitor & Material Management System (VMMS)</p>
                        </div>
          </body>
        </html>
      `;

      printWindow.document.write(htmlContent);
      printWindow.document.close();
      
      // Auto-print after a short delay
      setTimeout(() => {
        printWindow.print();
      }, 1000);
      
    } catch (error) {
      console.error('Error generating PDF report:', error);
      alert('Failed to generate PDF report. Please try again.');
    }
  };

  const handleViewMaterial = async (materialId) => {
    try {
      // Get authentication token
      const token = localStorage.getItem('token') || 
                    sessionStorage.getItem('token') || 
                    localStorage.getItem('vmms_auth_token');
      
      if (!token) {
        alert('Please login to view material details.');
        return;
      }

      // Get user information with improved extraction
      let userInfo = {};
      let userId = null;

      // Try to get user info from localStorage first
      try {
        const localUser = localStorage.getItem('user');
        if (localUser && localUser !== 'undefined' && localUser !== 'null') {
          userInfo = JSON.parse(localUser);
        }
      } catch (e) {
        console.log('Error parsing localStorage user:', e);
      }

      // Try sessionStorage if localStorage failed
      if (!userInfo.id && !userInfo.user_id) {
        try {
          const sessionUser = sessionStorage.getItem('user');
          if (sessionUser && sessionUser !== 'undefined' && sessionUser !== 'null') {
            userInfo = JSON.parse(sessionUser);
          }
        } catch (e) {
          console.log('Error parsing sessionStorage user:', e);
        }
      }

      // Try to get user ID from various possible field names
      userId = userInfo.id || userInfo.user_id || userInfo.userId || userInfo.ID;

      // If still no user ID, try to decode it from the token
      if (!userId && token) {
        try {
          const tokenParts = token.split('.');
          if (tokenParts.length === 3) {
            const payload = JSON.parse(atob(tokenParts[1]));
            userId = payload.id || payload.user_id || payload.userId || payload.sub;
          }
        } catch (e) {
          console.log('Error decoding token:', e);
        }
      }
      
      if (!userId) {
        alert('User ID not found. Please login again.');
        return;
      }

      // Fetch full material details for tenant user
      const response = await axios.get(
        `${API_BASE_URL}/materials-tenant/${materialId}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          params: {
            user_id: userId
          }
        }
      );
      
      if (response.data.success) {
        setSelectedMaterial(response.data.data);
        setShowDetailPanel(true);
      }
    } catch (error) {
      console.error('Error fetching material details:', error);
      alert('Failed to load material details');
    }
  };

  const handleCloseDetail = () => {
    setShowDetailPanel(false);
    setSelectedMaterial(null);
  };

  const handlePrintMaterial = () => {
    if (!selectedMaterial) return;

    const printWindow = window.open('', '_blank');
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>My Material Details - ${selectedMaterial.tracking_number}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; }
            .header { text-align: center; border-bottom: 3px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; }
            .header h1 { color: #1e40af; margin: 0 0 10px 0; }
            .section { margin-bottom: 25px; border: 1px solid #e5e7eb; padding: 15px; border-radius: 8px; }
            .section h2 { color: #1f2937; font-size: 16px; margin: 0 0 15px 0; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
            .info-label { font-weight: bold; color: #6b7280; font-size: 12px; text-transform: uppercase; }
            .info-value { color: #1f2937; font-size: 14px; margin-top: 4px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Material Dispense Application</h1>
            <div style="font-size: 18px; color: #2563eb; font-weight: bold;">Tracking: ${selectedMaterial.tracking_number || 'N/A'}            </div>
                      </div>
          <div class="section">
            <h2>Basic Information</h2>
            <div class="info-grid">
              <div><div class="info-label">Company Name            </div><div class="info-value">${selectedMaterial.company_name || 'N/A'}            </div>            </div>
              <div><div class="info-label">Vehicle Plate            </div><div class="info-value">${selectedMaterial.vehicle_plate_no || 'N/A'}            </div>            </div>
              <div><div class="info-label">Due Date            </div><div class="info-value">${selectedMaterial.due_date ? new Date(selectedMaterial.due_date).toLocaleDateString() : 'N/A'}            </div>            </div>
              <div><div class="info-label">Status            </div><div class="info-value">${(selectedMaterial.status || 'pending').toUpperCase()}            </div>            </div>
                        </div>
                      </div>
          ${selectedMaterial.material_items && selectedMaterial.material_items.length > 0 ? `
          <div class="section">
            <h2>Material Items (${selectedMaterial.material_items.length})</h2>
            ${selectedMaterial.material_items.map((item, index) => `
              <div style="padding: 10px; background: #f9fafb; margin-bottom: 10px; border-radius: 6px;">
                <strong>${index + 1}. ${item.item_name}</strong><br>
                <span style="color: #6b7280; font-size: 13px;">Quantity: ${item.quantity} ${item.measurement}</span>
                          </div>
            `).join('')}
                      </div>
          ` : ''}
          <div class="section">
            <h2>Stakeholder Information</h2>
            <div class="info-grid">
              <div><div class="info-label">Requester            </div><div class="info-value">${selectedMaterial.requester_name || 'N/A'}            </div>            </div>
              <div><div class="info-label">Phone            </div><div class="info-value">${selectedMaterial.requester_phone || 'N/A'}            </div>            </div>
                        </div>
                      </div>
          <div style="margin-top: 40px; padding-top: 20px; border-top: 2px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 12px;">
            <p>Ethiopian IT Park Corporation - VMMS</p>
            <p>Printed on ${new Date().toLocaleString()}</p>
                      </div>
          <div style="text-align: center; margin-top: 30px;">
                          <button onclick="window.print()" style="padding: 10px 20px; background: #2563eb; color: white; border: none; border-radius: 6px; cursor: pointer;">Print                </button>
                          <button onclick="window.close()" style="padding: 10px 20px; background: #6b7280; color: white; border: none; border-radius: 6px; cursor: pointer; margin-left: 10px;">                <i className="bi bi-x mr-2"></i>Close                </button>
                      </div>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  const renderDetailPanel = () => {
    if (!selectedMaterial) return null;

    return (
      <div className="fixed top-0 right-0 h-full w-2/3 max-w-2xl bg-gray-900 bg-opacity-20 z-50 p-0">
        <div className="bg-white h-full rounded-l-2xl shadow-2xl w-full overflow-hidden flex flex-col">
          <div className="bg-[linear-gradient(100deg,rgb(22,40,79)_2%,rgb(12,124,146)_100%)] text-white p-6 flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold mb-2">My Material Details</h2>
              <p className="text-blue-100">Tracking: {selectedMaterial.tracking_number}</p>
                        </div>
                          <button
              onClick={handleCloseDetail}
              className="text-white hover:bg-white hover:bg-opacity-20 rounded-lg p-2 transition-colors"
            >
              <i className="bi bi-x-lg text-2xl"></i>
                            </button>
                      </div>

          <div className="flex-1 overflow-y-auto p-6">
                        <div className="space-y-6">
              <Card className="p-4 bg-blue-50 border-blue-200">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Status</label>
                    <div className="mt-1">
                      <Badge variant={getStatusColor(selectedMaterial.status)} size="small">
                        {(selectedMaterial.status || 'pending').replace('_', ' ').toUpperCase()}
                      </Badge>
                                </div>
                              </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Material ID</label>
                    <p className="text-sm font-mono font-semibold text-gray-900 mt-1">
                      {selectedMaterial.id?.substring(0, 8)}...
                    </p>
                              </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Tracking Number</label>
                    <p className="text-sm font-mono font-semibold text-blue-600 mt-1">
                      {selectedMaterial.tracking_number}
                    </p>
                              </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Created</label>
                    <p className="text-sm text-gray-900 mt-1">
                      {new Date(selectedMaterial.created_at).toLocaleDateString()}
                    </p>
                              </div>
                            </div>
              </Card>

              {selectedMaterial.qr_code && (
                <Card className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">QR Code for Gate Pass</h3>
                  <div className="flex justify-center">
                    <img src={selectedMaterial.qr_code} alt="QR Code" className="w-48 h-48" />
                              </div>
                </Card>
              )}

              <Card className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="text-gray-600">Company Name</label>
                    <p className="font-medium text-gray-900">{selectedMaterial.company_name || selectedMaterial.material_name || 'N/A'}</p>
                              </div>
                  <div>
                    <label className="text-gray-600">Vehicle Plate No</label>
                    <p className="font-medium font-mono text-gray-900">{selectedMaterial.vehicle_plate_no || 'N/A'}</p>
                              </div>
                  <div>
                    <label className="text-gray-600">Due Date</label>
                    <p className="font-medium text-gray-900">
                      {selectedMaterial.due_date ? new Date(selectedMaterial.due_date).toLocaleDateString() : 'No due date'}
                      {selectedMaterial.due_time && ` at ${selectedMaterial.due_time}`}
                    </p>
                              </div>
                  <div>
                    <label className="text-gray-600">Total Quantity</label>
                    <p className="font-medium text-gray-900">{selectedMaterial.quantity || 0} {selectedMaterial.unit || 'items'}</p>
                              </div>
                            </div>
              </Card>

              {selectedMaterial.material_items && selectedMaterial.material_items.length > 0 && (
                <Card className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Material Items ({selectedMaterial.material_items.length})
                  </h3>
                  <div className="space-y-2">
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
                          <div className="flex gap-2">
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

              <Card className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Stakeholder Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="text-gray-600">Requester Name</label>
                    <p className="font-medium text-gray-900">{selectedMaterial.requester_name || 'N/A'}</p>
                              </div>
                  <div>
                    <label className="text-gray-600">Requester Phone</label>
                    <p className="font-medium text-gray-900">{selectedMaterial.requester_phone || 'N/A'}</p>
                              </div>
                  <div>
                    <label className="text-gray-600">Internal Approver</label>
                    <p className="font-medium text-gray-900">{selectedMaterial.approver_name || 'Pending'}</p>
                              </div>
                  <div>
                    <label className="text-gray-600">Approved By</label>
                    <p className="font-medium text-gray-900">{selectedMaterial.approved_by_name || 'Not yet approved'}</p>
                              </div>
                  {selectedMaterial.notes && (
                    <div className="col-span-2">
                      <label className="text-gray-600">Notes</label>
                      <p className="text-gray-900 mt-1">{selectedMaterial.notes}</p>
                                </div>
                  )}
                            </div>
              </Card>
                        </div>
                      </div>

          <div className="border-t border-gray-200 p-4 bg-gray-50 flex flex-col space-y-3">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <div className="flex items-center space-x-2">
                <i className="bi bi-info-circle"></i>
                <span>Material ID: {selectedMaterial.id?.substring(0, 8)}...</span>
              </div>
            </div>
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={handleCloseDetail}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100"
              >
                <i className="bi bi-x mr-2"></i>Close
              </button>
              <button
                onClick={handlePrintMaterial}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <i className="bi bi-printer mr-2"></i>Print Details
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-6`}>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">My Materials Dashboard</h1>
            <p className="text-gray-600 mt-2">Real-time overview of your material applications and requests</p>
                      </div>
          <div className="flex items-center space-x-4">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
                          <button
              onClick={() => navigate('/materials/register')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
            >
              <i className="bi bi-plus"></i>
              <span>Register Material</span>
                            </button>
                      </div>
                    </div>
                  </div>

      {/* Alerts */}
      {dashboardData.alerts.length > 0 && (
        <div className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {dashboardData.alerts.map(alert => (
              <Card key={alert.id} className={`p-4 border-l-4 ${
                alert.severity === 'critical' ? 'border-red-500 bg-red-50' :
                alert.severity === 'high' ? 'border-orange-500 bg-orange-50' :
                'border-yellow-500 bg-yellow-50'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <i className={`bi ${
                      alert.type === 'security' ? 'bi-shield-exclamation' :
                      alert.type === 'overdue' ? 'bi-clock' :
                      'bi-exclamation-triangle'
                    } text-lg ${
                      alert.severity === 'critical' ? 'text-red-600' :
                      alert.severity === 'high' ? 'text-orange-600' :
                      'text-yellow-600'
                    }`}></i>
                    <div>
                      <h4 className="font-semibold text-gray-900">{alert.title}</h4>
                      <p className="text-sm text-gray-600">{alert.message}</p>
                                </div>
                              </div>
                                <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                    {alert.action}
                                  </button>
                            </div>
              </Card>
            ))}
                      </div>
                    </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Inbound Today</p>
              <p className="text-3xl font-bold text-blue-600">{dashboardData.kpis.inboundToday}</p>
              <p className="text-xs text-green-600">↑ 12% from yesterday</p>
                        </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <i className="bi bi-box-arrow-in-down text-blue-600 text-xl"></i>
                        </div>
                      </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Outbound Today</p>
              <p className="text-3xl font-bold text-green-600">{dashboardData.kpis.outboundToday}</p>
              <p className="text-xs text-green-600">↑ 8% from yesterday</p>
                        </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <i className="bi bi-box-arrow-up text-green-600 text-xl"></i>
                        </div>
                      </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Overdue</p>
              <p className="text-3xl font-bold text-red-600">{dashboardData.kpis.overdue}</p>
              <p className="text-xs text-red-600">Requires attention</p>
                        </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <i className="bi bi-exclamation-triangle text-red-600 text-xl"></i>
                        </div>
                      </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Held Items</p>
              <p className="text-3xl font-bold text-orange-600">{dashboardData.kpis.held}</p>
              <p className="text-xs text-gray-500">Security review</p>
                        </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <i className="bi bi-pause-circle text-orange-600 text-xl"></i>
                        </div>
                      </div>
        </Card>
                  </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="p-4">
          <div className="text-center">
            <p className="text-sm text-gray-600">Total Value</p>
            <p className="text-xl font-bold text-gray-900">{formatCurrency(dashboardData.kpis.totalValue || 0)}</p>
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-center">
            <p className="text-sm text-gray-600">Avg Processing</p>
            <p className="text-xl font-bold text-gray-900">{dashboardData.kpis.avgProcessingTime}</p>
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-center">
            <p className="text-sm text-gray-600">Approval Rate</p>
            <p className="text-xl font-bold text-gray-900">{dashboardData.kpis.approvalRate}%</p>
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-center">
            <p className="text-sm text-gray-600">Incidents</p>
            <p className="text-xl font-bold text-gray-900">{dashboardData.kpis.incidentCount}</p>
          </div>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Materials */}
        <Card className="p-6">
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">My Recent Materials</h3>
                            <button 
                onClick={() => navigate('/materials')}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                View All My Materials
                              </button>
                        </div>

            {/* Search Bar */}
            <div className="mb-4">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i className="bi bi-search text-gray-400"></i>
                            </div>
                <input
                  type="text"
                  placeholder="Search by company name, tracking number, or recipient..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
                {searchQuery && (
                                <button
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    <i className="bi bi-x text-gray-400 hover:text-gray-600"></i>
                                  </button>
                )}
                          </div>
                        </div>

            {/* Filter Controls */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
              {/* Material Type Filter */}
              <div className="flex items-center gap-2">
                              <button
                  onClick={() => { setMaterialType('all'); setCurrentPage(1); }}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                    materialType === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  All Types
                                </button>
                              <button
                  onClick={() => { setMaterialType('entry'); setCurrentPage(1); }}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${
                    materialType === 'entry'
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <i className="bi bi-box-arrow-in-down"></i>
                  Entry
                                </button>
                              <button
                  onClick={() => { setMaterialType('dispensing'); setCurrentPage(1); }}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${
                    materialType === 'dispensing'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <i className="bi bi-box-arrow-up"></i>
                  Dispensing
                                </button>
                          </div>

              {/* Date Filter */}
              <select
                value={dateFilter}
                onChange={(e) => { setDateFilter(e.target.value); setCurrentPage(1); }}
                className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="in_transit">In Transit</option>
                <option value="delivered">Delivered</option>
                <option value="checked_out">Checked Out</option>
                <option value="returned">Returned</option>
              </select>

              {/* Reset Filters */}
              {(searchQuery || dateFilter !== 'all' || statusFilter !== 'all' || materialType !== 'all') && (
                              <button
                  onClick={resetFilters}
                  className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800 flex items-center gap-1"
                >
                  <i className="bi bi-x-circle"></i>
                  Clear Filters
                                </button>
              )}
                        </div>

            {/* Results Count and Export Options */}
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm text-gray-600">
                Showing {getFilteredMaterials(dashboardData.recentMaterials).length} of {dashboardData.recentMaterials.length} materials
                          </div>
              
              {/* Export Buttons */}
              <div className="flex items-center gap-2">
                              <button
                  onClick={downloadCSVReport}
                  disabled={getFilteredMaterials(dashboardData.recentMaterials).length === 0}
                  className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-sm flex items-center gap-1 transition-colors"
                  title="Download CSV Report"
                >
                  <i className="bi bi-file-earmark-spreadsheet"></i>
                  CSV
                                </button>
                              <button
                  onClick={downloadPDFReport}
                  disabled={getFilteredMaterials(dashboardData.recentMaterials).length === 0}
                  className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-sm flex items-center gap-1 transition-colors"
                  title="Download PDF Report"
                >
                  <i className="bi bi-file-earmark-pdf"></i>
                  PDF
                                </button>
                          </div>
                        </div>
                      </div>
          
          <div className="space-y-4">
            {getFilteredMaterials(dashboardData.recentMaterials)
              .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
              .map(material => {
                const matType = getMaterialType(material);
                const isEntry = matType === 'entry';
                return (
                  <div key={material.id} className={`border-2 rounded-lg p-4 hover:shadow-md cursor-pointer transition-all ${
                    isEntry ? 'border-green-200 bg-green-50' : 'border-blue-200 bg-blue-50'
                  }`}
                       onClick={() => handleViewMaterial(material.id)}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3 flex-1">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          isEntry ? 'bg-green-100' : 'bg-blue-100'
                        }`}>
                          <i className={`bi ${isEntry ? 'bi-arrow-down-circle' : 'bi-arrow-up-circle'} ${
                            isEntry ? 'text-green-600' : 'text-blue-600'
                          } text-lg`}></i>
                                    </div>
                        <div>
                          <h4 className="font-semibold text-gray-900">{material.name}</h4>
                          <p className="text-xs text-gray-500">{material.id}</p>
                                    </div>
                                  </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={isEntry ? 'success' : 'info'} size="small">
                          <i className={`bi ${isEntry ? 'bi-arrow-down-circle' : 'bi-arrow-up-circle'} mr-1`}></i>
                          {isEntry ? 'ENTRY' : 'DISPENSE'}
                        </Badge>
                                  </div>
                                </div>
                    
                    <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-200">
                      <div className="flex items-center space-x-2">
                        <Badge variant={getStatusColor(material.status)} size="small">
                          {material.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                        <Badge variant={getPriorityColor(material.priority)} size="small">
                          {material.priority.toUpperCase()}
                        </Badge>
                                  </div>
                                </div>
                    
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="bg-white bg-opacity-60 p-2 rounded">
                        <span className="text-gray-600 text-xs font-medium">Tenant:</span>
                        <p className="font-medium text-gray-900">{material.tenant}</p>
                                  </div>
                      <div className="bg-white bg-opacity-60 p-2 rounded">
                        <span className="text-gray-600 text-xs font-medium">Recipient:</span>
                        <p className="font-medium text-gray-900">{material.recipient}</p>
                                  </div>
                      {material.value > 0 && (
                        <div className="bg-white bg-opacity-60 p-2 rounded">
                          <span className="text-gray-600 text-xs font-medium">Value:</span>
                          <p className="font-medium text-gray-900">{formatCurrency(material.value)}</p>
                                    </div>
                      )}
                      <div className="bg-white bg-opacity-60 p-2 rounded">
                        <span className="text-gray-600 text-xs font-medium">Due:</span>
                        <p className="font-medium text-gray-900">{new Date(material.dueDate).toLocaleDateString()}</p>
                                  </div>
                                </div>
                              </div>
                );
              })}
                      </div>

          {/* Pagination */}
          {getFilteredMaterials(dashboardData.recentMaterials).length > itemsPerPage && (
            <div className="mt-6 flex items-center justify-between border-t pt-4">
              <div className="text-sm text-gray-600">
                Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, getFilteredMaterials(dashboardData.recentMaterials).length)} of {getFilteredMaterials(dashboardData.recentMaterials).length} materials
                          </div>
              <div className="flex items-center space-x-2">
                              <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <i className="bi bi-chevron-left"></i> Previous
                                </button>
                <div className="flex items-center space-x-1">
                  {Array.from({ length: Math.ceil(getFilteredMaterials(dashboardData.recentMaterials).length / itemsPerPage) }, (_, i) => i + 1).map(page => (
                                  <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-1 rounded-lg text-sm ${
                        currentPage === page
                          ? 'bg-blue-600 text-white'
                          : 'border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {page}
                                    </button>
                  ))}
                            </div>
                              <button
                  onClick={() => setCurrentPage(prev => Math.min(Math.ceil(getFilteredMaterials(dashboardData.recentMaterials).length / itemsPerPage), prev + 1))}
                  disabled={currentPage === Math.ceil(getFilteredMaterials(dashboardData.recentMaterials).length / itemsPerPage)}
                  className="px-3 py-1 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next <i className="bi bi-chevron-right"></i>
                                </button>
                          </div>
                        </div>
          )}
        </Card>

        {/* Live Feed */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Live Feed</h3>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse">            </div>
              <span className="text-sm text-gray-600">Live</span>
                        </div>
                      </div>
          
          <Timeline items={dashboardData.liveFeed} showTime={true} />
        </Card>
                  </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <button 
              onClick={() => navigate('/materials/register')}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center"
            >
              <i className="bi bi-plus-circle text-blue-600 text-2xl mb-2"></i>
              <p className="font-medium text-gray-900">Register Material</p>
                            </button>
            
                          <button 
              onClick={() => navigate('/materials/scan')}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center"
            >
              <i className="bi bi-qr-code-scan text-green-600 text-2xl mb-2"></i>
              <p className="font-medium text-gray-900">Scan QR Code</p>
                            </button>
            
                          <button 
              onClick={() => navigate('/approvals')}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center"
            >
              <i className="bi bi-check-circle text-orange-600 text-2xl mb-2"></i>
              <p className="font-medium text-gray-900">Pending Approvals</p>
                            </button>
            
                          <button 
              onClick={() => navigate('/materials/reports')}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 text-center"
            >
              <i className="bi bi-graph-up text-purple-600 text-2xl mb-2"></i>
              <p className="font-medium text-gray-900">View Reports</p>
                            </button>
                      </div>
        </Card>
      </div>

      {/* Material Detail Panel */}
      {showDetailPanel && renderDetailPanel()}
    </div>
  );
};

export default MaterialDashboardTenant;
