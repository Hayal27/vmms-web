import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_BASE_URL = (typeof import.meta !== 'undefined' && (import.meta.env?.VITE_API_BASE_URL || import.meta.env?.VITE_API_URL)) || 'http://localhost:5000/api';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, ArcElement, RadialLinearScale } from 'chart.js';
import { Bar, Line, Doughnut, Radar, Pie } from 'react-chartjs-2';
import '../../../assets/css/Dashboard.css';
import '../../../assets/css/Reports.css';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, ArcElement, RadialLinearScale);

const ReportsAnalytics = () => {
  const [analyticsData, setAnalyticsData] = useState({
    userGrowth: [],
    departmentStats: [],
    roleDistribution: [],
    monthlyRegistrations: [],
    userActivity: [],
    systemPerformance: [],
    securityMetrics: [],
    visitorStats: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateRange, setDateRange] = useState('last30days');
  const [selectedMetric, setSelectedMetric] = useState('users');
  const [activeChartFilter, setActiveChartFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchAnalyticsData();
  }, [dateRange]);

  const fetchAnalyticsData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Simulate API calls - replace with actual endpoints
      const [statsResponse, employeesResponse, visitorResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/employee-statistics`).catch(() => ({ data: { departmentStats: [], roleStats: [] } })),
        axios.get(`${API_BASE_URL}/employees`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE_URL}/visitor-statistics`).catch(() => ({ data: { visitorStats: [] } }))
      ]);

      // Process data for analytics
      const processedData = {
        userGrowth: generateUserGrowthData(),
        departmentStats: statsResponse.data.departmentStats || generateDepartmentData(),
        roleDistribution: statsResponse.data.roleStats || generateRoleData(),
        monthlyRegistrations: generateMonthlyData(),
        userActivity: generateActivityData(),
        systemPerformance: generateSystemPerformanceData(),
        securityMetrics: generateSecurityMetricsData(),
        visitorStats: visitorResponse.data.visitorStats || generateVisitorData()
      };

      setAnalyticsData(processedData);
    } catch (err) {
      console.error('Error fetching analytics data:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  // Generate sample data - replace with actual data processing
  const generateUserGrowthData = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return months.map((month, index) => ({
      month,
      users: Math.floor(Math.random() * 50) + 20 + (index * 5)
    }));
  };

  const generateMonthlyData = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    return months.map(month => ({
      month,
      registrations: Math.floor(Math.random() * 20) + 5,
      activations: Math.floor(Math.random() * 15) + 3
    }));
  };

  const generateActivityData = () => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map(day => ({
      day,
      logins: Math.floor(Math.random() * 100) + 20,
      actions: Math.floor(Math.random() * 200) + 50
    }));
  };

  const generateDepartmentData = () => [
    { department_name: 'Administration', employee_count: 25 },
    { department_name: 'Security', employee_count: 18 },
    { department_name: 'Maintenance', employee_count: 12 },
    { department_name: 'Reception', employee_count: 8 },
    { department_name: 'Management', employee_count: 5 }
  ];

  const generateRoleData = () => [
    { role_name: 'Admin', count: 15 },
    { role_name: 'Staff', count: 35 },
    { role_name: 'Security', count: 18 },
    { role_name: 'Manager', count: 8 }
  ];

  const generateSystemPerformanceData = () => {
    const hours = Array.from({ length: 24 }, (_, i) => `${i}:00`);
    return hours.map(hour => ({
      hour,
      cpu: Math.floor(Math.random() * 40) + 30,
      memory: Math.floor(Math.random() * 30) + 40,
      network: Math.floor(Math.random() * 50) + 20
    }));
  };

  const generateSecurityMetricsData = () => ({
    totalAlerts: Math.floor(Math.random() * 50) + 10,
    resolvedAlerts: Math.floor(Math.random() * 40) + 30,
    activeThreats: Math.floor(Math.random() * 5) + 1,
    securityScore: Math.floor(Math.random() * 20) + 80
  });

  const generateVisitorData = () => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map(day => ({
      day,
      visitors: Math.floor(Math.random() * 150) + 50,
      checkIns: Math.floor(Math.random() * 120) + 40,
      checkOuts: Math.floor(Math.random() * 110) + 35
    }));
  };

  // Refresh data function
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAnalyticsData();
    setTimeout(() => setRefreshing(false), 500);
  };

  // Chart configurations
  const userGrowthChartData = {
    labels: analyticsData.userGrowth.map(item => item.month),
    datasets: [
      {
        label: 'User Growth',
        data: analyticsData.userGrowth.map(item => item.users),
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.4
      }
    ]
  };

  const departmentChartData = {
    labels: analyticsData.departmentStats.map(dept => dept.department_name),
    datasets: [
      {
        label: 'Employees by Department',
        data: analyticsData.departmentStats.map(dept => dept.employee_count),
        backgroundColor: [
          'rgba(255, 99, 132, 0.8)',
          'rgba(54, 162, 235, 0.8)',
          'rgba(255, 205, 86, 0.8)',
          'rgba(75, 192, 192, 0.8)',
          'rgba(153, 102, 255, 0.8)',
          'rgba(255, 159, 64, 0.8)'
        ]
      }
    ]
  };

  const activityChartData = {
    labels: analyticsData.userActivity.map(item => item.day),
    datasets: [
      {
        label: 'Daily Logins',
        data: analyticsData.userActivity.map(item => item.logins),
        backgroundColor: 'rgba(54, 162, 235, 0.8)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1
      }
    ]
  };

  const systemPerformanceChartData = {
    labels: analyticsData.systemPerformance.slice(0, 12).map(item => item.hour),
    datasets: [
      {
        label: 'CPU Usage (%)',
        data: analyticsData.systemPerformance.slice(0, 12).map(item => item.cpu),
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgba(255, 99, 132, 0.2)',
        tension: 0.4
      },
      {
        label: 'Memory Usage (%)',
        data: analyticsData.systemPerformance.slice(0, 12).map(item => item.memory),
        borderColor: 'rgb(54, 162, 235)',
        backgroundColor: 'rgba(54, 162, 235, 0.2)',
        tension: 0.4
      }
    ]
  };

  const visitorChartData = {
    labels: analyticsData.visitorStats.map(item => item.day),
    datasets: [
      {
        label: 'Visitors',
        data: analyticsData.visitorStats.map(item => item.visitors),
        backgroundColor: 'rgba(153, 102, 255, 0.8)',
        borderColor: 'rgba(153, 102, 255, 1)',
        borderWidth: 2
      },
      {
        label: 'Check-ins',
        data: analyticsData.visitorStats.map(item => item.checkIns),
        backgroundColor: 'rgba(75, 192, 192, 0.8)',
        borderColor: 'rgba(75, 192, 192, 1)',
        borderWidth: 2
      }
    ]
  };

  const securityRadarData = {
    labels: ['Access Control', 'Threat Detection', 'Incident Response', 'Compliance', 'Monitoring', 'Recovery'],
    datasets: [
      {
        label: 'Security Score',
        data: [85, 92, 78, 88, 95, 82],
        backgroundColor: 'rgba(255, 99, 132, 0.2)',
        borderColor: 'rgba(255, 99, 132, 1)',
        borderWidth: 2,
        pointBackgroundColor: 'rgba(255, 99, 132, 1)',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: 'rgba(255, 99, 132, 1)'
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Analytics Overview'
      }
    }
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p style={{ marginTop: '1rem' }}>Loading analytics data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-container">
        <div className="error-container">
          <i className="bi bi-exclamation-triangle-fill" style={{ fontSize: '2rem', marginBottom: '1rem' }}></i>
          <h3>Error Loading Data</h3>
          <p>{error}</p>
          <button onClick={handleRefresh} className="btn btn-primary">
            <i className="bi bi-arrow-clockwise"></i>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="reports-analytics">
      {/* Header Section */}
      <div className="analytics-header">
        <div>
          <h1 className="analytics-title">Reports & Analytics</h1>
          <p className="analytics-subtitle">Comprehensive insights and performance metrics</p>
        </div>
        <div className="analytics-controls">
          <select 
            className="date-range-selector"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
          >
            <option value="last7days">Last 7 Days</option>
            <option value="last30days">Last 30 Days</option>
            <option value="last90days">Last 90 Days</option>
            <option value="lastyear">Last Year</option>
          </select>
          <button 
            onClick={handleRefresh} 
            className={`refresh-btn ${refreshing ? 'spinning' : ''}`}
            disabled={refreshing}
          >
            <i className="bi bi-arrow-clockwise"></i>
          </button>
          <button className="export-btn">
            <i className="bi bi-download"></i>
            Export Report
          </button>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="metrics-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <h3 className="stat-card-title">Total Users</h3>
            <div className="stat-card-icon">
              <i className="bi bi-people"></i>
            </div>
          </div>
          <div className="stat-card-value">1,234</div>
          <div className="stat-card-change positive">
            <i className="bi bi-arrow-up"></i>
            <span>+12% vs last month</span>
          </div>
        </div>

        <div className="stat-card success slide-up">
          <div className="stat-card-header">
            <h3 className="stat-card-title">Active Sessions</h3>
            <div className="stat-card-icon">
              <i className="bi bi-activity"></i>
            </div>
          </div>
          <div className="stat-card-value">856</div>
          <div className="stat-card-change positive">
            <i className="bi bi-arrow-up"></i>
            <span>+8% vs last month</span>
          </div>
        </div>

        <div className="stat-card warning slide-up">
          <div className="stat-card-header">
            <h3 className="stat-card-title">New Registrations</h3>
            <div className="stat-card-icon">
              <i className="bi bi-person-plus"></i>
            </div>
          </div>
          <div className="stat-card-value">89</div>
          <div className="stat-card-change positive">
            <i className="bi bi-arrow-up"></i>
            <span>+15% this month</span>
          </div>
        </div>

        <div className="stat-card info slide-up">
          <div className="stat-card-header">
            <h3 className="stat-card-title">Avg. Session Time</h3>
            <div className="stat-card-icon">
              <i className="bi bi-clock"></i>
            </div>
          </div>
          <div className="stat-card-value">24m</div>
          <div className="stat-card-change positive">
            <i className="bi bi-arrow-up"></i>
            <span>+5% vs last month</span>
          </div>
        </div>

        <div className="stat-card slide-up">
          <div className="stat-card-header">
            <h3 className="stat-card-title">Security Score</h3>
            <div className="stat-card-icon">
              <i className="bi bi-shield-check"></i>
            </div>
          </div>
          <div className="stat-card-value">{analyticsData.securityMetrics.securityScore || 85}%</div>
          <div className="stat-card-change positive">
            <i className="bi bi-arrow-up"></i>
            <span>+3% improvement</span>
          </div>
        </div>

        <div className="stat-card slide-up">
          <div className="stat-card-header">
            <h3 className="stat-card-title">Total Visitors</h3>
            <div className="stat-card-icon">
              <i className="bi bi-person-workspace"></i>
            </div>
          </div>
          <div className="stat-card-value">{analyticsData.visitorStats.reduce((sum, day) => sum + day.visitors, 0)}</div>
          <div className="stat-card-change positive">
            <i className="bi bi-arrow-up"></i>
            <span>This week</span>
          </div>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="charts-grid">
        <div className="chart-container">
          <div className="chart-header">
            <h3 className="chart-title">User Growth Trend</h3>
            <div className="chart-filter">
              <button className={`filter-btn ${activeChartFilter === 'all' ? 'active' : ''}`} onClick={() => setActiveChartFilter('all')}>All</button>
              <button className={`filter-btn ${activeChartFilter === 'users' ? 'active' : ''}`} onClick={() => setActiveChartFilter('users')}>Users</button>
              <button className={`filter-btn ${activeChartFilter === 'growth' ? 'active' : ''}`} onClick={() => setActiveChartFilter('growth')}>Growth</button>
            </div>
          </div>
          <div className="chart-container">
            <Line data={userGrowthChartData} options={chartOptions} />
          </div>
        </div>

        <div className="chart-container">
          <div className="chart-header">
            <h3 className="chart-title">Department Distribution</h3>
          </div>
          <div className="chart-container">
            {analyticsData.departmentStats.length > 0 ? (
              <Doughnut data={departmentChartData} options={{ responsive: true, maintainAspectRatio: false }} />
            ) : (
              <div className="chart-no-data">
                <i className="bi bi-pie-chart"></i>
                <p>No data available</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Analytics Grid */}
      <div className="analytics-grid">
        <div className="chart-container">
          <div className="chart-header">
            <h3 className="chart-title">System Performance</h3>
          </div>
          <div className="chart-container">
            <Line data={systemPerformanceChartData} options={chartOptions} />
          </div>
        </div>

        <div className="chart-container">
          <div className="chart-header">
            <h3 className="chart-title">Daily Activity</h3>
          </div>
          <div className="chart-container">
            <Bar data={activityChartData} options={chartOptions} />
          </div>
        </div>

        <div className="chart-container">
          <div className="chart-header">
            <h3 className="chart-title">Visitor Statistics</h3>
          </div>
          <div className="chart-container">
            <Bar data={visitorChartData} options={chartOptions} />
          </div>
        </div>

        <div className="chart-container">
          <div className="chart-header">
            <h3 className="chart-title">Security Overview</h3>
          </div>
          <div className="chart-container">
            <Radar data={securityRadarData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="chart-container">
        <div className="chart-header">
          <h3 className="chart-title">Department Performance</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Department</th>
              <th>Users</th>
              <th>Growth</th>
              <th>Performance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {analyticsData.departmentStats.map((dept, index) => (
              <tr key={index}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <i className="bi bi-building"></i>
                    {dept.department_name}
                  </div>
                </td>
                <td>{dept.employee_count}</td>
                <td>
                  <div className="trend-indicator trend-up">
                    <i className="bi bi-arrow-up"></i>
                    {Math.floor(Math.random() * 20) + 5}%
                  </div>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ 
                      width: '60px', 
                      height: '6px', 
                      background: '#e5e7eb', 
                      borderRadius: '3px',
                      overflow: 'hidden'
                    }}>
                      <div style={{ 
                        width: `${Math.floor(Math.random() * 40) + 60}%`, 
                        height: '100%', 
                        background: 'linear-gradient(90deg, #10b981, #34d399)',
                        borderRadius: '3px'
                      }}></div>
                    </div>
                    <span style={{ fontSize: '0.8rem' }}>{Math.floor(Math.random() * 40) + 60}%</span>
                  </div>
                </td>
                <td>
                  <span className="status-badge active">Active</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ReportsAnalytics;
