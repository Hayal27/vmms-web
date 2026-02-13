/**
 * Visitor Check-In/Out - Gate Operations and Real-time Tracking
 * Ethiopian IT Park Corporation - VMMS
 * 
 * Features:
 * - QR code scanning for visitor verification
 * - Real-time check-in/out processing
 * - Photo verification and badge printing
 * - Host notifications on arrival/departure
 * - Security validation and access control
 * - Mobile-responsive gate interface
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

const VisitorCheckIn = () => {
  // State Management
  const [scannerActive, setScannerActive] = useState(false);
  const [scannedData, setScannedData] = useState(null);
  const [visitorData, setVisitorData] = useState(null);
  const [checkInMode, setCheckInMode] = useState(true); // true for check-in, false for check-out
  const [processing, setProcessing] = useState(false);
  const [notification, setNotification] = useState(null);
  const [manualEntry, setManualEntry] = useState('');
  const [showManualEntry, setShowManualEntry] = useState(false);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Configuration
  const config = useMemo(() => ({
    features: {
      qrScanning: ConfigManager.get('features.visitorQRCheckIn', true),
      photoVerification: ConfigManager.get('business.visitors.checkInOut.requirePhoto', true),
      hostNotifications: ConfigManager.get('features.visitorHostNotifications', true),
      badgePrinting: ConfigManager.get('features.visitorBadgePrinting', true),
      realTimeTracking: ConfigManager.get('features.visitorRealTimeTracking', true)
    },
    security: {
      requireID: ConfigManager.get('business.visitors.checkInOut.requireID', true),
      overstayAlerts: ConfigManager.get('business.visitors.checkInOut.overstayAlerts', true),
      gracePeriod: ConfigManager.get('business.visitors.gracePeriodMinutes', 30)
    },
    ui: {
      colors: ConfigManager.getTheme('light')
    }
  }), []);

  // Initialize camera for QR scanning
  const initializeCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' } // Use back camera for QR scanning
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setScannerActive(true);
        startQRScanning();
      }
    } catch (error) {
      console.error('Camera initialization failed:', error);
      setNotification({
        type: 'error',
        message: 'Camera access denied. Please use manual entry or check browser permissions.'
      });
      setShowManualEntry(true);
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setScannerActive(false);
  };

  // QR Code scanning logic
  const startQRScanning = () => {
    const scanInterval = setInterval(() => {
      if (videoRef.current && canvasRef.current && scannerActive) {
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        const video = videoRef.current;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Here you would integrate with a QR code library like jsQR
        // For demo purposes, we'll simulate QR detection
        // const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        // const qrCode = jsQR(imageData.data, imageData.width, imageData.height);
        
        // Simulated QR detection (replace with actual QR library)
        // if (qrCode) {
        //   handleQRDetected(qrCode.data);
        //   clearInterval(scanInterval);
        // }
      }
    }, 100);

    return () => clearInterval(scanInterval);
  };

  // Handle QR code detection
  const handleQRDetected = async (qrData) => {
    setScannedData(qrData);
    stopCamera();
    await processVisitorCode(qrData);
  };

  // Process visitor code (QR or manual)
  const processVisitorCode = async (code) => {
    setProcessing(true);
    try {
      const response = await fetch('/api/visitors/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          code: code,
          action: checkInMode ? 'check_in' : 'check_out'
        })
      });

      const result = await response.json();

      if (response.ok) {
        setVisitorData(result.data);
        setNotification({
          type: 'success',
          message: `Visitor ${checkInMode ? 'check-in' : 'check-out'} verified successfully`
        });
      } else {
        setNotification({
          type: 'error',
          message: result.message || 'Visitor verification failed'
        });
      }
    } catch (error) {
      console.error('Verification error:', error);
      setNotification({
        type: 'error',
        message: 'Network error. Please try again.'
      });
    } finally {
      setProcessing(false);
    }
  };

  // Complete check-in/out process
  const completeCheckInOut = async () => {
    if (!visitorData) return;

    setProcessing(true);
    try {
      const response = await fetch(`/api/visitors/${visitorData.id}/${checkInMode ? 'checkin' : 'checkout'}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          timestamp: new Date().toISOString(),
          location: 'Main Gate',
          notes: ''
        })
      });

      const result = await response.json();

      if (response.ok) {
        setNotification({
          type: 'success',
          message: `Visitor ${checkInMode ? 'checked in' : 'checked out'} successfully`
        });

        // Send host notification if enabled
        if (config.features.hostNotifications) {
          await sendHostNotification(visitorData, checkInMode ? 'arrival' : 'departure');
        }

        // Print badge if check-in and printing enabled
        if (checkInMode && config.features.badgePrinting) {
          await printVisitorBadge(visitorData);
        }

        // Reset for next visitor
        setTimeout(() => {
          resetScanner();
        }, 3000);
      } else {
        setNotification({
          type: 'error',
          message: result.message || `${checkInMode ? 'Check-in' : 'Check-out'} failed`
        });
      }
    } catch (error) {
      console.error('Check-in/out error:', error);
      setNotification({
        type: 'error',
        message: 'Network error. Please try again.'
      });
    } finally {
      setProcessing(false);
    }
  };

  // Send host notification
  const sendHostNotification = async (visitor, type) => {
    try {
      await fetch('/api/notifications/host', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          host_id: visitor.host_id,
          visitor_id: visitor.id,
          type: type,
          message: `${visitor.name} has ${type === 'arrival' ? 'arrived' : 'departed'}`
        })
      });
    } catch (error) {
      console.error('Host notification error:', error);
    }
  };

  // Print visitor badge
  const printVisitorBadge = async (visitor) => {
    try {
      await fetch('/api/visitors/print-badge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          visitor_id: visitor.id
        })
      });
    } catch (error) {
      console.error('Badge printing error:', error);
    }
  };

  // Reset scanner for next visitor
  const resetScanner = () => {
    setScannedData(null);
    setVisitorData(null);
    setNotification(null);
    setManualEntry('');
    setShowManualEntry(false);
  };

  // Handle manual entry
  const handleManualEntry = () => {
    if (manualEntry.trim()) {
      processVisitorCode(manualEntry.trim());
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Visitor Information Display Component
  const VisitorInfoDisplay = ({ visitor }) => (
    <div className="card">
      <div className="card-header bg-primary text-white">
        <h5 className="card-title mb-0">
          <i className="bi bi-person-badge me-2"></i>
          Visitor Information
        </h5>
      </div>
      <div className="card-body">
        <div className="row">
          <div className="col-md-4 text-center mb-3">
            {visitor.photo_url ? (
              <img
                src={visitor.photo_url}
                alt={visitor.name}
                className="rounded-circle border"
                width="120"
                height="120"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <div className="rounded-circle bg-light border d-flex align-items-center justify-content-center mx-auto" style={{ width: '120px', height: '120px' }}>
                <i className="bi bi-person fs-1 text-muted"></i>
              </div>
            )}
          </div>
          <div className="col-md-8">
            <table className="table table-borderless">
              <tbody>
                <tr>
                  <td><strong>Name:</strong></td>
                  <td>{visitor.name}</td>
                </tr>
                <tr>
                  <td><strong>Company:</strong></td>
                  <td>{visitor.company}</td>
                </tr>
                <tr>
                  <td><strong>Purpose:</strong></td>
                  <td>{visitor.purpose}</td>
                </tr>
                <tr>
                  <td><strong>Host:</strong></td>
                  <td>{visitor.host_name}</td>
                </tr>
                <tr>
                  <td><strong>Visit Date:</strong></td>
                  <td>{new Date(visitor.visit_date).toLocaleDateString()}</td>
                </tr>
                <tr>
                  <td><strong>Status:</strong></td>
                  <td>
                    <span className={`badge bg-${getStatusColor(visitor.status)}`}>
                      {visitor.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {visitor.status === 'approved' && checkInMode && (
          <div className="alert alert-success">
            <i className="bi bi-check-circle me-2"></i>
            Visitor is approved and ready for check-in.
          </div>
        )}

        {visitor.status === 'checked_in' && !checkInMode && (
          <div className="alert alert-info">
            <i className="bi bi-info-circle me-2"></i>
            Visitor is currently checked in. Ready for check-out.
          </div>
        )}

        {visitor.status === 'expired' && (
          <div className="alert alert-warning">
            <i className="bi bi-exclamation-triangle me-2"></i>
            Visitor pass has expired. Please contact security.
          </div>
        )}
      </div>
    </div>
  );

  // Scanner Interface Component
  const ScannerInterface = () => (
    <div className="card">
      <div className="card-header">
        <div className="d-flex justify-content-between align-items-center">
          <h5 className="card-title mb-0">
            <i className="bi bi-qr-code-scan me-2"></i>
            QR Code Scanner
          </h5>
          <div className="btn-group" role="group">
            <input
              type="radio"
              className="btn-check"
              name="mode"
              id="checkin"
              checked={checkInMode}
              onChange={() => setCheckInMode(true)}
            />
            <label className="btn btn-outline-success" htmlFor="checkin">
              <i className="bi bi-box-arrow-in-right me-1"></i>
              Check In
            </label>

            <input
              type="radio"
              className="btn-check"
              name="mode"
              id="checkout"
              checked={!checkInMode}
              onChange={() => setCheckInMode(false)}
            />
            <label className="btn btn-outline-danger" htmlFor="checkout">
              <i className="bi bi-box-arrow-right me-1"></i>
              Check Out
            </label>
          </div>
        </div>
      </div>
      <div className="card-body">
        {!scannerActive && !showManualEntry ? (
          <div className="text-center py-5">
            <i className="bi bi-camera fs-1 text-muted mb-3"></i>
            <p className="text-muted mb-3">
              Scan visitor QR code to {checkInMode ? 'check in' : 'check out'}
            </p>
            <button
              className="btn btn-primary me-2"
              onClick={initializeCamera}
            >
              <i className="bi bi-camera me-1"></i>
              Start Scanner
            </button>
            <button
              className="btn btn-outline-secondary"
              onClick={() => setShowManualEntry(true)}
            >
              <i className="bi bi-keyboard me-1"></i>
              Manual Entry
            </button>
          </div>
        ) : scannerActive ? (
          <div className="position-relative">
            <video
              ref={videoRef}
              className="w-100 rounded"
              style={{ maxHeight: '400px', objectFit: 'cover' }}
            />
            <canvas ref={canvasRef} className="d-none" />
            
            {/* Scanner overlay */}
            <div className="position-absolute top-50 start-50 translate-middle">
              <div className="border border-primary border-3 rounded" style={{ width: '200px', height: '200px', opacity: 0.7 }}>
                <div className="position-absolute top-0 start-0 border-top border-start border-primary" style={{ width: '40px', height: '40px' }}></div>
                <div className="position-absolute top-0 end-0 border-top border-end border-primary" style={{ width: '40px', height: '40px' }}></div>
                <div className="position-absolute bottom-0 start-0 border-bottom border-start border-primary" style={{ width: '40px', height: '40px' }}></div>
                <div className="position-absolute bottom-0 end-0 border-bottom border-end border-primary" style={{ width: '40px', height: '40px' }}></div>
              </div>
            </div>

            <div className="text-center mt-3">
              <button
                className="btn btn-outline-secondary me-2"
                onClick={stopCamera}
              >
                <i className="bi bi-x-circle me-1"></i>
                Stop Scanner
              </button>
              <button
                className="btn btn-outline-primary"
                onClick={() => setShowManualEntry(true)}
              >
                <i className="bi bi-keyboard me-1"></i>
                Manual Entry
              </button>
            </div>
          </div>
        ) : showManualEntry ? (
          <div>
            <div className="mb-3">
              <label className="form-label">Enter Visitor Code</label>
              <div className="input-group">
                <input
                  type="text"
                  className="form-control"
                  value={manualEntry}
                  onChange={(e) => setManualEntry(e.target.value)}
                  placeholder="Enter visitor number or QR code"
                  onKeyPress={(e) => e.key === 'Enter' && handleManualEntry()}
                />
                <button
                  className="btn btn-primary"
                  onClick={handleManualEntry}
                  disabled={!manualEntry.trim() || processing}
                >
                  {processing ? (
                    <span className="spinner-border spinner-border-sm" role="status"></span>
                  ) : (
                    <i className="bi bi-search"></i>
                  )}
                </button>
              </div>
            </div>
            <div className="text-center">
              <button
                className="btn btn-outline-secondary"
                onClick={() => {
                  setShowManualEntry(false);
                  setManualEntry('');
                }}
              >
                <i className="bi bi-camera me-1"></i>
                Use Scanner Instead
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );

  // Helper function
  const getStatusColor = (status) => {
    const colors = {
      'pre_registered': 'info',
      'approved': 'success',
      'checked_in': 'primary',
      'checked_out': 'secondary',
      'expired': 'warning',
      'cancelled': 'danger'
    };
    return colors[status] || 'secondary';
  };

  return (
    <div className="container-fluid py-4">
      {/* Header */}
      <div className="row mb-4">
        <div className="col">
          <h2 className="mb-1">
            <i className="bi bi-door-open me-2"></i>
            Visitor Check-In/Out
          </h2>
          <p className="text-muted mb-0">Gate operations and visitor tracking</p>
        </div>
      </div>

      {/* Notification */}
      {notification && (
        <div className={`alert alert-${notification.type} alert-dismissible fade show`} role="alert">
          <i className={`bi ${notification.type === 'success' ? 'bi-check-circle' : 'bi-exclamation-triangle'} me-2`}></i>
          {notification.message}
          <button
            type="button"
            className="btn-close"
            onClick={() => setNotification(null)}
          ></button>
        </div>
      )}

      <div className="row">
        {/* Scanner Section */}
        <div className="col-lg-6 mb-4">
          <ScannerInterface />
        </div>

        {/* Visitor Information Section */}
        <div className="col-lg-6 mb-4">
          {visitorData ? (
            <>
              <VisitorInfoDisplay visitor={visitorData} />
              <div className="text-center mt-3">
                <button
                  className={`btn btn-${checkInMode ? 'success' : 'danger'} btn-lg me-2`}
                  onClick={completeCheckInOut}
                  disabled={processing}
                >
                  {processing ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                      Processing...
                    </>
                  ) : (
                    <>
                      <i className={`bi ${checkInMode ? 'bi-box-arrow-in-right' : 'bi-box-arrow-right'} me-1`}></i>
                      Complete {checkInMode ? 'Check-In' : 'Check-Out'}
                    </>
                  )}
                </button>
                <button
                  className="btn btn-outline-secondary"
                  onClick={resetScanner}
                >
                  <i className="bi bi-arrow-clockwise me-1"></i>
                  Reset
                </button>
              </div>
            </>
          ) : (
            <div className="card">
              <div className="card-body text-center py-5">
                <i className="bi bi-person-x fs-1 text-muted mb-3"></i>
                <p className="text-muted">
                  Scan a visitor QR code to display information
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VisitorCheckIn;
