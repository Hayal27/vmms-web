import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../domains/auth/services/AuthContext';
import httpClient from '../../../infrastructure/api/HttpClient';

// Category style configuration matching Google Stitch dark design
const CATEGORY_STYLES = {
  dashboard: {
    bg: 'bg-blue-600',
    text: 'text-white',
    iconColor: 'text-white',
    border: 'border-transparent'
  },
  visitor: {
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    iconColor: 'text-emerald-400',
    border: 'border-emerald-500/30'
  },
  material: {
    bg: 'bg-purple-500/15',
    text: 'text-purple-400',
    iconColor: 'text-purple-400',
    border: 'border-purple-500/30'
  },
  tenant: {
    bg: 'bg-amber-500/15',
    text: 'text-amber-400',
    iconColor: 'text-amber-400',
    border: 'border-amber-500/30'
  },
  user: {
    bg: 'bg-teal-500/15',
    text: 'text-teal-400',
    iconColor: 'text-teal-400',
    border: 'border-teal-500/30'
  },
  employee: {
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    iconColor: 'text-emerald-400',
    border: 'border-emerald-500/30'
  },
  approvals: {
    bg: 'bg-indigo-500/15',
    text: 'text-indigo-400',
    iconColor: 'text-indigo-400',
    border: 'border-indigo-500/30'
  },
  reports: {
    bg: 'bg-rose-500/15',
    text: 'text-rose-400',
    iconColor: 'text-rose-400',
    border: 'border-rose-500/30'
  },
  communication: {
    bg: 'bg-blue-500/15',
    text: 'text-blue-400',
    iconColor: 'text-blue-400',
    border: 'border-blue-500/30'
  },
  security: {
    bg: 'bg-blue-500/15',
    text: 'text-blue-400',
    iconColor: 'text-blue-400',
    border: 'border-blue-500/30'
  },
  configuration: {
    bg: 'bg-slate-700/40',
    text: 'text-slate-300',
    iconColor: 'text-slate-300',
    border: 'border-slate-600/40'
  },
  sysadmin: {
    bg: 'bg-blue-500/15',
    text: 'text-blue-400',
    iconColor: 'text-blue-400',
    border: 'border-blue-500/30'
  },
  profile: {
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    iconColor: 'text-emerald-400',
    border: 'border-emerald-500/30'
  },
  settings: {
    bg: 'bg-slate-700/40',
    text: 'text-slate-300',
    iconColor: 'text-slate-300',
    border: 'border-slate-600/40'
  },
  tasks: {
    bg: 'bg-amber-500/15',
    text: 'text-amber-400',
    iconColor: 'text-amber-400',
    border: 'border-amber-500/30'
  },
  quickactions: {
    bg: 'bg-blue-500/15',
    text: 'text-blue-400',
    iconColor: 'text-blue-400',
    border: 'border-blue-500/30'
  }
};

// Full Google Stitch design menu specification
export const STITCH_SIDEBAR_MENU = [
  {
    id: 1,
    name: 'Dashboard',
    path: '/',
    icon: 'bi-grid-fill',
    category: 'dashboard',
    children: []
  },
  {
    id: 2,
    name: 'Visitor Management',
    path: '#',
    icon: 'bi-person-badge',
    category: 'visitor',
    children: [
      { id: 21, name: 'Operations Dashboard', path: '/visitors/operations' },
      { id: 24, name: 'Visitor Directory', path: '/visitors' },
      { id: 27, name: 'Approvals & Review', path: '/visitors/approvals' },
      { id: 28, name: 'Gate Terminal', path: '/visitors/terminal' },
      { id: 22, name: 'Pre-Registration', path: '/visitors/register' },
      { id: 29, name: 'Audit Ledger', path: '/visitors/history' },
      { id: 210, name: 'Intelligence & Reports', path: '/visitors/reports' }
    ]
  },
  {
    id: 3,
    name: 'Material Management',
    path: '#',
    icon: 'bi-box-seam',
    category: 'material',
    children: [
      { id: 31, name: 'Material Dashboard Tenant', path: '/material-dashboard-tenant' },
      { id: 32, name: 'Material Dashboard', path: '/materials/dashboard' },
      { id: 33, name: 'Material Entry Registration-tenant', path: '/material-registration-tenant' },
      { id: 34, name: 'My Material Lists', path: '/materials-list-tenant' },
      { id: 35, name: 'Materials List', path: '/materials' },
      { id: 36, name: 'Material Registration', path: '/materials/register' },
      { id: 37, name: 'Gate Pass Scanning', path: '/materials/scan' }
    ]
  },
  {
    id: 4,
    name: 'Tenant Management',
    path: '#',
    icon: 'bi-building',
    category: 'tenant',
    children: [
      { id: 41, name: 'Tenants List', path: '/tenants' },
      { id: 42, name: 'Tenant Profile', path: '/tenantprofile' },
      { id: 43, name: 'Add New Tenant', path: '/tenants/register' },
      { id: 44, name: 'Tenant Users', path: '/tenant-users' }
    ]
  },
  {
    id: 5,
    name: 'User Management',
    path: '#',
    icon: 'bi-people',
    category: 'user',
    children: [
      { id: 51, name: 'Users List', path: '/UserTable' },
      { id: 52, name: 'Add User', path: '/UserForm' }
    ]
  },
  {
    id: 6,
    name: 'Employee Management',
    path: '#',
    icon: 'bi-person-vcard',
    category: 'employee',
    children: [
      { id: 61, name: 'Employees List', path: '/EmployeeForm' },
      { id: 62, name: 'Add Employee', path: '/EmployeeForm' }
    ]
  },
  {
    id: 7,
    name: 'Approvals & Workflow',
    path: '#',
    icon: 'bi-shield-check',
    category: 'approvals',
    children: [
      { id: 71, name: 'Approvals Inbox', path: '/approvals' }
    ]
  },
  {
    id: 'section-enterprise',
    isSectionHeader: true,
    title: 'ENTERPRISE UTILITIES'
  },
  {
    id: 8,
    name: 'Reports & Analytics',
    path: '#',
    icon: 'bi-bar-chart',
    category: 'reports',
    children: [
      { id: 81, name: 'Analytics Dashboard', path: '/reports/analytics' },
      { id: 82, name: 'Data Export', path: '/reports/export' },
      { id: 83, name: 'Tets / Reports', path: '/reports/analytics' }
    ]
  },
  {
    id: 9,
    name: 'Communication',
    path: '/messages',
    icon: 'bi-chat-dots',
    category: 'communication',
    hasArrowRight: true,
    children: []
  },
  {
    id: 10,
    name: 'Security & Compliance',
    path: '#',
    icon: 'bi-shield-lock',
    category: 'security',
    children: [
      { id: 101, name: 'Access Logs', path: '/settings' },
      { id: 102, name: 'Audit Trail', path: '/settings' }
    ]
  },
  {
    id: 11,
    name: 'System Configuration',
    path: '#',
    icon: 'bi-sliders',
    category: 'configuration',
    children: [
      { id: 111, name: 'General Settings', path: '/settings' },
      { id: 112, name: 'Feature Flags', path: '/settings' },
      { id: 113, name: 'Integrations', path: '/settings' }
    ]
  },
  {
    id: 'section-system-admin',
    isSectionHeader: true,
    title: 'SYSTEM ADMINISTRATION'
  },
  {
    id: 12,
    name: 'System Administration',
    path: '#',
    icon: 'bi-gear',
    category: 'sysadmin',
    children: [
      { id: 121, name: 'Menu Permissions', path: '/menu-permissions' },
      { id: 122, name: 'Role Management', path: '/settings' },
      { id: 123, name: 'System Logs', path: '/settings' },
      { id: 124, name: 'Database Backup', path: '/settings' }
    ]
  },
  {
    id: 13,
    name: 'My Profile',
    path: '/ProfilePictureUpload',
    icon: 'bi-person',
    category: 'profile',
    children: []
  },
  {
    id: 14,
    name: 'Settings',
    path: '#',
    icon: 'bi-gear-wide-connected',
    category: 'settings',
    children: [
      { id: 141, name: 'General Settings', path: '/settings' },
      { id: 142, name: 'Security', path: '/settings' },
      { id: 143, name: 'Notifications', path: '/settings' },
      { id: 144, name: 'Backup & Restore', path: '/settings' },
      { id: 145, name: 'System Info', path: '/settings' }
    ]
  },
  {
    id: 15,
    name: 'Task Management',
    path: '/tasks',
    icon: 'bi-check2-square',
    category: 'tasks',
    hasArrowRight: true,
    children: []
  },
  {
    id: 16,
    name: 'Quick Actions',
    path: '#',
    icon: 'bi-lightning-charge',
    category: 'quickactions',
    hasArrowRight: true,
    children: []
  }
];

function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeSubmenus, setActiveSubmenus] = useState({
    2: true, // Visitor Management open by default as in stitch
    3: true  // Material Management open by default
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobile, setIsMobile] = useState(false);

  const sidebarRef = useRef(null);
  const searchInputRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { state, dispatch } = useAuth();

  // Screen resize detection
  useEffect(() => {
    const checkScreenSize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) {
        setIsCollapsed(true);
        const mainEl = document.querySelector('.main-content');
        if (mainEl) mainEl.classList.remove('sidebar-collapsed');
      } else {
        const savedCollapsed = localStorage.getItem('sidebar_collapsed');
        const isCol = savedCollapsed === 'true';
        setIsCollapsed(isCol);
        const mainEl = document.querySelector('.main-content');
        if (mainEl) {
          if (isCol) {
            mainEl.classList.add('sidebar-collapsed');
          } else {
            mainEl.classList.remove('sidebar-collapsed');
          }
        }
      }
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  const handleToggleSidebar = useCallback(() => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    if (!isMobile) {
      localStorage.setItem('sidebar_collapsed', newState.toString());
      const mainEl = document.querySelector('.main-content');
      if (mainEl) {
        if (newState) {
          mainEl.classList.add('sidebar-collapsed');
        } else {
          mainEl.classList.remove('sidebar-collapsed');
        }
      }
      window.dispatchEvent(
        new CustomEvent('sidebarToggle', {
          detail: { isCollapsed: newState, width: newState ? 80 : 320 }
        })
      );
    }
  }, [isCollapsed, isMobile]);

  // Toggle single or multiple submenus
  const toggleSubmenu = useCallback((menuId) => {
    setActiveSubmenus((prev) => ({
      ...prev,
      [menuId]: !prev[menuId]
    }));
  }, []);

  // Check active path match
  const isActiveLink = useCallback(
    (path) => {
      if (!path || path === '#') return false;
      if (path === '/') return location.pathname === '/';
      return location.pathname.toLowerCase().startsWith(path.toLowerCase());
    },
    [location.pathname]
  );

  // Auto-expand parent submenu if a child is active
  useEffect(() => {
    STITCH_SIDEBAR_MENU.forEach((item) => {
      if (item.children && item.children.length > 0) {
        const hasActiveChild = item.children.some((child) => isActiveLink(child.path));
        if (hasActiveChild) {
          setActiveSubmenus((prev) => ({ ...prev, [item.id]: true }));
        }
      }
    });
  }, [location.pathname, isActiveLink]);

  // Handle logout
  const handleLogout = useCallback(async () => {
    try {
      await httpClient.post('/logout');
    } catch (err) {
      console.warn('Logout API call failed:', err.message);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('vmms_auth_token');
      localStorage.removeItem('user');
      dispatch({ type: 'LOGOUT' });
      navigate('/login');
    }
  }, [dispatch, navigate]);

  // Keyboard shortcut Ctrl+K to search
  useEffect(() => {
    const handleKeyPress = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, []);

  // Filtered menu items based on search query
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return STITCH_SIDEBAR_MENU;
    const q = searchQuery.toLowerCase();

    return STITCH_SIDEBAR_MENU.filter((item) => {
      if (item.isSectionHeader) return false;
      const matchParent = item.name.toLowerCase().includes(q);
      const matchChildren = item.children?.some((child) =>
        child.name.toLowerCase().includes(q)
      );
      return matchParent || matchChildren;
    });
  }, [searchQuery]);

  // User display name & role
  const userName = state?.name
    ? `${state.name} ${state.lname || ''}`.trim()
    : 'User';
  const userInitial = state?.name ? state.name.charAt(0).toUpperCase() : 'U';
  const userRole = state?.role_name || (state?.role_id === 1 ? 'Administrator' : 'Staff');

  return (
    <>
      {/* Mobile Toggle Button */}
      {isMobile && (
        <button
          onClick={handleToggleSidebar}
          className="fixed top-16 left-3 z-50 p-2 rounded-xl bg-[#131926] border border-slate-800 text-slate-300 hover:text-white shadow-xl focus:outline-none"
          title="Toggle Navigation"
        >
          <i className={`bi ${isCollapsed ? 'bi-list' : 'bi-x'} text-lg`}></i>
        </button>
      )}

      {/* Main Sidebar Panel */}
      <aside
        ref={sidebarRef}
        className={`fixed top-14 sm:top-16 lg:top-20 left-0 h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)] lg:h-[calc(100vh-5rem)] bg-[#0B0F19] border-r border-slate-800/80 z-40 transition-all duration-300 ease-out shadow-2xl flex flex-col justify-between select-none ${
          isMobile
            ? isCollapsed
              ? '-translate-x-full w-72'
              : 'translate-x-0 w-72'
            : isCollapsed
            ? 'w-20'
            : 'w-72 lg:w-80'
        }`}
      >
        {/* Top: Menu Search */}
        {!isCollapsed && (
          <div className="px-4 py-3 border-b border-slate-800/80 flex-shrink-0">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <i className="bi bi-search text-slate-500 text-xs"></i>
              </div>
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search menu... (Ctrl+K)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-[#131926] border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 cursor-pointer"
                >
                  <i className="bi bi-x text-sm"></i>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Middle: Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
          {filteredItems.map((item) => {
            // Section Header
            if (item.isSectionHeader) {
              if (isCollapsed) return null;
              return (
                <div
                  key={item.id}
                  className="px-3 pt-5 pb-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider"
                >
                  {item.title}
                </div>
              );
            }

            const isDashboard = item.id === 1;
            const isDashboardActive = isDashboard && location.pathname === '/';
            const hasChildren = item.children && item.children.length > 0;
            const isOpen = !!activeSubmenus[item.id];
            const categoryStyle = CATEGORY_STYLES[item.category] || CATEGORY_STYLES.dashboard;

            // 1. Dashboard Special Active State
            if (isDashboard) {
              return (
                <div key={item.id} className="pt-1 pb-1">
                  <Link
                    to="/"
                    className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between font-semibold text-sm transition-all ${
                      isDashboardActive
                        ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-[#131926]'
                    }`}
                    title={isCollapsed ? item.name : ''}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 text-white">
                        <i className="bi bi-grid-fill text-base"></i>
                      </div>
                      {!isCollapsed && <span className="truncate">{item.name}</span>}
                    </div>
                    {!isCollapsed && isDashboardActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-white flex-shrink-0"></span>
                    )}
                  </Link>
                </div>
              );
            }

            // 2. Parent with Submenu
            if (hasChildren) {
              return (
                <div key={item.id} className="space-y-1">
                  <div
                    onClick={() => toggleSubmenu(item.id)}
                    className="px-3 py-2 rounded-xl flex items-center justify-between text-slate-300 hover:text-white hover:bg-[#131926] cursor-pointer transition-colors group"
                    title={isCollapsed ? item.name : ''}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 border transition-transform group-hover:scale-105 ${categoryStyle.bg} ${categoryStyle.iconColor} ${categoryStyle.border}`}
                      >
                        <i className={`bi ${item.icon} text-xs`}></i>
                      </div>
                      {!isCollapsed && (
                        <span className="text-xs sm:text-sm font-medium text-slate-300 group-hover:text-white truncate">
                          {item.name}
                        </span>
                      )}
                    </div>

                    {!isCollapsed && (
                      <div
                        className={`text-slate-500 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-slate-300' : ''
                        }`}
                      >
                        <i className="bi bi-chevron-down text-[11px]"></i>
                      </div>
                    )}
                  </div>

                  {/* Submenu Children */}
                  {!isCollapsed && isOpen && (
                    <div className="pl-9 pr-1 py-0.5 space-y-0.5 border-l border-slate-800/80 ml-6 my-1">
                      {item.children.map((child) => {
                        const isChildActive = isActiveLink(child.path);
                        return (
                          <Link
                            key={child.id}
                            to={child.path}
                            className={`block px-3 py-1.5 rounded-lg text-xs font-medium transition-colors truncate ${
                              isChildActive
                                ? 'text-blue-400 font-semibold bg-blue-500/10'
                                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
                            }`}
                          >
                            {child.name}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            // 3. Direct Link Item (no submenu, or arrow right)
            return (
              <div key={item.id}>
                <Link
                  to={item.path}
                  className="px-3 py-2 rounded-xl flex items-center justify-between text-slate-300 hover:text-white hover:bg-[#131926] cursor-pointer transition-colors group"
                  title={isCollapsed ? item.name : ''}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 border transition-transform group-hover:scale-105 ${categoryStyle.bg} ${categoryStyle.iconColor} ${categoryStyle.border}`}
                    >
                      <i className={`bi ${item.icon} text-xs`}></i>
                    </div>
                    {!isCollapsed && (
                      <span className="text-xs sm:text-sm font-medium text-slate-300 group-hover:text-white truncate">
                        {item.name}
                      </span>
                    )}
                  </div>

                  {!isCollapsed && item.hasArrowRight && (
                    <div className="text-slate-500">
                      <i className="bi bi-chevron-right text-[11px]"></i>
                    </div>
                  )}
                </Link>
              </div>
            );
          })}
        </nav>

        {/* Bottom: User Profile Box */}
        {!isCollapsed && (
          <div className="p-3 border-t border-slate-800/80 bg-[#0B0F19] flex-shrink-0">
            <div className="bg-[#131926] border border-slate-800/80 rounded-2xl p-2.5 flex items-center justify-between">
              <div className="flex items-center space-x-3 min-w-0">
                <div className="relative flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-xs">
                    {userInitial}
                  </div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-[#131926]"></div>
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate leading-tight">
                    {userName}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    Role: {userRole}
                  </p>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer"
                title="Sign out"
              >
                <i className="bi bi-box-arrow-right text-sm"></i>
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Backdrop Overlay */}
      {isMobile && !isCollapsed && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 transition-all duration-300"
          onClick={() => setIsCollapsed(true)}
        />
      )}
    </>
  );
}

export default Sidebar;
