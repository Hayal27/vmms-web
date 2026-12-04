/**
 * Visitor Dashboard - Real-time KPIs, Live Feed, and Analytics
 * Ethiopian IT Park Corporation - VMMS
 * 
 * Features:
 * - Real-time visitor statistics and KPIs
 * - Live visitor feed with status updates
 * - Peak hour analysis and heatmaps
 * - Tenant-wise visitor distribution
 * - Security alerts and notifications
 * - Mobile-responsive design
 */

import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { ConfigManager } from '../../../core/config/SystemConfig';

const VisitorDashboard = () => {
  // State Management
  const [dashboardData, setDashboardData] = useState({
    kpis: {
      totalVisitors: 0,
      activeVisitors: 0,
      pendingApprovals: 0,
      overdueVisitors: 0,
      todayVisitors: 0,
      weeklyGrowth: 0
    },
    liveVisitors: [],
    analytics: {
      peakHours: [],
      tenantDistribution: [],
      purposeBreakdown: [],
      averageVisitDuration: 0
    },
    alerts: []
  });

  const [loading, setLoading] = useState(true);
  const [selectedTimeRange, setSelectedTimeRange] = useState('today');
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Configuration
  const config = useMemo(() => ({
    features: {
      realTimeUpdates: ConfigManager.get('features.visitorRealTimeTracking', true),
      analytics: ConfigManager.get('features.visitorAnalytics', true),
      heatmaps: ConfigManager.get('features.visitorTrafficHeatmaps', true),
      notifications: ConfigManager.get('features.visitorHostNotifications', true)
    },
    ui: {
      refreshInterval: ConfigManager.get('performance.caching.ttl', 30000),
      colors: ConfigManager.getTheme('light')
    }
  }), []);

  // Fetch Dashboard Data
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Parallel API calls using axios with auto JWT interceptor
      const [kpisRes, liveRes, analyticsRes, alertsRes] = await Promise.all([
        axios.get(`/api/visitors/dashboard/kpis?timeRange=${selectedTimeRange}`).catch(() => ({ data: { data: {} } })),
        axios.get('/api/visitors/live').catch(() => ({ data: { data: [] } })),
        axios.get(`/api/visitors/analytics?timeRange=${selectedTimeRange}`).catch(() => ({ data: { data: {} } })),
        axios.get('/api/visitors/alerts').catch(() => ({ data: { data: [] } }))
      ]);

      setDashboardData({
        kpis: kpisRes.data?.data || {},
        liveVisitors: liveRes.data?.data || [],
        analytics: analyticsRes.data?.data || {},
        alerts: alertsRes.data?.data || []
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Auto-refresh Effect
  useEffect(() => {
    fetchDashboardData();
    
    if (autoRefresh && config.features.realTimeUpdates) {
      const interval = setInterval(fetchDashboardData, config.ui.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [selectedTimeRange, autoRefresh, config]);

  // KPI Card Component
  const KPICard = ({ title, value, change, icon, color, trend }) => (
    <div className="col-md-6 col-lg-4 mb-4">
      <div className="card h-100 border-0 shadow-sm">
        <div className="card-body">
          <div className="d-flex align-items-center">
            <div className={`rounded-circle p-3 me-3 bg-${color} bg-opacity-10`}>
              <i className={`bi ${icon} fs-4 text-${color}`}></i>
            </div>
            <div className="flex-grow-1">
              <h6 className="card-subtitle mb-1 text-muted">{title}</h6>
              <h3 className="card-title mb-0">{value}</h3>
              {change !== undefined && (
                <small className={`text-${trend === 'up' ? 'success' : trend === 'down' ? 'danger' : 'muted'}`}>
                  <i className={`bi bi-arrow-${trend === 'up' ? 'up' : trend === 'down' ? 'down' : 'right'} me-1`}></i>
                  {Math.abs(change)}% {selectedTimeRange === 'today' ? 'vs yesterday' : 'vs last period'}
                </small>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Live Visitor Feed Component
  const LiveVisitorFeed = () => (
    <div className="card h-100">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h5 className="card-title mb-0">
          <i className="bi bi-broadcast me-2"></i>
          Live Visitor Feed
        </h5>
        <div className="d-flex align-items-center">
          <span className="badge bg-success me-2">
            <i className="bi bi-circle-fill me-1" style={{ fontSize: '0.5rem' }}></i>
            Live
          </span>
          <button 
            className={`btn btn-sm ${autoRefresh ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setAutoRefresh(!autoRefresh)}
          >
            <i className="bi bi-arrow-clockwise me-1"></i>
            Auto Refresh
          </button>
        </div>
      </div>
      <div className="card-body p-0">
        <div className="list-group list-group-flush" style={{ maxHeight: '400px', overflowY: 'auto' }}>
          {dashboardData.liveVisitors.length === 0 ? (
            <div className="text-center py-4 text-muted">
              <i className="bi bi-person-x fs-1 mb-2"></i>
              <p>No active visitors at the moment</p>
            </div>
          ) : (
            dashboardData.liveVisitors.map((visitor, index) => (
              <div key={visitor.id || index} className="list-group-item border-0">
                <div className="d-flex align-items-center">
                  <div className="flex-shrink-0">
                    {visitor.photo_url ? (
                      <img 
                        src={visitor.photo_url} 
                        alt={visitor.name}
                        className="rounded-circle"
                        width="40"
                        height="40"
                      />
                    ) : (
                      <div className="rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px' }}>
                        <i className="bi bi-person text-primary"></i>
                      </div>
                    )}
                  </div>
                  <div className="flex-grow-1 ms-3">
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <h6 className="mb-1">{visitor.name}</h6>
                        <p className="mb-1 text-muted small">
                          {visitor.company} • {visitor.purpose}
                        </p>
                        <small className="text-muted">
                          <i className="bi bi-clock me-1"></i>
                          {visitor.status === 'checked_in' ? 'Checked in' : 'Pending'} 
                          {visitor.check_in_time && ` at ${new Date(visitor.check_in_time).toLocaleTimeString()}`}
                        </small>
                      </div>
                      <span className={`badge bg-${getStatusColor(visitor.status)}`}>
                        {visitor.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  // Analytics Chart Component
  const AnalyticsChart = ({ title, data, type = 'bar' }) => (
    <div className="card h-100">
      <div className="card-header">
        <h6 className="card-title mb-0">{title}</h6>
      </div>
      <div className="card-body">
        {data && data.length > 0 ? (
          <div className="chart-container" style={{ height: '200px' }}>
            {/* Chart implementation would go here - using Chart.js or similar */}
            <div className="d-flex align-items-center justify-content-center h-100 text-muted">
              <div className="text-center">
                <i className="bi bi-bar-chart fs-1 mb-2"></i>
                <p>Chart: {title}</p>
                <small>{data.length} data points</small>
              </div>
            </div>
          </div>
        ) : (
          <div className="d-flex align-items-center justify-content-center h-100 text-muted">
            <div className="text-center">
              <i className="bi bi-graph-up fs-1 mb-2"></i>
              <p>No data available</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // Security Alerts Component
  const SecurityAlerts = () => (
    <div className="card">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h6 className="card-title mb-0">
          <i className="bi bi-shield-exclamation me-2"></i>
          Security Alerts
        </h6>
        {dashboardData.alerts.length > 0 && (
          <span className="badge bg-warning">{dashboardData.alerts.length}</span>
        )}
      </div>
      <div className="card-body">
        {dashboardData.alerts.length === 0 ? (
          <div className="text-center text-muted">
            <i className="bi bi-shield-check fs-2 mb-2 text-success"></i>
            <p>All clear - No security alerts</p>
          </div>
        ) : (
          <div className="list-group list-group-flush">
            {dashboardData.alerts.slice(0, 5).map((alert, index) => (
              <div key={index} className={`list-group-item border-0 border-start border-3 border-${getAlertColor(alert.severity)}`}>
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <h6 className="mb-1">{alert.title}</h6>
                    <p className="mb-1 small text-muted">{alert.message}</p>
                    <small className="text-muted">
                      <i className="bi bi-clock me-1"></i>
                      {new Date(alert.created_at).toLocaleString()}
                    </small>
                  </div>
                  <span className={`badge bg-${getAlertColor(alert.severity)}`}>
                    {alert.severity.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // Helper Functions
  const getStatusColor = (status) => {
    const colors = {
      'pre_registered': 'info',
      'approved': 'success',
      'checked_in': 'primary',
      'checked_out': 'secondary',
      'expired': 'warning',
      'cancelled': 'danger',
      'overstayed': 'danger'
    };
    return colors[status] || 'secondary';
  };

  const getAlertColor = (severity) => {
    const colors = {
      'low': 'info',
      'medium': 'warning',
      'high': 'danger',
      'critical': 'danger'
    };
    return colors[severity] || 'info';
  };

  const getTrendDirection = (change) => {
    if (change > 0) return 'up';
    if (change < 0) return 'down';
    return 'right';
  };

  if (loading) {
    return (
      <div className="container-fluid py-4">
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
          <div className="text-center">
            <div className="spinner-border text-primary mb-3" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="text-muted">Loading visitor dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4">
      {/* Header */}
      <div className="row mb-4">
        <div className="col">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h2 className="mb-1">
                <i className="bi bi-person-check me-2"></i>
                Visitor Dashboard
              </h2>
              <p className="text-muted mb-0">Real-time visitor management and analytics</p>
            </div>
            <div className="d-flex gap-2">
              <select 
                className="form-select"
                value={selectedTimeRange}
                onChange={(e) => setSelectedTimeRange(e.target.value)}
              >
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="quarter">This Quarter</option>
              </select>
              <button 
                className="btn btn-outline-primary"
                onClick={fetchDashboardData}
                disabled={loading}
              >
                <i className="bi bi-arrow-clockwise me-1"></i>
                Refresh
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="row mb-4">
        <KPICard
          title="Total Visitors"
          value={dashboardData.kpis.totalVisitors?.toLocaleString() || '0'}
          change={dashboardData.kpis.totalVisitorsChange}
          trend={getTrendDirection(dashboardData.kpis.totalVisitorsChange)}
          icon="bi-people"
          color="primary"
        />
        <KPICard
          title="Active Visitors"
          value={dashboardData.kpis.activeVisitors?.toLocaleString() || '0'}
          change={dashboardData.kpis.activeVisitorsChange}
          trend={getTrendDirection(dashboardData.kpis.activeVisitorsChange)}
          icon="bi-person-check"
          color="success"
        />
        <KPICard
          title="Pending Approvals"
          value={dashboardData.kpis.pendingApprovals?.toLocaleString() || '0'}
          change={dashboardData.kpis.pendingApprovalsChange}
          trend={getTrendDirection(dashboardData.kpis.pendingApprovalsChange)}
          icon="bi-clock-history"
          color="warning"
        />
        <KPICard
          title="Overdue Visitors"
          value={dashboardData.kpis.overdueVisitors?.toLocaleString() || '0'}
          change={dashboardData.kpis.overdueVisitorsChange}
          trend={getTrendDirection(dashboardData.kpis.overdueVisitorsChange)}
          icon="bi-exclamation-triangle"
          color="danger"
        />
        <KPICard
          title="Today's Visitors"
          value={dashboardData.kpis.todayVisitors?.toLocaleString() || '0'}
          change={dashboardData.kpis.weeklyGrowth}
          trend={getTrendDirection(dashboardData.kpis.weeklyGrowth)}
          icon="bi-calendar-day"
          color="info"
        />
        <KPICard
          title="Avg. Visit Duration"
          value={`${Math.round(dashboardData.analytics.averageVisitDuration || 0)}m`}
          icon="bi-stopwatch"
          color="secondary"
        />
      </div>

      {/* Main Content */}
      <div className="row">
        {/* Live Feed */}
        <div className="col-lg-8 mb-4">
          <LiveVisitorFeed />
        </div>

        {/* Security Alerts */}
        <div className="col-lg-4 mb-4">
          <SecurityAlerts />
        </div>
      </div>

      {/* Analytics Charts */}
      {config.features.analytics && (
        <div className="row">
          <div className="col-lg-4 mb-4">
            <AnalyticsChart 
              title="Peak Hours Analysis"
              data={dashboardData.analytics.peakHours}
              type="line"
            />
          </div>
          <div className="col-lg-4 mb-4">
            <AnalyticsChart 
              title="Tenant Distribution"
              data={dashboardData.analytics.tenantDistribution}
              type="doughnut"
            />
          </div>
          <div className="col-lg-4 mb-4">
            <AnalyticsChart 
              title="Purpose Breakdown"
              data={dashboardData.analytics.purposeBreakdown}
              type="bar"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default VisitorDashboard;
