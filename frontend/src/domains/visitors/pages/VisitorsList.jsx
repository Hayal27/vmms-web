/**
 * Visitors List - Comprehensive visitor management interface
 * Ethiopian IT Park Corporation - VMMS
 */

import React, { useState, useEffect, useMemo } from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

const VisitorsList = () => {
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    status: '',
    tenant_id: '',
    visit_date: '',
    search: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0
  });

  const config = useMemo(() => ({
    features: {
      bulkOperations: ConfigManager.get('features.bulkOperations', true),
      realTimeUpdates: ConfigManager.get('features.visitorRealTimeTracking', true),
      exportData: ConfigManager.get('features.dataExport', true)
    },
    statuses: ConfigManager.get('business.visitors.statuses', [])
  }), []);

  const fetchVisitors = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        limit: pagination.limit,
        ...filters
      });
      
      const response = await fetch(`/api/visitors?${params}`);
      const result = await response.json();
      
      if (response.ok) {
        setVisitors(result.data || []);
        setPagination(prev => ({
          ...prev,
          total: result.total || 0
        }));
      }
    } catch (error) {
      console.error('Error fetching visitors:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisitors();
  }, [pagination.page, filters]);

  const handleStatusChange = async (visitorId, newStatus) => {
    try {
      const response = await fetch(`/api/visitors/${visitorId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (response.ok) {
        fetchVisitors();
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = config.statuses.find(s => s.id === status);
    return statusConfig ? (
      <span className={`badge bg-${statusConfig.color}`}>
        {statusConfig.label}
      </span>
    ) : (
      <span className="badge bg-secondary">{status}</span>
    );
  };

  if (loading) {
    return (
      <div className="container-fluid py-4">
        <div className="d-flex justify-content-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4">
      <div className="row mb-4">
        <div className="col">
          <h2 className="mb-1">
            <i className="bi bi-people me-2"></i>
            Visitors Management
          </h2>
          <p className="text-muted mb-0">Manage and track all visitors</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-3">
              <label className="form-label">Status</label>
              <select 
                className="form-select"
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
              >
                <option value="">All Statuses</option>
                {config.statuses.map(status => (
                  <option key={status.id} value={status.id}>{status.label}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label">Visit Date</label>
              <input
                type="date"
                className="form-control"
                value={filters.visit_date}
                onChange={(e) => setFilters(prev => ({ ...prev, visit_date: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-control"
                placeholder="Search by name, company, or email"
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label">&nbsp;</label>
              <div>
                <button className="btn btn-primary w-100" onClick={fetchVisitors}>
                  <i className="bi bi-search me-1"></i>
                  Search
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Visitors Table */}
      <div className="card">
        <div className="card-header d-flex justify-content-between align-items-center">
          <h5 className="card-title mb-0">Visitors ({pagination.total})</h5>
          <div>
            <button className="btn btn-outline-primary me-2" onClick={fetchVisitors}>
              <i className="bi bi-arrow-clockwise me-1"></i>
              Refresh
            </button>
            {config.features.exportData && (
              <button className="btn btn-success">
                <i className="bi bi-download me-1"></i>
                Export
              </button>
            )}
          </div>
        </div>
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>Visitor</th>
                  <th>Company</th>
                  <th>Purpose</th>
                  <th>Visit Date</th>
                  <th>Status</th>
                  <th>Check-in Time</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visitors.map(visitor => (
                  <tr key={visitor.id}>
                    <td>
                      <div className="d-flex align-items-center">
                        {visitor.photo_url ? (
                          <img
                            src={visitor.photo_url}
                            alt={visitor.name}
                            className="rounded-circle me-2"
                            width="32"
                            height="32"
                          />
                        ) : (
                          <div className="rounded-circle bg-light me-2 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px' }}>
                            <i className="bi bi-person text-muted"></i>
                          </div>
                        )}
                        <div>
                          <div className="fw-bold">{visitor.name}</div>
                          <small className="text-muted">{visitor.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{visitor.company}</td>
                    <td>{visitor.purpose}</td>
                    <td>{new Date(visitor.visit_date).toLocaleDateString()}</td>
                    <td>{getStatusBadge(visitor.status)}</td>
                    <td>
                      {visitor.check_in_time 
                        ? new Date(visitor.check_in_time).toLocaleTimeString()
                        : '-'
                      }
                    </td>
                    <td>
                      <div className="btn-group btn-group-sm">
                        <button className="btn btn-outline-primary" title="View Details">
                          <i className="bi bi-eye"></i>
                        </button>
                        {visitor.status === 'pre_registered' && (
                          <button 
                            className="btn btn-outline-success"
                            onClick={() => handleStatusChange(visitor.id, 'approved')}
                            title="Approve"
                          >
                            <i className="bi bi-check"></i>
                          </button>
                        )}
                        <button className="btn btn-outline-secondary" title="Edit">
                          <i className="bi bi-pencil"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Pagination */}
      {pagination.total > pagination.limit && (
        <div className="d-flex justify-content-center mt-4">
          <nav>
            <ul className="pagination">
              <li className={`page-item ${pagination.page === 1 ? 'disabled' : ''}`}>
                <button 
                  className="page-link"
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                >
                  Previous
                </button>
              </li>
              {Array.from({ length: Math.ceil(pagination.total / pagination.limit) }, (_, i) => (
                <li key={i + 1} className={`page-item ${pagination.page === i + 1 ? 'active' : ''}`}>
                  <button 
                    className="page-link"
                    onClick={() => setPagination(prev => ({ ...prev, page: i + 1 }))}
                  >
                    {i + 1}
                  </button>
                </li>
              ))}
              <li className={`page-item ${pagination.page === Math.ceil(pagination.total / pagination.limit) ? 'disabled' : ''}`}>
                <button 
                  className="page-link"
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                >
                  Next
                </button>
              </li>
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
};

export default VisitorsList;
