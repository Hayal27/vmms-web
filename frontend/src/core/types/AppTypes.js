/**
 * Enterprise-Grade Application Types
 * 
 * Centralized type definitions for the entire application
 * Following TypeScript-like JSDoc annotations for better IDE support
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

/**
 * @typedef {Object} User
 * @property {string} id - Unique user identifier
 * @property {string} email - User email address
 * @property {string} firstName - User first name
 * @property {string} lastName - User last name
 * @property {string} fullName - User full name
 * @property {string} phone - User phone number
 * @property {string} avatar - User avatar URL
 * @property {string} roleId - User role identifier
 * @property {string} roleName - User role name
 * @property {string[]} permissions - User permissions array
 * @property {boolean} isActive - User active status
 * @property {string} createdAt - User creation timestamp
 * @property {string} updatedAt - User last update timestamp
 */

/**
 * @typedef {Object} Employee
 * @property {string} id - Unique employee identifier
 * @property {string} employeeId - Employee ID number
 * @property {string} firstName - Employee first name
 * @property {string} lastName - Employee last name
 * @property {string} fullName - Employee full name
 * @property {string} email - Employee email address
 * @property {string} phone - Employee phone number
 * @property {string} avatar - Employee avatar URL
 * @property {string} department - Employee department
 * @property {string} position - Employee position
 * @property {string} managerId - Employee manager ID
 * @property {string} managerName - Employee manager name
 * @property {Date} hireDate - Employee hire date
 * @property {number} salary - Employee salary
 * @property {string} status - Employee status (active, inactive, terminated)
 * @property {string} createdAt - Employee creation timestamp
 * @property {string} updatedAt - Employee last update timestamp
 */

/**
 * @typedef {Object} AuthState
 * @property {boolean} isAuthenticated - Authentication status
 * @property {boolean} isLoading - Loading state
 * @property {User|null} user - Current user data
 * @property {string|null} token - Authentication token
 * @property {string|null} refreshToken - Refresh token
 * @property {string[]} permissions - User permissions
 * @property {string|null} error - Authentication error message
 */

/**
 * @typedef {Object} ThemeState
 * @property {string} theme - Current theme (light, dark, auto)
 * @property {boolean} isDark - Dark mode status
 * @property {Object} colors - Theme color palette
 * @property {string} transitionDuration - Theme transition duration
 */

/**
 * @typedef {Object} ApiResponse
 * @property {boolean} success - Response success status
 * @property {*} data - Response data
 * @property {string} message - Response message
 * @property {Object} meta - Response metadata
 * @property {number} statusCode - HTTP status code
 */

/**
 * @typedef {Object} ApiError
 * @property {string} type - Error type
 * @property {string} message - Error message
 * @property {number} statusCode - HTTP status code
 * @property {Object} details - Error details
 * @property {string} timestamp - Error timestamp
 */

/**
 * @typedef {Object} PaginationParams
 * @property {number} page - Current page number
 * @property {number} pageSize - Number of items per page
 * @property {string} sortBy - Sort field
 * @property {string} sortOrder - Sort order (asc, desc)
 * @property {Object} filters - Filter parameters
 * @property {string} search - Search query
 */

/**
 * @typedef {Object} PaginationMeta
 * @property {number} currentPage - Current page number
 * @property {number} pageSize - Number of items per page
 * @property {number} totalItems - Total number of items
 * @property {number} totalPages - Total number of pages
 * @property {boolean} hasNextPage - Has next page flag
 * @property {boolean} hasPrevPage - Has previous page flag
 */

/**
 * @typedef {Object} TableColumn
 * @property {string} key - Column key
 * @property {string} label - Column label
 * @property {string} type - Column type (text, number, date, boolean, action)
 * @property {boolean} sortable - Column sortable flag
 * @property {boolean} filterable - Column filterable flag
 * @property {string} width - Column width
 * @property {string} align - Column alignment (left, center, right)
 * @property {Function} render - Custom render function
 */

/**
 * @typedef {Object} FormField
 * @property {string} name - Field name
 * @property {string} label - Field label
 * @property {string} type - Field type
 * @property {boolean} required - Field required flag
 * @property {string} placeholder - Field placeholder
 * @property {*} defaultValue - Field default value
 * @property {Object} validation - Field validation rules
 * @property {Object[]} options - Field options (for select fields)
 * @property {boolean} disabled - Field disabled flag
 */

/**
 * @typedef {Object} ValidationRule
 * @property {boolean} required - Required validation
 * @property {number} minLength - Minimum length validation
 * @property {number} maxLength - Maximum length validation
 * @property {RegExp} pattern - Pattern validation
 * @property {Function} custom - Custom validation function
 * @property {string} message - Validation error message
 */

/**
 * @typedef {Object} MenuItem
 * @property {string} id - Menu item ID
 * @property {string} label - Menu item label
 * @property {string} path - Menu item path
 * @property {string} icon - Menu item icon
 * @property {string} permission - Required permission
 * @property {MenuItem[]} children - Child menu items
 * @property {boolean} isActive - Menu item active state
 * @property {boolean} isExpanded - Menu item expanded state
 */

/**
 * @typedef {Object} Notification
 * @property {string} id - Notification ID
 * @property {string} type - Notification type (success, error, warning, info)
 * @property {string} title - Notification title
 * @property {string} message - Notification message
 * @property {boolean} autoClose - Auto close flag
 * @property {number} duration - Auto close duration
 * @property {string} timestamp - Notification timestamp
 */

/**
 * @typedef {Object} ModalProps
 * @property {boolean} isOpen - Modal open state
 * @property {Function} onClose - Modal close handler
 * @property {string} title - Modal title
 * @property {string} size - Modal size
 * @property {boolean} closable - Modal closable flag
 * @property {boolean} maskClosable - Mask closable flag
 * @property {React.ReactNode} children - Modal content
 */

/**
 * @typedef {Object} ButtonProps
 * @property {string} variant - Button variant
 * @property {string} size - Button size
 * @property {boolean} disabled - Button disabled state
 * @property {boolean} loading - Button loading state
 * @property {string} type - Button type (button, submit, reset)
 * @property {Function} onClick - Button click handler
 * @property {React.ReactNode} children - Button content
 * @property {string} className - Additional CSS classes
 */

/**
 * @typedef {Object} InputProps
 * @property {string} name - Input name
 * @property {string} type - Input type
 * @property {*} value - Input value
 * @property {Function} onChange - Input change handler
 * @property {string} placeholder - Input placeholder
 * @property {boolean} disabled - Input disabled state
 * @property {boolean} required - Input required flag
 * @property {string} error - Input error message
 * @property {string} className - Additional CSS classes
 */

/**
 * @typedef {Object} SelectOption
 * @property {string|number} value - Option value
 * @property {string} label - Option label
 * @property {boolean} disabled - Option disabled state
 * @property {Object} data - Additional option data
 */

/**
 * @typedef {Object} FileUploadProps
 * @property {string[]} accept - Accepted file types
 * @property {number} maxSize - Maximum file size
 * @property {boolean} multiple - Multiple files flag
 * @property {Function} onUpload - Upload handler
 * @property {Function} onProgress - Progress handler
 * @property {Function} onError - Error handler
 */

/**
 * @typedef {Object} ChartData
 * @property {string[]} labels - Chart labels
 * @property {Object[]} datasets - Chart datasets
 * @property {Object} options - Chart options
 */

/**
 * @typedef {Object} DashboardWidget
 * @property {string} id - Widget ID
 * @property {string} title - Widget title
 * @property {string} type - Widget type
 * @property {Object} data - Widget data
 * @property {Object} config - Widget configuration
 * @property {number} order - Widget order
 * @property {string} size - Widget size
 */

/**
 * @typedef {Object} ReportConfig
 * @property {string} id - Report ID
 * @property {string} name - Report name
 * @property {string} type - Report type
 * @property {Object} parameters - Report parameters
 * @property {string[]} columns - Report columns
 * @property {Object} filters - Report filters
 * @property {string} format - Export format
 */

/**
 * @typedef {Object} SettingsGroup
 * @property {string} id - Settings group ID
 * @property {string} label - Settings group label
 * @property {string} description - Settings group description
 * @property {FormField[]} fields - Settings fields
 * @property {string} permission - Required permission
 */

/**
 * @typedef {Object} AuditLog
 * @property {string} id - Audit log ID
 * @property {string} userId - User ID
 * @property {string} userName - User name
 * @property {string} action - Action performed
 * @property {string} resource - Resource affected
 * @property {Object} details - Action details
 * @property {string} ipAddress - User IP address
 * @property {string} userAgent - User agent
 * @property {string} timestamp - Action timestamp
 */

/**
 * @typedef {Object} SystemHealth
 * @property {string} status - System status (healthy, warning, critical)
 * @property {Object} services - Service health status
 * @property {Object} metrics - System metrics
 * @property {string} timestamp - Health check timestamp
 */

/**
 * @typedef {Object} ConfigurationItem
 * @property {string} key - Configuration key
 * @property {*} value - Configuration value
 * @property {string} type - Value type
 * @property {string} description - Configuration description
 * @property {boolean} isSecret - Secret flag
 * @property {string} category - Configuration category
 */

// Export type definitions for JSDoc usage
export const Types = {
  User: 'User',
  Employee: 'Employee',
  AuthState: 'AuthState',
  ThemeState: 'ThemeState',
  ApiResponse: 'ApiResponse',
  ApiError: 'ApiError',
  PaginationParams: 'PaginationParams',
  PaginationMeta: 'PaginationMeta',
  TableColumn: 'TableColumn',
  FormField: 'FormField',
  ValidationRule: 'ValidationRule',
  MenuItem: 'MenuItem',
  Notification: 'Notification',
  ModalProps: 'ModalProps',
  ButtonProps: 'ButtonProps',
  InputProps: 'InputProps',
  SelectOption: 'SelectOption',
  FileUploadProps: 'FileUploadProps',
  ChartData: 'ChartData',
  DashboardWidget: 'DashboardWidget',
  ReportConfig: 'ReportConfig',
  SettingsGroup: 'SettingsGroup',
  AuditLog: 'AuditLog',
  SystemHealth: 'SystemHealth',
  ConfigurationItem: 'ConfigurationItem',
};

export default Types;
