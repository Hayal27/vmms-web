import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfigManager } from '../../../core/config/SystemConfig';
import { useTheme } from '../../../shared/services/ThemeService';
import DataTable from '../../../shared/components/molecules/DataTable';
import Badge from '../../../shared/components/atoms/Badge';
import { Card } from '../../../shared/components/molecules';
import axios from 'axios';
// Using Bootstrap Icons (already available in the project)

/**
 * Enterprise Materials List Page
 * Comprehensive material management with advanced filtering and operations
 */
const MaterialsList = React.memo(() => {
  const navigate = useNavigate();
  const { getThemeClasses } = useTheme();
  
  // API Configuration
  const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || 
                       (typeof process !== 'undefined' && process.env?.REACT_APP_API_URL) || 
                       'http://localhost:5000/api';

  // Enhanced State Management for Application Tracking
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [filterTenant, setFilterTenant] = useState('all');
  const [filterMaterialType, setFilterMaterialType] = useState('all'); // 'all', 'entry', 'dispensing'
  const [selectedMaterials, setSelectedMaterials] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [showDetailPanel, setShowDetailPanel] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    checkedIn: 0,
    checkedOut: 0,
    inTransit: 0,
    delivered: 0,
    overdue: 0,
    entry: 0,
    dispensing: 0,
    applications: {
      newRegistrations: 0,
      checkInRequests: 0,
      checkOutRequests: 0,
      dispenseRequests: 0
    }
  });

  // Enhanced Dynamic Configuration - Using Ethiopian IT Park Business Config
  const config = useMemo(() => ConfigManager.get('business.materials', {
    features: {
      newMaterialRegistration: true,
      checkInExisting: true,
      materialDispense: true,
      checkOutExisting: true,
      qrCodeGeneration: ConfigManager.get('business.materials.qrCodeSettings.enabled', true),
      bulkOperations: true,
      advancedFiltering: true,
      realTimeTracking: true,
      notifications: true,
      reporting: true,
      auditLogs: true
    },
    ui: {
      showStats: true,
      showFilters: true,
      showBulkActions: true,
      itemsPerPage: 25,
      enableSearch: true,
      enableExport: true,
      showQRCodes: true,
      showTimeline: true
    },
    permissions: {
      canCreate: true,
      canEdit: true,
      canDelete: true,
      canView: true,
      canApprove: true,
      canCheckIn: true,
      canCheckOut: true,
      canDispense: true
    },
    statuses: ConfigManager.get('business.materials.statuses', [
      'pending', 'approved', 'rejected', 'in_transit', 'delivered', 'checked_out', 'returned', 'overdue'
    ]),
    categories: ConfigManager.get('business.materials.categories', [
      'Electronics', 'IT Equipment', 'Office Equipment', 'Infrastructure', 'Research Equipment',
      'Furniture', 'Documents', 'Raw Materials', 'Tools', 'Safety Equipment'
    ]),
    approvalWorkflows: ConfigManager.get('business.materials.approvalWorkflows', {
      lowRisk: ['Tenant Manager', 'Security'],
      mediumRisk: ['Admin', 'Tenant Manager', 'Security'],
      highRisk: ['Admin', 'Security', 'Management']
    }),
    qrCodeSettings: ConfigManager.get('business.materials.qrCodeSettings', {
      enabled: true,
      expirationHours: 24,
      format: 'QR-{buildingCode}-{materialId}'
    }),
    automations: ConfigManager.get('business.materials.automation', {
      duplicatePrevention: true,
      overdueAlerts: true,
      autoApprovalThreshold: 1000,
      slaTracking: true
    })
  }), []);

  // Ethiopian IT Park Corporation - Real Material Data
  const mockMaterials = [
    {
      id: 'm1',
      applicationId: 'APP-20241015-001',
      trackingNumber: 'QR-10001-PRIME',
      name: 'Dell Laptop - XPS 15',
      description: 'High-performance laptop for software development team',
      tenant: 'PRIME Software PLC',
      tenantId: 't1',
      type: 'Electronics',
      category: 'Electronics',
      status: 'approved',
      priority: 'high',
      value: 85000, // ETB
      quantity: 5,
      applicantName: 'Abel Mulugeta',
      recipient: 'Development Team',
      recipientEmail: 'info@prime-software.com',
      recipientPhone: '+251 911 223344',
      sender: 'IT Supplier',
      createdAt: '2025-10-15T09:00:00Z',
      updatedAt: '2025-10-15T10:15:00Z',
      dueDate: null,
      approvedBy: 'Tenant Manager',
      approvedAt: '2025-10-15T10:15:00Z',
      qrCode: 'QR-10001-PRIME',
      location: 'IT Service Center Building 1 - 3rd Floor',
      notes: 'Essential equipment for new development project',
      // Application Tracking Data
      applicationType: 'new_registration',
      statusHistory: [
        { status: 'submitted', timestamp: '2025-10-15T09:00:00Z', user: 'Abel Mulugeta', notes: 'Material registration request' },
        { status: 'reviewed', timestamp: '2025-10-15T09:30:00Z', user: 'Admin', notes: 'Under review' },
        { status: 'approved', timestamp: '2025-10-15T10:15:00Z', user: 'Tenant Manager', notes: 'Approved for delivery' }
      ],
      attachments: ['/uploads/laptop-receipt.pdf'],
      approvalFlow: ['Tenant Manager', 'Security'],
      returnable: false,
      gatePassGenerated: true,
      verificationStatus: 'verified',
      slaStatus: 'on_time'
    },
    {
      id: 'm2',
      applicationId: 'APP-20241015-002',
      trackingNumber: 'QR-10002-TECH',
      name: 'Cisco Network Switch',
      description: 'Network infrastructure upgrade equipment',
      tenant: 'TechBridge Solutions PLC',
      tenantId: 't2',
      type: 'IT Equipment',
      category: 'IT Equipment',
      status: 'pending',
      priority: 'medium',
      value: 45000, // ETB
      quantity: 2,
      applicantName: 'Lily Tadesse',
      recipient: 'Network Team',
      recipientEmail: 'contact@techbridge.et',
      recipientPhone: '+251 912 556677',
      sender: 'Network Equipment Supplier',
      createdAt: '2025-10-15T09:45:00Z',
      updatedAt: '2025-10-15T09:45:00Z',
      dueDate: null,
      approvedBy: null,
      approvedAt: null,
      qrCode: 'QR-10002-TECH',
      location: 'IT Service Center Building 1 - 2nd Floor',
      notes: 'Required for network infrastructure expansion',
      // Application Tracking Data
      applicationType: 'new_registration',
      statusHistory: [
        { status: 'submitted', timestamp: '2025-10-15T09:45:00Z', user: 'Lily Tadesse', notes: 'Network equipment request' }
      ],
      attachments: ['/uploads/network-doc.pdf'],
      approvalFlow: ['Admin', 'Tenant Manager'],
      returnable: false,
      gatePassGenerated: false,
      verificationStatus: 'pending',
      slaStatus: 'on_time'
    },
    {
      id: 'm3',
      applicationId: 'APP-20241015-003',
      trackingNumber: 'QR-10003-CLOUD',
      name: 'Projector - Epson HD',
      description: 'High-definition projector for presentations',
      tenant: 'Ethio Cloud Systems',
      tenantId: 't3',
      type: 'Office Equipment',
      category: 'Office Equipment',
      status: 'checked_out',
      priority: 'medium',
      value: 25000, // ETB
      quantity: 1,
      applicantName: 'Yonatan Fekadu',
      recipient: 'Conference Room',
      recipientEmail: 'support@ethiocloud.et',
      recipientPhone: '+251 945 223311',
      sender: 'Equipment Supplier',
      createdAt: '2025-10-15T10:00:00Z',
      updatedAt: '2025-10-15T11:30:00Z',
      dueDate: '2025-10-20T12:00:00Z',
      approvedBy: 'Tenant Manager',
      approvedAt: '2025-10-15T10:30:00Z',
      qrCode: 'QR-10003-CLOUD',
      location: 'IT Service Center Building 2 - 4th Floor',
      notes: 'For client presentations and meetings',
      // Application Tracking Data
      applicationType: 'check_out',
      statusHistory: [
        { status: 'submitted', timestamp: '2025-10-15T10:00:00Z', user: 'Yonatan Fekadu', notes: 'Projector checkout request' },
        { status: 'approved', timestamp: '2025-10-15T10:30:00Z', user: 'Tenant Manager', notes: 'Approved for checkout' },
        { status: 'checked_out', timestamp: '2025-10-15T11:30:00Z', user: 'Security', notes: 'Equipment checked out' }
      ],
      attachments: ['/uploads/projector-invoice.pdf'],
      approvalFlow: ['Tenant Manager', 'Security'],
      returnable: true,
      gatePassGenerated: true,
      verificationStatus: 'verified',
      slaStatus: 'on_time'
    },
    {
      id: 'm4',
      applicationId: 'APP-20241015-004',
      trackingNumber: 'QR-10004-INNOV',
      name: 'Server Rack (Dell PowerEdge)',
      description: 'High-performance server for research computing',
      tenant: 'Addis Innovation Lab',
      tenantId: 't5',
      type: 'Infrastructure',
      category: 'Infrastructure',
      status: 'in_transit',
      priority: 'high',
      value: 180000, // ETB
      quantity: 1,
      applicantName: 'Samuel Tesfaye',
      recipient: 'Research Team',
      recipientEmail: 'lab@addisinnovation.et',
      recipientPhone: '+251 944 778899',
      sender: 'Server Equipment Supplier',
      createdAt: '2025-10-15T11:00:00Z',
      updatedAt: '2025-10-15T13:45:00Z',
      dueDate: null,
      approvedBy: 'Admin',
      approvedAt: '2025-10-15T12:30:00Z',
      qrCode: 'QR-10004-INNOV',
      location: 'Research & Development Center - 2nd Floor',
      notes: 'Critical infrastructure for AI research projects',
      // Application Tracking Data
      applicationType: 'new_registration',
      statusHistory: [
        { status: 'submitted', timestamp: '2025-10-15T11:00:00Z', user: 'Samuel Tesfaye', notes: 'Server equipment request' },
        { status: 'reviewed', timestamp: '2025-10-15T11:30:00Z', user: 'Admin', notes: 'High-value equipment review' },
        { status: 'approved', timestamp: '2025-10-15T12:30:00Z', user: 'Admin', notes: 'Approved for delivery' },
        { status: 'in_transit', timestamp: '2025-10-15T13:45:00Z', user: 'Security', notes: 'Equipment in transit to location' }
      ],
      attachments: ['/uploads/server-delivery.pdf'],
      approvalFlow: ['Admin', 'Security'],
      returnable: false,
      gatePassGenerated: true,
      verificationStatus: 'verified',
      slaStatus: 'on_time'
    },
    {
      id: 'm5',
      applicationId: 'APP-20241015-005',
      trackingNumber: 'QR-10005-LAB',
      name: '3D Printer',
      description: 'Professional 3D printer for prototyping',
      tenant: 'Addis Innovation Lab',
      tenantId: 't5',
      type: 'Research Equipment',
      category: 'Research Equipment',
      status: 'approved',
      priority: 'medium',
      value: 95000, // ETB
      quantity: 1,
      applicantName: 'Samuel Tesfaye',
      recipient: 'Prototyping Lab',
      recipientEmail: 'lab@addisinnovation.et',
      recipientPhone: '+251 944 778899',
      sender: '3D Equipment Supplier',
      createdAt: '2025-10-15T11:30:00Z',
      updatedAt: '2025-10-15T14:20:00Z',
      dueDate: '2025-10-25T08:00:00Z',
      approvedBy: 'Admin',
      approvedAt: '2025-10-15T14:20:00Z',
      qrCode: 'QR-10005-LAB',
      location: 'Research & Development Center - 2nd Floor',
      notes: 'For research prototyping and development projects',
      // Application Tracking Data
      applicationType: 'new_registration',
      statusHistory: [
        { status: 'submitted', timestamp: '2025-10-15T11:30:00Z', user: 'Samuel Tesfaye', notes: '3D printer equipment request' },
        { status: 'reviewed', timestamp: '2025-10-15T13:00:00Z', user: 'Tenant Manager', notes: 'Equipment review for research lab' },
        { status: 'approved', timestamp: '2025-10-15T14:20:00Z', user: 'Admin', notes: 'Approved for research activities' }
      ],
      attachments: ['/uploads/3dprinter.pdf'],
      approvalFlow: ['Admin', 'Tenant Manager'],
      returnable: true,
      gatePassGenerated: true,
      verificationStatus: 'verified',
      slaStatus: 'on_time'
    }
  ];

  // Fetch materials data from API
  const fetchMaterials = useCallback(async (page = currentPage) => {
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

      console.log('Fetching materials from API...', { page, itemsPerPage });
      
      // Fetch materials from backend with pagination
      const response = await axios.get(
        `${API_BASE_URL}/materials`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          params: {
            page: page,
            limit: itemsPerPage,
            sortBy: 'created_at',
            sortOrder: 'DESC',
            search: searchQuery || undefined,
            status: filterStatus !== 'all' ? filterStatus : undefined,
            type: filterType !== 'all' ? filterType : undefined
          }
        }
      );
      
      console.log('Materials API response:', response.data);
      
      if (response.data.success) {
        const responseData = response.data.data;
        const materialsData = responseData.data || responseData || [];
        
        // Update pagination info
        if (responseData.pagination) {
          setTotalItems(responseData.pagination.total || 0);
          setTotalPages(responseData.pagination.totalPages || 0);
          setCurrentPage(responseData.pagination.page || page);
        } else {
          // Fallback if no pagination info
          setTotalItems(materialsData.length);
          setTotalPages(Math.ceil(materialsData.length / itemsPerPage));
        }
        
        setMaterials(materialsData);
        
        // Calculate stats from real data
        const newStats = materialsData.reduce((acc, material) => {
          acc.total++;
          const status = material.status || 'pending';
          acc[status] = (acc[status] || 0) + 1;
          
          // Check for overdue
          if (material.due_date && new Date(material.due_date) < new Date() && status !== 'delivered') {
            acc.overdue++;
          }
          
          // Check-in/Check-out stats
          if (material.checked_in === 1 || material.checked_in === true) {
            acc.checkedIn = (acc.checkedIn || 0) + 1;
          }
          if (material.checked_out === 1 || material.checked_out === true) {
            acc.checkedOut = (acc.checkedOut || 0) + 1;
          }
          
          // In facility (checked in but not checked out)
          const isCheckedIn = material.checked_in === 1 || material.checked_in === true;
          const isCheckedOut = material.checked_out === 1 || material.checked_out === true;
          if (isCheckedIn && !isCheckedOut) {
            acc.inFacility = (acc.inFacility || 0) + 1;
          }
          
          // Determine material type (entry vs dispensing)
          const materialType = getMaterialType(material);
          acc[materialType] = (acc[materialType] || 0) + 1;
          
          return acc;
        }, { 
          total: 0, pending: 0, approved: 0, in_transit: 0, delivered: 0, overdue: 0, 
          checked_out: 0, returned: 0, entry: 0, dispensing: 0, checkedIn: 0, checkedOut: 0, inFacility: 0 
        });
        
        setStats(newStats);
      } else {
        throw new Error(response.data.message || 'Failed to fetch materials');
      }
      
    } catch (err) {
      console.error('Error fetching materials:', err);
      
      if (err.response?.status === 401) {
        setError('Authentication failed. Please login again.');
      } else if (err.message.includes('No authentication token')) {
        setError('Please login to view materials.');
      } else {
        setError(err.response?.data?.message || err.message || 'Failed to load materials');
      }
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL, currentPage, itemsPerPage, searchQuery, filterStatus, filterType]);

  useEffect(() => {
    fetchMaterials(1); // Reset to page 1 when filters change
    setCurrentPage(1);
  }, [searchQuery, filterStatus, filterType, itemsPerPage]);

  useEffect(() => {
    fetchMaterials(currentPage);
  }, [currentPage]);

  // Utility functions
  const getMaterialType = (material) => {
    // Check if it's a Gust material
    if (material.is_gust_entry === 1 || material.is_gust_entry === true) {
      return 'gust';
    }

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
    
    // Default to dispensing if unclear
    return 'dispensing';
  };

  // Check if material can be checked out based on business rules
  const canCheckOut = (material) => {
    const materialType = getMaterialType(material);
    const isApproved = material.status === 'approved';
    const isCheckedOut = material.checked_out === 1 || material.checked_out === true;
    
    // Must be approved and not already checked out
    if (!isApproved || isCheckedOut) {
      return false;
    }
    
    // Entry materials cannot be checked out (only Gust materials can do both)
    if (materialType === 'entry') {
      return false;
    }
    
    // Dispensing and Gust materials can be checked out
    return materialType === 'dispensing' || materialType === 'gust';
  };

  // Check if material can be checked in based on business rules
  const canCheckIn = (material) => {
    const materialType = getMaterialType(material);
    const isApproved = material.status === 'approved';
    
    // Must be approved
    if (!isApproved) {
      return false;
    }
    
    // Dispensing materials cannot be checked in (only checked out)
    if (materialType === 'dispensing') {
      return false;
    }
    
    // Entry materials and Gust materials can be checked in directly
    if (materialType === 'entry' || materialType === 'gust') {
      return true;
    }
    
    return false;
  };

  const getStatusColor = (status) => {
    const statusMap = {
      pending: 'warning',
      approved: 'success',
      in_transit: 'info',
      delivered: 'success',
      returned: 'secondary',
      damaged: 'error',
      lost: 'error',
      overdue: 'error'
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

  const isOverdue = (dueDate, status) => {
    return new Date(dueDate) < new Date() && status !== 'delivered';
  };

  // Pagination handlers
  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page
  };

  // Check-in/Check-out handlers
  const handleCheckOut = async (material) => {
    try {
      // Validate material status
      const isCheckedOut = material.checked_out === 1 || material.checked_out === true;
      
      if (isCheckedOut) {
        throw new Error('Material is already checked out.');
      }
      
      const token = localStorage.getItem('token') || 
                    sessionStorage.getItem('token') || 
                    localStorage.getItem('vmms_auth_token');
      
      if (!token) {
        throw new Error('Authentication required. Please login first.');
      }

      // Determine the correct API endpoint based on material type
      const isGustMaterial = material.is_gust_entry === 1 || material.is_gust_entry === true;
      const endpoint = isGustMaterial 
        ? `${API_BASE_URL}/materials/gust/${material.id}/checkout`
        : `${API_BASE_URL}/materials/${material.id}/checkout`;

      console.log('Checking out material:', material.id, 'Endpoint:', endpoint);

      const response = await axios.put(
        endpoint,
        {},
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        // Refresh the materials list
        await fetchMaterials();
        return { success: true, message: 'Material checked out successfully!' };
      } else {
        throw new Error(response.data.message || 'Failed to check out material');
      }
    } catch (error) {
      console.error('Check-out error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to check out material';
      throw new Error(errorMessage);
    }
  };

  const handleCheckIn = async (material) => {
    try {
      // Allow check-in without requiring checkout first
      
      const token = localStorage.getItem('token') || 
                    sessionStorage.getItem('token') || 
                    localStorage.getItem('vmms_auth_token');
      
      if (!token) {
        throw new Error('Authentication required. Please login first.');
      }

      // Determine the correct API endpoint based on material type
      const isGustMaterial = material.is_gust_entry === 1 || material.is_gust_entry === true;
      const endpoint = isGustMaterial 
        ? `${API_BASE_URL}/materials/gust/${material.id}/checkin`
        : `${API_BASE_URL}/materials/${material.id}/checkin`;

      console.log('Checking in material:', material.id, 'Endpoint:', endpoint);

      const response = await axios.put(
        endpoint,
        {},
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        // Refresh the materials list
        await fetchMaterials();
        return { success: true, message: 'Material checked in successfully!' };
      } else {
        throw new Error(response.data.message || 'Failed to check in material');
      }
    } catch (error) {
      console.error('Check-in error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to check in material';
      throw new Error(errorMessage);
    }
  };

  // Table configuration
  const columns = [
    {
      key: 'material_type',
      label: 'Type',
      sortable: true,
      render: (value, row) => {
        const materialType = getMaterialType(row);
        return (
          <div className="flex items-center space-x-2">
            {materialType === 'entry' ? (
              <div className="flex items-center space-x-1">
                <i className="bi bi-arrow-down-circle text-green-600"></i>
                <Badge variant="success" size="small">
                  ENTRY
                </Badge>
              </div>
            ) : (
              <div className="flex items-center space-x-1">
                <i className="bi bi-arrow-up-circle text-blue-600"></i>
                <Badge variant="info" size="small">
                  DISPENSE
                </Badge>
              </div>
            )}
          </div>
        );
      }
    },
    {
      key: 'tracking_number',
      label: 'Tracking #',
      sortable: true,
      render: (value, row) => (
        <div>
          <div className="font-mono text-sm font-semibold text-blue-600">{value || 'N/A'}</div>
          <div className="text-xs text-gray-500">ID: {row.id?.substring(0, 8)}...</div>
        </div>
      )
    },
    {
      key: 'company_name',
      label: 'Company',
      sortable: true,
      render: (value, row) => {
        const companyName = value || row.material_name || 'N/A';
        const truncatedName = companyName.length > 7 ? `${companyName.substring(0, 7)}..` : companyName;
        
        return (
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white">
              <i className="bi bi-building"></i>
            </div>
            <div>
              <div 
                className="font-semibold text-gray-900" 
                title={companyName} // Show full name on hover
              >
                {truncatedName}
              </div>
              <div className="text-sm text-gray-600">{row.vehicle_plate_no || 'No vehicle'}</div>
            </div>
          </div>
        );
      }
    },
    {
      key: 'requester_name',
      label: 'Requester',
      sortable: true,
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900">{value || 'N/A'}</div>
          <div className="text-sm text-gray-600">{row.requester_phone || ''}</div>
        </div>
      )
    },
    {
      key: 'material_items',
      label: 'Items',
      sortable: false,
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900">{value?.length || 0} items</div>
          <div className="text-sm text-gray-600">Qty: {row.quantity || 0} {row.unit || ''}</div>
        </div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (value, row) => (
        <div className="space-y-1">
          <Badge 
            variant={isOverdue(row.due_date, value) ? 'error' : getStatusColor(value)} 
            size="small"
          >
            {isOverdue(row.due_date, value) ? 'OVERDUE' : (value || 'pending').replace('_', ' ').toUpperCase()}
          </Badge>
          <div className="text-xs text-gray-500">{row.approver_name || 'Pending approval'}</div>
        </div>
      )
    },
    {
      key: 'due_date',
      label: 'Due Date',
      sortable: true,
      render: (value, row) => {
        if (!value) return <span className="text-gray-400">No due date</span>;
        const isLate = isOverdue(value, row.status);
        const date = new Date(value);
        
        return (
          <div className={`text-sm ${isLate ? 'text-red-600' : 'text-gray-900'}`}>
            <div className="font-medium">{date.toLocaleDateString()}</div>
            {row.due_time && (
              <div className="text-xs text-gray-500">{row.due_time}</div>
            )}
          </div>
        );
      }
    },
    {
      key: 'check_status',
      label: 'Check Status',
      sortable: true,
      render: (value, row) => {
        const isCheckedIn = row.checked_in === 1 || row.checked_in === true;
        const isCheckedOut = row.checked_out === 1 || row.checked_out === true;
        
        return (
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              {isCheckedIn ? (
                <Badge variant="success" size="small">
                  <i className="bi bi-check-circle mr-1"></i>
                  CHECKED IN
                </Badge>
              ) : (
                <Badge variant="secondary" size="small">
                  <i className="bi bi-circle mr-1"></i>
                  NOT CHECKED IN
                </Badge>
              )}
            </div>
            
            {isCheckedOut && (
              <div className="flex items-center space-x-2">
                <Badge variant="warning" size="small">
                  <i className="bi bi-arrow-up-circle mr-1"></i>
                  CHECKED OUT
                </Badge>
              </div>
            )}
            
            {/* Action Buttons */}
            {canCheckOut(row) && (
              <button
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    const result = await handleCheckOut(row);
                    if (result.success) {
                      alert(result.message);
                    }
                  } catch (error) {
                    alert(error.message);
                  }
                }}
                className="text-xs bg-blue-500 hover:bg-blue-600 text-white px-2 py-1 rounded-md transition-colors duration-200 flex items-center space-x-1"
                title="Check Out Material"
              >
                <i className="bi bi-arrow-up-circle"></i>
                <span>Check Out</span>
              </button>
            )}
            
            {canCheckIn(row) && (
              <button
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    const result = await handleCheckIn(row);
                    if (result.success) {
                      alert(result.message);
                    }
                  } catch (error) {
                    alert(error.message);
                  }
                }}
                className="text-xs bg-green-500 hover:bg-green-600 text-white px-2 py-1 rounded-md transition-colors duration-200 flex items-center space-x-1"
                title="Check In Material"
              >
                <i className="bi bi-arrow-down-circle"></i>
                <span>Check In</span>
              </button>
            )}
            
            {/* Timestamps */}
            {row.checked_in_at && (
              <div className="text-xs text-gray-500">
                In: {new Date(row.checked_in_at).toLocaleDateString()}
              </div>
            )}
            {row.checked_out_at && (
              <div className="text-xs text-gray-500">
                Out: {new Date(row.checked_out_at).toLocaleDateString()}
              </div>
            )}
          </div>
        );
      }
    },
    {
      key: 'created_at',
      label: 'Created',
      sortable: true,
      render: (value) => {
        if (!value) return <span className="text-gray-400">N/A</span>;
        const date = new Date(value);
        return (
          <div className="text-sm text-gray-900">
            <div className="font-medium">{date.toLocaleDateString()}</div>
            <div className="text-xs text-gray-500">{date.toLocaleTimeString()}</div>
          </div>
        );
      }
    }
  ];

  const rowActions = [
    {
      icon: 'bi bi-eye',
      label: 'View Details',
      onClick: (row) => {
        setSelectedMaterial(row);
        setShowDetailPanel(true);
      }
    },
    {
      icon: 'bi bi-qr-code',
      label: 'View QR Code',
      onClick: (row) => {
        setSelectedMaterial(row);
        setShowDetailPanel(true);
      }
    },
    {
      icon: 'bi bi-arrow-up-circle',
      label: 'Check Out',
      onClick: async (row) => {
        try {
          const result = await handleCheckOut(row);
          if (result.success) {
            alert(result.message);
          }
        } catch (error) {
          alert(error.message);
        }
      },
      variant: 'info',
      condition: (row) => canCheckOut(row)
    },
    {
      icon: 'bi bi-arrow-down-circle',
      label: 'Check In',
      onClick: async (row) => {
        try {
          const result = await handleCheckIn(row);
          if (result.success) {
            alert(result.message);
          }
        } catch (error) {
          alert(error.message);
        }
      },
      variant: 'success',
      condition: (row) => canCheckIn(row)
    }
  ];

  const bulkActions = [
    {
      key: 'bulk_checkout',
      label: 'Check Out Selected',
      icon: 'bi bi-arrow-up-circle',
      variant: 'info'
    },
    {
      key: 'bulk_checkin',
      label: 'Check In Selected',
      icon: 'bi bi-arrow-down-circle',
      variant: 'success'
    },
    {
      key: 'export',
      label: 'Export Selected',
      icon: 'bi bi-download'
    },
    {
      key: 'print_qr',
      label: 'Print QR Codes',
      icon: 'bi bi-printer'
    }
  ];

  const handleBulkAction = async (action, selectedIds) => {
    console.log('Bulk action:', action, 'on materials:', selectedIds);
    
    if (selectedIds.length === 0) {
      alert('Please select materials first.');
      return;
    }
    
    if (action === 'bulk_checkout') {
      const selectedMaterials = materials.filter(m => selectedIds.includes(m.id));
      const eligibleMaterials = selectedMaterials.filter(m => canCheckOut(m));
      
      if (eligibleMaterials.length === 0) {
        alert('No eligible materials selected for check-out. Materials must be approved and of dispensing or gust type.');
        return;
      }
      
      const ineligibleCount = selectedMaterials.length - eligibleMaterials.length;
      let confirmMessage = `Check out ${eligibleMaterials.length} materials?`;
      if (ineligibleCount > 0) {
        confirmMessage += ` (${ineligibleCount} materials are not eligible and will be skipped)`;
      }
      
      if (confirm(confirmMessage)) {
        let successCount = 0;
        let errorCount = 0;
        
        for (const material of eligibleMaterials) {
          try {
            await handleCheckOut(material);
            successCount++;
          } catch (error) {
            console.error('Error checking out material:', material.id, error);
            errorCount++;
          }
        }
        
        if (successCount > 0) {
          alert(`Successfully checked out ${successCount} materials.${errorCount > 0 ? ` ${errorCount} materials failed.` : ''}`);
        } else {
          alert('Failed to check out any materials.');
        }
      }
    } else if (action === 'bulk_checkin') {
      const selectedMaterials = materials.filter(m => selectedIds.includes(m.id));
      const eligibleMaterials = selectedMaterials.filter(m => canCheckIn(m));
      
      if (eligibleMaterials.length === 0) {
        alert('No eligible materials selected for check-in. Materials must be approved and of entry or gust type.');
        return;
      }
      
      const ineligibleCount = selectedMaterials.length - eligibleMaterials.length;
      let confirmMessage = `Check in ${eligibleMaterials.length} materials?`;
      if (ineligibleCount > 0) {
        confirmMessage += ` (${ineligibleCount} materials are not eligible and will be skipped)`;
      }
      
      if (confirm(confirmMessage)) {
        let successCount = 0;
        let errorCount = 0;
        
        for (const material of eligibleMaterials) {
          try {
            await handleCheckIn(material);
            successCount++;
          } catch (error) {
            console.error('Error checking in material:', material.id, error);
            errorCount++;
          }
        }
        
        if (successCount > 0) {
          alert(`Successfully checked in ${successCount} materials.${errorCount > 0 ? ` ${errorCount} materials failed.` : ''}`);
        } else {
          alert('Failed to check in any materials.');
        }
      }
    } else if (action === 'export') {
      // Handle export functionality
      const selectedMaterials = materials.filter(m => selectedIds.includes(m.id));
      console.log('Exporting materials:', selectedMaterials);
      alert(`Exporting ${selectedMaterials.length} materials... (Feature coming soon)`);
    } else if (action === 'print_qr') {
      // Handle QR code printing
      const selectedMaterials = materials.filter(m => selectedIds.includes(m.id));
      const materialsWithQR = selectedMaterials.filter(m => m.qr_code);
      
      if (materialsWithQR.length === 0) {
        alert('No materials with QR codes selected.');
        return;
      }
      
      console.log('Printing QR codes for materials:', materialsWithQR);
      alert(`Printing QR codes for ${materialsWithQR.length} materials... (Feature coming soon)`);
    } else {
      // Handle other bulk actions
      console.log('Other bulk action:', action, 'on materials:', selectedIds);
      alert(`Action '${action}' is not implemented yet.`);
    }
  };

  const handleRowClick = (row) => {
    setSelectedMaterial(row);
    setShowDetailPanel(true);
  };

  const handleCloseDetail = () => {
    setShowDetailPanel(false);
    setSelectedMaterial(null);
  };

  const handleDownloadPDF = () => {
    if (!selectedMaterial) return;

    const materialType = getMaterialType(selectedMaterial);
    const isEntry = materialType === 'entry';
    const materialTitle = isEntry ? 'Material Entry Application' : 'Material Dispensing Application';
    const borderColor = isEntry ? '#059669' : '#2563eb';
    const titleColor = isEntry ? '#047857' : '#1e40af';
    const typeLabel = isEntry ? 'ENTRY' : 'DISPENSE';
    const typeBgColor = isEntry ? '#d1fae5' : '#dbeafe';
    const typeTextColor = isEntry ? '#065f46' : '#1e40af';

    // Create a hidden iframe for PDF generation
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentWindow.document;
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${typeLabel}_${selectedMaterial.tracking_number}</title>
          <style>
            @page {
              size: A4;
              margin: 15mm;
            }
            body {
              font-family: Arial, sans-serif;
              padding: 0;
              margin: 0;
              max-width: 100%;
            }
            .header {
              text-align: center;
              border-bottom: 3px solid ${borderColor};
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .header h1 {
              color: ${titleColor};
              margin: 0 0 10px 0;
            }
            .type-badge {
              display: inline-block;
              background-color: ${typeBgColor};
              color: ${typeTextColor};
              padding: 6px 16px;
              border-radius: 20px;
              font-size: 14px;
              font-weight: bold;
              margin-bottom: 10px;
            }
            .tracking {
              font-size: 18px;
              color: ${borderColor};
              font-weight: bold;
            }
            .section {
              margin-bottom: 25px;
              border: 1px solid #e5e7eb;
              padding: 15px;
              border-radius: 8px;
              page-break-inside: avoid;
            }
            .section h2 {
              color: #1f2937;
              font-size: 16px;
              margin: 0 0 15px 0;
              border-bottom: 2px solid #e5e7eb;
              padding-bottom: 8px;
            }
            .info-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 15px;
            }
            .info-item {
              margin-bottom: 10px;
            }
            .info-label {
              font-weight: bold;
              color: #6b7280;
              font-size: 12px;
              text-transform: uppercase;
              margin-bottom: 4px;
            }
            .info-value {
              color: #1f2937;
              font-size: 14px;
            }
            .status-badge {
              display: inline-block;
              padding: 4px 12px;
              border-radius: 12px;
              font-size: 12px;
              font-weight: bold;
              text-transform: uppercase;
            }
            .status-pending {
              background-color: #fef3c7;
              color: #92400e;
            }
            .status-approved {
              background-color: #d1fae5;
              color: #065f46;
            }
            .status-in_transit {
              background-color: #dbeafe;
              color: #1e40af;
            }
            .item-list {
              list-style: none;
              padding: 0;
            }
            .item {
              background-color: #f9fafb;
              padding: 12px;
              margin-bottom: 10px;
              border-radius: 6px;
              border-left: 4px solid #2563eb;
              page-break-inside: avoid;
            }
            .item-name {
              font-weight: bold;
              color: #1f2937;
              margin-bottom: 5px;
            }
            .item-details {
              color: #6b7280;
              font-size: 13px;
            }
            .qr-code {
              text-align: center;
              margin: 20px 0;
              page-break-inside: avoid;
            }
            .qr-code img {
              max-width: 200px;
              border: 2px solid #e5e7eb;
              padding: 10px;
              border-radius: 8px;
            }
            .footer {
              margin-top: 40px;
              padding-top: 20px;
              border-top: 2px solid #e5e7eb;
              text-align: center;
              color: #6b7280;
              font-size: 12px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${materialTitle}</h1>
            <div class="type-badge">${typeLabel}</div>
            <div class="tracking">Tracking Number: ${selectedMaterial.tracking_number || 'N/A'}</div>
            <div style="margin-top: 10px; color: #6b7280;">
              Material ID: ${selectedMaterial.id?.substring(0, 8)}...
            </div>
          </div>

          <div class="section">
            <h2>Status & Tracking Information</h2>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Status</div>
                <div class="info-value">
                  <span class="status-badge status-${selectedMaterial.status || 'pending'}">
                    ${(selectedMaterial.status || 'pending').replace('_', ' ').toUpperCase()}
                  </span>
                </div>
              </div>
              <div class="info-item">
                <div class="info-label">Created Date</div>
                <div class="info-value">${new Date(selectedMaterial.created_at).toLocaleString()}</div>
              </div>
            </div>
          </div>

          <div class="section">
            <h2>${isEntry ? 'Entry Gate Pass QR Code' : 'Dispensing Gate Pass QR Code'}</h2>
            <div class="qr-code">
              ${selectedMaterial.qr_code ? `
                <img src="${selectedMaterial.qr_code}" alt="${typeLabel} QR Code" />
                <p style="margin-top: 10px; color: #6b7280;">Scan for ${isEntry ? 'entry' : 'dispensing'} verification</p>
              ` : `
                <p style="color: #9ca3af; font-size: 14px;">QR Code not generated yet</p>
                <p style="color: #d1d5db; font-size: 12px;">QR code will be available after registration</p>
              `}
            </div>
          </div>

          <div class="section">
            <h2>Basic Information</h2>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Company Name</div>
                <div class="info-value">${selectedMaterial.company_name || selectedMaterial.material_name || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Vehicle Plate Number</div>
                <div class="info-value">${selectedMaterial.vehicle_plate_no || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Due Date</div>
                <div class="info-value">
                  ${selectedMaterial.due_date ? new Date(selectedMaterial.due_date).toLocaleDateString() : 'No due date'}
                  ${selectedMaterial.due_time ? ` at ${selectedMaterial.due_time}` : ''}
                </div>
              </div>
              <div class="info-item">
                <div class="info-label">Total Quantity</div>
                <div class="info-value">${selectedMaterial.quantity || 0} ${selectedMaterial.unit || 'items'}</div>
              </div>
            </div>
          </div>

          ${selectedMaterial.material_items && selectedMaterial.material_items.length > 0 ? `
          <div class="section">
            <h2>Material Items (${selectedMaterial.material_items.length})</h2>
            <ul class="item-list">
              ${selectedMaterial.material_items.map((item, index) => `
                <li class="item">
                  <div class="item-name">${index + 1}. ${item.item_name}</div>
                  <div class="item-details">
                    Quantity: <strong>${item.quantity} ${item.measurement}</strong>
                    ${item.is_returnable === 1 ? ' • <span style="color: #059669;">Returnable</span>' : ''}
                    ${item.is_non_returnable === 1 ? ' • <span style="color: #d97706;">Non-Returnable</span>' : ''}
                  </div>
                  ${item.description ? `<div class="item-details" style="margin-top: 5px;">${item.description}</div>` : ''}
                </li>
              `).join('')}
            </ul>
          </div>
          ` : ''}

          <div class="section">
            <h2>Stakeholder Information</h2>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Requester Name</div>
                <div class="info-value">${selectedMaterial.requester_name || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Requester Phone</div>
                <div class="info-value">${selectedMaterial.requester_phone || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Internal Approver</div>
                <div class="info-value">${selectedMaterial.approver_name || 'Pending'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Approved By</div>
                <div class="info-value">${selectedMaterial.approved_by_name || 'Not yet approved'}</div>
              </div>
              ${selectedMaterial.notes ? `
              <div class="info-item" style="grid-column: 1 / -1;">
                <div class="info-label">Notes</div>
                <div class="info-value">${selectedMaterial.notes}</div>
              </div>
              ` : ''}
            </div>
          </div>

          ${selectedMaterial.tenant_name ? `
          <div class="section">
            <h2>Tenant Information</h2>
            <div class="info-item">
              <div class="info-label">Tenant</div>
              <div class="info-value">${selectedMaterial.tenant_name}</div>
            </div>
          </div>
          ` : ''}

          <div class="footer">
            <p>Ethiopian IT Park Corporation - VMMS</p>
            <p>Generated on ${new Date().toLocaleString()}</p>
          </div>
        </body>
      </html>
    `;

    iframeDoc.open();
    iframeDoc.write(printContent);
    iframeDoc.close();

    // Wait for content to load, then trigger print
    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      
      // Clean up after printing
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    }, 500);
  };

  // Server-side filtering is now handled in fetchMaterials function

  const handlePrintMaterial = () => {
    if (!selectedMaterial) return;

    // Create a print-friendly version of the material details
    const printWindow = window.open('', '_blank');
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Material Details - ${selectedMaterial.tracking_number}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
              max-width: 800px;
              margin: 0 auto;
            }
            .header {
              text-align: center;
              border-bottom: 3px solid #2563eb;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .header h1 {
              color: #1e40af;
              margin: 0 0 10px 0;
            }
            .tracking {
              font-size: 18px;
              color: #2563eb;
              font-weight: bold;
            }
            .section {
              margin-bottom: 25px;
              border: 1px solid #e5e7eb;
              padding: 15px;
              border-radius: 8px;
            }
            .section h2 {
              color: #1f2937;
              font-size: 16px;
              margin: 0 0 15px 0;
              border-bottom: 2px solid #e5e7eb;
              padding-bottom: 8px;
            }
            .info-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 15px;
            }
            .info-item {
              margin-bottom: 10px;
            }
            .info-label {
              font-weight: bold;
              color: #6b7280;
              font-size: 12px;
              text-transform: uppercase;
              margin-bottom: 4px;
            }
            .info-value {
              color: #1f2937;
              font-size: 14px;
            }
            .status-badge {
              display: inline-block;
              padding: 4px 12px;
              border-radius: 12px;
              font-size: 12px;
              font-weight: bold;
              text-transform: uppercase;
            }
            .status-pending {
              background-color: #fef3c7;
              color: #92400e;
            }
            .status-approved {
              background-color: #d1fae5;
              color: #065f46;
            }
            .status-in_transit {
              background-color: #dbeafe;
              color: #1e40af;
            }
            .item-list {
              list-style: none;
              padding: 0;
            }
            .item {
              background-color: #f9fafb;
              padding: 12px;
              margin-bottom: 10px;
              border-radius: 6px;
              border-left: 4px solid #2563eb;
            }
            .item-name {
              font-weight: bold;
              color: #1f2937;
              margin-bottom: 5px;
            }
            .item-details {
              color: #6b7280;
              font-size: 13px;
            }
            .qr-code {
              text-align: center;
              margin: 20px 0;
            }
            .qr-code img {
              max-width: 200px;
              border: 2px solid #e5e7eb;
              padding: 10px;
              border-radius: 8px;
            }
            .footer {
              margin-top: 40px;
              padding-top: 20px;
              border-top: 2px solid #e5e7eb;
              text-align: center;
              color: #6b7280;
              font-size: 12px;
            }
            @media print {
              body {
                padding: 0;
              }
              .no-print {
                display: none;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Material Dispense Application</h1>
            <div class="tracking">Tracking Number: ${selectedMaterial.tracking_number || 'N/A'}</div>
            <div style="margin-top: 10px; color: #6b7280;">
              Material ID: ${selectedMaterial.id?.substring(0, 8)}...
            </div>
          </div>

          <div class="section">
            <h2>Status & Tracking Information</h2>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Status</div>
                <div class="info-value">
                  <span class="status-badge status-${selectedMaterial.status || 'pending'}">
                    ${(selectedMaterial.status || 'pending').replace('_', ' ').toUpperCase()}
                  </span>
                </div>
              </div>
              <div class="info-item">
                <div class="info-label">Created Date</div>
                <div class="info-value">${new Date(selectedMaterial.created_at).toLocaleString()}</div>
              </div>
            </div>
          </div>

          ${selectedMaterial.qr_code ? `
          <div class="section">
            <h2>QR Code for Gate Pass</h2>
            <div class="qr-code">
              <img src="${selectedMaterial.qr_code}" alt="QR Code" />
            </div>
          </div>
          ` : ''}

          <div class="section">
            <h2>Basic Information</h2>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Company Name</div>
                <div class="info-value">${selectedMaterial.company_name || selectedMaterial.material_name || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Vehicle Plate Number</div>
                <div class="info-value">${selectedMaterial.vehicle_plate_no || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Due Date</div>
                <div class="info-value">
                  ${selectedMaterial.due_date ? new Date(selectedMaterial.due_date).toLocaleDateString() : 'No due date'}
                  ${selectedMaterial.due_time ? ` at ${selectedMaterial.due_time}` : ''}
                </div>
              </div>
              <div class="info-item">
                <div class="info-label">Total Quantity</div>
                <div class="info-value">${selectedMaterial.quantity || 0} ${selectedMaterial.unit || 'items'}</div>
              </div>
            </div>
          </div>

          ${selectedMaterial.material_items && selectedMaterial.material_items.length > 0 ? `
          <div class="section">
            <h2>Material Items (${selectedMaterial.material_items.length})</h2>
            <ul class="item-list">
              ${selectedMaterial.material_items.map((item, index) => `
                <li class="item">
                  <div class="item-name">${index + 1}. ${item.item_name}</div>
                  <div class="item-details">
                    Quantity: <strong>${item.quantity} ${item.measurement}</strong>
                    ${item.is_returnable === 1 ? ' • <span style="color: #059669;">Returnable</span>' : ''}
                    ${item.is_non_returnable === 1 ? ' • <span style="color: #d97706;">Non-Returnable</span>' : ''}
                  </div>
                  ${item.description ? `<div class="item-details" style="margin-top: 5px;">${item.description}</div>` : ''}
                </li>
              `).join('')}
            </ul>
          </div>
          ` : ''}

          <div class="section">
            <h2>Stakeholder Information</h2>
            <div class="info-grid">
              <div class="info-item">
                <div class="info-label">Requester Name</div>
                <div class="info-value">${selectedMaterial.requester_name || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Requester Phone</div>
                <div class="info-value">${selectedMaterial.requester_phone || 'N/A'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Internal Approver</div>
                <div class="info-value">${selectedMaterial.approver_name || 'Pending'}</div>
              </div>
              <div class="info-item">
                <div class="info-label">Approved By</div>
                <div class="info-value">${selectedMaterial.approved_by_name || 'Not yet approved'}</div>
              </div>
              ${selectedMaterial.notes ? `
              <div class="info-item" style="grid-column: 1 / -1;">
                <div class="info-label">Notes</div>
                <div class="info-value">${selectedMaterial.notes}</div>
              </div>
              ` : ''}
            </div>
          </div>

          ${selectedMaterial.tenant_name ? `
          <div class="section">
            <h2>Tenant Information</h2>
            <div class="info-item">
              <div class="info-label">Tenant</div>
              <div class="info-value">${selectedMaterial.tenant_name}</div>
            </div>
          </div>
          ` : ''}

          <div class="footer">
            <p>Ethiopian IT Park Corporation - VMMS</p>
            <p>Printed on ${new Date().toLocaleString()}</p>
          </div>

          <div class="no-print" style="text-align: center; margin-top: 30px; padding: 20px; background-color: #f9fafb; border-radius: 8px;">
            <p style="color: #6b7280; font-size: 13px; margin-bottom: 15px;">
              <strong>To save as PDF:</strong> Click "Print Document" below, then select "Save as PDF" or "Microsoft Print to PDF" as the printer destination.
            </p>
            <button onclick="window.print()" style="padding: 12px 24px; background-color: #2563eb; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              <span style="margin-right: 8px;">🖨️</span> Print Document / Save as PDF
            </button>
            <button onclick="window.close()" style="padding: 12px 24px; background-color: #6b7280; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500; margin-left: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
              Close Window
            </button>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  // Render Material Detail Panel
  const renderDetailPanel = () => {
    if (!selectedMaterial) return null;

    const materialType = getMaterialType(selectedMaterial);
    const isEntry = materialType === 'entry';
    const headerGradient = isEntry 
      ? 'bg-gradient-to-r from-green-600 to-emerald-600' 
      : 'bg-gradient-to-r from-blue-600 to-purple-600';
    const materialTitle = isEntry 
      ? 'Material Entry Details' 
      : 'Material Dispensing Details';

    return (
      <div className="fixed top-0 right-0 h-full w-2/3 max-w-2xl bg-gray-900 bg-opacity-20 z-50 p-0">
        <div className="bg-white h-full rounded-l-2xl shadow-2xl w-full overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-[linear-gradient(100deg,rgb(22,40,79)_2%,rgb(12,124,146)_100%)] text-white p-6 flex justify-between items-start">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <h2 className="text-2xl font-bold">{materialTitle}</h2>
                {isEntry ? (
                  <div className="flex items-center space-x-1 bg-white bg-opacity-20 px-3 py-1 rounded-full">
                    <i className="bi bi-arrow-down-circle"></i>
                    <span className="text-sm font-semibold">ENTRY</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-1 bg-white bg-opacity-20 px-3 py-1 rounded-full">
                    <i className="bi bi-arrow-up-circle"></i>
                    <span className="text-sm font-semibold">DISPENSE</span>
                  </div>
                )}
              </div>
              <p className={isEntry ? 'text-green-100' : 'text-blue-100'}>
                Tracking: {selectedMaterial.tracking_number}
              </p>
            </div>
            <button
              onClick={handleCloseDetail}
              className="text-white hover:bg-white hover:bg-opacity-20 rounded-lg p-2 transition-colors"
            >
              <i className="bi bi-x-lg text-2xl"></i>
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="space-y-6">
              {/* Status and Tracking */}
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

              {/* QR Code */}
              <Card className={`p-4 ${isEntry ? 'bg-green-50 border-green-200' : 'bg-blue-50 border-blue-200'}`}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-900">
                    {isEntry ? 'Entry Gate Pass QR Code' : 'Dispensing Gate Pass QR Code'}
                  </h3>
                  {isEntry ? (
                    <Badge variant="success" size="small">
                      <i className="bi bi-arrow-down-circle mr-1"></i>
                      ENTRY
                    </Badge>
                  ) : (
                    <Badge variant="info" size="small">
                      <i className="bi bi-arrow-up-circle mr-1"></i>
                      DISPENSE
                    </Badge>
                  )}
                </div>
                <div className="flex justify-center">
                  {selectedMaterial.qr_code ? (
                    <div className="text-center">
                      <img 
                        src={selectedMaterial.qr_code} 
                        alt={`${isEntry ? 'Entry' : 'Dispensing'} QR Code`} 
                        className="w-48 h-48 border-4 border-gray-200 rounded-lg shadow-md" 
                      />
                      <p className="text-sm text-gray-600 mt-2">
                        Scan for {isEntry ? 'entry' : 'dispensing'} verification
                      </p>
                      {selectedMaterial.status === 'pending' && (
                        <div className="mt-2 p-2 bg-yellow-100 border border-yellow-300 rounded-lg">
                          <p className="text-xs text-yellow-700">
                            <i className="bi bi-exclamation-triangle mr-1"></i>
                            Pending approval - QR code ready for use upon approval
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <i className="bi bi-qr-code text-6xl text-gray-300 mb-3"></i>
                      <p className="text-sm text-gray-500">QR Code not generated yet</p>
                      <p className="text-xs text-gray-400 mt-1">
                        QR code will be available after registration
                      </p>
                    </div>
                  )}
                </div>
              </Card>

              {/* Basic Information */}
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

              {/* Material Items */}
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

              {/* Stakeholder Information */}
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

              {/* Tenant Information */}
              {selectedMaterial.tenant_name && (
                <Card className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Tenant Information</h3>
                  <div className="text-sm">
                    <label className="text-gray-600">Tenant</label>
                    <p className="font-medium text-gray-900">{selectedMaterial.tenant_name}</p>
                  </div>
                </Card>
              )}
            </div>
          </div>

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
                onClick={handleCloseDetail}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors flex items-center"
              >
                <i className="bi bi-x mr-2"></i>
                Close
              </button>
              <button
                onClick={handleDownloadPDF}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center"
              >
                <i className="bi bi-file-pdf mr-2"></i>
                Download as PDF
              </button>
              <button
                onClick={handlePrintMaterial}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
              >
                <i className="bi bi-printer mr-2"></i>
                Print Material Details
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
            <h1 className="text-3xl font-bold text-gray-900">Materials Management</h1>
            <p className="text-gray-600 mt-2">Track and manage all materials in the system</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => navigate('/materials/scan')}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
            >
              <i className="bi bi-qr-code-scan"></i>
              <span>Scan QR</span>
            </button>
            <button
              onClick={() => navigate('/materials/import')}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
            >
              <i className="bi bi-upload"></i>
              <span>Import</span>
            </button>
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-6 mb-8">
        <Card className="p-6">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-600">Total</p>
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          </div>
        </Card>

        <Card className="p-6">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-600">Pending</p>
            <p className="text-2xl font-bold text-orange-600">{stats.pending}</p>
          </div>
        </Card>

        <Card className="p-6">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-600">Approved</p>
            <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
          </div>
        </Card>

        <Card className="p-6">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-600">In Transit</p>
            <p className="text-2xl font-bold text-blue-600">{stats.in_transit}</p>
          </div>
        </Card>

        <Card className="p-6">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-600">Delivered</p>
            <p className="text-2xl font-bold text-green-600">{stats.delivered}</p>
          </div>
        </Card>

        <Card className="p-6">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-600">Overdue</p>
            <p className="text-2xl font-bold text-red-600">{stats.overdue}</p>
          </div>
        </Card>
      </div>

      {/* Material Type Tabs */}
      <Card className="p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Material Type Filter</h3>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <i className="bi bi-info-circle"></i>
            <span>Filter materials by entry or dispensing type</span>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setFilterMaterialType('all')}
            className={`px-6 py-3 rounded-lg font-medium transition-all flex items-center space-x-2 ${
              filterMaterialType === 'all'
                ? 'bg-gray-900 text-white shadow-lg'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <i className="bi bi-grid-3x3"></i>
            <span>All Materials</span>
            <Badge variant={filterMaterialType === 'all' ? 'light' : 'secondary'} size="small">
              {stats.total}
            </Badge>
          </button>

          <button
            onClick={() => setFilterMaterialType('entry')}
            className={`px-6 py-3 rounded-lg font-medium transition-all flex items-center space-x-2 ${
              filterMaterialType === 'entry'
                ? 'bg-green-600 text-white shadow-lg'
                : 'bg-green-50 text-green-700 hover:bg-green-100'
            }`}
          >
            <i className="bi bi-arrow-down-circle"></i>
            <span>Entry Materials</span>
            <Badge variant={filterMaterialType === 'entry' ? 'light' : 'success'} size="small">
              {stats.entry}
            </Badge>
          </button>

          <button
            onClick={() => setFilterMaterialType('dispensing')}
            className={`px-6 py-3 rounded-lg font-medium transition-all flex items-center space-x-2 ${
              filterMaterialType === 'dispensing'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
          >
            <i className="bi bi-arrow-up-circle"></i>
            <span>Dispensing Materials</span>
            <Badge variant={filterMaterialType === 'dispensing' ? 'light' : 'info'} size="small">
              {stats.dispensing}
            </Badge>
          </button>
        </div>

        {/* Material Type Legend */}
        <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <i className="bi bi-arrow-down-circle text-green-600"></i>
              </div>
              <div>
                <p className="font-semibold text-gray-900">Entry Materials</p>
                <p className="text-gray-600">Materials being brought into the facility by tenants or suppliers</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <i className="bi bi-arrow-up-circle text-blue-600"></i>
              </div>
              <div>
                <p className="font-semibold text-gray-900">Dispensing Materials</p>
                <p className="text-gray-600">Materials being dispensed, checked out, or leaving the facility</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Data Table */}
      <DataTable
        data={materials}
        columns={columns}
        loading={loading}
        error={error}
        pagination={{
          enabled: true,
          currentPage: currentPage,
          totalPages: totalPages,
          totalItems: totalItems,
          itemsPerPage: itemsPerPage,
          onPageChange: handlePageChange,
          onItemsPerPageChange: handleItemsPerPageChange,
          showPageSizeSelector: true,
          pageSizeOptions: [10, 25, 50, 100]
        }}
        search={true}
        bulkActions={bulkActions}
        rowActions={rowActions}
        onRowClick={handleRowClick}
        onBulkAction={handleBulkAction}
        className="shadow-lg"
      />

      {/* Material Detail Panel */}
      {showDetailPanel && renderDetailPanel()}
    </div>
  );
});

export default MaterialsList;
