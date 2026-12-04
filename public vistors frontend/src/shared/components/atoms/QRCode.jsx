import React, { useEffect, useRef } from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

/**
 * Enterprise QR Code Component - Atomic Design System
 * Generates and displays QR codes for materials and gate passes
 */
const QRCode = ({
  value,
  size = 256,
  errorCorrectionLevel = 'M',
  margin = 4,
  color = { dark: '#000000', light: '#FFFFFF' },
  logo = null,
  className = '',
  onGenerated,
  ...props
}) => {
  const canvasRef = useRef(null);
  const config = ConfigManager.get('integrations.qrCode', {});

  // Use config defaults if not provided
  const qrSize = size || config.size || 256;
  const qrErrorLevel = errorCorrectionLevel || config.errorCorrectionLevel || 'M';
  const qrMargin = margin || config.margin || 4;
  const qrColor = { ...config.color, ...color };

  useEffect(() => {
    if (!value || !canvasRef.current) return;

    // Simple QR code generation (in a real app, use a library like qrcode)
    const generateQR = async () => {
      try {
        // This is a placeholder - in production, use a proper QR code library
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        
        // Clear canvas
        ctx.clearRect(0, 0, qrSize, qrSize);
        
        // Fill background
        ctx.fillStyle = qrColor.light;
        ctx.fillRect(0, 0, qrSize, qrSize);
        
        // Create a simple pattern (placeholder for actual QR generation)
        ctx.fillStyle = qrColor.dark;
        const moduleSize = Math.floor((qrSize - 2 * qrMargin) / 25);
        const startX = qrMargin;
        const startY = qrMargin;
        
        // Generate a simple pattern based on the value
        const hash = value.split('').reduce((a, b) => {
          a = ((a << 5) - a) + b.charCodeAt(0);
          return a & a;
        }, 0);
        
        for (let i = 0; i < 25; i++) {
          for (let j = 0; j < 25; j++) {
            const shouldFill = (hash + i * 25 + j) % 3 === 0;
            if (shouldFill) {
              ctx.fillRect(
                startX + i * moduleSize,
                startY + j * moduleSize,
                moduleSize,
                moduleSize
              );
            }
          }
        }
        
        // Add corner squares (finder patterns)
        const cornerSize = moduleSize * 7;
        const corners = [
          [startX, startY],
          [startX + 18 * moduleSize, startY],
          [startX, startY + 18 * moduleSize]
        ];
        
        corners.forEach(([x, y]) => {
          // Outer square
          ctx.fillRect(x, y, cornerSize, cornerSize);
          // Inner white square
          ctx.fillStyle = qrColor.light;
          ctx.fillRect(x + moduleSize, y + moduleSize, cornerSize - 2 * moduleSize, cornerSize - 2 * moduleSize);
          // Inner black square
          ctx.fillStyle = qrColor.dark;
          ctx.fillRect(x + 2 * moduleSize, y + 2 * moduleSize, cornerSize - 4 * moduleSize, cornerSize - 4 * moduleSize);
        });
        
        // Add logo if provided
        if (logo) {
          const logoImg = new Image();
          logoImg.onload = () => {
            const logoSize = qrSize * 0.2;
            const logoX = (qrSize - logoSize) / 2;
            const logoY = (qrSize - logoSize) / 2;
            
            // White background for logo
            ctx.fillStyle = qrColor.light;
            ctx.fillRect(logoX - 5, logoY - 5, logoSize + 10, logoSize + 10);
            
            ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
          };
          logoImg.src = logo;
        }
        
        onGenerated?.(canvas.toDataURL());
        
      } catch (error) {
        console.error('QR Code generation failed:', error);
      }
    };

    generateQR();
  }, [value, qrSize, qrErrorLevel, qrMargin, qrColor, logo, onGenerated]);

  const downloadQR = () => {
    if (!canvasRef.current) return;
    
    const link = document.createElement('a');
    link.download = `qr-code-${value}.png`;
    link.href = canvasRef.current.toDataURL();
    link.click();
  };

  const printQR = () => {
    if (!canvasRef.current) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>QR Code - ${value}</title>
          <style>
            body { 
              margin: 0; 
              padding: 20px; 
              text-align: center; 
              font-family: Arial, sans-serif;
            }
            .qr-container {
              display: inline-block;
              border: 2px solid #ddd;
              padding: 20px;
              border-radius: 8px;
            }
            .qr-info {
              margin-top: 15px;
              font-size: 14px;
              color: #666;
            }
          </style>
        </head>
        <body>
          <div class="qr-container">
            <img src="${canvasRef.current.toDataURL()}" alt="QR Code" />
            <div class="qr-info">
              <strong>${value}</strong><br>
              Generated: ${new Date().toLocaleString()}
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className={`qr-code-container ${className}`} {...props}>
      <div className="relative inline-block">
        <canvas
          ref={canvasRef}
          width={qrSize}
          height={qrSize}
          className="border border-gray-200 rounded-lg shadow-sm"
        />
        
        {/* Action Buttons */}
        <div className="absolute top-2 right-2 flex space-x-1">
          <button
            onClick={downloadQR}
            className="p-1.5 bg-white bg-opacity-90 hover:bg-opacity-100 rounded-md shadow-sm border border-gray-200 text-gray-600 hover:text-gray-800 transition-colors"
            title="Download QR Code"
          >
            <i className="bi bi-download text-sm"></i>
          </button>
          <button
            onClick={printQR}
            className="p-1.5 bg-white bg-opacity-90 hover:bg-opacity-100 rounded-md shadow-sm border border-gray-200 text-gray-600 hover:text-gray-800 transition-colors"
            title="Print QR Code"
          >
            <i className="bi bi-printer text-sm"></i>
          </button>
        </div>
      </div>
      
      {/* QR Code Info */}
      <div className="mt-3 text-center">
        <p className="text-sm font-mono text-gray-600 break-all">{value}</p>
        <p className="text-xs text-gray-400 mt-1">
          Size: {qrSize}x{qrSize} | Level: {qrErrorLevel}
        </p>
      </div>
    </div>
  );
};

export default QRCode;
