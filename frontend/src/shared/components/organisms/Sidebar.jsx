import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../domains/auth/services/AuthContext';
import { useTheme } from '../../services/ThemeService';
import { useMenuPermissions } from '../../hooks/useMenuPermissions';
import httpClient from '../../../infrastructure/api/HttpClient';
import { SystemConfig } from '../../../core/config/SystemConfig';
import logo from "../../../assets/images/android-chrome-512x512-1.jpg";

function Sidebar() {
  // Theme and auth hooks
  const { getThemeClasses } = useTheme();

  // Core state management
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeSubmenu, setActiveSubmenu] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hoveredItem, setHoveredItem] = useState(null);
  const [isHovered, setIsHovered] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredMenuItems, setFilteredMenuItems] = useState([]);
  const [isMobile, setIsMobile] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [userProfile, setUserProfile] = useState(null);
  const [sidebarSettings, setSidebarSettings] = useState({
    showIcons: true,
    showBadges: true,
    compactMode: false,
    autoCollapse: false
  });

  // Refs
  const sidebarRef = useRef(null);
  const displayCollapsed = isCollapsed && !isHovered;
  const searchInputRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { state, dispatch } = useAuth();

  // Color mapping for different menu categories
  const getIconColors = useCallback((item) => {
    const name = item.name.toLowerCase();
    const icon = item.icon || '';

    // Dashboard
    if (name.includes('dashboard') || icon.includes('speedometer')) {
      return {
        bg: 'from-blue-500 to-indigo-600',
        bgHover: 'from-blue-600 to-indigo-700',
        bgActive: 'from-blue-600 to-indigo-700',
        text: 'text-blue-600',
        textActive: 'text-white',
        shadow: 'shadow-blue-200/50',
        border: 'border-blue-200'
      };
    }

    // Visitor Management
    if (name.includes('visitor') || name.includes('check') || icon.includes('person')) {
      return {
        bg: 'from-green-500 to-emerald-600',
        bgHover: 'from-green-600 to-emerald-700',
        bgActive: 'from-green-600 to-emerald-700',
        text: 'text-green-600',
        textActive: 'text-white',
        shadow: 'shadow-green-200/50',
        border: 'border-green-200'
      };
    }

    // Material Management
    if (name.includes('material') || name.includes('qr') || name.includes('scan') || icon.includes('box')) {
      return {
        bg: 'from-purple-500 to-violet-600',
        bgHover: 'from-purple-600 to-violet-700',
        bgActive: 'from-purple-600 to-violet-700',
        text: 'text-purple-600',
        textActive: 'text-white',
        shadow: 'shadow-purple-200/50',
        border: 'border-purple-200'
      };
    }

    // Tenant Management
    if (name.includes('tenant') || name.includes('company') || icon.includes('building')) {
      return {
        bg: 'from-orange-500 to-amber-600',
        bgHover: 'from-orange-600 to-amber-700',
        bgActive: 'from-orange-600 to-amber-700',
        text: 'text-orange-600',
        textActive: 'text-white',
        shadow: 'shadow-orange-200/50',
        border: 'border-orange-200'
      };
    }

    // User Management
    if (name.includes('user') || name.includes('employee') || icon.includes('people')) {
      return {
        bg: 'from-cyan-500 to-teal-600',
        bgHover: 'from-cyan-600 to-teal-700',
        bgActive: 'from-cyan-600 to-teal-700',
        text: 'text-cyan-600',
        textActive: 'text-white',
        shadow: 'shadow-cyan-200/50',
        border: 'border-cyan-200'
      };
    }

    // Reports & Analytics
    if (name.includes('report') || name.includes('analytic') || name.includes('export') || icon.includes('graph')) {
      return {
        bg: 'from-pink-500 to-rose-600',
        bgHover: 'from-pink-600 to-rose-700',
        bgActive: 'from-pink-600 to-rose-700',
        text: 'text-pink-600',
        textActive: 'text-white',
        shadow: 'shadow-pink-200/50',
        border: 'border-pink-200'
      };
    }

    // Settings & Configuration
    if (name.includes('setting') || name.includes('config') || name.includes('permission') || icon.includes('gear') || icon.includes('sliders')) {
      return {
        bg: 'from-slate-500 to-gray-600',
        bgHover: 'from-slate-600 to-gray-700',
        bgActive: 'from-slate-600 to-gray-700',
        text: 'text-slate-600',
        textActive: 'text-white',
        shadow: 'shadow-slate-200/50',
        border: 'border-slate-200'
      };
    }

    // Approvals
    if (name.includes('approval') || name.includes('review') || icon.includes('check')) {
      return {
        bg: 'from-indigo-500 to-blue-600',
        bgHover: 'from-indigo-600 to-blue-700',
        bgActive: 'from-indigo-600 to-blue-700',
        text: 'text-indigo-600',
        textActive: 'text-white',
        shadow: 'shadow-indigo-200/50',
        border: 'border-indigo-200'
      };
    }

    // Default colors for unmatched items
    return {
      bg: 'from-gray-500 to-slate-600',
      bgHover: 'from-gray-600 to-slate-700',
      bgActive: 'from-gray-600 to-slate-700',
      text: 'text-gray-600',
      textActive: 'text-white',
      shadow: 'shadow-gray-200/50',
      border: 'border-gray-200'
    };
  }, []);

  // Enhanced responsive detection with better breakpoints
  useEffect(() => {
    const checkResponsive = () => {
      const width = window.innerWidth;
      const mobile = width <= 640;
      const tablet = width <= 1024;

      setIsMobile(mobile);

      // Auto-collapse behavior based on screen size
      if (mobile) {
        // On mobile, always start collapsed
        setIsCollapsed(true);
      } else if (tablet && width <= 768) {
        // On small tablets, auto-collapse
        if (!isCollapsed) {
          setIsCollapsed(true);
        }
      }
      // On larger screens, maintain user preference
    };

    checkResponsive();
    window.addEventListener('resize', checkResponsive);
    return () => window.removeEventListener('resize', checkResponsive);
  }, []); // Remove isCollapsed dependency to prevent infinite loops

  // Fetch user profile and notifications
  useEffect(() => {
    const fetchUserData = async () => {
      // Skip profile and notification fetching if endpoints don't exist or cause auth issues
      // Use auth state directly instead
      if (state.user && state.isAuthenticated) {
        // Set user profile from auth state
        setUserProfile(state.user);

        // Optionally fetch additional data only if endpoints are available
        // This prevents 401 errors when profile/notification endpoints don't exist
        try {
          // Only attempt if you have these endpoints configured
          // const profileResponse = await httpClient.get(`/profile/${state.user}`);
          // if (profileResponse.data.success) {
          //   setUserProfile(profileResponse.data.user);
          // }

          // const notificationResponse = await httpClient.get(`/notifications/${state.user}`);
          // if (notificationResponse.data.success) {
          //   setNotifications(notificationResponse.data.notifications.slice(0, 5));
          // }
        } catch (err) {
          // Silently handle error - don't log to avoid console spam
          // console.debug('Optional user data fetch skipped:', err.message);
        }
      }
    };

    fetchUserData();
  }, [state.user, state.isAuthenticated]);

  // Enhanced menu fetching with caching
  const fetchMenuItems = useCallback(async () => {
    try {
      if (state.user && state.role_id && state.isAuthenticated) {
        setLoading(true);
        setError(null);

        // Check cache first
        const cacheKey = `menu_items_${state.role_id}`;
        const cachedData = localStorage.getItem(cacheKey);
        const cacheTimestamp = localStorage.getItem(`${cacheKey}_timestamp`);

        // Use cache if less than 5 minutes old
        if (cachedData && cacheTimestamp && (Date.now() - parseInt(cacheTimestamp)) < 300000) {
          const parsedData = JSON.parse(cachedData);
          setMenuItems(parsedData);
          setFilteredMenuItems(parsedData);
          setLoading(false);
          return;
        }

        const apiUrl = `/menu-permissions/user-permissions/${state.role_id}`;
        const response = await httpClient.get(apiUrl);

        if (response.data && response.data.success) {
          const menuData = response.data.data;
          console.log('📋 Hierarchical menu data received:', menuData);
          console.log('📊 Menu structure:', {
            totalItems: response.data.total,
            topLevelItems: response.data.topLevel,
            hierarchical: menuData.length
          });

          // Detailed logging for debugging
          console.log('🔍 DETAILED MENU ITEMS:');
          menuData.forEach((item, index) => {
            console.log(`  ${index + 1}. [${item.id}] ${item.name} - ${item.path} (${item.children?.length || 0} children)`);
            if (item.children && item.children.length > 0) {
              item.children.forEach(child => {
                console.log(`     └─ [${child.id}] ${child.name} - ${child.path}`);
              });
            }
          });

          setMenuItems(menuData);
          setFilteredMenuItems(menuData);

          // Cache the data
          localStorage.setItem(cacheKey, JSON.stringify(menuData));
          localStorage.setItem(`${cacheKey}_timestamp`, Date.now().toString());

          setError(null);
        } else {
          throw new Error(response.data?.message || 'Failed to load menu items');
        }
      } else {
        throw new Error('Authentication data missing');
      }
    } catch (err) {
      let errorMessage = 'Failed to load menu items';
      if (err.response) {
        errorMessage = `Server Error ${err.response.status}: ${err.response.data?.message || err.message}`;
      } else if (err.request) {
        errorMessage = 'Network Error: Unable to reach server';
      } else {
        errorMessage = err.message;
      }
      setError(errorMessage);
      console.error('Menu fetch error:', err);

      // Enhanced fallback hierarchical menu with colorful icons
      const fallbackMenu = [
        {
          id: 1,
          name: 'Common Dashboard',
          path: '/',
          icon: 'bi-speedometer2',
          parent_id: null,
          sort_order: 1,
          children: []
        },
        {
          id: 2,
          name: 'Visitor Management',
          path: '#',
          icon: 'bi-person-check',
          parent_id: null,
          sort_order: 2,
          children: [
            { id: 3, name: 'Visitors List', path: '/visitors', icon: 'bi-people-fill', parent_id: 2, sort_order: 1 },
            { id: 4, name: 'Check-In/Out', path: '/visitors/checkin', icon: 'bi-door-open-fill', parent_id: 2, sort_order: 2 },
            { id: 5, name: 'Visitor Dashboard', path: '/visitors/dashboard', icon: 'bi-graph-up', parent_id: 2, sort_order: 3 }
          ]
        },
        {
          id: 6,
          name: 'Material Management',
          path: '#',
          icon: 'bi-box-seam-fill',
          parent_id: null,
          sort_order: 3,
          children: [
            { id: 7, name: 'Materials List', path: '/materials', icon: 'bi-list-check', parent_id: 6, sort_order: 1 },
            { id: 8, name: 'Material Dashboard', path: '/materials/dashboard', icon: 'bi-graph-up-arrow', parent_id: 6, sort_order: 2 },
            { id: 9, name: 'QR Scanner', path: '/materials/scan', icon: 'bi-qr-code-scan', parent_id: 6, sort_order: 3 },
            { id: 10, name: 'Register Material', path: '/materials/register', icon: 'bi-plus-circle-fill', parent_id: 6, sort_order: 4 }
          ]
        },
        {
          id: 11,
          name: 'Tenant Management',
          path: '#',
          icon: 'bi-building-fill',
          parent_id: null,
          sort_order: 4,
          children: [
            { id: 12, name: 'Tenants List', path: '/tenants', icon: 'bi-buildings-fill', parent_id: 11, sort_order: 1 },
            { id: 13, name: 'Register Tenant', path: '/tenants/register', icon: 'bi-building-add', parent_id: 11, sort_order: 2 }
          ]
        },
        {
          id: 14,
          name: 'User Management',
          path: '#',
          icon: 'bi-people-fill',
          parent_id: null,
          sort_order: 5,
          children: [
            { id: 15, name: 'Users List', path: '/UserTable', icon: 'bi-person-lines-fill', parent_id: 14, sort_order: 1 },
            { id: 16, name: 'Add User', path: '/UserForm', icon: 'bi-person-plus-fill', parent_id: 14, sort_order: 2 },
            { id: 17, name: 'Employees', path: '/EmployeeForm', icon: 'bi-person-badge-fill', parent_id: 14, sort_order: 3 }
          ]
        },
        {
          id: 18,
          name: 'Reports & Analytics',
          path: '#',
          icon: 'bi-graph-up',
          parent_id: null,
          sort_order: 6,
          children: [
            { id: 19, name: 'Analytics', path: '/reports/analytics', icon: 'bi-bar-chart-fill', parent_id: 18, sort_order: 1 },
            { id: 20, name: 'Data Export', path: '/reports/export', icon: 'bi-download', parent_id: 18, sort_order: 2 }
          ]
        },
        {
          id: 21,
          name: 'System Configuration',
          path: '#',
          icon: 'bi-gear-fill',
          parent_id: null,
          sort_order: 7,
          children: [
            { id: 22, name: 'Settings', path: '/settings', icon: 'bi-sliders', parent_id: 21, sort_order: 1 },
            { id: 23, name: 'Menu Permissions', path: '/menu-permissions', icon: 'bi-shield-check', parent_id: 21, sort_order: 2 }
          ]
        }
      ];
      setMenuItems(fallbackMenu);
      setFilteredMenuItems(fallbackMenu);
    } finally {
      setLoading(false);
    }
  }, [state.user, state.role_id, state.isAuthenticated]);

  useEffect(() => {
    fetchMenuItems();
  }, [fetchMenuItems]);

  // Advanced search functionality
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredMenuItems(menuItems);
      return;
    }

    const searchLower = searchQuery.toLowerCase();
    const filtered = menuItems.filter(item => {
      // Search in main item
      if (item.name.toLowerCase().includes(searchLower)) return true;

      // Search in children
      if (item.children && item.children.length > 0) {
        return item.children.some(child =>
          child.name.toLowerCase().includes(searchLower)
        );
      }

      return false;
    }).map(item => {
      // If main item matches, return as is
      if (item.name.toLowerCase().includes(searchLower)) {
        return item;
      }

      // If children match, return item with filtered children
      if (item.children && item.children.length > 0) {
        return {
          ...item,
          children: item.children.filter(child =>
            child.name.toLowerCase().includes(searchLower)
          )
        };
      }

      return item;
    });

    setFilteredMenuItems(filtered);
  }, [searchQuery, menuItems]);

  // Enhanced sidebar toggle with animations and debugging
  const handleToggleSidebar = useCallback((e) => {
    e?.preventDefault();
    e?.stopPropagation();

    const newCollapsedState = !isCollapsed;
    setIsCollapsed(newCollapsedState);

    // Close search and submenus when collapsing
    if (newCollapsedState) {
      setActiveSubmenu(null);
      setSearchQuery('');
      setIsSearchFocused(false);
    }

    // Update main content margin with smooth transition
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
      mainContent.style.transition = 'margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)';

      if (isMobile) {
        mainContent.style.marginLeft = '0px';
      } else {
        mainContent.style.marginLeft = newCollapsedState ? '80px' : '320px';
      }
    }

    // Dispatch custom event for other components
    window.dispatchEvent(new CustomEvent('sidebarToggle', {
      detail: {
        isCollapsed: newCollapsedState,
        width: newCollapsedState ? 80 : 320,
        timestamp: Date.now()
      }
    }));

    // Save preference only for non-mobile
    if (!isMobile) {
      localStorage.setItem('sidebar_collapsed', newCollapsedState.toString());
    }
  }, [isCollapsed, isMobile]);

  // Load saved preferences - but override for mobile
  useEffect(() => {
    const savedCollapsed = localStorage.getItem('sidebar_collapsed');
    const savedTheme = localStorage.getItem('sidebar_theme');
    const savedSettings = localStorage.getItem('sidebar_settings');

    // On mobile, always start collapsed regardless of saved preference
    if (isMobile) {
      setIsCollapsed(true);
    } else if (savedCollapsed !== null) {
      setIsCollapsed(savedCollapsed === 'true');
    }

    if (savedTheme) {
      setTheme(savedTheme);
    }

    if (savedSettings) {
      setSidebarSettings(JSON.parse(savedSettings));
    }
  }, [isMobile]);

  // Enhanced submenu toggle - Fixed for better parent menu switching and stale closures
  const toggleSubmenu = useCallback((menuId) => {
    // If sidebar is collapsed and not hovered (e.g. on tablet/mobile), expand it first
    if (isCollapsed && !isHovered) {
      setIsCollapsed(false);
      setActiveSubmenu(menuId);
      return;
    }

    // If clicking the same menu that's already open, close it
    if (activeSubmenu === menuId) {
      setActiveSubmenu(null);
    } else {
      // Otherwise, open the clicked menu (this handles switching between different parent menus)
      setActiveSubmenu(menuId);
    }
  }, [isCollapsed, isHovered, activeSubmenu]);

  // Check if current path matches - Fixed for exact matching only
  const isActiveLink = useCallback((path) => {
    // Only exact path matches should be highlighted
    return location.pathname === path;
  }, [location.pathname]);

  // Auto-open submenu when child is active (only on route change, not manual clicks)
  useEffect(() => {
    if (menuItems.length > 0) {
      menuItems.forEach(item => {
        if (item.children && item.children.length > 0) {
          const hasActiveChild = item.children.some(child => isActiveLink(child.path));
          if (hasActiveChild) {
            setActiveSubmenu(item.id);
          }
        }
      });
    }
  }, [location.pathname, menuItems, isActiveLink, setActiveSubmenu]);

  // Handle logout
  const handleLogout = useCallback(async () => {
    try {
      await httpClient.post('/logout');
    } catch (err) {
      console.warn('Logout API call failed:', err.message);
    } finally {
      // Clear all data
      localStorage.removeItem('token');
      localStorage.removeItem('vmms_auth_token');
      localStorage.removeItem('user');
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('menu_items_')) {
          localStorage.removeItem(key);
        }
      });

      dispatch({ type: 'LOGOUT' });
      navigate('/login');
    }
  }, [dispatch, navigate]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e) => {
      // Ctrl/Cmd + B to toggle sidebar
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault();
        handleToggleSidebar();
      }

      // Ctrl/Cmd + K to focus search
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (!isCollapsed && searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }

      // Escape to close search
      if (e.key === 'Escape' && isSearchFocused) {
        setSearchQuery('');
        setIsSearchFocused(false);
        searchInputRef.current?.blur();
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [handleToggleSidebar, isCollapsed, isSearchFocused]);

  // Click outside to close on mobile - removed mobile toggle handler since hamburger is removed
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isMobile && !isCollapsed && sidebarRef.current && !sidebarRef.current.contains(event.target)) {
        setIsCollapsed(true);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMobile, isCollapsed]);

  // Enhanced menu item renderer
  const renderMenuItem = useCallback((item) => {
    const hasChildren = item.children && item.children.length > 0;
    const isActive = isActiveLink(item.path);
    const isSubmenuActive = activeSubmenu === item.id;
    const isHoveredItem = hoveredItem === item.id;
    const colors = getIconColors(item);

    if (hasChildren) {
      return (
        <li key={item.id} className="group">
          <div
            className={`relative flex items-center px-3 py-3 mx-2 rounded-xl cursor-pointer transition-all duration-300 ease-out ${isSubmenuActive
              ? `bg-gradient-to-r ${colors.bgActive} text-white shadow-lg ${colors.shadow} scale-[1.02]`
              : `text-gray-700 hover:bg-gradient-to-r hover:${colors.bgHover} hover:text-white hover:shadow-md hover:scale-[1.01]`
              }`}
            onClick={() => toggleSubmenu(item.id)}
            onMouseEnter={() => setHoveredItem(item.id)}
            onMouseLeave={() => setHoveredItem(null)}
            title={displayCollapsed ? item.name : ""}
          >
            {/* Enhanced colorful icon with badge support */}
            <div className={`relative flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-300 ${isSubmenuActive
              ? 'bg-white/20 text-white shadow-md'
              : `bg-gradient-to-br ${colors.bg} ${colors.textActive} shadow-sm group-hover:shadow-md group-hover:scale-105`
              }`}>
              <i className={`${item.icon} text-base`}></i>
              {sidebarSettings.showBadges && item.badge && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold animate-pulse">
                  {item.badge}
                </span>
              )}
            </div>

            {!displayCollapsed && (
              <>
                <span className="ml-3 text-sm font-semibold tracking-wide flex-1">{item.name}</span>
                <div className={`transition-transform duration-300 ${isSubmenuActive ? 'rotate-180' : ''}`}>
                  <i className="bi bi-chevron-down text-xs"></i>
                </div>
              </>
            )}

            {/* Active indicator */}
            {isSubmenuActive && (
              <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-1 h-8 bg-gradient-to-b from-blue-400 to-blue-600 rounded-r-full"></div>
            )}

            {/* Tooltip for collapsed state */}
            {displayCollapsed && isHoveredItem && (
              <div className="absolute left-full ml-2 px-3 py-2 bg-gray-900 text-white text-sm rounded-lg shadow-lg z-50 whitespace-nowrap">
                {item.name}
                <div className="absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-1 w-2 h-2 bg-gray-900 rotate-45"></div>
              </div>
            )}
          </div>

          {/* Enhanced submenu with smooth animations */}
          {!displayCollapsed && (
            <div className={`overflow-hidden transition-all duration-500 ease-out ${isSubmenuActive ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
              }`}>
              <ul className="mt-2 ml-6 space-y-1 border-l-2 border-gray-100 pl-4">
                {item.children.map(child => {
                  const childColors = getIconColors(child);
                  return (
                    <li key={child.id}>
                      <Link
                        to={child.path}
                        className={`flex items-center px-3 py-2.5 mx-2 rounded-lg text-sm transition-all duration-300 ease-out ${isActiveLink(child.path)
                          ? `bg-gradient-to-r ${childColors.bgActive} text-white shadow-lg ${childColors.shadow} font-semibold scale-[1.02]`
                          : `text-gray-600 hover:bg-gradient-to-r hover:${childColors.bgHover} hover:text-white hover:scale-[1.01]`
                          }`}
                      >
                        <div className={`flex items-center justify-center w-6 h-6 rounded-lg mr-3 transition-all duration-300 ${isActiveLink(child.path)
                          ? 'bg-white/20 text-white shadow-sm'
                          : `bg-gradient-to-br ${childColors.bg} ${childColors.textActive} shadow-sm hover:shadow-md hover:scale-110`
                          }`}>
                          <i className={`${child.icon} text-xs`}></i>
                        </div>
                        <span className="font-medium flex-1">{child.name}</span>

                        {/* Badge for submenu items */}
                        {sidebarSettings.showBadges && child.badge && (
                          <span className={`px-2 py-1 text-xs rounded-full font-bold animate-pulse ${isActiveLink(child.path)
                            ? 'bg-white/20 text-white'
                            : `bg-gradient-to-r ${childColors.bg} text-white`
                            }`}>
                            {child.badge}
                          </span>
                        )}

                        {/* Active indicator */}
                        {isActiveLink(child.path) && (
                          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </li>
      );
    } else {
      return (
        <li key={item.id} className="group">
          <Link
            to={item.path}
            className={`relative flex items-center px-3 py-3 mx-2 rounded-xl transition-all duration-300 ease-out ${isActive
              ? `bg-gradient-to-r ${colors.bgActive} text-white shadow-lg ${colors.shadow} scale-[1.02]`
              : `text-gray-700 hover:bg-gradient-to-r hover:${colors.bgHover} hover:text-white hover:shadow-md hover:scale-[1.01]`
              }`}
            title={displayCollapsed ? item.name : ""}
            onMouseEnter={() => setHoveredItem(item.id)}
            onMouseLeave={() => setHoveredItem(null)}
            onClick={() => setActiveSubmenu(null)}
          >
            {/* Enhanced colorful icon */}
            <div className={`relative flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-300 ${isActive
              ? 'bg-white/20 text-white shadow-md'
              : `bg-gradient-to-br ${colors.bg} ${colors.textActive} shadow-sm group-hover:shadow-md group-hover:scale-105`
              }`}>
              <i className={`${item.icon} text-base`}></i>
              {sidebarSettings.showBadges && item.badge && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold animate-pulse">
                  {item.badge}
                </span>
              )}
            </div>

            {!displayCollapsed && (
              <>
                <span className="ml-3 text-sm font-semibold tracking-wide flex-1">{item.name}</span>
                {sidebarSettings.showBadges && item.badge && (
                  <span className={`px-2 py-1 text-xs rounded-full font-bold animate-pulse ${isActive
                    ? 'bg-white/20 text-white'
                    : `bg-gradient-to-r ${colors.bg} text-white`
                    }`}>
                    {item.badge}
                  </span>
                )}
              </>
            )}

            {/* Active indicator */}
            {isActive && (
              <>
                <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-1 h-8 bg-white rounded-r-full"></div>
                {!displayCollapsed && (
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                )}
              </>
            )}

            {/* Tooltip for collapsed state */}
            {displayCollapsed && isHoveredItem && (
              <div className="absolute left-full ml-2 px-3 py-2 bg-gray-900 text-white text-sm rounded-lg shadow-lg z-50 whitespace-nowrap">
                {item.name}
                <div className="absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-1 w-2 h-2 bg-gray-900 rotate-45"></div>
              </div>
            )}
          </Link>
        </li>
      );
    }
  }, [displayCollapsed, activeSubmenu, hoveredItem, isActiveLink, toggleSubmenu, sidebarSettings, getIconColors, setActiveSubmenu]);

  // Loading state
  if (loading) {
    return (
      <>
        {/* Toggle Button - Positioned below header */}
        <button
          className={`fixed top-20 lg:top-24 z-50 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl w-10 h-10 lg:w-12 lg:h-12 flex items-center justify-center text-gray-600 hover:bg-white hover:border-gray-300 hover:text-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 ${isCollapsed ? 'left-4 lg:left-6' : 'left-4 lg:left-6'
            }`}
          onClick={handleToggleSidebar}
        >
          <i className={`bi ${isCollapsed ? 'bi-chevron-right' : 'bi-chevron-left'} text-sm lg:text-base`}></i>
        </button>

        <aside
          ref={sidebarRef}
          onMouseEnter={() => !isMobile && isCollapsed && setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`fixed top-16 lg:top-20 left-0 h-[calc(100vh-4rem)] lg:h-[calc(100vh-5rem)] bg-white/95 backdrop-blur-xl border-r border-gray-200 z-40 transition-all duration-500 ease-out shadow-2xl ${displayCollapsed ? 'w-16 lg:w-20' : 'w-72 lg:w-80'
            }`}
        >
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="px-6 py-6 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-slate-50">
              <div className="flex items-center justify-center">
                <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                  <div className="w-6 h-6 bg-white/20 rounded animate-pulse"></div>
                </div>
                {!displayCollapsed && (
                  <div className="ml-4">
                    <div className="h-5 bg-gray-300 rounded animate-pulse mb-1"></div>
                    <div className="h-3 bg-gray-200 rounded animate-pulse w-20"></div>
                  </div>
                )}
              </div>
            </div>

            {/* Loading content */}
            <div className="flex-1 flex flex-col justify-center items-center p-6">
              <div className="relative mb-4">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200"></div>
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent absolute top-0 left-0"></div>
              </div>
              {!displayCollapsed && (
                <div className="text-center">
                  <p className="text-gray-600 font-medium">Loading menu...</p>
                  <p className="text-gray-400 text-sm mt-1">Please wait</p>
                </div>
              )}
            </div>
          </div>
        </aside>
      </>
    );
  }

  // Error state
  if (error) {
    return (
      <>
        {/* Toggle Button - Positioned below header */}
        <button
          className={`fixed top-20 lg:top-24 z-50 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl w-10 h-10 lg:w-12 lg:h-12 flex items-center justify-center text-gray-600 hover:bg-white hover:border-gray-300 hover:text-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 ${isCollapsed ? 'left-4 lg:left-6' : 'left-4 lg:left-6'
            }`}
          onClick={handleToggleSidebar}
        >
          <i className={`bi ${isCollapsed ? 'bi-chevron-right' : 'bi-chevron-left'} text-sm lg:text-base`}></i>
        </button>

        <aside
          ref={sidebarRef}
          onMouseEnter={() => !isMobile && isCollapsed && setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`fixed top-16 lg:top-20 left-0 h-[calc(100vh-4rem)] lg:h-[calc(100vh-5rem)] bg-white/95 backdrop-blur-xl border-r border-gray-200 z-40 transition-all duration-500 ease-out shadow-2xl ${displayCollapsed ? 'w-16 lg:w-20' : 'w-72 lg:w-80'
            }`}
        >
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="px-6 py-6 border-b border-red-200 bg-gradient-to-r from-red-50 to-orange-50">
              <div className="flex items-center justify-center">
                <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-br from-red-500 to-orange-600 rounded-xl shadow-lg">
                  <i className="bi bi-exclamation-triangle text-white text-xl"></i>
                </div>
                {!displayCollapsed && (
                  <div className="ml-4">
                    <h1 className="text-lg font-bold text-red-700">Error</h1>
                    <p className="text-sm text-red-500">Failed to load</p>
                  </div>
                )}
              </div>
            </div>

            {/* Error content */}
            <div className="flex-1 p-6">
              <div className="bg-red-50 border border-red-200 rounded-xl p-6">
                <div className="flex items-start">
                  <i className="bi bi-exclamation-triangle text-red-500 text-lg mr-3 mt-1"></i>
                  <div className="flex-1">
                    <h3 className="font-bold text-red-800 mb-2">Menu Loading Failed</h3>
                    {!displayCollapsed && (
                      <>
                        <p className="text-red-700 text-sm mb-4">{error}</p>
                        <button
                          onClick={fetchMenuItems}
                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors duration-200"
                        >
                          Retry
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </>
    );
  }

  return (
    <>
      {/* Professional Toggle Button - Positioned below header */}
      <button
        className={`fixed top-20 lg:top-24 z-50 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl w-10 h-10 lg:w-12 lg:h-12 flex items-center justify-center text-gray-600 hover:bg-white hover:border-gray-300 hover:text-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 ${isCollapsed ? 'left-4 lg:left-6' : 'left-4 lg:left-6'
          }`}
        onClick={handleToggleSidebar}
        title={`${isCollapsed ? 'Expand' : 'Collapse'} Sidebar (Ctrl+B)`}
      >
        <i className={`bi ${isCollapsed ? 'bi-chevron-right' : 'bi-chevron-left'} text-sm lg:text-base transition-transform duration-300`}></i>
      </button>

      {/* Professional Sidebar - Hide completely on mobile when collapsed */}
      <aside
        ref={sidebarRef}
        onMouseEnter={() => !isMobile && isCollapsed && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`fixed top-16 lg:top-20 left-0 h-[calc(100vh-4rem)] lg:h-[calc(100vh-5rem)] bg-white/95 backdrop-blur-xl border-r border-gray-200 z-40 transition-all duration-500 ease-out shadow-2xl ${isMobile && isCollapsed
          ? 'w-0 opacity-0 pointer-events-none'
          : displayCollapsed
            ? 'w-16 lg:w-20'
            : 'w-72 lg:w-80'
          }`}
      >
        <div className="flex flex-col h-full">
          {/* Premium Header */}


          {/* Search Bar */}
          {!displayCollapsed && (
            <div className="px-4 py-4 border-b border-gray-100">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i className="bi bi-search text-gray-400"></i>
                </div>
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search menu... (Ctrl+K)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                  >
                    <i className="bi bi-x text-sm"></i>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Navigation Menu */}
          <nav className="flex-1 py-4 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
            <ul className="space-y-2">
              {filteredMenuItems && filteredMenuItems.length > 0 ? (
                <>
                  {console.log(`🎨 RENDERING ${filteredMenuItems.length} menu items in sidebar`)}
                  {filteredMenuItems.map(item => renderMenuItem(item))}
                </>
              ) : (
                <li className="p-8 text-center">
                  <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-2xl mx-auto mb-4">
                    <i className="bi bi-inbox text-blue-500 text-3xl"></i>
                  </div>
                  {!displayCollapsed && (
                    <div>
                      <p className="font-semibold text-gray-600 mb-2">
                        {searchQuery ? 'No results found' : 'No menu items'}
                      </p>
                      <p className="text-sm text-gray-400">
                        {searchQuery ? 'Try a different search term' : 'Contact administrator for access'}
                      </p>
                    </div>
                  )}
                </li>
              )}
            </ul>
          </nav>

          {/* User Profile Section */}
          {!displayCollapsed && userProfile && (
            <div className="px-4 py-4 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-slate-50">
              <div className="flex items-center">
                <div className="relative">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold">
                    {userProfile.name ? userProfile.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                </div>
                <div className="ml-3 flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">
                    {userProfile.name || 'User'}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {userProfile.role || 'Role'}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all duration-200"
                  title="Logout"
                >
                  <i className="bi bi-box-arrow-right text-sm"></i>
                </button>
              </div>
            </div>
          )}

          {/* Footer */}
          {!displayCollapsed && (
            <div className="px-6 py-4 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-slate-50">
              <div className="text-center">
                <p className="text-xs font-medium bg-gradient-to-r from-gray-600 to-gray-800 bg-clip-text text-transparent">
                  ITPC VMMS v1.0
                </p>
                <p className="text-xs text-gray-400 mt-1">Professional Edition</p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Overlay */}
      {isMobile && !isCollapsed && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-30 transition-all duration-300"
          onClick={() => setIsCollapsed(true)}
        />
      )}
    </>
  );
}

export default Sidebar;