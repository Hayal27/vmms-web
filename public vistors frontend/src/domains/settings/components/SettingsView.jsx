import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTheme } from '../../../shared/services/ThemeService';
import { SystemConfig, ConfigManager } from '../../../core/config/SystemConfig';
import '../../../assets/css/Dashboard.css';

const Settings = () => {
  const { getThemeClasses } = useTheme();
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState({
    general: {
      siteName: 'IT ERP System',
      siteDescription: 'Enterprise Resource Planning System',
      adminEmail: 'admin@company.com',
      timezone: 'UTC',
      language: 'en',
      dateFormat: 'YYYY-MM-DD',
      maintenanceMode: false
    },
    security: {
      passwordMinLength: 8,
      requireSpecialChars: true,
      requireNumbers: true,
      requireUppercase: true,
      sessionTimeout: 30,
      maxLoginAttempts: 5,
      twoFactorAuth: false,
      ipWhitelist: ''
    },
    notifications: {
      emailNotifications: true,
      smsNotifications: false,
      pushNotifications: true,
      newUserRegistration: true,
      systemAlerts: true,
      weeklyReports: true,
      maintenanceAlerts: true
    },
    backup: {
      autoBackup: true,
      backupFrequency: 'daily',
      backupRetention: 30,
      backupLocation: 'local',
      lastBackup: '2024-01-15 10:30:00'
    }
  });
  
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [systemInfo, setSystemInfo] = useState({
    version: '2.0.1',
    database: 'MySQL 8.0',
    server: 'Apache 2.4',
    php: 'PHP 8.1',
    storage: '45.2 GB / 100 GB',
    uptime: '15 days, 4 hours'
  });

  useEffect(() => {
    fetchSettings();
    fetchSystemInfo();
  }, []);

  const fetchSettings = async () => {
    try {
      // Simulate API call - replace with actual endpoint
      // const response = await axios.get('https://vmms.api.wingtechai.com/api/settings');
      // setSettings(response.data);
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const fetchSystemInfo = async () => {
    try {
      // Simulate API call - replace with actual endpoint
      // const response = await axios.get('https://vmms.api.wingtechai.com/api/system-info');
      // setSystemInfo(response.data);
    } catch (error) {
      console.error('Error fetching system info:', error);
    }
  };

  const handleSettingChange = (category, setting, value) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [setting]: value
      }
    }));
  };

  const handleSaveSettings = async () => {
    try {
      setIsSaving(true);
      setSaveMessage('');
      
      // Simulate API call - replace with actual endpoint
      // await axios.put('https://vmms.api.wingtechai.com/api/settings', settings);
      
      // Simulate save delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setSaveMessage('Settings saved successfully!');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      setSaveMessage('Error saving settings. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleBackupNow = async () => {
    try {
      // Simulate backup process
      await new Promise(resolve => setTimeout(resolve, 2000));
      alert('Backup completed successfully!');
      
      // Update last backup time
      setSettings(prev => ({
        ...prev,
        backup: {
          ...prev.backup,
          lastBackup: new Date().toLocaleString()
        }
      }));
    } catch (error) {
      console.error('Backup failed:', error);
      alert('Backup failed. Please try again.');
    }
  };

  const renderGeneralSettings = () => (
    <div className="settings-section">
      <h5>General Settings</h5>
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label">Site Name</label>
          <input 
            type="text" 
            className="form-control"
            value={settings.general.siteName}
            onChange={(e) => handleSettingChange('general', 'siteName', e.target.value)}
          />
        </div>
        <div className="col-md-6">
          <label className="form-label">Admin Email</label>
          <input 
            type="email" 
            className="form-control"
            value={settings.general.adminEmail}
            onChange={(e) => handleSettingChange('general', 'adminEmail', e.target.value)}
          />
        </div>
        <div className="col-12">
          <label className="form-label">Site Description</label>
          <textarea 
            className="form-control" 
            rows="3"
            value={settings.general.siteDescription}
            onChange={(e) => handleSettingChange('general', 'siteDescription', e.target.value)}
          />
        </div>
        <div className="col-md-4">
          <label className="form-label">Timezone</label>
          <select 
            className="form-select"
            value={settings.general.timezone}
            onChange={(e) => handleSettingChange('general', 'timezone', e.target.value)}
          >
            <option value="UTC">UTC</option>
            <option value="America/New_York">Eastern Time</option>
            <option value="America/Chicago">Central Time</option>
            <option value="America/Los_Angeles">Pacific Time</option>
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label">Language</label>
          <select 
            className="form-select"
            value={settings.general.language}
            onChange={(e) => handleSettingChange('general', 'language', e.target.value)}
          >
            <option value="en">English</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="de">German</option>
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label">Date Format</label>
          <select 
            className="form-select"
            value={settings.general.dateFormat}
            onChange={(e) => handleSettingChange('general', 'dateFormat', e.target.value)}
          >
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
          </select>
        </div>
        <div className="col-12">
          <div className="form-check">
            <input 
              className="form-check-input" 
              type="checkbox" 
              id="maintenanceMode"
              checked={settings.general.maintenanceMode}
              onChange={(e) => handleSettingChange('general', 'maintenanceMode', e.target.checked)}
            />
            <label className="form-check-label" htmlFor="maintenanceMode">
              Enable Maintenance Mode
            </label>
          </div>
        </div>
      </div>
    </div>
  );

  const renderSecuritySettings = () => (
    <div className="settings-section">
      <h5>Security Settings</h5>
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label">Minimum Password Length</label>
          <input 
            type="number" 
            className="form-control"
            min="6"
            max="20"
            value={settings.security.passwordMinLength}
            onChange={(e) => handleSettingChange('security', 'passwordMinLength', parseInt(e.target.value))}
          />
        </div>
        <div className="col-md-6">
          <label className="form-label">Session Timeout (minutes)</label>
          <input 
            type="number" 
            className="form-control"
            min="5"
            max="120"
            value={settings.security.sessionTimeout}
            onChange={(e) => handleSettingChange('security', 'sessionTimeout', parseInt(e.target.value))}
          />
        </div>
        <div className="col-md-6">
          <label className="form-label">Max Login Attempts</label>
          <input 
            type="number" 
            className="form-control"
            min="3"
            max="10"
            value={settings.security.maxLoginAttempts}
            onChange={(e) => handleSettingChange('security', 'maxLoginAttempts', parseInt(e.target.value))}
          />
        </div>
        <div className="col-12">
          <label className="form-label">Password Requirements</label>
          <div className="row g-2">
            <div className="col-md-3">
              <div className="form-check">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="requireSpecialChars"
                  checked={settings.security.requireSpecialChars}
                  onChange={(e) => handleSettingChange('security', 'requireSpecialChars', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="requireSpecialChars">
                  Special Characters
                </label>
              </div>
            </div>
            <div className="col-md-3">
              <div className="form-check">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="requireNumbers"
                  checked={settings.security.requireNumbers}
                  onChange={(e) => handleSettingChange('security', 'requireNumbers', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="requireNumbers">
                  Numbers
                </label>
              </div>
            </div>
            <div className="col-md-3">
              <div className="form-check">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="requireUppercase"
                  checked={settings.security.requireUppercase}
                  onChange={(e) => handleSettingChange('security', 'requireUppercase', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="requireUppercase">
                  Uppercase Letters
                </label>
              </div>
            </div>
            <div className="col-md-3">
              <div className="form-check">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="twoFactorAuth"
                  checked={settings.security.twoFactorAuth}
                  onChange={(e) => handleSettingChange('security', 'twoFactorAuth', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="twoFactorAuth">
                  Two-Factor Auth
                </label>
              </div>
            </div>
          </div>
        </div>
        <div className="col-12">
          <label className="form-label">IP Whitelist (comma-separated)</label>
          <textarea 
            className="form-control" 
            rows="3"
            placeholder="192.168.1.1, 10.0.0.1"
            value={settings.security.ipWhitelist}
            onChange={(e) => handleSettingChange('security', 'ipWhitelist', e.target.value)}
          />
        </div>
      </div>
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="settings-section">
      <h5>Notification Settings</h5>
      <div className="row g-3">
        <div className="col-12">
          <label className="form-label">Notification Channels</label>
          <div className="row g-2">
            <div className="col-md-4">
              <div className="form-check">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="emailNotifications"
                  checked={settings.notifications.emailNotifications}
                  onChange={(e) => handleSettingChange('notifications', 'emailNotifications', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="emailNotifications">
                  Email Notifications
                </label>
              </div>
            </div>
            <div className="col-md-4">
              <div className="form-check">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="smsNotifications"
                  checked={settings.notifications.smsNotifications}
                  onChange={(e) => handleSettingChange('notifications', 'smsNotifications', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="smsNotifications">
                  SMS Notifications
                </label>
              </div>
            </div>
            <div className="col-md-4">
              <div className="form-check">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="pushNotifications"
                  checked={settings.notifications.pushNotifications}
                  onChange={(e) => handleSettingChange('notifications', 'pushNotifications', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="pushNotifications">
                  Push Notifications
                </label>
              </div>
            </div>
          </div>
        </div>
        <div className="col-12">
          <label className="form-label">Event Notifications</label>
          <div className="row g-2">
            <div className="col-md-6">
              <div className="form-check">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="newUserRegistration"
                  checked={settings.notifications.newUserRegistration}
                  onChange={(e) => handleSettingChange('notifications', 'newUserRegistration', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="newUserRegistration">
                  New User Registration
                </label>
              </div>
            </div>
            <div className="col-md-6">
              <div className="form-check">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="systemAlerts"
                  checked={settings.notifications.systemAlerts}
                  onChange={(e) => handleSettingChange('notifications', 'systemAlerts', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="systemAlerts">
                  System Alerts
                </label>
              </div>
            </div>
            <div className="col-md-6">
              <div className="form-check">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="weeklyReports"
                  checked={settings.notifications.weeklyReports}
                  onChange={(e) => handleSettingChange('notifications', 'weeklyReports', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="weeklyReports">
                  Weekly Reports
                </label>
              </div>
            </div>
            <div className="col-md-6">
              <div className="form-check">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="maintenanceAlerts"
                  checked={settings.notifications.maintenanceAlerts}
                  onChange={(e) => handleSettingChange('notifications', 'maintenanceAlerts', e.target.checked)}
                />
                <label className="form-check-label" htmlFor="maintenanceAlerts">
                  Maintenance Alerts
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen ${getThemeClasses('bg', 'secondary')} transition-all duration-300`}>
      {/* Enterprise Header with Beautiful Design */}
      <div className="relative overflow-hidden bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 border-b border-gray-200">
        <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
        <div className="relative px-6 py-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-start space-x-4">
              <div className="relative">
                <div className="w-16 h-16 bg-gradient-to-br from-green-500 via-emerald-600 to-teal-600 rounded-2xl flex items-center justify-center shadow-xl">
                  <i className="bi bi-gear text-white text-2xl"></i>
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                  <i className="bi bi-wrench text-white text-sm font-bold"></i>
                </div>
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-green-800 to-emerald-800 bg-clip-text text-transparent">
                  System Settings
                </h1>
                <p className="text-gray-600 mt-2 text-lg max-w-2xl">
                  Configure and customize your VMMS system with enterprise-grade settings. Manage security, notifications, and system preferences.
                </p>
                <div className="flex items-center space-x-4 mt-4">
                  <div className="flex items-center space-x-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                    <i className="bi bi-shield-check"></i>
                    <span>Secure Configuration</span>
                  </div>
                  <div className="flex items-center space-x-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                    <i className="bi bi-gear"></i>
                    <span>Enterprise Ready</span>
                  </div>
                  <div className="flex items-center space-x-2 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                    <i className="bi bi-lightning"></i>
                    <span>Real-time Updates</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Enhanced Control Panel */}
            <div className="flex items-center space-x-3">
              <button 
                className="px-6 py-3 border border-gray-300 rounded-xl text-gray-700 hover:bg-white hover:shadow-md flex items-center space-x-2 transition-all duration-300 font-medium hover:scale-105"
                onClick={() => window.location.reload()}
                title="Refresh settings"
              >
                <i className="bi bi-arrow-clockwise"></i>
                <span>Refresh</span>
              </button>
              
              <button 
                onClick={handleSaveSettings}
                disabled={isSaving}
                className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 flex items-center space-x-2 shadow-lg hover:shadow-xl transition-all duration-300 font-medium hover:scale-105"
              >
                <i className={`bi ${isSaving ? 'bi-hourglass-split animate-spin' : 'bi-check-lg'}`}></i>
                <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Alert Messages */}
      <div className="px-6 py-4">
        {saveMessage && (
          <div className={`mb-6 p-4 border-l-4 rounded-r-xl shadow-sm animate-slide-down ${
            saveMessage.includes('Error') 
              ? 'bg-red-50 border-red-500' 
              : 'bg-green-50 border-green-500'
          }`}>
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  saveMessage.includes('Error') 
                    ? 'bg-red-100' 
                    : 'bg-green-100'
                }`}>
                  <i className={`bi ${
                    saveMessage.includes('Error') 
                      ? 'bi-exclamation-triangle text-red-600' 
                      : 'bi-check-circle text-green-600'
                  }`}></i>
                </div>
              </div>
              <div className="ml-3 flex-1">
                <h3 className={`text-sm font-medium ${
                  saveMessage.includes('Error') 
                    ? 'text-red-800' 
                    : 'text-green-800'
                }`}>
                  {saveMessage.includes('Error') ? 'Error' : 'Success'}
                </h3>
                <p className={`text-sm mt-1 ${
                  saveMessage.includes('Error') 
                    ? 'text-red-700' 
                    : 'text-green-700'
                }`}>
                  {saveMessage}
                </p>
              </div>
              <button 
                onClick={() => setSaveMessage('')}
                className={`flex-shrink-0 ml-4 transition-colors ${
                  saveMessage.includes('Error') 
                    ? 'text-red-400 hover:text-red-600' 
                    : 'text-green-400 hover:text-green-600'
                }`}
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Beautiful Tab Navigation and Content */}
      <div className="px-6 flex flex-col lg:flex-row gap-6">
        {/* Settings Navigation Sidebar */}
        <div className="lg:w-80">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden sticky top-6">
            <div className="bg-gradient-to-r from-gray-50 to-slate-50 px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
                <i className="bi bi-list-ul text-gray-600"></i>
                <span>Settings Categories</span>
              </h3>
            </div>
            <div className="p-2">
              <nav className="space-y-1">
                <button 
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-left transition-all duration-300 ${
                    activeTab === 'general' 
                      ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg transform scale-105' 
                      : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  onClick={() => setActiveTab('general')}
                >
                  <i className="bi bi-gear text-lg"></i>
                  <span className="font-medium">General Settings</span>
                </button>
                <button 
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-left transition-all duration-300 ${
                    activeTab === 'security' 
                      ? 'bg-gradient-to-r from-red-500 to-pink-600 text-white shadow-lg transform scale-105' 
                      : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  onClick={() => setActiveTab('security')}
                >
                  <i className="bi bi-shield-lock text-lg"></i>
                  <span className="font-medium">Security</span>
                </button>
                <button 
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-left transition-all duration-300 ${
                    activeTab === 'notifications' 
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg transform scale-105' 
                      : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  onClick={() => setActiveTab('notifications')}
                >
                  <i className="bi bi-bell text-lg"></i>
                  <span className="font-medium">Notifications</span>
                </button>
                <button 
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-left transition-all duration-300 ${
                    activeTab === 'backup' 
                      ? 'bg-gradient-to-r from-purple-500 to-violet-600 text-white shadow-lg transform scale-105' 
                      : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  onClick={() => setActiveTab('backup')}
                >
                  <i className="bi bi-cloud-arrow-up text-lg"></i>
                  <span className="font-medium">Backup & Restore</span>
                </button>
                <button 
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-left transition-all duration-300 ${
                    activeTab === 'system' 
                      ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-lg transform scale-105' 
                      : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  onClick={() => setActiveTab('system')}
                >
                  <i className="bi bi-info-circle text-lg"></i>
                  <span className="font-medium">System Info</span>
                </button>
              </nav>
            </div>
          </div>
        </div>

        {/* Settings Content */}
        <div className="flex-1">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
            <div className={`px-6 py-4 border-b border-gray-200 ${
              activeTab === 'general' ? 'bg-gradient-to-r from-green-50 to-emerald-50' :
              activeTab === 'security' ? 'bg-gradient-to-r from-red-50 to-pink-50' :
              activeTab === 'notifications' ? 'bg-gradient-to-r from-blue-50 to-indigo-50' :
              activeTab === 'backup' ? 'bg-gradient-to-r from-purple-50 to-violet-50' :
              'bg-gradient-to-r from-orange-50 to-amber-50'
            }`}>
              <h3 className="text-xl font-bold text-gray-900 flex items-center space-x-2">
                <i className={`bi ${
                  activeTab === 'general' ? 'bi-gear text-green-600' :
                  activeTab === 'security' ? 'bi-shield-lock text-red-600' :
                  activeTab === 'notifications' ? 'bi-bell text-blue-600' :
                  activeTab === 'backup' ? 'bi-cloud-arrow-up text-purple-600' :
                  'bi-info-circle text-orange-600'
                } text-xl`}></i>
                <span>
                  {activeTab === 'general' ? 'General Settings' :
                   activeTab === 'security' ? 'Security Configuration' :
                   activeTab === 'notifications' ? 'Notification Preferences' :
                   activeTab === 'backup' ? 'Backup & Restore' :
                   'System Information'}
                </span>
              </h3>
            </div>
            <div className="p-6">
              {activeTab === 'general' && renderGeneralSettings()}
              {activeTab === 'security' && renderSecuritySettings()}
              {activeTab === 'notifications' && renderNotificationSettings()}
              
              {activeTab === 'backup' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                        <i className="bi bi-gear-fill text-purple-600"></i>
                        <span>Backup Configuration</span>
                      </h4>
                      <div className="space-y-4">
                        <div className="flex items-center space-x-3">
                          <input 
                            type="checkbox" 
                            id="autoBackup"
                            checked={settings.backup.autoBackup}
                            onChange={(e) => handleSettingChange('backup', 'autoBackup', e.target.checked)}
                            className="w-4 h-4 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500"
                          />
                          <label htmlFor="autoBackup" className="text-sm font-medium text-gray-700">
                            Enable Automatic Backup
                          </label>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Backup Frequency</label>
                          <select 
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            value={settings.backup.backupFrequency}
                            onChange={(e) => handleSettingChange('backup', 'backupFrequency', e.target.value)}
                          >
                            <option value="hourly">Hourly</option>
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Retention Period (days)</label>
                          <input 
                            type="number" 
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            min="1"
                            max="365"
                            value={settings.backup.backupRetention}
                            onChange={(e) => handleSettingChange('backup', 'backupRetention', parseInt(e.target.value))}
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                        <i className="bi bi-clock-history text-purple-600"></i>
                        <span>Backup Status</span>
                      </h4>
                      <div className="bg-purple-50 p-4 rounded-xl">
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Last Backup</label>
                            <p className="text-sm text-gray-600 font-mono bg-white px-3 py-2 rounded border">
                              {settings.backup.lastBackup}
                            </p>
                          </div>
                          <button 
                            className="w-full px-4 py-2 bg-gradient-to-r from-purple-600 to-violet-600 text-white rounded-lg hover:from-purple-700 hover:to-violet-700 flex items-center justify-center space-x-2 transition-all duration-300 font-medium"
                            onClick={handleBackupNow}
                          >
                            <i className="bi bi-cloud-arrow-up"></i>
                            <span>Backup Now</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {activeTab === 'system' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-orange-50 p-6 rounded-xl">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                        <i className="bi bi-server text-orange-600"></i>
                        <span>System Information</span>
                      </h4>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center py-2 border-b border-orange-200">
                          <span className="font-medium text-gray-700">System Version:</span>
                          <span className="text-gray-900 font-mono">{systemInfo.version}</span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-orange-200">
                          <span className="font-medium text-gray-700">Database:</span>
                          <span className="text-gray-900 font-mono">{systemInfo.database}</span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-orange-200">
                          <span className="font-medium text-gray-700">Web Server:</span>
                          <span className="text-gray-900 font-mono">{systemInfo.server}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-amber-50 p-6 rounded-xl">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center space-x-2">
                        <i className="bi bi-speedometer2 text-amber-600"></i>
                        <span>Performance Metrics</span>
                      </h4>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center py-2 border-b border-amber-200">
                          <span className="font-medium text-gray-700">PHP Version:</span>
                          <span className="text-gray-900 font-mono">{systemInfo.php}</span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-amber-200">
                          <span className="font-medium text-gray-700">Storage Usage:</span>
                          <span className="text-gray-900 font-mono">{systemInfo.storage}</span>
                        </div>
                        <div className="flex justify-between items-center py-2">
                          <span className="font-medium text-gray-700">System Uptime:</span>
                          <span className="text-gray-900 font-mono">{systemInfo.uptime}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
