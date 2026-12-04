import React, { useState, useEffect } from 'react';
import httpClient from '../infrastructure/api/HttpClient';

const ApiTest = () => {
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(false);

  const testEndpoints = async () => {
    setLoading(true);
    const endpoints = [
      { name: 'Health Check', url: '/health' },
      { name: 'Menu Permissions Health', url: '/menu-permissions/health' },
      { name: 'User Permissions (Role 1)', url: '/menu-permissions/user-permissions/1' },
      { name: 'Roles', url: '/menu-permissions/roles' }
    ];

    const testResults = {};

    for (const endpoint of endpoints) {
      try {
        console.log(`Testing ${endpoint.name}: ${endpoint.url}`);
        const response = await httpClient.get(endpoint.url);
        testResults[endpoint.name] = {
          status: 'success',
          data: response.data,
          statusCode: response.status
        };
        console.log(`✅ ${endpoint.name}: Success`, response.data);
      } catch (error) {
        testResults[endpoint.name] = {
          status: 'error',
          error: error.message,
          statusCode: error.status || 'Unknown'
        };
        console.error(`❌ ${endpoint.name}: Error`, error);
      }
    }

    setResults(testResults);
    setLoading(false);
  };

  useEffect(() => {
    testEndpoints();
  }, []);

  return (
    <div className="container mt-4">
      <div className="card">
        <div className="card-header">
          <h5 className="mb-0">
            <i className="bi bi-gear me-2"></i>
            API Connectivity Test
          </h5>
        </div>
        <div className="card-body">
          {loading ? (
            <div className="text-center">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="mt-2">Testing API endpoints...</p>
            </div>
          ) : (
            <div>
              {Object.entries(results).map(([name, result]) => (
                <div key={name} className="mb-3">
                  <div className={`alert ${result.status === 'success' ? 'alert-success' : 'alert-danger'}`}>
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <h6 className="mb-1">
                          <i className={`bi ${result.status === 'success' ? 'bi-check-circle' : 'bi-x-circle'} me-2`}></i>
                          {name}
                        </h6>
                        <small className="text-muted">Status Code: {result.statusCode}</small>
                      </div>
                    </div>
                    {result.status === 'success' ? (
                      <details className="mt-2">
                        <summary className="btn btn-sm btn-outline-success">View Response</summary>
                        <pre className="mt-2 p-2 bg-light rounded">
                          {JSON.stringify(result.data, null, 2)}
                        </pre>
                      </details>
                    ) : (
                      <div className="mt-2">
                        <strong>Error:</strong> {result.error}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <button 
                className="btn btn-primary"
                onClick={testEndpoints}
                disabled={loading}
              >
                <i className="bi bi-arrow-clockwise me-2"></i>
                Retest APIs
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApiTest;
