import React, { useState, useEffect, useRef } from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';
import { useTheme } from '../../../shared/services/ThemeService';
import Badge from '../../../shared/components/atoms/Badge';
import QRCode from '../../../shared/components/atoms/QRCode';
import { Card } from '../../../shared/components/molecules';
import VisitorCheckIn from '../../visitors/pages/VisitorCheckIn';

/**
 * Gate Pass / QR Validation Page (for guard kiosk)
 */
const GatePassValidation = () => {
  const { getThemeClasses } = useTheme();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  
  // State Management
  const [scanMode, setScanMode] = useState('camera'); // 'camera' or 'manual'
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recentScans, setRecentScans] = useState([]);
  const [passCategory, setPassCategory] = useState('visitor'); // 'visitor' or 'material'
  const [visitorJumpCode, setVisitorJumpCode] = useState('');

  // Mock material data for validation
  const mockMaterials = {
    'QR-MAT-20241014-001': {
      id: 'MAT-20241014-001',
      name: 'Dell Laptop - Precision 5570',
      tenant: 'Acme Corporation',
      recipient: 'John Smith',
      status: 'approved',
      priority: 'high',
      value: 2500,
      approvedBy: 'Sarah Johnson',
      approvedAt: '2024-10-14T15:45:00Z',
      dueDate: '2024-10-15T17:00:00Z',
      description: 'High-performance laptop for software development',
      location: 'Building A - Reception',
      isValid: true,
      canPass: true
    },
    'QR-MAT-20241014-002': {
      id: 'MAT-20241014-002',
      name: 'Confidential Documents Package',
      tenant: 'Global Industries',
      recipient: 'Sarah Johnson',
      status: 'in_transit',
      priority: 'urgent',
      value: 0,
      approvedBy: 'Mike Wilson',
      approvedAt: '2024-10-14T13:30:00Z',
      dueDate: '2024-10-14T16:00:00Z',
      description: 'Legal documents for contract review',
      location: 'Gate - Security Check',
      isValid: true,
      canPass: true
    },
    'QR-MAT-INVALID-001': {
      id: 'MAT-INVALID-001',
      name: 'Invalid Material',
      isValid: false,
      canPass: false,
      reason: 'Material not found or expired'
    }
  };

  // Initialize camera
  const startCamera = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' } // Use back camera if available
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (err) {
      setError('Camera access denied or not available');
      console.error('Camera error:', err);
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setCameraActive(false);
    }
  };

  // Validate material by QR code (or route visitor QR/pass codes to Visitor Gate Pass terminal)
  const validateMaterial = async (qrCode) => {
    const trimmed = String(qrCode || '').trim();
    const looksLikeVisitorPass =
      /^(VIS|ITPC|GP|EITPC-BG)-/i.test(trimmed) ||
      (trimmed.startsWith('{') && /visitor_id|visitor_number|gate_pass_code|badge_number/.test(trimmed));

    if (looksLikeVisitorPass) {
      setVisitorJumpCode(trimmed);
      setPassCategory('visitor');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const material = mockMaterials[qrCode];
      
      if (!material) {
        setValidationResult({
          isValid: false,
          canPass: false,
          reason: 'QR Code not found in system',
          qrCode
        });
      } else {
        setValidationResult({
          ...material,
          qrCode,
          scannedAt: new Date().toISOString()
        });
      }
      
      // Add to recent scans
      setRecentScans(prev => [
        { qrCode, timestamp: new Date().toISOString(), result: material?.isValid || false },
        ...prev.slice(0, 9) // Keep last 10 scans
      ]);
      
    } catch (err) {
      setError('Validation failed. Please try again.');
      console.error('Validation error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle manual code submission
  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualCode.trim()) {
      validateMaterial(manualCode.trim());
      setManualCode('');
    }
  };

  // Handle gate action (Allow/Hold/Reject)
  const handleGateAction = (action) => {
    console.log(`Gate action: ${action} for material:`, validationResult?.id);
    
    // Update material status
    if (validationResult) {
      const updatedResult = {
        ...validationResult,
        gateAction: action,
        gateActionAt: new Date().toISOString(),
        gateOfficer: 'Security Guard' // In real app, get from auth context
      };
      
      setValidationResult(updatedResult);
      
      // Clear result after 3 seconds
      setTimeout(() => {
        setValidationResult(null);
      }, 3000);
    }
  };

  // Simulate QR code scanning from camera
  const simulateScan = () => {
    const codes = Object.keys(mockMaterials);
    const randomCode = codes[Math.floor(Math.random() * codes.length)];
    validateMaterial(randomCode);
  };

  useEffect(() => {
    if (scanMode === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }
    
    return () => stopCamera();
  }, [scanMode]);

  const getStatusColor = (status) => {
    const statusMap = {
      approved: 'success',
      in_transit: 'info',
      pending: 'warning',
      rejected: 'error'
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

  return (
    <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} p-6`}>
      {/* Pass Category Switcher */}
      <div className="flex justify-center mb-6">
        <div className="bg-white rounded-xl p-1 shadow-sm border inline-flex gap-1">
          <button
            type="button"
            onClick={() => setPassCategory('visitor')}
            className={`px-5 py-2.5 rounded-lg text-xs font-bold transition-colors ${
              passCategory === 'visitor'
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <i className="bi bi-person-badge me-2"></i>
            Visitor & Public Gate Pass
          </button>
          <button
            type="button"
            onClick={() => setPassCategory('material')}
            className={`px-5 py-2.5 rounded-lg text-xs font-bold transition-colors ${
              passCategory === 'material'
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <i className="bi bi-box-seam me-2"></i>
            Material Gate Pass
          </button>
        </div>
      </div>

      {passCategory === 'visitor' ? (
        <VisitorCheckIn initialCode={visitorJumpCode} />
      ) : (
        <>
      {/* Header */}
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Gate Pass Validation</h1>
        <p className="text-gray-600">Scan QR codes or enter material codes for validation</p>
      </div>

      {/* Scan Mode Toggle */}
      <div className="flex justify-center mb-8">
        <div className="bg-white rounded-lg p-1 shadow-sm border">
          <button
            onClick={() => setScanMode('camera')}
            className={`px-6 py-3 rounded-md font-medium transition-colors ${
              scanMode === 'camera'
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <i className="bi bi-camera mr-2"></i>
            Camera Scan
          </button>
          <button
            onClick={() => setScanMode('manual')}
            className={`px-6 py-3 rounded-md font-medium transition-colors ${
              scanMode === 'manual'
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <i className="bi bi-keyboard mr-2"></i>
            Manual Entry
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Scanner Section */}
        <div className="lg:col-span-2">
          <Card className="p-6">
            {scanMode === 'camera' ? (
              <div className="text-center">
                <h3 className="text-lg font-semibold mb-4">Camera Scanner</h3>
                <div className="relative inline-block">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full max-w-md h-64 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                  
                  {/* Scanner Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-48 h-48 border-2 border-blue-500 rounded-lg">
                      <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-blue-500"></div>
                      <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-blue-500"></div>
                      <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-blue-500"></div>
                      <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-blue-500"></div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 space-y-2">
                  <p className="text-sm text-gray-600">
                    Position QR code within the frame to scan
                  </p>
                  <button
                    onClick={simulateScan}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Simulate Scan (Demo)
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center">
                <h3 className="text-lg font-semibold mb-4">Manual Code Entry</h3>
                <form onSubmit={handleManualSubmit} className="space-y-4">
                  <div>
                    <input
                      type="text"
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      placeholder="Enter QR code or material ID"
                      className="w-full max-w-md px-4 py-3 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      autoFocus
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!manualCode.trim() || loading}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Validating...' : 'Validate'}
                  </button>
                </form>
                
                <div className="mt-6 text-sm text-gray-600">
                  <p className="mb-2">Try these demo codes:</p>
                  <div className="space-y-1">
                    <code className="block bg-gray-100 px-2 py-1 rounded">QR-MAT-20241014-001</code>
                    <code className="block bg-gray-100 px-2 py-1 rounded">QR-MAT-20241014-002</code>
                    <code className="block bg-gray-100 px-2 py-1 rounded">QR-MAT-INVALID-001</code>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Recent Scans */}
        <div>
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Recent Scans</h3>
            <div className="space-y-3">
              {recentScans.length > 0 ? (
                recentScans.map((scan, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm font-mono text-gray-800">{scan.qrCode}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(scan.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                    <Badge variant={scan.result ? 'success' : 'error'} size="small">
                      {scan.result ? 'Valid' : 'Invalid'}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-4">No recent scans</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Validation Result */}
      {validationResult && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl p-6">
            {validationResult.isValid ? (
              <div>
                {/* Valid Material */}
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i className="bi bi-check-circle text-green-600 text-2xl"></i>
                  </div>
                  <h2 className="text-2xl font-bold text-green-600">Valid Material</h2>
                  <p className="text-gray-600">Material found and verified</p>
                </div>

                {/* Material Details */}
                <div className="bg-gray-50 rounded-lg p-6 mb-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h3 className="font-semibold text-gray-900 text-lg">{validationResult.name}</h3>
                      <p className="text-gray-600 mb-3">{validationResult.description}</p>
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Material ID:</span>
                          <span className="font-mono">{validationResult.id}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Tenant:</span>
                          <span>{validationResult.tenant}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Recipient:</span>
                          <span>{validationResult.recipient}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Value:</span>
                          <span>{validationResult.value > 0 ? `$${validationResult.value.toLocaleString()}` : 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="space-y-2 mb-4">
                        <Badge variant={getStatusColor(validationResult.status)}>
                          {validationResult.status?.toUpperCase()}
                        </Badge>
                        {validationResult.priority && (
                          <Badge variant={getPriorityColor(validationResult.priority)}>
                            {validationResult.priority?.toUpperCase()}
                          </Badge>
                        )}
                      </div>
                      
                      <div className="text-sm text-gray-600">
                        <p>Approved by: {validationResult.approvedBy}</p>
                        <p>Due: {new Date(validationResult.dueDate).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                {!validationResult.gateAction && (
                  <div className="flex justify-center space-x-4">
                    <button
                      onClick={() => handleGateAction('allow')}
                      className="px-8 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center space-x-2"
                    >
                      <i className="bi bi-check-circle"></i>
                      <span>Allow Entry</span>
                    </button>
                    <button
                      onClick={() => handleGateAction('hold')}
                      className="px-8 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center space-x-2"
                    >
                      <i className="bi bi-pause-circle"></i>
                      <span>Hold for Review</span>
                    </button>
                    <button
                      onClick={() => handleGateAction('reject')}
                      className="px-8 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center space-x-2"
                    >
                      <i className="bi bi-x-circle"></i>
                      <span>Reject Entry</span>
                    </button>
                  </div>
                )}

                {validationResult.gateAction && (
                  <div className="text-center">
                    <div className={`inline-flex items-center px-6 py-3 rounded-lg ${
                      validationResult.gateAction === 'allow' ? 'bg-green-100 text-green-800' :
                      validationResult.gateAction === 'hold' ? 'bg-orange-100 text-orange-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      <i className={`bi ${
                        validationResult.gateAction === 'allow' ? 'bi-check-circle' :
                        validationResult.gateAction === 'hold' ? 'bi-pause-circle' :
                        'bi-x-circle'
                      } mr-2`}></i>
                      <span className="font-semibold">
                        {validationResult.gateAction === 'allow' ? 'Entry Allowed' :
                         validationResult.gateAction === 'hold' ? 'Held for Review' :
                         'Entry Rejected'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div>
                {/* Invalid Material */}
                <div className="text-center">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i className="bi bi-x-circle text-red-600 text-2xl"></i>
                  </div>
                  <h2 className="text-2xl font-bold text-red-600">Invalid Material</h2>
                  <p className="text-gray-600 mb-4">{validationResult.reason}</p>
                  <p className="text-sm text-gray-500 font-mono bg-gray-100 px-3 py-2 rounded">
                    {validationResult.qrCode}
                  </p>
                </div>
              </div>
            )}

            {/* Close Button */}
            <div className="text-center mt-6">
              <button
                onClick={() => setValidationResult(null)}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="fixed bottom-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg shadow-lg">
          <div className="flex items-center">
            <i className="bi bi-exclamation-triangle mr-2"></i>
            <span>{error}</span>
            <button
              onClick={() => setError(null)}
              className="ml-3 text-red-500 hover:text-red-700"
            >
              <i className="bi bi-x"></i>
            </button>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};

export default GatePassValidation;
