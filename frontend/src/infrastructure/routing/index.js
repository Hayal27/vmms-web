/**
 * Infrastructure Routing Module
 * 
 * Centralized routing infrastructure providing:
 * - Dynamic route configuration
 * - Role-based access control
 * - Route guards and middleware
 * - Navigation utilities
 * 
 * @author VMMS Development Team
 * @version 4.0.0
 */

export { default as RouteRegistry } from './RouteRegistry.js';
export { RouteRegistry as RouteRegistryClass } from './RouteRegistry.js';

import RouteRegistry from './RouteRegistry.js';

/**
 * Navigation utilities
 */
export const NavigationUtils = {
  /**
   * Generate navigation menu from routes
   * @param {Object} user - Current user
   * @returns {Array} Navigation menu items
   */
  generateNavigation: (user = null) => {
    const accessibleRoutes = RouteRegistry.getAccessibleRoutes(user);
    const navigationItems = [];

    // Group routes by domain for navigation
    const routesByDomain = {};
    accessibleRoutes.forEach(route => {
      if (!route.meta?.hideFromNavigation) {
        if (!routesByDomain[route.domain]) {
          routesByDomain[route.domain] = [];
        }
        routesByDomain[route.domain].push(route);
      }
    });

    // Convert to navigation structure
    Object.entries(routesByDomain).forEach(([domain, routes]) => {
      if (domain !== 'public' && domain !== 'errors') {
        navigationItems.push({
          label: NavigationUtils.getDomainLabel(domain),
          domain,
          items: routes.map(route => ({
            label: route.name,
            path: route.path,
            icon: NavigationUtils.getRouteIcon(route),
            meta: route.meta,
          })),
        });
      }
    });

    return navigationItems;
  },

  /**
   * Get domain label for navigation
   * @param {string} domain - Domain name
   * @returns {string} Domain label
   */
  getDomainLabel: (domain) => {
    const labels = {
      dashboard: 'Dashboard',
      users: 'User Management',
      employees: 'Employee Management',
      reports: 'Reports',
      settings: 'Settings',
      auth: 'Account',
    };
    return labels[domain] || domain.charAt(0).toUpperCase() + domain.slice(1);
  },

  /**
   * Get route icon
   * @param {Object} route - Route configuration
   * @returns {string} Icon name
   */
  getRouteIcon: (route) => {
    const icons = {
      Dashboard: 'LayoutDashboard',
      Analytics: 'BarChart3',
      UsersList: 'Users',
      CreateUser: 'UserPlus',
      EmployeesList: 'UserCheck',
      CreateEmployee: 'UserPlus',
      ReportsList: 'FileText',
      CreateReport: 'FilePlus',
      GeneralSettings: 'Settings',
      SecuritySettings: 'Shield',
      Profile: 'User',
      AccountSettings: 'Settings',
    };
    return icons[route.name] || 'Circle';
  },

  /**
   * Get breadcrumb trail for current route
   * @param {string} currentPath - Current route path
   * @returns {Array} Breadcrumb items
   */
  getBreadcrumbs: (currentPath) => {
    const route = RouteRegistry.findRouteByPath(currentPath);
    if (!route) return [];

    const breadcrumbs = [];
    const pathParts = currentPath.split('/').filter(Boolean);

    // Add home breadcrumb
    breadcrumbs.push({
      label: 'Home',
      path: '/',
      active: false,
    });

    // Build breadcrumb trail
    let currentBreadcrumbPath = '';
    pathParts.forEach((part, index) => {
      currentBreadcrumbPath += `/${part}`;
      const breadcrumbRoute = RouteRegistry.findRouteByPath(currentBreadcrumbPath);
      
      if (breadcrumbRoute) {
        breadcrumbs.push({
          label: breadcrumbRoute.name,
          path: currentBreadcrumbPath,
          active: index === pathParts.length - 1,
        });
      }
    });

    return breadcrumbs;
  },
};

/**
 * Route guards
 */
export const RouteGuards = {
  /**
   * Authentication guard
   * @param {Object} route - Route configuration
   * @param {Object} context - Route context
   * @returns {boolean} Can proceed
   */
  authGuard: (route, context) => {
    if (route.meta?.requiresAuth && !context.user) {
      context.redirect('/login');
      return false;
    }
    return true;
  },

  /**
   * Role-based guard
   * @param {Object} route - Route configuration
   * @param {Object} context - Route context
   * @returns {boolean} Can proceed
   */
  roleGuard: (route, context) => {
    if (route.meta?.roles && context.user) {
      const userRoles = Array.isArray(context.user.roles) ? context.user.roles : [context.user.role];
      const hasRequiredRole = route.meta.roles.some(role => userRoles.includes(role));
      
      if (!hasRequiredRole) {
        context.redirect('/403');
        return false;
      }
    }
    return true;
  },

  /**
   * Permission-based guard
   * @param {Object} route - Route configuration
   * @param {Object} context - Route context
   * @returns {boolean} Can proceed
   */
  permissionGuard: (route, context) => {
    if (route.meta?.permissions && context.user) {
      const userPermissions = context.user.permissions || [];
      const hasRequiredPermission = route.meta.permissions.some(permission => 
        userPermissions.includes(permission)
      );
      
      if (!hasRequiredPermission) {
        context.redirect('/403');
        return false;
      }
    }
    return true;
  },

  /**
   * Guest guard (redirect authenticated users)
   * @param {Object} route - Route configuration
   * @param {Object} context - Route context
   * @returns {boolean} Can proceed
   */
  guestGuard: (route, context) => {
    if (route.meta?.hideForAuthenticated && context.user) {
      context.redirect('/dashboard');
      return false;
    }
    return true;
  },
};

/**
 * Route middleware
 */
export const RouteMiddleware = {
  /**
   * Set page title middleware
   * @param {Object} route - Route configuration
   * @param {Object} context - Route context
   */
  setTitle: (route, context) => {
    if (route.meta?.title) {
      document.title = route.meta.title;
    }
  },

  /**
   * Set meta description middleware
   * @param {Object} route - Route configuration
   * @param {Object} context - Route context
   */
  setMetaDescription: (route, context) => {
    if (route.meta?.description) {
      let metaDescription = document.querySelector('meta[name="description"]');
      if (!metaDescription) {
        metaDescription = document.createElement('meta');
        metaDescription.name = 'description';
        document.head.appendChild(metaDescription);
      }
      metaDescription.content = route.meta.description;
    }
  },

  /**
   * Analytics tracking middleware
   * @param {Object} route - Route configuration
   * @param {Object} context - Route context
   */
  trackPageView: (route, context) => {
    // Track page view for analytics
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('config', 'GA_TRACKING_ID', {
        page_title: route.meta?.title || route.name,
        page_location: window.location.href,
      });
    }
  },

  /**
   * Loading state middleware
   * @param {Object} route - Route configuration
   * @param {Object} context - Route context
   */
  setLoading: (route, context) => {
    // Set loading state for async components
    if (context.setLoading) {
      context.setLoading(true);
    }
  },
};

/**
 * Route configuration helpers
 */
export const RouteHelpers = {
  /**
   * Create route configuration
   * @param {Object} config - Route configuration
   * @returns {Object} Complete route configuration
   */
  createRoute: (config) => ({
    exact: true,
    meta: {},
    ...config,
  }),

  /**
   * Create protected route configuration
   * @param {Object} config - Route configuration
   * @returns {Object} Protected route configuration
   */
  createProtectedRoute: (config) => RouteHelpers.createRoute({
    ...config,
    meta: {
      requiresAuth: true,
      ...config.meta,
    },
  }),

  /**
   * Create admin route configuration
   * @param {Object} config - Route configuration
   * @returns {Object} Admin route configuration
   */
  createAdminRoute: (config) => RouteHelpers.createProtectedRoute({
    ...config,
    meta: {
      roles: ['admin'],
      ...config.meta,
    },
  }),

  /**
   * Create public route configuration
   * @param {Object} config - Route configuration
   * @returns {Object} Public route configuration
   */
  createPublicRoute: (config) => RouteHelpers.createRoute({
    ...config,
    meta: {
      public: true,
      ...config.meta,
    },
  }),
};

// Register default guards and middleware
RouteRegistry.addGuard(RouteGuards.authGuard);
RouteRegistry.addGuard(RouteGuards.roleGuard);
RouteRegistry.addGuard(RouteGuards.permissionGuard);
RouteRegistry.addGuard(RouteGuards.guestGuard);

RouteRegistry.addMiddleware(RouteMiddleware.setTitle);
RouteRegistry.addMiddleware(RouteMiddleware.setMetaDescription);
RouteRegistry.addMiddleware(RouteMiddleware.trackPageView);

// Export default route registry
export default RouteRegistry;
