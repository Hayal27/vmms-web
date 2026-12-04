import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ConfigManager } from '../../../core/config/SystemConfig';
import { useTheme } from '../../../shared/services/ThemeService';
import { Card } from '../../../shared/components/molecules';
import Badge from '../../../shared/components/atoms/Badge';

/**
 * Enterprise Tenant Dashboard
 * Comprehensive analytics and KPIs for tenant management
 */
const TenantDashboard = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getThemeClasses } = useTheme();
  
  // State Management
  const [tenant, setTenant] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState('30d');
  const [refreshing, setRefreshing] = useState(false);

  // Configuration
  const config = useMemo(() => ConfigManager.get('business.tenants.dashboard', {
    autoRefresh: true,
    refreshInterval: 30000, // 30 seconds
    kpis: {
      visitors: true,
      materials: true,
      approvals: true,
      users: true,
      revenue: false // Not needed for IT Park access control
    },
    charts: {
      visitorTrend: true,
      materialCategories: true,
      approvalStatus: true,
      activityHeatmap: true
    },
    realTime: {
      enabled: true,
      notifications: true,
      alerts: true
    }
  }), []);

  // Fetch tenant and dashboard data
  const fetchDashboardData = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      setRefreshing(!showLoading);
      setError(null);
      
      // Fetch tenant info and dashboard data in parallel
      const [tenantResponse, dashboardResponse] = await Promise.all([
        fetch(`/api/tenants/${id}`),
        fetch(`/api/tenants/${id}/dashboard?period=${period}`)
      ]);
      
      const tenantResult = await tenantResponse.json();
      const dashboardResult = await dashboardResponse.json();
      
      if (tenantResult.success && dashboardResult.success) {
        setTenant(tenantResult.data);
        setDashboardData(dashboardResult.data);
      } else {
        setError('Failed to load dashboard data');
      }
    } catch (err) {
      setError('Failed to load dashboard data');
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchDashboardData();
    }
  }, [id, period]);

  // Auto-refresh setup
  useEffect(() => {
    if (!config.autoRefresh) return;
    
    const interval = setInterval(() => {
      fetchDashboardData(false);
    }, config.refreshInterval);
    
    return () => clearInterval(interval);
  }, [config.autoRefresh, config.refreshInterval, id, period]);

  // Mock data for demonstration (replace with actual API data)
  const mockDashboardData = useMemo(() => ({
    kpis: {
      active_visitors: 12,
      period_visitors: 245,
      active_materials: 8,
      period_materials: 67,
      pending_approvals: 3,
      period_approvals: 89,
      total_users: 25,
      avg_approval_time: 2.4 // hours
    },
    charts: {
      visitor_trend: [
        { date: '2024-10-01', count: 8 },
        { date: '2024-10-02', count: 12 },
        { date: '2024-10-03', count: 15 },
        { date: '2024-10-04', count: 9 },
        { date: '2024-10-05', count: 18 },
        { date: '2024-10-06', count: 22 },
        { date: '2024-10-07', count: 14 }
      ],
      material_categories: [
        { category: 'IT Equipment', count: 28, percentage: 42 },
        { category: 'Office Supplies', count: 19, percentage: 28 },
        { category: 'Furniture', count: 12, percentage: 18 },
        { category: 'Documents', count: 8, percentage: 12 }
      ],
      approval_status: [
        { status: 'Approved', count: 89, percentage: 85 },
        { status: 'Pending', count: 12, percentage: 11 },
        { status: 'Rejected', count: 4, percentage: 4 }
      ]
    },
    recent_activities: [
      {
        id: 1,
        type: 'visitor_registered',
        title: 'New Visitor Registration',
        description: 'John Smith registered for tomorrow\'s meeting',
        timestamp: '2024-10-17T14:30:00Z',
        status: 'success'
      },
      {
        id: 2,
        type: 'material_approved',
        title: 'Material Request Approved',
        description: 'Dell Laptop shipment approved for delivery',
        timestamp: '2024-10-17T13:15:00Z',
        status: 'success'
      },
      {
        id: 3,
        type: 'approval_pending',
        title: 'Approval Required',
        description: 'High-value equipment request needs approval',
        timestamp: '2024-10-17T12:45:00Z',
        status: 'warning'
      }
    ],
    alerts: [
      {
        id: 1,
        type: 'warning',
        title: 'Visitor Capacity Alert',
        message: 'Approaching daily visitor limit (22/25)',
        timestamp: '2024-10-17T15:00:00Z'
      },
      {
        id: 2,
        type: 'info',
        title: 'Material Delivery Scheduled',
        message: '3 material deliveries scheduled for tomorrow',
        timestamp: '2024-10-17T14:00:00Z'
      }
    ]
  }), []);

  const displayData = dashboardData || mockDashboardData;

  if (loading) {
    return (
      <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-4`}>
        <div className="container-fluid">
          <div className="d-flex justify-content-center align-items-center" style={{ height: '60vh' }}>
            <div className="text-center">
              <div className="spinner-border text-primary mb-3" style={{ width: '3rem', height: '3rem' }}></div>
              <h5>Loading Dashboard...</h5>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-4`}>
        <div className="container-fluid">
          <div className="alert alert-danger">
            <i className="bi bi-exclamation-triangle me-2"></i>
            {error}
            <button 
              className="btn btn-outline-danger btn-sm ms-3"
              onClick={() => fetchDashboardData()}
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-4`}>
      <div className="container-fluid">
        {/* Header */}
        <div className="row mb-4">
          <div className="col">
            <div className="d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center">
                <button
                  onClick={() => navigate('/tenants')}
                  className="btn btn-outline-secondary me-3"
                >
                  <i className="bi bi-arrow-left"></i>
                </button>
                <div>
                  <h1 className="h3 mb-1">
                    {tenant?.name || 'Tenant Dashboard'}
                    {refreshing && (
                      <span className="spinner-border spinner-border-sm ms-2 text-primary"></span>
                    )}
                  </h1>
                  <p className="text-muted mb-0">
                    Real-time analytics and insights
                    <span className="ms-2">
                      <Badge variant="success" size="sm">Live</Badge>
                    </span>
                  </p>
                </div>
              </div>
              <div className="d-flex gap-2">
                <select
                  className="form-select"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  style={{ width: 'auto' }}
                >
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                </select>
                <button
                  onClick={() => fetchDashboardData(false)}
                  className="btn btn-outline-primary"
                  disabled={refreshing}
                >
                  <i className="bi bi-arrow-clockwise"></i>
                </button>
                <button
                  onClick={() => navigate(`/tenants/${id}`)}
                  className="btn btn-primary"
                >
                  <i className="bi bi-gear me-2"></i>
                  Manage
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Alerts */}
        {displayData.alerts && displayData.alerts.length > 0 && (
          <div className="row mb-4">
            <div className="col">
              {displayData.alerts.map(alert => (
                <div key={alert.id} className={`alert alert-${alert.type === 'warning' ? 'warning' : 'info'} alert-dismissible`}>
                  <i className={`bi ${alert.type === 'warning' ? 'bi-exclamation-triangle' : 'bi-info-circle'} me-2`}></i>
                  <strong>{alert.title}:</strong> {alert.message}
                  <button type="button" className="btn-close" data-bs-dismiss="alert"></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div className="row mb-4">
          <div className="col-xl-3 col-md-6 mb-3">
            <Card className="h-100 border-0 shadow-sm">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <h6 className="text-muted mb-1">Active Visitors</h6>
                    <h3 className="mb-0 text-primary">{displayData.kpis.active_visitors}</h3>
                    <small className="text-success">
                      <i className="bi bi-arrow-up me-1"></i>
                      {displayData.kpis.period_visitors} this period
                    </small>
                  </div>
                  <div className="bg-primary bg-opacity-10 rounded-circle p-3">
                    <i className="bi bi-people text-primary fs-4"></i>
                  </div>
                </div>
              </div>
            </Card>
          </div>
          
          <div className="col-xl-3 col-md-6 mb-3">
            <Card className="h-100 border-0 shadow-sm">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <h6 className="text-muted mb-1">Active Materials</h6>
                    <h3 className="mb-0 text-success">{displayData.kpis.active_materials}</h3>
                    <small className="text-success">
                      <i className="bi bi-arrow-up me-1"></i>
                      {displayData.kpis.period_materials} this period
                    </small>
                  </div>
                  <div className="bg-success bg-opacity-10 rounded-circle p-3">
                    <i className="bi bi-box text-success fs-4"></i>
                  </div>
                </div>
              </div>
            </Card>
          </div>
          
          <div className="col-xl-3 col-md-6 mb-3">
            <Card className="h-100 border-0 shadow-sm">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <h6 className="text-muted mb-1">Pending Approvals</h6>
                    <h3 className="mb-0 text-warning">{displayData.kpis.pending_approvals}</h3>
                    <small className="text-muted">
                      {displayData.kpis.period_approvals} completed this period
                    </small>
                  </div>
                  <div className="bg-warning bg-opacity-10 rounded-circle p-3">
                    <i className="bi bi-clock text-warning fs-4"></i>
                  </div>
                </div>
              </div>
            </Card>
          </div>
          
          <div className="col-xl-3 col-md-6 mb-3">
            <Card className="h-100 border-0 shadow-sm">
              <div className="card-body">
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <h6 className="text-muted mb-1">Avg Approval Time</h6>
                    <h3 className="mb-0 text-info">{displayData.kpis.avg_approval_time}h</h3>
                    <small className="text-success">
                      <i className="bi bi-arrow-down me-1"></i>
                      Improved efficiency
                    </small>
                  </div>
                  <div className="bg-info bg-opacity-10 rounded-circle p-3">
                    <i className="bi bi-speedometer text-info fs-4"></i>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Charts Row */}
        <div className="row mb-4">
          {/* Visitor Trend Chart */}
          <div className="col-lg-8 mb-3">
            <Card className="h-100">
              <div className="card-header">
                <h6 className="mb-0">Visitor Trend</h6>
              </div>
              <div className="card-body">
                <div className="row">
                  {displayData.charts.visitor_trend.map((item, index) => (
                    <div key={index} className="col">
                      <div className="text-center">
                        <div 
                          className="bg-primary rounded mb-2"
                          style={{ 
                            height: `${(item.count / 25) * 100}px`,
                            minHeight: '20px',
                            width: '100%'
                          }}
                        ></div>
                        <small className="text-muted">{new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' })}</small>
                        <div className="fw-bold">{item.count}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
          
          {/* Material Categories */}
          <div className="col-lg-4 mb-3">
            <Card className="h-100">
              <div className="card-header">
                <h6 className="mb-0">Material Categories</h6>
              </div>
              <div className="card-body">
                {displayData.charts.material_categories.map((category, index) => (
                  <div key={index} className="mb-3">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-muted">{category.category}</span>
                      <span className="fw-bold">{category.count}</span>
                    </div>
                    <div className="progress" style={{ height: '8px' }}>
                      <div 
                        className="progress-bar"
                        style={{ width: `${category.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="row">
          {/* Recent Activities */}
          <div className="col-lg-8 mb-3">
            <Card className="h-100">
              <div className="card-header">
                <h6 className="mb-0">Recent Activities</h6>
              </div>
              <div className="card-body">
                <div className="list-group list-group-flush">
                  {displayData.recent_activities.map(activity => (
                    <div key={activity.id} className="list-group-item border-0 px-0">
                      <div className="d-flex align-items-start">
                        <div className={`rounded-circle p-2 me-3 bg-${activity.status} bg-opacity-10`}>
                          <i className={`bi ${
                            activity.type === 'visitor_registered' ? 'bi-person-plus' :
                            activity.type === 'material_approved' ? 'bi-check-circle' :
                            'bi-exclamation-triangle'
                          } text-${activity.status}`}></i>
                        </div>
                        <div className="flex-grow-1">
                          <h6 className="mb-1">{activity.title}</h6>
                          <p className="mb-1 text-muted">{activity.description}</p>
                          <small className="text-muted">
                            {new Date(activity.timestamp).toLocaleString()}
                          </small>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
          
          {/* Approval Status */}
          <div className="col-lg-4 mb-3">
            <Card className="h-100">
              <div className="card-header">
                <h6 className="mb-0">Approval Status</h6>
              </div>
              <div className="card-body">
                {displayData.charts.approval_status.map((status, index) => (
                  <div key={index} className="d-flex align-items-center justify-content-between mb-3">
                    <div className="d-flex align-items-center">
                      <div 
                        className={`rounded-circle me-3 bg-${
                          status.status === 'Approved' ? 'success' :
                          status.status === 'Pending' ? 'warning' : 'danger'
                        }`}
                        style={{ width: '12px', height: '12px' }}
                      ></div>
                      <span>{status.status}</span>
                    </div>
                    <div className="text-end">
                      <div className="fw-bold">{status.count}</div>
                      <small className="text-muted">{status.percentage}%</small>
                    </div>
                  </div>
                ))}
                <hr />
                <div className="text-center">
                  <button 
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => navigate(`/tenants/${id}/approvals`)}
                  >
                    View All Approvals
                  </button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TenantDashboard;
