/**
 * Enterprise SystemConfig.js - Single Source of Truth for VMMS
 * Ethiopian IT Park Corporation - Visitor & Material Management System
 * 
 * This configuration drives the entire application behavior:
 * - Feature flags for all functionality
 * - UI/UX settings and themes
 * - API endpoints and authentication
 * - Business rules and permissions
 * - Performance and monitoring settings
 * 
 * Consolidated from:
 * - FeatureConfig.js
 * - UIConfig.js
 * - PageConfig.js
 * - RoutingConfig.js
 * - EnvironmentConfig.js
 * - Environment-specific configurations
 * 
 * @author VMMS Development Team
 * @version 3.0.0 - Consolidated Configuration
 * @organization Ethiopian IT Park Corporation
 */

// Environment detection and validation
const isDevelopment = () => import.meta.env.MODE === 'development';
const isProduction = () => import.meta.env.MODE === 'production';

/**
 * Type-safe environment variable getter with validation
 * @param {string} key - Environment variable key
 * @param {*} defaultValue - Default value
 * @param {string} type - Expected type (string, number, boolean)
 * @returns {*} Typed environment value
 */
const getEnvVar = (key, defaultValue = null, type = 'string') => {
  const rawValue = import.meta.env[key];

  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return defaultValue;
  }

  switch (type) {
    case 'number':
      const numValue = Number(rawValue);
      return isNaN(numValue) ? defaultValue : numValue;
    case 'boolean':
      return rawValue === 'true' || rawValue === '1' || rawValue === 'yes';
    default:
      return String(rawValue);
  }
};

export const SystemConfig = {
  // Application Metadata - Ethiopian IT Park Corporation
  app: {
    name: getEnvVar('VITE_APP_NAME', 'VMMS - Ethiopian IT Park'),
    version: getEnvVar('VITE_APP_VERSION', '3.0.0'),
    description: 'Visitor & Material Management System for Ethiopian IT Park Corporation',
    client: 'Ethiopian IT Park Corporation (EITPC)',
    environment: import.meta.env.MODE,
    apiBaseUrl: getEnvVar('VITE_API_BASE_URL', 'https://api.vmms.ethiopianitpark.et/api'),
    websocketUrl: getEnvVar('VITE_WEBSOCKET_URL', 'ws://localhost:5000'),
    supportedLanguages: ['en', 'am'],
    defaultLanguage: getEnvVar('VITE_DEFAULT_LANGUAGE', 'en'),
    timezone: getEnvVar('VITE_TIMEZONE', 'Africa/Addis_Ababa'),
    currency: getEnvVar('VITE_CURRENCY', 'ETB'),
    dateFormat: getEnvVar('VITE_DATE_FORMAT', 'DD/MM/YYYY'),
    timeFormat: getEnvVar('VITE_TIME_FORMAT', 'HH:mm')
  },

  // Environment Configuration
  environment: {
    isDevelopment: isDevelopment(),
    isProduction: isProduction(),
    enableDebugMode: getEnvVar('VITE_DEBUG_MODE', 'false') === 'true',
    enableDevTools: isDevelopment() && getEnvVar('VITE_DEV_TOOLS', 'true') === 'true',
    enableHotReload: isDevelopment(),
    logLevel: getEnvVar('VITE_LOG_LEVEL', isDevelopment() ? 'debug' : 'error')
  },

  // API Configuration
  api: {
    baseUrl: getEnvVar('VITE_API_BASE_URL', 'https://api.vmms.ethiopianitpark.et/api'),
    timeout: parseInt(getEnvVar('VITE_API_TIMEOUT', '10000')),
    retryAttempts: parseInt(getEnvVar('VITE_API_RETRY_ATTEMPTS', '3')),
    retryDelay: parseInt(getEnvVar('VITE_API_RETRY_DELAY', '1000')),
    enableCaching: getEnvVar('VITE_API_CACHING', 'true') === 'true',
    cacheTimeout: parseInt(getEnvVar('VITE_API_CACHE_TIMEOUT', '300000')), // 5 minutes
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      employees: '/api/employees',
      tenants: '/api/tenants',
      materials: '/api/materials',
      visitors: '/api/visitors',
      approvals: '/api/approvals',
      reports: '/api/reports',
      notifications: '/api/notifications',
      menuPermissions: '/api/menu-permissions'
    }
  },

  // Feature Flags - Comprehensive VMMS Feature Control
  features: {
    // Core VMMS Modules (11 Main Modules)
    tenantManagement: true,
    materialManagement: true,
    visitorManagement: true,
    userRoleManagement: true,
    systemConfiguration: true,
    automationWorkflows: true,
    reportingAnalytics: true,
    securityCompliance: true,
    systemAdministration: true,
    communication: true,
    aiEnhancements: false,

    // Tenant Management Features (19 functionalities)
    tenantRegistration: true,
    tenantBranding: true,
    tenantDashboard: true,
    tenantUserManagement: true,
    tenantApprovalWorkflows: true,
    tenantNotifications: true,
    tenantReporting: true,
    tenantMultiLanguage: true,
    tenantActivityTracking: true,
    tenantAutoDisable: true,
    tenantOnboardingWizard: true,
    tenantRoleBasedDashboard: true,
    tenantDataExport: true,
    tenantContractManagement: true,
    tenantBillingCycle: true,
    tenantSettingsConfig: true,
    tenantLogoUpload: true,
    tenantColorThemes: true,

    // Material Management Features (20 functionalities)
    materialRegistration: true,
    materialTracking: true,
    materialQRGeneration: true,
    materialApprovalWorkflow: true,
    materialCheckInOut: true,
    materialDuplicateDetection: true,
    materialReturnTracking: true,
    materialHoldExpiry: true,
    materialNotifications: true,
    materialRejectionWorkflow: true,
    materialDashboard: true,
    materialOverdueAlerts: true,
    materialHistoryLogs: true,
    materialAutoArchival: true,
    materialReporting: true,
    materialDocumentUpload: true,
    materialCategoryManagement: true,
    materialStatusTracking: true,
    materialBulkOperations: true,
    materialPerformanceAnalytics: true,

    // Visitor Management Features (16 functionalities)
    visitorPreRegistration: true,
    visitorApprovalRequest: true,
    visitorQRCheckIn: true,
    visitorBadgePrinting: true,
    visitorRealTimeTracking: true,
    visitorDuplicateDetection: true,
    visitorHostNotifications: true,
    visitorPurposeTracking: true,
    visitorPhotoUpload: true,
    visitorOverstayAlerts: true,
    visitorTimelineLog: true,
    visitorMultiLevelApproval: true,
    visitorDashboard: true,
    visitorFacialRecognition: false,
    visitorAnalytics: true,
    visitorTrafficHeatmaps: true,

    // System Features
    qrCodeGeneration: true,
    bulkOperations: true,
    advancedReporting: true,
    realTimeNotifications: true,
    multiLanguage: true,
    darkMode: true,
    mobileApp: true,
    apiIntegrations: true,
    auditLogging: true,
    dataExport: true,
    customBranding: true,
    approvalWorkflows: true,
    slaManagement: true,
    biometricAuth: false,
    facialRecognition: false,
    offlineMode: true,
    progressiveCaching: true,
    globalSearch: true,
    dynamicConfigLoader: true,
    systemHealthMonitoring: true
  },

  // UI Configuration
  ui: {
    // Theme Configuration
    theme: {
      defaultMode: 'light',
      supportedModes: ['light', 'dark', 'auto'],
      // Ethiopian IT Park Corporation Brand Colors
      primaryColors: {
        light: {
          primary: '#0C7C92',    // Ethiopian IT Park Teal
          secondary: '#6EC9C4',  // Ethiopian IT Park Light Teal
          accent: '#16284F',     // Ethiopian IT Park Navy
          success: '#10B981',
          warning: '#F59E0B',
          error: '#EF4444',
          info: '#06B6D4'
        },
        dark: {
          primary: '#6EC9C4',    // Light Teal for dark mode
          secondary: '#0C7C92',  // Teal for dark mode
          accent: '#16284F',     // Navy stays same
          success: '#34D399',
          warning: '#FBBF24',
          error: '#F87171',
          info: '#22D3EE'
        }
      },
      fonts: {
        primary: 'Inter, system-ui, sans-serif',
        secondary: 'Roboto, Arial, sans-serif',
        mono: 'JetBrains Mono, Consolas, monospace'
      }
    },

    // Layout Configuration
    layout: {
      sidebar: {
        defaultWidth: 280,
        collapsedWidth: 80,
        breakpoints: {
          mobile: 640,
          tablet: 1024,
          desktop: 1280
        },
        autoCollapse: true,
        persistState: true
      },
      header: {
        height: 64,
        showBranding: true,
        showSearch: true,
        showNotifications: true,
        showProfile: true
      },
      content: {
        maxWidth: '1400px',
        padding: '24px',
        animation: 'fade-in'
      }
    },

    // Component Defaults
    components: {
      table: {
        pageSize: 25,
        pageSizes: [10, 25, 50, 100],
        showPagination: true,
        showSearch: true,
        showFilters: true,
        exportFormats: ['csv', 'excel', 'pdf']
      },
      forms: {
        validateOnChange: true,
        showRequiredIndicator: true,
        autoSave: false,
        confirmOnExit: true
      },
      modals: {
        backdrop: 'blur',
        closeOnEscape: true,
        closeOnBackdrop: false,
        animation: 'scale'
      }
    }
  },

  // Business Rules Configuration
  business: {
    // Ethiopian IT Park Buildings Configuration
    buildings: [
      {
        id: 'b1',
        name: 'IT Service Center Building 1',
        description: 'Main technology office space for IT and software companies',
        floors: ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor']
      },
      {
        id: 'b2',
        name: 'IT Service Center Building 2',
        description: 'Advanced workspace for technology service providers',
        floors: ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor']
      },
      {
        id: 'b3',
        name: 'BPO Building',
        description: 'Dedicated for Business Process Outsourcing and call center tenants',
        floors: ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor']
      },
      {
        id: 'b4',
        name: 'Incubation Center',
        description: 'Startup incubation and innovation support building',
        floors: ['Ground Floor', '1st Floor', '2nd Floor']
      },
      {
        id: 'b5',
        name: 'Research & Development Center',
        description: 'Houses R&D and innovation-driven companies',
        floors: ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor']
      }
    ],

    // Tenant Management Configuration
    tenants: {
      maxTenantsPerOrg: 100,
      businessTypes: [
        'Software Development & Cloud Solutions',
        'AI & Data Analytics',
        'Cloud Infrastructure & Hosting',
        'Incubation & Startup Support',
        'Research & Development',
        'Business Process Outsourcing',
        'IT Consulting Services',
        'Digital Marketing'
      ],
      defaultApprovalFlow: ['Admin', 'Tenant Manager', 'Security'],
      // Standard IT Park configuration
      standardLimits: {
        maxUsers: 50,
        maxMaterials: 500,
        features: ['all']
      },
      branding: {
        allowCustomLogo: true,
        allowCustomColors: true,
        allowCustomFonts: false,
        maxLogoSize: '2MB',
        supportedFormats: ['png', 'jpg', 'svg']
      },
      features: {
        staffManagement: true,
        dashboardKPIs: true,
        reporting: true,
        notifications: true,
        branding: true
      }
    },

    // Material Management Configuration
    materials: {
      trackingNumber: {
        prefix: 'MAT',
        length: 8,
        format: 'MAT-YYYYMMDD-####'
      },
      categories: [
        'Electronics',
        'IT Equipment',
        'Office Equipment',
        'Infrastructure',
        'Research Equipment',
        'Furniture',
        'Documents',
        'Raw Materials',
        'Tools',
        'Safety Equipment',
        'Other'
      ],
      measurements: [
        'Pieces (pcs)',
        'Kilograms (kg)',
        'Liters (L)',
        'Meters (m)',
        'Boxes',
        'Pallets',
        'Sets',
        'Units',
        'Other'
      ],
      prohibitedItems: [
        'Firearms and Ammunition',
        'Explosives and Flammable Materials',
        'Illegal Drugs and Narcotics',
        'Hazardous Chemicals and Toxic Substances',
        'Radioactive Materials',
        'Corrosive Substances',
        'Sharp Weapons (unless authorized)',
        'Any other items prohibited by Ethiopian Law or IT Park Security Policy'
      ],
      statuses: [
        { id: 'pending', label: 'Pending Approval', color: 'warning' },
        { id: 'approved', label: 'Approved', color: 'success' },
        { id: 'rejected', label: 'Rejected', color: 'error' },
        { id: 'in_transit', label: 'In Transit', color: 'info' },
        { id: 'delivered', label: 'Delivered', color: 'success' },
        { id: 'checked_out', label: 'Checked Out', color: 'info' },
        { id: 'returned', label: 'Returned', color: 'secondary' },
        { id: 'overdue', label: 'Overdue', color: 'error' },
        { id: 'damaged', label: 'Damaged', color: 'error' },
        { id: 'lost', label: 'Lost', color: 'error' }
      ],
      priorities: [
        { id: 'low', label: 'Low', color: 'gray' },
        { id: 'normal', label: 'Normal', color: 'blue' },
        { id: 'high', label: 'High', color: 'orange' },
        { id: 'urgent', label: 'Urgent', color: 'red' }
      ],
      approvalWorkflows: {
        lowRisk: ['Tenant Manager', 'Security'],
        mediumRisk: ['Admin', 'Tenant Manager', 'Security'],
        highRisk: ['Admin', 'Security', 'Management']
      },
      qrCodeSettings: {
        enabled: true,
        expirationHours: 24,
        format: 'QR-{buildingCode}-{materialId}',
        includeTimestamp: true
      },
      automation: {
        duplicatePrevention: true,
        overdueAlerts: true,
        autoApprovalThreshold: 1000,
        slaTracking: true
      }
    },

    // Approval Workflows
    approvals: {
      defaultWorkflow: 'standard',
      workflows: {
        standard: {
          name: 'Standard Approval',
          steps: [
            { role: 'supervisor', required: true, timeout: 24 },
            { role: 'manager', required: false, timeout: 48 }
          ]
        },
        express: {
          name: 'Express Approval',
          steps: [
            { role: 'supervisor', required: true, timeout: 4 }
          ]
        },
        secure: {
          name: 'Secure Approval',
          steps: [
            { role: 'supervisor', required: true, timeout: 24 },
            { role: 'manager', required: true, timeout: 24 },
            { role: 'admin', required: true, timeout: 48 }
          ]
        }
      },
      sla: {
        defaultTimeout: 24, // hours
        escalationLevels: [
          { level: 1, timeout: 24, action: 'notify_supervisor' },
          { level: 2, timeout: 48, action: 'notify_manager' },
          { level: 3, timeout: 72, action: 'auto_approve' }
        ]
      }
    },

    // Workflow Configuration
    workflows: {
      approval: {
        timeoutHours: 48,
        escalationEnabled: true,
        parallelApproval: false,
        requireComments: true
      },
      notifications: {
        email: true,
        sms: false,
        inApp: true,
        realTime: true
      }
    }
  },

  // Security Configuration
  security: {
    authentication: {
      tokenExpiry: 24 * 60 * 60 * 1000, // 24 hours
      refreshThreshold: 5 * 60 * 1000, // 5 minutes
      maxLoginAttempts: 5,
      lockoutDuration: 15 * 60 * 1000, // 15 minutes
      passwordPolicy: {
        minLength: 8,
        requireUppercase: true,
        requireLowercase: true,
        requireNumbers: true,
        requireSpecialChars: true
      }
    },
    permissions: {
      roles: {
        admin: ['*'],
        manager: ['read:*', 'write:tenants', 'write:materials', 'approve:*'],
        supervisor: ['read:*', 'write:materials', 'approve:materials'],
        user: ['read:own', 'write:own'],
        guest: ['read:public']
      },
      resources: [
        'tenants', 'materials', 'users', 'reports', 'settings', 'approvals'
      ]
    }
  },

  // Integration Configuration
  integrations: {
    notifications: {
      channels: ['email', 'sms', 'push', 'webhook'],
      providers: {
        email: {
          default: 'smtp',
          smtp: {
            host: 'localhost',
            port: 587,
            secure: false
          }
        },
        sms: {
          default: 'twilio',
          twilio: {
            accountSid: 'your_twilio_account_sid',
            authToken: 'your_twilio_auth_token'
          }
        }
      }
    },
    storage: {
      provider: 'local', // local, s3, azure, gcp
      maxFileSize: '10MB',
      allowedTypes: ['image/*', 'application/pdf', 'text/*'],
      local: {
        path: '/uploads'
      }
    },
    qrCode: {
      size: 256,
      errorCorrectionLevel: 'M',
      margin: 4,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    }
  },

  // Performance Configuration
  performance: {
    caching: {
      enabled: true,
      ttl: 5 * 60 * 1000, // 5 minutes
      maxSize: 100 // MB
    },
    lazy: {
      enabled: true,
      threshold: 0.1,
      rootMargin: '50px'
    },
    pagination: {
      defaultSize: 25,
      maxSize: 100
    }
  },

  // Monitoring & Analytics
  monitoring: {
    enabled: false,
    errorReporting: {
      enabled: true,
      sampleRate: 1.0
    },
    performance: {
      enabled: true,
      sampleRate: 0.1
    },
    analytics: {
      enabled: true,
      trackPageViews: true,
      trackUserActions: true
    }
  },

  // Localization
  i18n: {
    defaultLanguage: 'en',
    supportedLanguages: [
      { code: 'en', name: 'English', flag: '🇺🇸' },
      { code: 'am', name: 'አማርኛ', flag: '🇪🇹' }
    ],
    fallbackLanguage: 'en',
    loadPath: '/locales/{{lng}}/{{ns}}.json'
  },

  // Menu Permissions Configuration
  menuPermissions: {
    ui: {
      animations: {
        enabled: true,
        duration: {
          fast: '150ms',
          normal: '300ms',
          slow: '500ms'
        }
      }
    },

    // Security Features
    security: {
      duplicateDetection: true,
      blacklistCheck: true,
      watchlistAlert: true,
      backgroundVerification: false,
      accessLevelControl: true,
      zoneRestrictions: true,
      escortRequired: false,
      emergencyEvacuation: true
    },

    // Badge Management
    badgeManagement: {
      printOnApproval: true,
      digitalBadge: true,
      qrCodeBadge: true,
      photoBadge: true,
      companyLogo: true,
      accessLevel: true,
      validityPeriod: true,
      returnRequired: false
    }
  },

  // Role-Based Functionalities Configuration
  roleBasedFunctionalities: {
    // Super Admin (EIT Park Headquarters) - 25+ functionalities
    superAdmin: {
      systemManagement: true,
      globalSettings: true,
      tenantManagement: true,
      buildingAssignment: true,
      workflowConfiguration: true,
      globalRolePermissions: true,
      menuConfiguration: true,
      apiIntegrations: true,
      systemBackupRestore: true,
      systemHealthMonitoring: true,
      userSessionManagement: true,
      notificationTemplates: true,
      defaultDashboardLayout: true,
      languageAccessibility: true,
      allReportsAnalytics: true,
      systemAuditLogs: true,
      slaComplianceMonitoring: true
    },

    // Admin (IT Park Operations Admin) - 20+ functionalities
    admin: {
      tenantOperations: true,
      tenantRegistration: true,
      tenantApproval: true,
      tenantBrandingManagement: true,
      tenantRoleAssignment: true,
      visitorOversight: true,
      visitorApproval: true,
      visitorBadgeGeneration: true,
      visitorAnalytics: true,
      materialOversight: true,
      materialApproval: true,
      materialWorkflowManagement: true,
      materialTracking: true,
      parkReports: true,
      consolidatedAnalytics: true
    },

    // Tenant Manager (Company Representative) - 30+ functionalities
    tenantManager: {
      tenantAdministration: true,
      companyProfileManagement: true,
      staffAccountManagement: true,
      internalRolePermissions: true,
      approvalWorkflowSetup: true,
      tenantConfiguration: true,
      visitorManagement: true,
      visitorApproval: true,
      visitorInvitations: true,
      visitorAnalytics: true,
      materialManagement: true,
      materialRegistration: true,
      materialGatePassRequests: true,
      materialApprovalTracking: true,
      materialReports: true,
      tenantDashboard: true,
      tenantDataExport: true,
      notificationConfiguration: true,
      autoReminders: true
    },

    // Security Guard / Gate Officer - 15+ functionalities
    securityGuard: {
      materialOperations: true,
      qrCodeScanning: true,
      materialVerification: true,
      gatePassageApproval: true,
      gateEntryExitLogging: true,
      overdueTracking: true,
      visitorOperations: true,
      visitorQRVerification: true,
      visitorAuthorization: true,
      entryExitTimestamps: true,
      physicalBadgeIssue: true,
      realTimeEntryLogs: true,
      dailySummaryReports: true,
      incidentReporting: true,
      suspiciousActivityReporting: true
    },

    // Receptionist / Front Desk Officer - 12+ functionalities
    receptionist: {
      visitorOperations: true,
      walkInRegistration: true,
      visitorPhotoCapture: true,
      visitorQRBadgeGeneration: true,
      hostNotification: true,
      visitorWaitingList: true,
      checkOutApproval: true,
      materialOperations: true,
      smallItemDeliveries: true,
      materialVerificationRequests: true,
      temporaryGatePasses: true,
      realTimeVisitorQueue: true,
      dailyVisitorSummary: true,
      visitorFiltering: true
    },

    // Visitor (External Guest) - 8 functionalities
    visitor: {
      visitorSelfService: true,
      onlineRegistration: true,
      hostSelection: true,
      documentUpload: true,
      approvalStatusTracking: true,
      qrCodeBadgeReceival: true,
      selfCheckInOut: true,
      visitHistory: true,
      emailSmsNotifications: true
    }
  },

  // Automation & System Engine Configuration
  automationEngine: {
    // Auto Approval Routing
    autoApprovalRouting: {
      enabled: true,
      rules: [
        { condition: 'material_value < 1000', action: 'auto_approve' },
        { condition: 'visitor_type == "regular"', action: 'fast_track' },
        { condition: 'material_priority == "high"', action: 'priority_queue' }
      ]
    },

    // Real-time Status Updates
    realTimeUpdates: {
      enabled: true,
      websocketUrl: 'ws://localhost:5000',
      updateInterval: 5000, // 5 seconds
      channels: ['materials', 'visitors', 'approvals', 'notifications']
    },

    // Notification Automation
    notificationAutomation: {
      enabled: true,
      channels: ['email', 'sms', 'push', 'in_app'],
      templates: {
        materialApproval: 'material_approved_template',
        visitorArrival: 'visitor_arrival_template',
        overdueAlert: 'overdue_alert_template',
        approvalReminder: 'approval_reminder_template'
      }
    },

    // Auto Reminders
    autoReminders: {
      enabled: true,
      pendingTaskReminder: 24, // hours
      overdueItemReminder: 12, // hours
      approvalEscalation: 48, // hours
      systemMaintenance: 168 // hours (weekly)
    },

    // Duplicate Prevention
    duplicatePrevention: {
      enabled: true,
      checkFields: ['email', 'phone', 'id_number'],
      tolerance: 0.8, // similarity threshold
      autoMerge: false,
      alertOnDuplicate: true
    },

    // QR Code Validation
    qrCodeValidation: {
      enabled: true,
      encryptionLevel: 'AES-256',
      expirationCheck: true,
      locationValidation: true,
      timeWindowValidation: true
    },

    // Auto Archiving
    autoArchiving: {
      enabled: true,
      completedMaterials: 30, // days
      completedVisits: 90, // days
      expiredApprovals: 7, // days
      systemLogs: 365 // days
    },

    // Background Jobs
    backgroundJobs: {
      enabled: true,
      schedules: {
        dailyCleanup: '0 2 * * *', // 2 AM daily
        weeklyReports: '0 9 * * 1', // 9 AM Monday
        monthlyArchive: '0 3 1 * *', // 3 AM first day of month
        systemHealthCheck: '*/15 * * * *' // Every 15 minutes
      }
    },

    // AI Pattern Detection (Optional)
    aiPatternDetection: {
      enabled: false,
      anomalyDetection: false,
      predictiveAnalytics: false,
      behaviorAnalysis: false,
      riskAssessment: false
    },

    // Workflow Escalation
    workflowEscalation: {
      enabled: true,
      timeoutActions: {
        level1: 'notify_supervisor',
        level2: 'notify_manager',
        level3: 'auto_approve_or_escalate'
      },
      escalationMatrix: {
        materials: ['Tenant Manager', 'Admin', 'Super Admin'],
        visitors: ['Host', 'Tenant Manager', 'Admin'],
        approvals: ['Supervisor', 'Manager', 'Admin']
      }
    }
  },

  // UI Configuration - Consolidated from UIConfig.js
  ui: {
    layout: {
      sidebar: {
        width: {
          expanded: getEnvVar('VITE_SIDEBAR_WIDTH_EXPANDED', '320px'),
          collapsed: getEnvVar('VITE_SIDEBAR_WIDTH_COLLAPSED', '80px')
        },
        breakpoint: parseInt(getEnvVar('VITE_SIDEBAR_BREAKPOINT', '1024')),
        animation: {
          duration: parseInt(getEnvVar('VITE_SIDEBAR_ANIMATION_DURATION', '300')),
          easing: getEnvVar('VITE_SIDEBAR_ANIMATION_EASING', 'cubic-bezier(0.4, 0, 0.2, 1)')
        },
        autoCollapse: getEnvVar('VITE_SIDEBAR_AUTO_COLLAPSE', 'true') === 'true'
      },
      header: {
        height: getEnvVar('VITE_HEADER_HEIGHT', '64px'),
        sticky: getEnvVar('VITE_HEADER_STICKY', 'true') === 'true',
        showBreadcrumbs: getEnvVar('VITE_HEADER_BREADCRUMBS', 'true') === 'true'
      },
      footer: {
        height: getEnvVar('VITE_FOOTER_HEIGHT', '48px'),
        show: getEnvVar('VITE_FOOTER_SHOW', 'true') === 'true'
      }
    },
    theme: {
      default: getEnvVar('VITE_DEFAULT_THEME', 'light'),
      allowUserChange: getEnvVar('VITE_ALLOW_THEME_CHANGE', 'true') === 'true',
      darkMode: getEnvVar('VITE_DARK_MODE_ENABLED', 'true') === 'true',
      systemTheme: getEnvVar('VITE_SYSTEM_THEME', 'true') === 'true'
    },
    components: {
      animations: {
        enabled: getEnvVar('VITE_ANIMATIONS_ENABLED', 'true') === 'true',
        duration: parseInt(getEnvVar('VITE_ANIMATION_DURATION', '200')),
        reducedMotion: getEnvVar('VITE_REDUCED_MOTION', 'false') === 'true'
      },
      tables: {
        defaultPageSize: parseInt(getEnvVar('VITE_TABLE_PAGE_SIZE', '25')),
        pageSizeOptions: [5, 10, 25, 50, 100],
        showPagination: getEnvVar('VITE_TABLE_PAGINATION', 'true') === 'true',
        showSearch: getEnvVar('VITE_TABLE_SEARCH', 'true') === 'true',
        showPageSizeSelector: getEnvVar('VITE_TABLE_PAGE_SIZE_SELECTOR', 'true') === 'true',
        showJumpToPage: getEnvVar('VITE_TABLE_JUMP_TO_PAGE', 'true') === 'true',
        showPageInfo: getEnvVar('VITE_TABLE_PAGE_INFO', 'true') === 'true',
        compactPagination: getEnvVar('VITE_TABLE_COMPACT_PAGINATION', 'false') === 'true'
      },
      forms: {
        autoSave: getEnvVar('VITE_FORM_AUTO_SAVE', 'true') === 'true',
        autoSaveInterval: parseInt(getEnvVar('VITE_FORM_AUTO_SAVE_INTERVAL', '30000')),
        validation: {
          realTime: getEnvVar('VITE_FORM_REAL_TIME_VALIDATION', 'true') === 'true',
          showErrors: getEnvVar('VITE_FORM_SHOW_ERRORS', 'true') === 'true'
        }
      }
    },
    accessibility: {
      enabled: getEnvVar('VITE_ACCESSIBILITY_ENABLED', 'true') === 'true',
      screenReader: getEnvVar('VITE_SCREEN_READER_SUPPORT', 'true') === 'true',
      keyboardNavigation: getEnvVar('VITE_KEYBOARD_NAVIGATION', 'true') === 'true',
      highContrast: getEnvVar('VITE_HIGH_CONTRAST', 'false') === 'true',
      fontSize: {
        adjustable: getEnvVar('VITE_ADJUSTABLE_FONT_SIZE', 'true') === 'true',
        default: getEnvVar('VITE_DEFAULT_FONT_SIZE', '14px'),
        min: getEnvVar('VITE_MIN_FONT_SIZE', '12px'),
        max: getEnvVar('VITE_MAX_FONT_SIZE', '18px')
      }
    }
  },

  // Performance Configuration
  performance: {
    caching: {
      enabled: getEnvVar('VITE_CACHING_ENABLED', 'true') === 'true',
      strategy: getEnvVar('VITE_CACHE_STRATEGY', 'memory'), // memory, localStorage, sessionStorage
      ttl: parseInt(getEnvVar('VITE_CACHE_TTL', '300000')), // 5 minutes
      maxSize: parseInt(getEnvVar('VITE_CACHE_MAX_SIZE', '50')) // MB
    },
    optimization: {
      lazyLoading: getEnvVar('VITE_LAZY_LOADING', 'true') === 'true',
      virtualScrolling: getEnvVar('VITE_VIRTUAL_SCROLLING', 'true') === 'true',
      debounceDelay: parseInt(getEnvVar('VITE_DEBOUNCE_DELAY', '300')),
      throttleDelay: parseInt(getEnvVar('VITE_THROTTLE_DELAY', '100'))
    },
    monitoring: {
      enabled: getEnvVar('VITE_PERFORMANCE_MONITORING', 'false') === 'true',
      sampleRate: parseFloat(getEnvVar('VITE_MONITORING_SAMPLE_RATE', '0.1')),
      reportErrors: getEnvVar('VITE_REPORT_ERRORS', 'true') === 'true'
    }
  },

  // Security Configuration
  security: {
    authentication: {
      tokenExpiry: parseInt(getEnvVar('VITE_TOKEN_EXPIRY', '3600000')), // 1 hour
      refreshTokenExpiry: parseInt(getEnvVar('VITE_REFRESH_TOKEN_EXPIRY', '86400000')), // 24 hours
      maxLoginAttempts: parseInt(getEnvVar('VITE_MAX_LOGIN_ATTEMPTS', '3')),
      lockoutDuration: parseInt(getEnvVar('VITE_LOCKOUT_DURATION', '900000')) // 15 minutes
    },
    session: {
      timeout: parseInt(getEnvVar('VITE_SESSION_TIMEOUT', '1800000')), // 30 minutes
      warningTime: parseInt(getEnvVar('VITE_SESSION_WARNING_TIME', '300000')), // 5 minutes
      extendOnActivity: getEnvVar('VITE_EXTEND_SESSION_ON_ACTIVITY', 'true') === 'true'
    },
    data: {
      encryption: getEnvVar('VITE_DATA_ENCRYPTION', 'false') === 'true',
      sanitization: getEnvVar('VITE_DATA_SANITIZATION', 'true') === 'true',
      validation: getEnvVar('VITE_DATA_VALIDATION', 'true') === 'true'
    }
  },

  // Routing Configuration - Consolidated from RoutingConfig.js
  routing: {
    mode: getEnvVar('VITE_ROUTING_MODE', 'history'), // history, hash
    basePath: getEnvVar('VITE_BASE_PATH', '/'),
    caseSensitive: getEnvVar('VITE_CASE_SENSITIVE_ROUTES', 'false') === 'true',
    trailingSlash: getEnvVar('VITE_TRAILING_SLASH', 'false') === 'true',
    scrollBehavior: getEnvVar('VITE_SCROLL_BEHAVIOR', 'smooth'),
    lazyLoading: getEnvVar('VITE_ROUTE_LAZY_LOADING', 'true') === 'true'
  }
};

// Configuration Utilities
export class ConfigManager {
  static get(path, defaultValue = null) {
    return this.getNestedValue(SystemConfig, path, defaultValue);
  }

  static set(path, value) {
    this.setNestedValue(SystemConfig, path, value);
  }

  static getNestedValue(obj, path, defaultValue) {
    const keys = path.split('.');
    let current = obj;

    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        return defaultValue;
      }
    }

    return current;
  }

  static setNestedValue(obj, path, value) {
    const keys = path.split('.');
    const lastKey = keys.pop();
    let current = obj;

    for (const key of keys) {
      if (!(key in current) || typeof current[key] !== 'object') {
        current[key] = {};
      }
      current = current[key];
    }

    current[lastKey] = value;
  }

  static isFeatureEnabled(feature) {
    return this.get(`features.${feature}`, false);
  }

  static getTheme(mode = 'light') {
    return this.get(`ui.theme.primaryColors.${mode}`, {});
  }

  static getBusinessRule(rule) {
    return this.get(`business.${rule}`, null);
  }

  static validateConfig() {
    const required = [
      'app.name',
      'app.version',
      'app.apiBaseUrl'
    ];

    const missing = required.filter(path => !this.get(path));

    if (missing.length > 0) {
      console.warn('Missing required configuration:', missing);
    }

    return missing.length === 0;
  }
}

export default SystemConfig;
