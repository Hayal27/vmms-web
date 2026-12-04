/**
 * Enterprise-Grade Route Registry
 * 
 * Centralized route management with:
 * - Dynamic route configuration
 * - Role-based access control
 * - Route parameter validation
 * - Lazy loading support
 * - Route guards and middleware
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

import { ConfigManager } from '../../core/config/SystemConfig.js';

/**
 * Route Registry Class
 */
class RouteRegistry {
  constructor() {
    this.routes = this.initializeRoutes();
    this.guards = [];
    this.middleware = [];
  }

  /**
   * Initialize route configuration
   * @returns {Object} Route configuration
   */
  initializeRoutes() {
    return {
      // Public routes (no authentication required)
      public: {
        home: {
          path: '/',
          name: 'Home',
          component: 'HomePage',
          exact: true,
          meta: {
            title: 'VMMS - Vehicle Management System',
            description: 'Welcome to VMMS',
            public: true,
          },
        },
        login: {
          path: '/login',
          name: 'Login',
          component: 'LoginPage',
          exact: true,
          meta: {
            title: 'Login - VMMS',
            description: 'Sign in to your account',
            public: true,
            hideForAuthenticated: true,
          },
        },
        register: {
          path: '/register',
          name: 'Register',
          component: 'RegisterPage',
          exact: true,
          meta: {
            title: 'Register - VMMS',
            description: 'Create a new account',
            public: true,
            hideForAuthenticated: true,
          },
        },
        forgotPassword: {
          path: '/forgot-password',
          name: 'ForgotPassword',
          component: 'ForgotPasswordPage',
          exact: true,
          meta: {
            title: 'Forgot Password - VMMS',
            description: 'Reset your password',
            public: true,
            hideForAuthenticated: true,
          },
        },
        resetPassword: {
          path: '/reset-password/:token',
          name: 'ResetPassword',
          component: 'ResetPasswordPage',
          exact: true,
          meta: {
            title: 'Reset Password - VMMS',
            description: 'Set a new password',
            public: true,
            hideForAuthenticated: true,
          },
        },
      },

      // Authentication routes
      auth: {
        profile: {
          path: '/profile',
          name: 'Profile',
          component: 'ProfilePage',
          exact: true,
          meta: {
            title: 'Profile - VMMS',
            description: 'Manage your profile',
            requiresAuth: true,
          },
        },
        settings: {
          path: '/account/settings',
          name: 'AccountSettings',
          component: 'AccountSettingsPage',
          exact: true,
          meta: {
            title: 'Account Settings - VMMS',
            description: 'Manage your account settings',
            requiresAuth: true,
          },
        },
      },

      // Dashboard routes
      dashboard: {
        overview: {
          path: '/dashboard',
          name: 'Dashboard',
          component: 'DashboardPage',
          exact: true,
          meta: {
            title: 'Dashboard - VMMS',
            description: 'System overview and analytics',
            requiresAuth: true,
            roles: ['admin', 'manager', 'user'],
          },
        },
        analytics: {
          path: '/dashboard/analytics',
          name: 'Analytics',
          component: 'AnalyticsPage',
          exact: true,
          meta: {
            title: 'Analytics - VMMS',
            description: 'Detailed analytics and reports',
            requiresAuth: true,
            roles: ['admin', 'manager'],
          },
        },
      },

      // User management routes
      users: {
        list: {
          path: '/users',
          name: 'UsersList',
          component: 'UsersListPage',
          exact: true,
          meta: {
            title: 'Users - VMMS',
            description: 'Manage system users',
            requiresAuth: true,
            roles: ['admin', 'manager'],
            permissions: ['users.view'],
          },
        },
        create: {
          path: '/users/create',
          name: 'CreateUser',
          component: 'CreateUserPage',
          exact: true,
          meta: {
            title: 'Create User - VMMS',
            description: 'Add a new user',
            requiresAuth: true,
            roles: ['admin', 'manager'],
            permissions: ['users.create'],
          },
        },
        edit: {
          path: '/users/:id/edit',
          name: 'EditUser',
          component: 'EditUserPage',
          exact: true,
          meta: {
            title: 'Edit User - VMMS',
            description: 'Edit user information',
            requiresAuth: true,
            roles: ['admin', 'manager'],
            permissions: ['users.edit'],
          },
        },
        view: {
          path: '/users/:id',
          name: 'ViewUser',
          component: 'ViewUserPage',
          exact: true,
          meta: {
            title: 'User Details - VMMS',
            description: 'View user information',
            requiresAuth: true,
            roles: ['admin', 'manager', 'user'],
            permissions: ['users.view'],
          },
        },
      },

      // Employee management routes
      employees: {
        list: {
          path: '/employees',
          name: 'EmployeesList',
          component: 'EmployeesListPage',
          exact: true,
          meta: {
            title: 'Employees - VMMS',
            description: 'Manage employees',
            requiresAuth: true,
            roles: ['admin', 'manager', 'hr'],
            permissions: ['employees.view'],
          },
        },
        create: {
          path: '/employees/create',
          name: 'CreateEmployee',
          component: 'CreateEmployeePage',
          exact: true,
          meta: {
            title: 'Add Employee - VMMS',
            description: 'Add a new employee',
            requiresAuth: true,
            roles: ['admin', 'manager', 'hr'],
            permissions: ['employees.create'],
          },
        },
        edit: {
          path: '/employees/:id/edit',
          name: 'EditEmployee',
          component: 'EditEmployeePage',
          exact: true,
          meta: {
            title: 'Edit Employee - VMMS',
            description: 'Edit employee information',
            requiresAuth: true,
            roles: ['admin', 'manager', 'hr'],
            permissions: ['employees.edit'],
          },
        },
        view: {
          path: '/employees/:id',
          name: 'ViewEmployee',
          component: 'ViewEmployeePage',
          exact: true,
          meta: {
            title: 'Employee Details - VMMS',
            description: 'View employee information',
            requiresAuth: true,
            roles: ['admin', 'manager', 'hr', 'user'],
            permissions: ['employees.view'],
          },
        },
      },

      // Reports routes
      reports: {
        list: {
          path: '/reports',
          name: 'ReportsList',
          component: 'ReportsListPage',
          exact: true,
          meta: {
            title: 'Reports - VMMS',
            description: 'View and manage reports',
            requiresAuth: true,
            roles: ['admin', 'manager'],
            permissions: ['reports.view'],
          },
        },
        create: {
          path: '/reports/create',
          name: 'CreateReport',
          component: 'CreateReportPage',
          exact: true,
          meta: {
            title: 'Create Report - VMMS',
            description: 'Generate a new report',
            requiresAuth: true,
            roles: ['admin', 'manager'],
            permissions: ['reports.create'],
          },
        },
        view: {
          path: '/reports/:id',
          name: 'ViewReport',
          component: 'ViewReportPage',
          exact: true,
          meta: {
            title: 'Report Details - VMMS',
            description: 'View report details',
            requiresAuth: true,
            roles: ['admin', 'manager', 'user'],
            permissions: ['reports.view'],
          },
        },
      },

      // Settings routes
      settings: {
        general: {
          path: '/settings',
          name: 'GeneralSettings',
          component: 'GeneralSettingsPage',
          exact: true,
          meta: {
            title: 'Settings - VMMS',
            description: 'System settings',
            requiresAuth: true,
            roles: ['admin'],
            permissions: ['settings.view'],
          },
        },
        security: {
          path: '/settings/security',
          name: 'SecuritySettings',
          component: 'SecuritySettingsPage',
          exact: true,
          meta: {
            title: 'Security Settings - VMMS',
            description: 'Security and access settings',
            requiresAuth: true,
            roles: ['admin'],
            permissions: ['settings.security'],
          },
        },
        users: {
          path: '/settings/users',
          name: 'UserSettings',
          component: 'UserSettingsPage',
          exact: true,
          meta: {
            title: 'User Settings - VMMS',
            description: 'User management settings',
            requiresAuth: true,
            roles: ['admin'],
            permissions: ['settings.users'],
          },
        },
      },

      // Error routes
      errors: {
        notFound: {
          path: '/404',
          name: 'NotFound',
          component: 'NotFoundPage',
          exact: true,
          meta: {
            title: '404 - Page Not Found',
            description: 'The requested page was not found',
            public: true,
          },
        },
        unauthorized: {
          path: '/401',
          name: 'Unauthorized',
          component: 'UnauthorizedPage',
          exact: true,
          meta: {
            title: '401 - Unauthorized',
            description: 'You are not authorized to access this page',
            public: true,
          },
        },
        forbidden: {
          path: '/403',
          name: 'Forbidden',
          component: 'ForbiddenPage',
          exact: true,
          meta: {
            title: '403 - Forbidden',
            description: 'Access to this resource is forbidden',
            public: true,
          },
        },
        serverError: {
          path: '/500',
          name: 'ServerError',
          component: 'ServerErrorPage',
          exact: true,
          meta: {
            title: '500 - Server Error',
            description: 'An internal server error occurred',
            public: true,
          },
        },
      },
    };
  }

  /**
   * Get route by domain and name
   * @param {string} domain - Route domain
   * @param {string} name - Route name
   * @returns {Object|null} Route configuration
   */
  getRoute(domain, name) {
    return this.routes[domain]?.[name] || null;
  }

  /**
   * Get all routes for a domain
   * @param {string} domain - Route domain
   * @returns {Object} Domain routes
   */
  getDomainRoutes(domain) {
    return this.routes[domain] || {};
  }

  /**
   * Get all routes
   * @returns {Object} All routes
   */
  getAllRoutes() {
    return { ...this.routes };
  }

  /**
   * Get flattened routes array
   * @returns {Array} Flattened routes
   */
  getFlatRoutes() {
    const flatRoutes = [];
    
    Object.entries(this.routes).forEach(([domain, domainRoutes]) => {
      Object.entries(domainRoutes).forEach(([name, route]) => {
        flatRoutes.push({
          ...route,
          domain,
          routeName: name,
          id: `${domain}.${name}`,
        });
      });
    });

    return flatRoutes;
  }

  /**
   * Find route by path
   * @param {string} path - Route path
   * @returns {Object|null} Route configuration
   */
  findRouteByPath(path) {
    const flatRoutes = this.getFlatRoutes();
    return flatRoutes.find(route => this.matchPath(route.path, path)) || null;
  }

  /**
   * Generate route path with parameters
   * @param {string} domain - Route domain
   * @param {string} name - Route name
   * @param {Object} params - Route parameters
   * @returns {string} Generated path
   */
  generatePath(domain, name, params = {}) {
    const route = this.getRoute(domain, name);
    if (!route) {
      throw new Error(`Route not found: ${domain}.${name}`);
    }

    let path = route.path;
    
    // Replace path parameters
    Object.entries(params).forEach(([key, value]) => {
      path = path.replace(`:${key}`, encodeURIComponent(value));
    });

    return path;
  }

  /**
   * Check if user can access route
   * @param {Object} route - Route configuration
   * @param {Object} user - User object
   * @returns {boolean} Can access
   */
  canAccessRoute(route, user = null) {
    // Public routes are always accessible
    if (route.meta?.public) {
      return true;
    }

    // Routes that require authentication
    if (route.meta?.requiresAuth && !user) {
      return false;
    }

    // Routes hidden for authenticated users
    if (route.meta?.hideForAuthenticated && user) {
      return false;
    }

    // Role-based access control
    if (route.meta?.roles && user) {
      const userRoles = Array.isArray(user.roles) ? user.roles : [user.role];
      const hasRequiredRole = route.meta.roles.some(role => userRoles.includes(role));
      if (!hasRequiredRole) {
        return false;
      }
    }

    // Permission-based access control
    if (route.meta?.permissions && user) {
      const userPermissions = user.permissions || [];
      const hasRequiredPermission = route.meta.permissions.some(permission => 
        userPermissions.includes(permission)
      );
      if (!hasRequiredPermission) {
        return false;
      }
    }

    return true;
  }

  /**
   * Get accessible routes for user
   * @param {Object} user - User object
   * @returns {Array} Accessible routes
   */
  getAccessibleRoutes(user = null) {
    const flatRoutes = this.getFlatRoutes();
    return flatRoutes.filter(route => this.canAccessRoute(route, user));
  }

  /**
   * Add custom route
   * @param {string} domain - Route domain
   * @param {string} name - Route name
   * @param {Object} route - Route configuration
   */
  addRoute(domain, name, route) {
    if (!this.routes[domain]) {
      this.routes[domain] = {};
    }
    
    this.routes[domain][name] = route;
  }

  /**
   * Remove route
   * @param {string} domain - Route domain
   * @param {string} name - Route name
   */
  removeRoute(domain, name) {
    if (this.routes[domain] && this.routes[domain][name]) {
      delete this.routes[domain][name];
    }
  }

  /**
   * Add route guard
   * @param {Function} guard - Guard function
   */
  addGuard(guard) {
    this.guards.push(guard);
  }

  /**
   * Add route middleware
   * @param {Function} middleware - Middleware function
   */
  addMiddleware(middleware) {
    this.middleware.push(middleware);
  }

  /**
   * Execute route guards
   * @param {Object} route - Route configuration
   * @param {Object} context - Route context
   * @returns {Promise<boolean>} Can proceed
   */
  async executeGuards(route, context) {
    for (const guard of this.guards) {
      const result = await guard(route, context);
      if (!result) {
        return false;
      }
    }
    return true;
  }

  /**
   * Execute route middleware
   * @param {Object} route - Route configuration
   * @param {Object} context - Route context
   */
  async executeMiddleware(route, context) {
    for (const middleware of this.middleware) {
      await middleware(route, context);
    }
  }

  // Private Methods

  /**
   * Match path pattern against actual path
   * @param {string} pattern - Path pattern
   * @param {string} path - Actual path
   * @returns {boolean} Paths match
   */
  matchPath(pattern, path) {
    // Simple path matching - in production, use a proper router library
    const patternParts = pattern.split('/');
    const pathParts = path.split('/');

    if (patternParts.length !== pathParts.length) {
      return false;
    }

    return patternParts.every((part, index) => {
      return part.startsWith(':') || part === pathParts[index];
    });
  }
}

// Create and export singleton instance
const routeRegistry = new RouteRegistry();

export default routeRegistry;
export { RouteRegistry };
