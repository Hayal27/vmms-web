import React from 'react';
import { useAuth } from '../../../domains/auth/services/AuthContext';
import DashboardView from './DashboardView';

const CommonDashboard = () => {
  const { state } = useAuth();

  // Show admin dashboard for role_id 1 and 2
  if (state?.role_id === 1 || state?.role_id === 2) {
    return <DashboardView />;
  }

  // Show Ethiopian IT Park dashboard for all other roles
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header Section */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-8 text-center">
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{backgroundImage: 'linear-gradient(100deg, rgb(22, 40, 79) 2%, rgb(12, 124, 146) 100%)'}}>
                <i className="bi bi-building text-white text-3xl"></i>
              </div>
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Ethiopian IT Park
            </h1>
            <h2 className="text-2xl font-semibold text-blue-600 mb-4">
              Visitor & Material Management System
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Welcome to the comprehensive digital platform for managing visitors and materials 
              at Ethiopia's premier Information Technology Park
            </p>
      
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* About Ethiopian IT Park */}
        <div className="mb-12">
          <div className="bg-white rounded-xl shadow-lg p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">About Ethiopian IT Park</h2>
              <div className="w-24 h-1 mx-auto mb-6" style={{backgroundImage: 'linear-gradient(100deg, rgb(22, 40, 79) 2%, rgb(12, 124, 146) 100%)'}}></div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div>
                <p className="text-lg text-gray-700 leading-relaxed mb-6">
                  The Ethiopian Information Technology Park stands as a beacon of technological advancement 
                  in East Africa, fostering innovation, entrepreneurship, and digital transformation across 
                  the continent.
                </p>
                <p className="text-gray-600 leading-relaxed mb-6">
                  Our state-of-the-art facility houses cutting-edge technology companies, startups, 
                  research institutions, and educational centers, creating a vibrant ecosystem that 
                  drives Ethiopia's digital economy forward.
                </p>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center">
                    <i className="bi bi-geo-alt-fill text-green-600 mr-2"></i>
                    <span className="text-gray-700">Addis Ababa, Ethiopia</span>
                  </div>
                  <div className="flex items-center">
                    <i className="bi bi-calendar-check text-blue-600 mr-2"></i>
                    <span className="text-gray-700">Established 2021</span>
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-xl p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Our Vision</h3>
                <p className="text-gray-700 mb-4">
                  To establish Ethiopia as a leading digital hub in Africa, connecting local talent 
                  with global opportunities and driving sustainable economic growth through technology.
                </p>
                <h3 className="text-xl font-bold text-gray-900 mb-4">Our Mission</h3>
                <p className="text-gray-700">
                  Providing world-class infrastructure, fostering innovation, and creating an 
                  environment where technology companies can thrive and contribute to Ethiopia's 
                  digital transformation.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* VMMS System Overview */}
        <div className="mb-12">
          <div className="bg-white rounded-xl shadow-lg p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">VMMS System Overview</h2>
              <div className="w-24 h-1 bg-gradient-to-r from-green-500 to-blue-600 mx-auto mb-6"></div>
              <p className="text-lg text-gray-600 max-w-3xl mx-auto">
                Our Visitor & Material Management System ensures secure, efficient, and streamlined 
                operations across the Ethiopian IT Park facility.
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Visitor Management */}
              <div className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-xl">
                <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="bi bi-person-check-fill text-white text-2xl"></i>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Visitor Management</h3>
                <p className="text-sm text-gray-600">
                  Digital registration, QR codes, and real-time visitor tracking for enhanced security
                </p>
              </div>

              {/* Material Tracking */}
              <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="bi bi-box-seam-fill text-white text-2xl"></i>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Material Tracking</h3>
                <p className="text-sm text-gray-600">
                  Comprehensive material management with QR codes and gate pass validation
                </p>
              </div>

              {/* Multi-Tenant Support */}
              <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl">
                <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="bi bi-building-fill text-white text-2xl"></i>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Multi-Tenant</h3>
                <p className="text-sm text-gray-600">
                  Secure isolated environments for multiple organizations and companies
                </p>
              </div>

              {/* Security & Compliance */}
              <div className="text-center p-6 bg-gradient-to-br from-red-50 to-red-100 rounded-xl">
                <div className="w-16 h-16 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="bi bi-shield-check-fill text-white text-2xl"></i>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Security</h3>
                <p className="text-sm text-gray-600">
                  Enterprise-grade security with role-based access and audit trails
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Key Features */}
        <div className="mb-12">
          <div className="bg-white rounded-xl shadow-lg p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">System Capabilities</h2>
              <div className="w-24 h-1 mx-auto" style={{backgroundImage: 'linear-gradient(100deg, rgb(22, 40, 79) 2%, rgb(12, 124, 146) 100%)'}}></div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <i className="bi bi-check-circle-fill text-green-500 text-xl mt-1"></i>
                  <div>
                    <h4 className="font-semibold text-gray-900">Digital Visitor Registration</h4>
                    <p className="text-gray-600 text-sm">Streamlined check-in process with QR code generation</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <i className="bi bi-check-circle-fill text-green-500 text-xl mt-1"></i>
                  <div>
                    <h4 className="font-semibold text-gray-900">Real-time Tracking</h4>
                    <p className="text-gray-600 text-sm">Live monitoring of visitors and materials movement</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <i className="bi bi-check-circle-fill text-green-500 text-xl mt-1"></i>
                  <div>
                    <h4 className="font-semibold text-gray-900">Automated Notifications</h4>
                    <p className="text-gray-600 text-sm">Instant alerts for arrivals, departures, and approvals</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <i className="bi bi-check-circle-fill text-green-500 text-xl mt-1"></i>
                  <div>
                    <h4 className="font-semibold text-gray-900">Gate Pass System</h4>
                    <p className="text-gray-600 text-sm">Secure material entry and exit validation</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <i className="bi bi-check-circle-fill text-blue-500 text-xl mt-1"></i>
                  <div>
                    <h4 className="font-semibold text-gray-900">Role-based Access Control</h4>
                    <p className="text-gray-600 text-sm">Customized permissions for different user roles</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <i className="bi bi-check-circle-fill text-blue-500 text-xl mt-1"></i>
                  <div>
                    <h4 className="font-semibold text-gray-900">Comprehensive Reporting</h4>
                    <p className="text-gray-600 text-sm">Detailed analytics and exportable reports</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <i className="bi bi-check-circle-fill text-blue-500 text-xl mt-1"></i>
                  <div>
                    <h4 className="font-semibold text-gray-900">Mobile Responsive</h4>
                    <p className="text-gray-600 text-sm">Optimized for desktop, tablet, and mobile devices</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <i className="bi bi-check-circle-fill text-blue-500 text-xl mt-1"></i>
                  <div>
                    <h4 className="font-semibold text-gray-900">Data Security</h4>
                    <p className="text-gray-600 text-sm">Enterprise-grade encryption and data protection</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="rounded-xl shadow-lg p-8 text-white text-center" style={{backgroundImage: 'linear-gradient(100deg, rgb(22, 40, 79) 2%, rgb(12, 124, 146) 100%)'}}>
          <h2 className="text-3xl font-bold mb-4">Ethiopian IT Park</h2>
          <p className="text-xl mb-6 text-blue-100">
            Driving Ethiopia's Digital Transformation
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="text-2xl font-bold mb-2">100+</div>
              <div className="text-blue-200">Technology Companies</div>
            </div>
            <div>
              <div className="text-2xl font-bold mb-2">24/7</div>
              <div className="text-blue-200">Security & Operations</div>
            </div>
       

            <div>
              <div className="text-2xl font-bold mb-2">10+</div>
              <div className="text-blue-200">Data Center</div>
            </div>


          </div>
          <div className="mt-8 text-center">
            <p className="text-blue-100">
              Building the future of technology in Ethiopia, one innovation at a time
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommonDashboard;
