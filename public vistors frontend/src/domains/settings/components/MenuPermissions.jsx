import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = (typeof import.meta !== 'undefined' && (import.meta.env?.VITE_API_BASE_URL || import.meta.env?.VITE_API_URL)) || 'http://localhost:5000/api';
import { useTheme } from '../../../shared/services/ThemeService';
import { useAuth } from '../../auth/services/AuthContext';

const MenuPermissions = () => {
  const { currentTheme, getThemeClasses } = useTheme();
  const { state: authState } = useAuth();
  const theme = currentTheme?.colors || {};
  const [permissionMatrix, setPermissionMatrix] = useState({
    menuItems: [],
    roles: [],
    permissions: []
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [savingIndividual, setSavingIndividual] = useState({});

  const [selectedRole, setSelectedRole] = useState(null);
  const [showAddMenuForm, setShowAddMenuForm] = useState(false);
  const [newMenuItem, setNewMenuItem] = useState({
    name: '',
    path: '',
    icon: '',
    parent_id: null,
    sort_order: 1,
    file_name: ''
  });
  const [addingMenu, setAddingMenu] = useState(false);
  const [activeTab, setActiveTab] = useState('permissions'); // permissions, menu-management, roles-overview, settings
  const [showEditMenuForm, setShowEditMenuForm] = useState(false);
  const [editingMenu, setEditingMenu] = useState(null);
  const [editMenuItem, setEditMenuItem] = useState({
    id: null,
    name: '',
    path: '',
    icon: '',
    parent_id: null,
    sort_order: 1,
    file_name: '',
    is_active: true
  });
  const [updatingMenu, setUpdatingMenu] = useState(false);

  // Search functionality states
  const [hierarchySearchTerm, setHierarchySearchTerm] = useState('');
  const [menuListSearchTerm, setMenuListSearchTerm] = useState('');
  const [permissionsSearchTerm, setPermissionsSearchTerm] = useState('');
  const [searchFilters, setSearchFilters] = useState({
    showActiveOnly: false,
    showInactiveOnly: false,
    parentFilter: 'all' // 'all', 'root', 'child'
  });

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Expandable menu states
  const [expandedMenus, setExpandedMenus] = useState(new Set());

  // Toggle expand/collapse for parent menu
  const toggleMenuExpand = (menuId) => {
    setExpandedMenus(prev => {
      const newSet = new Set(prev);
      if (newSet.has(menuId)) {
        newSet.delete(menuId);
      } else {
        newSet.add(menuId);
      }
      return newSet;
    });
  };

  // Expand all menus
  const expandAll = () => {
    const allParentIds = buildHierarchicalMenuStructure().map(item => item.id);
    setExpandedMenus(new Set(allParentIds));
  };

  // Collapse all menus
  const collapseAll = () => {
    setExpandedMenus(new Set());
  };

  useEffect(() => {
    fetchPermissionMatrix();
  }, []);

  const fetchPermissionMatrix = async (preserveSelection = true) => {
    try {
      setLoading(true);
      setError(null);

      console.log('🔄 Fetching permission matrix...');
      const response = await axios.get(`${API_BASE_URL}/menu-permissions/permission-matrix`);

      console.log('📊 API Response:', response.data);

      if (response.data.success) {
        const data = response.data.data;
        console.log('✅ Permission matrix loaded:', {
          menuItems: data.menuItems.length,
          roles: data.roles.length,
          permissions: data.permissions.length
        });
        console.log('📋 Menu items:', data.menuItems.map(item => ({
          id: item.id,
          name: item.name,
          parent_id: item.parent_id,
          is_active: item.is_active
        })));

        // Preserve current state when updating
        setPermissionMatrix(prev => ({
          ...data,
          // Preserve any local changes that might not be reflected in server response yet
          menuItems: data.menuItems.map(serverItem => {
            const localItem = prev?.menuItems?.find(local => local.id === serverItem.id);
            // If we have a local version that's newer, keep it
            return localItem && localItem.updated_at > serverItem.updated_at ? localItem : serverItem;
          })
        }));

        // Auto-select first role if available and no role is currently selected
        if (data.roles.length > 0 && !selectedRole && preserveSelection) {
          setSelectedRole(data.roles[0].role_id);
          console.log('🎯 Auto-selected role:', data.roles[0]);
        } else {
          console.log('🎯 Current selected role:', selectedRole);
        }
      } else {
        console.error('❌ API returned error:', response.data);
        setError('Failed to load permission matrix');
      }
    } catch (err) {
      console.error('💥 Error fetching permission matrix:', err);
      setError(`Failed to load permission matrix: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePermissionChange = async (roleId, menuItemId, permissionType, value) => {
    // Update local state first for immediate UI feedback
    setPermissionMatrix(prev => ({
      ...prev,
      permissions: prev.permissions.map(rolePermission => {
        if (rolePermission.role_id === roleId) {
          return {
            ...rolePermission,
            menuPermissions: rolePermission.menuPermissions.map(menuPerm => {
              if (menuPerm.menu_item_id === menuItemId) {
                return {
                  ...menuPerm,
                  [permissionType]: value ? 1 : 0
                };
              }
              return menuPerm;
            })
          };
        }
        return rolePermission;
      })
    }));

    // Auto-save to database
    try {
      setSavingIndividual(prev => ({ ...prev, [`${roleId}-${menuItemId}`]: true }));
      
      // Get the current permission state for this menu item
      const rolePermissions = permissionMatrix.permissions.find(p => p.role_id === roleId);
      const menuPermission = rolePermissions?.menuPermissions.find(p => p.menu_item_id === menuItemId);
      
      if (menuPermission) {
        // Create updated permission object
        const updatedPermission = {
          ...menuPermission,
          [permissionType]: value ? 1 : 0
        };

        await axios.put(`${API_BASE_URL}/menu-permissions/individual-permission/${roleId}/${menuItemId}`, {
          can_view: updatedPermission.can_view,
          can_create: updatedPermission.can_create,
          can_edit: updatedPermission.can_edit,
          can_delete: updatedPermission.can_delete
        });

        console.log(`✅ Permission auto-saved for role ${roleId}, menu ${menuItemId}`);
      }
    } catch (error) {
      console.error('❌ Error auto-saving permission:', error);
      setError('Failed to save permission. Please try again.');
      setTimeout(() => setError(null), 3000);
    } finally {
      setSavingIndividual(prev => ({ ...prev, [`${roleId}-${menuItemId}`]: false }));
    }
  };

  // Select All functionality
  const handleSelectAll = (roleId, permissionType, checked) => {
    setPermissionMatrix(prev => ({
      ...prev,
      permissions: prev.permissions.map(rolePermission => {
        if (rolePermission.role_id === roleId) {
          return {
            ...rolePermission,
            menuPermissions: rolePermission.menuPermissions.map(menuPerm => ({
              ...menuPerm,
              [permissionType]: checked ? 1 : 0,
              // If unchecking view, uncheck all other permissions
              ...(permissionType === 'can_view' && !checked ? {
                can_create: 0,
                can_edit: 0,
                can_delete: 0
              } : {})
            }))
          };
        }
        return rolePermission;
      })
    }));
  };

  // Handle parent menu permission change (affects all children)
  const handleParentPermissionChange = async (roleId, parentMenuId, permissionType, checked) => {
    const hierarchicalStructure = buildHierarchicalMenuStructure();
    const parentMenu = hierarchicalStructure.find(item => item.id === parentMenuId);

    if (!parentMenu) return;

    // Get all affected menu IDs (parent + children)
    const affectedMenuIds = [parentMenu.id, ...parentMenu.children.map(child => child.id)];

    // Update local state first
    setPermissionMatrix(prev => ({
      ...prev,
      permissions: prev.permissions.map(rolePermission => {
        if (rolePermission.role_id === roleId) {
          return {
            ...rolePermission,
            menuPermissions: rolePermission.menuPermissions.map(menuPerm => {
              if (affectedMenuIds.includes(menuPerm.menu_item_id)) {
                return {
                  ...menuPerm,
                  [permissionType]: checked ? 1 : 0,
                  // If unchecking view, uncheck all other permissions
                  ...(permissionType === 'can_view' && !checked ? {
                    can_create: 0,
                    can_edit: 0,
                    can_delete: 0
                  } : {})
                };
              }
              return menuPerm;
            })
          };
        }
        return rolePermission;
      })
    }));

    // Auto-save all affected permissions to database
    try {
      const rolePermissions = permissionMatrix.permissions.find(p => p.role_id === roleId);
      
      for (const menuId of affectedMenuIds) {
        setSavingIndividual(prev => ({ ...prev, [`${roleId}-${menuId}`]: true }));
        
        const menuPermission = rolePermissions?.menuPermissions.find(p => p.menu_item_id === menuId);
        
        if (menuPermission) {
          const updatedPermission = {
            ...menuPermission,
            [permissionType]: checked ? 1 : 0,
            ...(permissionType === 'can_view' && !checked ? {
              can_create: 0,
              can_edit: 0,
              can_delete: 0
            } : {})
          };

          await axios.put(`${API_BASE_URL}/menu-permissions/individual-permission/${roleId}/${menuId}`, {
            can_view: updatedPermission.can_view,
            can_create: updatedPermission.can_create,
            can_edit: updatedPermission.can_edit,
            can_delete: updatedPermission.can_delete
          });
        }
        
        setSavingIndividual(prev => ({ ...prev, [`${roleId}-${menuId}`]: false }));
      }

      console.log(`✅ Parent menu permissions auto-saved for ${affectedMenuIds.length} items`);
      setSuccessMessage(`Saved permissions for parent menu and ${parentMenu.children.length} sub-items`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      console.error('❌ Error auto-saving parent permissions:', error);
      setError('Failed to save some permissions. Please try again.');
      setTimeout(() => setError(null), 3000);
    }
  };

  // Save individual menu item permissions (optimized with batch update)
  const saveIndividualPermission = async (roleId, menuItemId) => {
    try {
      setSavingIndividual(prev => ({ ...prev, [`${roleId}-${menuItemId}`]: true }));
      setError(null);

      const rolePermissions = permissionMatrix.permissions.find(p => p.role_id === roleId);
      if (!rolePermissions) {
        throw new Error('Role permissions not found');
      }

      // Check if this is a parent menu item
      const hierarchicalStructure = buildHierarchicalMenuStructure();
      const parentMenu = hierarchicalStructure.find(item => item.id === menuItemId);
      const isParentMenu = !!parentMenu;

      if (isParentMenu && parentMenu.children.length > 0) {
        // Batch save parent and all children in a single API call
        const allMenuIds = [parentMenu.id, ...parentMenu.children.map(child => child.id)];
        
        const permissionsToSave = allMenuIds
          .map(menuId => {
            const menuPermission = rolePermissions.menuPermissions.find(p => p.menu_item_id === menuId);
            if (menuPermission) {
              return {
                menu_item_id: menuId,
                can_view: menuPermission.can_view,
                can_create: menuPermission.can_create,
                can_edit: menuPermission.can_edit,
                can_delete: menuPermission.can_delete
              };
            }
            return null;
          })
          .filter(p => p !== null);

        // Use batch update endpoint
        await axios.put(`${API_BASE_URL}/menu-permissions/role-permissions/${roleId}`, {
          permissions: permissionsToSave
        });

        setSuccessMessage(`Permissions saved for parent menu and ${parentMenu.children.length} sub-items`);
      } else {
        // Save single menu item
        const menuPermission = rolePermissions.menuPermissions.find(p => p.menu_item_id === menuItemId);
        if (!menuPermission) {
          throw new Error('Menu permission not found');
        }

        await axios.put(`${API_BASE_URL}/menu-permissions/individual-permission/${roleId}/${menuItemId}`, {
          can_view: menuPermission.can_view,
          can_create: menuPermission.can_create,
          can_edit: menuPermission.can_edit,
          can_delete: menuPermission.can_delete
        });

        setSuccessMessage(`Permissions saved for menu item`);
      }

      setTimeout(() => setSuccessMessage(''), 3000);

    } catch (error) {
      console.error('Error saving individual permission:', error);
      setError(error.response?.data?.message || 'Failed to save permission');
    } finally {
      setSavingIndividual(prev => ({ ...prev, [`${roleId}-${menuItemId}`]: false }));
    }
  };

  const savePermissions = async (roleId) => {
    try {
      setSaving(true);
      setError(null);
      setSuccessMessage('');

      const rolePermissions = permissionMatrix.permissions.find(p => p.role_id === roleId);
      if (!rolePermissions) {
        throw new Error('Role permissions not found');
      }

      const permissionsToSave = rolePermissions.menuPermissions
        .filter(p => p.can_view === 1) // Only save permissions for items that can be viewed
        .map(p => ({
          menu_item_id: p.menu_item_id,
          can_view: p.can_view,
          can_create: p.can_create,
          can_edit: p.can_edit,
          can_delete: p.can_delete
        }));

      await axios.put(`${API_BASE_URL}/menu-permissions/role-permissions/${roleId}`, {
        permissions: permissionsToSave
      });
      
      setSuccessMessage('Permissions saved successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      console.error('Error saving permissions:', err);
      setError('Failed to save permissions');
    } finally {
      setSaving(false);
    }
  };

  const getSelectedRolePermissions = () => {
    if (!selectedRole) return null;
    return permissionMatrix.permissions.find(p => p.role_id === selectedRole);
  };

  const handleAddMenuItem = async (e) => {
    e.preventDefault();

    try {
      setAddingMenu(true);
      setError(null);
      setSuccessMessage('');

      console.log('➕ Adding new menu item:', newMenuItem);

      const response = await axios.post(`${API_BASE_URL}/menu-permissions/menu-items`, {
        name: newMenuItem.name,
        path: newMenuItem.path,
        icon: newMenuItem.icon,
        parent_id: newMenuItem.parent_id || null,
        sort_order: parseInt(newMenuItem.sort_order) || 1,
        file_name: newMenuItem.file_name
      });

      if (response.data.success) {
        setSuccessMessage(`Menu item "${newMenuItem.name}" created successfully!`);
        setShowAddMenuForm(false);
        setNewMenuItem({
          name: '',
          path: '',
          icon: '',
          parent_id: null,
          sort_order: 1,
          file_name: ''
        });

        // Refresh the permission matrix to show the new menu item
        await fetchPermissionMatrix();

        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setError('Failed to create menu item');
      }
    } catch (err) {
      console.error('💥 Error adding menu item:', err);
      setError(`Failed to create menu item: ${err.response?.data?.message || err.message}`);
    } finally {
      setAddingMenu(false);
    }
  };

  const handleMenuInputChange = (field, value) => {
    setNewMenuItem(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const resetAddMenuForm = () => {
    setNewMenuItem({
      name: '',
      path: '',
      icon: '',
      parent_id: null,
      sort_order: 1,
      file_name: ''
    });
    setShowAddMenuForm(false);
  };

  // Helper function to resolve relative paths for preview
  const resolvePathPreview = (path) => {
    if (!path) return '/path';
    if (path === '#') return '# (No Navigation)';
    if (path.startsWith('/')) return path; // Absolute path

    // For relative paths, show what they might resolve to
    const currentLocation = window.location.pathname;
    const pathParts = currentLocation.split('/').filter(part => part);

    if (path.startsWith('../')) {
      const backLevels = (path.match(/\.\.\//g) || []).length;
      const remainingPath = path.replace(/\.\.\//g, '');
      const newParts = pathParts.slice(0, Math.max(0, pathParts.length - backLevels));
      if (remainingPath) newParts.push(remainingPath);
      return '/' + newParts.join('/');
    }

    if (path.startsWith('./')) {
      return currentLocation + '/' + path.substring(2);
    }

    return path;
  };

  // Helper function to get path type description
  const getPathTypeDescription = (path) => {
    if (!path) return '';
    if (path === '#') return 'Parent menu (no navigation)';
    if (path.startsWith('/')) return 'Absolute path from root';
    if (path.startsWith('../')) {
      const levels = (path.match(/\.\.\//g) || []).length;
      return `Relative path (${levels} level${levels > 1 ? 's' : ''} back)`;
    }
    if (path.startsWith('./')) return 'Relative path (current level)';
    return 'Custom path';
  };

  // Edit menu functions
  const handleEditMenu = (menuItem) => {
    console.log('✏️ Editing menu item:', menuItem);
    setEditingMenu(menuItem);
    setEditMenuItem({
      id: menuItem.id,
      name: menuItem.name,
      path: menuItem.path,
      icon: menuItem.icon,
      parent_id: menuItem.parent_id,
      sort_order: menuItem.sort_order,
      file_name: menuItem.file_name || '',
      is_active: menuItem.is_active
    });
    setShowEditMenuForm(true);
  };

  const handleUpdateMenuItem = async (e) => {
    e.preventDefault();

    try {
      setUpdatingMenu(true);
      setError(null);
      setSuccessMessage('');

      console.log('🔄 Updating menu item:', editMenuItem);
      console.log('🔍 Current menu items before update:', permissionMatrix.menuItems.length);

      const response = await axios.put(`${API_BASE_URL}/menu-permissions/menu-items/${editMenuItem.id}`, {
        name: editMenuItem.name,
        path: editMenuItem.path,
        icon: editMenuItem.icon,
        parent_id: editMenuItem.parent_id || null,
        sort_order: parseInt(editMenuItem.sort_order) || 1,
        file_name: editMenuItem.file_name,
        is_active: editMenuItem.is_active
      });

      console.log('📝 Update response:', response.data);

      if (response.data.success) {
        // Create the updated menu item object
        const updatedMenuItem = {
          id: editMenuItem.id,
          name: editMenuItem.name,
          path: editMenuItem.path,
          icon: editMenuItem.icon,
          parent_id: editMenuItem.parent_id || null,
          sort_order: parseInt(editMenuItem.sort_order) || 1,
          file_name: editMenuItem.file_name,
          is_active: editMenuItem.is_active
        };

        console.log('✅ Updated menu item object:', updatedMenuItem);

        // Update the local state immediately and preserve all other data
        setPermissionMatrix(prev => {
          const updatedMenuItems = prev.menuItems.map(item =>
            item.id === editMenuItem.id
              ? { ...item, ...updatedMenuItem }
              : item
          );

          console.log('🔄 Updated menu items array:', updatedMenuItems.length);
          console.log('🎯 Updated item in array:', updatedMenuItems.find(item => item.id === editMenuItem.id));

          return {
            ...prev,
            menuItems: updatedMenuItems
          };
        });

        setSuccessMessage(`Menu item "${editMenuItem.name}" updated successfully!`);
        setShowEditMenuForm(false);
        setEditingMenu(null);

        // Don't refresh immediately - let the user see the changes
        console.log('✅ Menu item updated successfully in local state');

        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setError('Failed to update menu item');
      }
    } catch (err) {
      console.error('💥 Error updating menu item:', err);
      setError(`Failed to update menu item: ${err.response?.data?.message || err.message}`);
    } finally {
      setUpdatingMenu(false);
    }
  };

  const handleEditMenuInputChange = (field, value) => {
    setEditMenuItem(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const resetEditMenuForm = () => {
    setEditMenuItem({
      id: null,
      name: '',
      path: '',
      icon: '',
      parent_id: null,
      sort_order: 1,
      file_name: '',
      is_active: true
    });
    setEditingMenu(null);
    setShowEditMenuForm(false);
  };

  // Force refresh function to ensure menu items are visible
  const forceRefreshHierarchy = async () => {
    console.log('🔄 Force refreshing hierarchy...');
    try {
      setLoading(true);

      // Clear current state
      setPermissionMatrix(prev => ({
        ...prev,
        menuItems: []
      }));

      // Fetch fresh data
      await fetchPermissionMatrix(false);

      console.log('✅ Hierarchy force refresh completed');
    } catch (error) {
      console.error('💥 Error during force refresh:', error);
      setError('Failed to refresh hierarchy');
    } finally {
      setLoading(false);
    }
  };

  // Search utility functions
  const filterMenuItems = (items, searchTerm, filters = {}) => {
    let filteredItems = items;

    // Apply text search
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      filteredItems = filteredItems.filter(item =>
        item.name.toLowerCase().includes(searchLower) ||
        item.path.toLowerCase().includes(searchLower) ||
        (item.file_name && item.file_name.toLowerCase().includes(searchLower)) ||
        (item.icon && item.icon.toLowerCase().includes(searchLower))
      );
    }

    // Apply status filters
    if (filters.showActiveOnly) {
      filteredItems = filteredItems.filter(item => item.is_active);
    } else if (filters.showInactiveOnly) {
      filteredItems = filteredItems.filter(item => !item.is_active);
    }

    // Apply parent filter
    if (filters.parentFilter === 'root') {
      filteredItems = filteredItems.filter(item => !item.parent_id);
    } else if (filters.parentFilter === 'child') {
      filteredItems = filteredItems.filter(item => item.parent_id);
    }

    return filteredItems;
  };

  // Get filtered menu items for hierarchy view
  const getFilteredHierarchyItems = () => {
    return filterMenuItems(permissionMatrix.menuItems, hierarchySearchTerm, searchFilters);
  };

  // Get filtered menu items for menu list view
  const getFilteredMenuListItems = () => {
    return filterMenuItems(permissionMatrix.menuItems, menuListSearchTerm, searchFilters);
  };

  // Get filtered menu items for permissions view
  const getFilteredPermissionsItems = () => {
    // In the permissions configuration view, show ALL menu items so admin can configure them
    // The actual filtering for sidebar display happens in the backend based on can_view permission
    return filterMenuItems(permissionMatrix.menuItems, permissionsSearchTerm, {});
  };

  // Reset to page 1 when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [permissionsSearchTerm]);

  // Build hierarchical menu structure for permissions
  const buildHierarchicalMenuStructure = () => {
    const filteredItems = getFilteredPermissionsItems();
    const rootItems = filteredItems.filter(item => !item.parent_id);

    return rootItems.map(rootItem => {
      const childItems = filteredItems
        .filter(item => item.parent_id === rootItem.id)
        .sort((a, b) => a.sort_order - b.sort_order);

      return {
        ...rootItem,
        children: childItems
      };
    }).sort((a, b) => a.sort_order - b.sort_order);
  };

  // Clear all search filters
  const clearAllSearchFilters = () => {
    setHierarchySearchTerm('');
    setMenuListSearchTerm('');
    setPermissionsSearchTerm('');
    setSearchFilters({
      showActiveOnly: false,
      showInactiveOnly: false,
      parentFilter: 'all'
    });
  };

  // Debug function to check menu item visibility
  const debugMenuVisibility = (menuId) => {
    const menuItem = permissionMatrix.menuItems.find(item => item.id === menuId);
    if (menuItem) {
      console.log('🔍 Menu item found:', {
        id: menuItem.id,
        name: menuItem.name,
        parent_id: menuItem.parent_id,
        is_active: menuItem.is_active,
        sort_order: menuItem.sort_order
      });

      const isRoot = !menuItem.parent_id;
      const rootItems = permissionMatrix.menuItems.filter(item => !item.parent_id);
      const childItems = permissionMatrix.menuItems.filter(item => item.parent_id === menuItem.parent_id);

      console.log('🌳 Hierarchy info:', {
        isRoot,
        totalRootItems: rootItems.length,
        totalChildItems: childItems.length,
        parentExists: menuItem.parent_id ? permissionMatrix.menuItems.some(item => item.id === menuItem.parent_id) : 'N/A'
      });
    } else {
      console.error('❌ Menu item not found with ID:', menuId);
      console.log('📋 Available menu items:', permissionMatrix.menuItems.map(item => ({
        id: item.id,
        name: item.name
      })));
    }
  };

  const renderPermissionCheckbox = (menuItem, permissionType, label) => {
    const rolePermissions = getSelectedRolePermissions();
    if (!rolePermissions) return null;

    const menuPermission = rolePermissions.menuPermissions.find(p => p.menu_item_id === menuItem.id);
    if (!menuPermission) return null;

    const isChecked = menuPermission[permissionType] === 1;
    const isDisabled = permissionType !== 'can_view' && menuPermission.can_view === 0;

    return (
      <div className="form-check">
        <input
          className="form-check-input"
          type="checkbox"
          id={`${menuItem.id}-${permissionType}`}
          checked={isChecked}
          disabled={isDisabled}
          onChange={(e) => handlePermissionChange(selectedRole, menuItem.id, permissionType, e.target.checked)}
        />
        <label className="form-check-label" htmlFor={`${menuItem.id}-${permissionType}`}>
          {label}
        </label>
      </div>
    );
  };

  // Render permission checkbox with optional parent handler
  const renderHierarchicalPermissionCheckbox = (menuItem, permissionType, label, isParent = false) => {
    const rolePermissions = getSelectedRolePermissions();
    if (!rolePermissions) return null;

    const menuPermission = rolePermissions.menuPermissions.find(p => p.menu_item_id === menuItem.id);
    if (!menuPermission) return null;

    const isChecked = menuPermission[permissionType] === 1;
    const isDisabled = permissionType !== 'can_view' && menuPermission.can_view === 0;

    const handleChange = (e) => {
      if (isParent) {
        handleParentPermissionChange(selectedRole, menuItem.id, permissionType, e.target.checked);
      } else {
        handlePermissionChange(selectedRole, menuItem.id, permissionType, e.target.checked);
      }
    };

    return (
      <div className="form-check">
        <input
          className="form-check-input"
          type="checkbox"
          id={`${menuItem.id}-${permissionType}`}
          checked={isChecked}
          disabled={isDisabled}
          onChange={handleChange}
        />
        <label className="form-check-label" htmlFor={`${menuItem.id}-${permissionType}`}>
          {label}
        </label>
      </div>
    );
  };

  // Render hierarchical permission row for parent menu
  const renderHierarchicalPermissionRow = (menuItem, isChild = false, childCount = 0) => {
    const rowClass = isChild ? 'mp-child-menu-row' : 'mp-parent-menu-row';
    const indentClass = isChild ? 'mp-menu-indent' : '';
    const isParent = !isChild;
    const isExpanded = expandedMenus.has(menuItem.id);

    return (
      <tr key={menuItem.id} className={rowClass}>
        <td>
          <div className={`mp-menu-item ${indentClass}`}>
            {isParent && childCount > 0 && (
              <button
                onClick={() => toggleMenuExpand(menuItem.id)}
                className="btn btn-link btn-sm p-0 me-2"
                style={{ minWidth: '24px' }}
                title={isExpanded ? 'Collapse child menus' : 'Expand child menus'}
              >
                <i className={`bi ${isExpanded ? 'bi-chevron-down' : 'bi-chevron-right'} text-primary`}></i>
              </button>
            )}
            {isParent && childCount === 0 && (
              <span className="d-inline-block me-2" style={{ width: '24px' }}></span>
            )}
            {isChild && <i className="bi bi-arrow-return-right me-2 text-muted"></i>}
            {isParent && <i className="bi bi-folder me-2 text-primary"></i>}
            <i className={`${menuItem.icon} mp-menu-icon ${isChild ? 'text-secondary' : 'text-primary'}`}></i>
            <div className="mp-menu-details">
              <div className={`mp-menu-name ${isChild ? 'fw-normal' : 'fw-semibold'}`}>
                {menuItem.name}
                {isParent && <span className="badge bg-primary ms-2 small">Parent</span>}
                {isParent && childCount > 0 && (
                  <span className="badge bg-secondary ms-1 small">{childCount} child{childCount !== 1 ? 'ren' : ''}</span>
                )}
              </div>
              <small className="mp-menu-meta mp-text-muted">
                {menuItem.path}
                {menuItem.parent_id && ' • Sub-menu'}
                {menuItem.file_name && ` • ${menuItem.file_name}`}
                {` • Order: ${menuItem.sort_order}`}
                {isParent && childCount > 0 && ' • Click arrow to expand'}
              </small>
            </div>
          </div>
        </td>
        <td className="text-center">
          {renderHierarchicalPermissionCheckbox(menuItem, 'can_view', 'View', isParent)}
        </td>
        <td className="text-center">
          {renderHierarchicalPermissionCheckbox(menuItem, 'can_create', 'Create', isParent)}
        </td>
        <td className="text-center">
          {renderHierarchicalPermissionCheckbox(menuItem, 'can_edit', 'Edit', isParent)}
        </td>
        <td className="text-center">
          {renderHierarchicalPermissionCheckbox(menuItem, 'can_delete', 'Delete', isParent)}
        </td>
        <td className="text-center">
          <button
            className={`btn btn-sm ${isParent ? 'btn-primary' : 'btn-success'}`}
            onClick={() => saveIndividualPermission(selectedRole, menuItem.id)}
            disabled={savingIndividual[`${selectedRole}-${menuItem.id}`]}
            title={`Save permissions for this ${isParent ? 'parent menu and all children' : 'menu item'}`}
          >
            {savingIndividual[`${selectedRole}-${menuItem.id}`] ? (
              <>
                <span className="spinner-border spinner-border-sm me-1" role="status"></span>
                Saving...
              </>
            ) : (
              <>
                <i className={`bi ${isParent ? 'bi-folder-check' : 'bi-check-lg'} me-1`}></i>
                {isParent ? 'Save All' : 'Save'}
              </>
            )}
          </button>
        </td>
      </tr>
    );
  };

  if (loading) {
    return (
      <main className={`min-h-screen ${theme.bg?.primary || 'bg-white'} ${theme.text?.primary || 'text-gray-900'} transition-colors duration-200`}>
        <div className="flex items-center justify-center" style={{ height: '400px' }}>
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600"></div>
            <p className={`text-lg font-medium ${theme.text?.secondary || 'text-gray-600'}`}>Loading permissions...</p>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className={`min-h-screen ${theme.bg?.primary || 'bg-white'} ${theme.text?.primary || 'text-gray-900'} p-6 transition-colors duration-200`}>
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-lg shadow-sm">
            <div className="flex items-center space-x-3">
              <i className="bi bi-exclamation-triangle-fill text-red-600 text-2xl"></i>
              <div>
                <h3 className="text-red-800 font-semibold text-lg">Error Loading Permissions</h3>
                <p className="text-red-700 mt-1">{error}</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className={`reports-analytics h-screen overflow-hidden flex flex-col ${theme.bg?.primary || 'bg-gray-50'} ${theme.text?.primary || 'text-gray-900'}`}>
      {/* Header Section */}
      <div className={`${theme.bg?.card || 'bg-white'} ${theme.border?.primary || 'border-gray-200'} border-b z-30 shadow-sm flex-shrink-0`}>
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
            {/* Page Title & Breadcrumb */}
            <div className="flex-1">
              <div className="flex items-center space-x-3">
                <div className={`p-3 ${theme.bg?.brand || 'bg-blue-600'} rounded-lg shadow-md`}>
                  <i className="bi bi-shield-lock text-white text-2xl"></i>
                </div>
                <div>
                  <h1 className={`text-2xl lg:text-3xl font-bold ${theme.text?.primary || 'text-gray-900'}`}>
                    Menu Permissions Management
                  </h1>
                  <nav className="flex mt-2" aria-label="Breadcrumb">
                    <ol className="inline-flex items-center space-x-1 md:space-x-3">
                      <li className="inline-flex items-center">
                        <a href="/" className={`inline-flex items-center text-sm font-medium ${theme.text?.tertiary || 'text-gray-600'} hover:text-blue-600 transition-colors`}>
                          <i className="bi bi-house-door mr-2"></i>
                          Admin
                        </a>
                      </li>
                      <li><i className={`bi bi-chevron-right text-sm ${theme.text?.muted || 'text-gray-400'}`}></i></li>
                      <li><span className={`text-sm font-medium ${theme.text?.tertiary || 'text-gray-600'}`}>Settings</span></li>
                      <li><i className={`bi bi-chevron-right text-sm ${theme.text?.muted || 'text-gray-400'}`}></i></li>
                      <li className="inline-flex items-center">
                        <span className={`text-sm font-semibold ${theme.text?.brand || 'text-blue-600'}`}>
                          {activeTab === 'permissions' && 'Role Permissions'}
                          {activeTab === 'menu-management' && 'Menu Management'}
                          {activeTab === 'roles-overview' && 'Roles Overview'}
                          {activeTab === 'menu-tree' && 'Menu Structure'}
                          {activeTab === 'settings' && 'Settings'}
                        </span>
                      </li>
                    </ol>
                  </nav>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowAddMenuForm(true)}
                disabled={loading}
                className={`inline-flex items-center px-4 py-2.5 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-4 focus:ring-green-300 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${theme.interactive?.hover || ''}`}
              >
                <i className="bi bi-plus-circle mr-2"></i>
                Add Menu
              </button>
              
              <button
                onClick={() => selectedRole && savePermissions(selectedRole)}
                disabled={saving || !selectedRole}
                className={`inline-flex items-center px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-300 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {saving ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Saving...
                  </>
                ) : (
                  <>
                    <i className="bi bi-check-lg mr-2"></i>
                    Save All
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

        {/* Tab Navigation */}
        <div className={`${theme.bg?.card || 'bg-white'} ${theme.border?.primary || 'border-gray-200'} border-b shadow-sm flex-shrink-0`}>
          <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex space-x-1 overflow-x-auto" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('permissions')}
                className={`group relative min-w-0 flex-1 overflow-hidden px-6 py-4 text-center text-sm font-medium transition-all duration-200 ${
                  activeTab === 'permissions'
                    ? `${theme.text?.brand || 'text-blue-600'} border-b-2 border-blue-600`
                    : `${theme.text?.tertiary || 'text-gray-600'} hover:text-blue-600 border-b-2 border-transparent hover:border-gray-300`
                }`}
              >
                <div className="flex flex-col items-center space-y-1">
                  <i className={`bi bi-shield-lock text-xl ${activeTab === 'permissions' ? 'text-blue-600' : 'text-gray-400 group-hover:text-blue-600'}`}></i>
                  <div className="font-semibold">Role Permissions</div>
                  <small className={`text-xs ${activeTab === 'permissions' ? theme.text?.secondary : theme.text?.muted}`}>
                    Manage access control
                  </small>
                </div>
              </button>

              <button
                onClick={() => setActiveTab('menu-management')}
                className={`group relative min-w-0 flex-1 overflow-hidden px-6 py-4 text-center text-sm font-medium transition-all duration-200 ${
                  activeTab === 'menu-management'
                    ? `${theme.text?.brand || 'text-blue-600'} border-b-2 border-blue-600`
                    : `${theme.text?.tertiary || 'text-gray-600'} hover:text-blue-600 border-b-2 border-transparent hover:border-gray-300`
                }`}
              >
                <div className="flex flex-col items-center space-y-1">
                  <i className={`bi bi-list-ul text-xl ${activeTab === 'menu-management' ? 'text-blue-600' : 'text-gray-400 group-hover:text-blue-600'}`}></i>
                  <div className="font-semibold">Menu Management</div>
                  <small className={`text-xs ${activeTab === 'menu-management' ? theme.text?.secondary : theme.text?.muted}`}>
                    Add, edit, delete menus
                  </small>
                </div>
              </button>

              <button
                onClick={() => setActiveTab('roles-overview')}
                className={`group relative min-w-0 flex-1 overflow-hidden px-6 py-4 text-center text-sm font-medium transition-all duration-200 ${
                  activeTab === 'roles-overview'
                    ? `${theme.text?.brand || 'text-blue-600'} border-b-2 border-blue-600`
                    : `${theme.text?.tertiary || 'text-gray-600'} hover:text-blue-600 border-b-2 border-transparent hover:border-gray-300`
                }`}
              >
                <div className="flex flex-col items-center space-y-1">
                  <i className={`bi bi-people-fill text-xl ${activeTab === 'roles-overview' ? 'text-blue-600' : 'text-gray-400 group-hover:text-blue-600'}`}></i>
                  <div className="font-semibold">Roles Overview</div>
                  <small className={`text-xs ${activeTab === 'roles-overview' ? theme.text?.secondary : theme.text?.muted}`}>
                    View all roles & stats
                  </small>
                </div>
              </button>

              <button
                onClick={() => setActiveTab('menu-tree')}
                className={`group relative min-w-0 flex-1 overflow-hidden px-6 py-4 text-center text-sm font-medium transition-all duration-200 ${
                  activeTab === 'menu-tree'
                    ? `${theme.text?.brand || 'text-blue-600'} border-b-2 border-blue-600`
                    : `${theme.text?.tertiary || 'text-gray-600'} hover:text-blue-600 border-b-2 border-transparent hover:border-gray-300`
                }`}
              >
                <div className="flex flex-col items-center space-y-1">
                  <i className={`bi bi-diagram-3 text-xl ${activeTab === 'menu-tree' ? 'text-blue-600' : 'text-gray-400 group-hover:text-blue-600'}`}></i>
                  <div className="font-semibold">Menu Structure</div>
                  <small className={`text-xs ${activeTab === 'menu-tree' ? theme.text?.secondary : theme.text?.muted}`}>
                    Hierarchical view
                  </small>
                </div>
              </button>

              <button
                onClick={() => setActiveTab('settings')}
                className={`group relative min-w-0 flex-1 overflow-hidden px-6 py-4 text-center text-sm font-medium transition-all duration-200 ${
                  activeTab === 'settings'
                    ? `${theme.text?.brand || 'text-blue-600'} border-b-2 border-blue-600`
                    : `${theme.text?.tertiary || 'text-gray-600'} hover:text-blue-600 border-b-2 border-transparent hover:border-gray-300`
                }`}
              >
                <div className="flex flex-col items-center space-y-1">
                  <i className={`bi bi-gear text-xl ${activeTab === 'settings' ? 'text-blue-600' : 'text-gray-400 group-hover:text-blue-600'}`}></i>
                  <div className="font-semibold">Settings</div>
                  <small className={`text-xs ${activeTab === 'settings' ? theme.text?.secondary : theme.text?.muted}`}>
                    System configuration
                  </small>
                </div>
              </button>
            </nav>
          </div>
        </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto">
        {/* Success Message */}
        {successMessage && (
          <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-lg shadow-sm animate-fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <i className="bi bi-check-circle-fill text-green-600 text-xl"></i>
                  <p className="text-green-800 font-medium">{successMessage}</p>
                </div>
                <button
                  onClick={() => setSuccessMessage('')}
                  className="text-green-600 hover:text-green-800 transition-colors p-1 rounded hover:bg-green-100"
                >
                  <i className="bi bi-x-lg"></i>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Container */}
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Add New Menu Item Modal */}
        {showAddMenuForm && (
          <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              {/* Background overlay */}
              <div className="fixed inset-0 bg-gray-900 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={resetAddMenuForm}></div>
              
              {/* Modal panel */}
              <div className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-5xl sm:w-full relative z-10">
                {/* Header with gradient */}
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                        <i className="bi bi-plus-circle text-white text-2xl"></i>
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white">
                          Add New Menu Item
                        </h3>
                        <p className="text-sm text-blue-100 mt-0.5">
                          Create a new navigation menu item with permissions
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={resetAddMenuForm}
                      disabled={addingMenu}
                      className="text-white hover:text-gray-200 transition-colors p-2 hover:bg-white hover:bg-opacity-10 rounded-lg"
                    >
                      <i className="bi bi-x-lg text-xl"></i>
                    </button>
                  </div>
                </div>

                <form onSubmit={handleAddMenuItem}>
                  <div className="p-6 space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto">
                    {/* Basic Information Section */}
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-5 border border-blue-200">
                      <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                        <i className="bi bi-info-circle text-blue-600 mr-2"></i>
                        Basic Information
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Menu Name */}
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            <i className="bi bi-tag text-blue-600 mr-1"></i>
                            Menu Name *
                          </label>
                          <input
                            type="text"
                            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                            value={newMenuItem.name}
                            onChange={(e) => handleMenuInputChange('name', e.target.value)}
                            placeholder="e.g., User Management"
                            required
                          />
                        </div>

                        {/* Route Path */}
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            <i className="bi bi-link text-blue-600 mr-1"></i>
                            Route Path *
                          </label>
                          <div className="flex">
                            <input
                              type="text"
                              className="flex-1 px-4 py-3 bg-white border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                              value={newMenuItem.path}
                              onChange={(e) => handleMenuInputChange('path', e.target.value)}
                              placeholder="e.g., /users, ../admin/users, or # for parent menu"
                              required
                            />
                            <button
                              className="px-4 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-medium rounded-r-lg hover:from-blue-600 hover:to-purple-600 transition-all dropdown-toggle"
                              type="button"
                              data-bs-toggle="dropdown"
                            >
                              <i className="bi bi-folder mr-1"></i> Templates
                            </button>
                          <ul className="dropdown-menu dropdown-menu-end">
                            <li><h6 className="dropdown-header">Root Paths</h6></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '/')}>
                              <i className="bi bi-house me-2"></i>/ (Home/Root)
                            </button></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '/dashboard')}>
                              <i className="bi bi-speedometer2 me-2"></i>/dashboard
                            </button></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '#')}>
                              <i className="bi bi-folder me-2"></i># (Parent Menu - No Link)
                            </button></li>

                            <li><hr className="dropdown-divider" /></li>
                            <li><h6 className="dropdown-header">Admin Paths</h6></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '/admin')}>
                              <i className="bi bi-gear me-2"></i>/admin
                            </button></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '/admin/users')}>
                              <i className="bi bi-people me-2"></i>/admin/users
                            </button></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '/admin/settings')}>
                              <i className="bi bi-sliders me-2"></i>/admin/settings
                            </button></li>

                            <li><hr className="dropdown-divider" /></li>
                            <li><h6 className="dropdown-header">Relative Paths</h6></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '../')}>
                              <i className="bi bi-arrow-left me-2"></i>../ (Go Back One Level)
                            </button></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '../../')}>
                              <i className="bi bi-arrow-left me-2"></i>../../ (Go Back Two Levels)
                            </button></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', './subfolder')}>
                              <i className="bi bi-arrow-right me-2"></i>./subfolder (Current Level)
                            </button></li>

                            <li><hr className="dropdown-divider" /></li>
                            <li><h6 className="dropdown-header">Common Modules</h6></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '/reports')}>
                              <i className="bi bi-file-earmark-text me-2"></i>/reports
                            </button></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '/analytics')}>
                              <i className="bi bi-graph-up me-2"></i>/analytics
                            </button></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '/profile')}>
                              <i className="bi bi-person-circle me-2"></i>/profile
                            </button></li>
                            <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('path', '/settings')}>
                              <i className="bi bi-gear-fill me-2"></i>/settings
                            </button></li>
                          </ul>
                          </div>
                          {/* Quick Path Builder Tools */}
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                              onClick={() => handleMenuInputChange('path', newMenuItem.path + '/')}
                              title="Add trailing slash"
                            >
                              <i className="bi bi-slash-lg mr-1"></i>Add /
                            </button>
                            <button
                              type="button"
                              className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                              onClick={() => handleMenuInputChange('path', '../' + newMenuItem.path.replace(/^\.\.\//, ''))}
                              title="Add one level back"
                            >
                              <i className="bi bi-arrow-left mr-1"></i>../
                            </button>
                            <button
                              type="button"
                              className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                              onClick={() => handleMenuInputChange('path', newMenuItem.path.replace(/^\//, ''))}
                              title="Make relative"
                            >
                              <i className="bi bi-link-45deg mr-1"></i>Relative
                            </button>
                            <button
                              type="button"
                              className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                              onClick={() => handleMenuInputChange('path', '/' + newMenuItem.path.replace(/^\//, ''))}
                              title="Make absolute"
                            >
                              <i className="bi bi-house mr-1"></i>Absolute
                            </button>
                          </div>
                          {/* Path Preview */}
                          {newMenuItem.path && (
                            <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                              <div className="text-xs text-gray-600 mb-1">
                                <strong>Preview:</strong>
                              </div>
                              <code className="text-sm text-blue-700 font-mono">{resolvePathPreview(newMenuItem.path)}</code>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Appearance & Configuration Section */}
                    <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-200">
                      <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                        <i className="bi bi-palette text-purple-600 mr-2"></i>
                        Appearance & Configuration
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Icon */}
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            <i className="bi bi-palette text-purple-600 mr-1"></i>
                            Bootstrap Icon
                          </label>
                          <div className="flex">
                            <input
                              type="text"
                              className="flex-1 px-4 py-3 bg-white border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                              value={newMenuItem.icon}
                              onChange={(e) => handleMenuInputChange('icon', e.target.value)}
                              placeholder="e.g., bi-people, bi-house"
                            />
                            <button
                              className="px-4 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-medium rounded-r-lg hover:from-purple-600 hover:to-pink-600 transition-all dropdown-toggle"
                              type="button"
                              data-bs-toggle="dropdown"
                            >
                              <i className="bi bi-grid-3x3-gap mr-1"></i> Icons
                            </button>
                            <ul className="dropdown-menu">
                              <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('icon', 'bi-house')}>
                                <i className="bi bi-house me-2"></i>Home
                              </button></li>
                              <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('icon', 'bi-people')}>
                                <i className="bi bi-people me-2"></i>Users
                              </button></li>
                              <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('icon', 'bi-gear')}>
                                <i className="bi bi-gear me-2"></i>Settings
                              </button></li>
                              <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('icon', 'bi-file-earmark-text')}>
                                <i className="bi bi-file-earmark-text me-2"></i>Reports
                              </button></li>
                              <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('icon', 'bi-speedometer2')}>
                                <i className="bi bi-speedometer2 me-2"></i>Dashboard
                              </button></li>
                              <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('icon', 'bi-shield-lock')}>
                                <i className="bi bi-shield-lock me-2"></i>Security
                              </button></li>
                              <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('icon', 'bi-graph-up')}>
                                <i className="bi bi-graph-up me-2"></i>Analytics
                              </button></li>
                              <li><button className="dropdown-item" type="button" onClick={() => handleMenuInputChange('icon', 'bi-chat-dots')}>
                                <i className="bi bi-chat-dots me-2"></i>Messages
                              </button></li>
                            </ul>
                          </div>
                          <div className="mt-2 text-xs text-gray-600">
                            <a href="https://icons.getbootstrap.com/" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:text-purple-700 font-medium">
                              <i className="bi bi-box-arrow-up-right mr-1"></i>Browse more icons
                            </a>
                          </div>
                          {/* Icon Preview */}
                          {newMenuItem.icon && (
                            <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg flex items-center">
                              <i className={`${newMenuItem.icon} text-3xl text-purple-600 mr-3`}></i>
                              <div>
                                <div className="text-xs text-gray-600">Preview</div>
                                <code className="text-sm text-purple-700 font-mono">{newMenuItem.icon}</code>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* File Name */}
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            <i className="bi bi-file-code text-purple-600 mr-1"></i>
                            Component File Name
                          </label>
                          <input
                            type="text"
                            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                            value={newMenuItem.file_name}
                            onChange={(e) => handleMenuInputChange('file_name', e.target.value)}
                            placeholder="e.g., UserManagement.jsx"
                          />
                          <p className="mt-1 text-xs text-gray-500">
                            <i className="bi bi-info-circle mr-1"></i>React component file name (optional)
                          </p>
                        </div>

                        {/* Parent Menu */}
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            <i className="bi bi-diagram-3 text-purple-600 mr-1"></i>
                            Parent Menu
                          </label>
                          <select
                            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                            value={newMenuItem.parent_id || ''}
                            onChange={(e) => handleMenuInputChange('parent_id', e.target.value ? parseInt(e.target.value) : null)}
                          >
                            <option value="">None (Root Menu)</option>
                            {permissionMatrix.menuItems
                              .filter(item => !item.parent_id)
                              .map(item => (
                                <option key={item.id} value={item.id}>
                                  {item.name}
                                </option>
                              ))}
                          </select>
                        </div>

                        {/* Sort Order */}
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            <i className="bi bi-sort-numeric-up text-purple-600 mr-1"></i>
                            Sort Order
                          </label>
                          <input
                            type="number"
                            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                            value={newMenuItem.sort_order}
                            onChange={(e) => handleMenuInputChange('sort_order', e.target.value)}
                            min="1"
                            placeholder="1"
                          />
                          <p className="mt-1 text-xs text-gray-500">
                            <i className="bi bi-info-circle mr-1"></i>Lower numbers appear first
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Existing Paths Reference */}
                    <div className="bg-gradient-to-r from-gray-50 to-slate-50 rounded-xl p-5 border border-gray-200">
                      <h4 className="text-lg font-semibold text-gray-800 mb-3 flex items-center">
                        <i className="bi bi-list-ul text-gray-600 mr-2"></i>
                        Existing Menu Paths
                      </h4>
                      <div className="bg-white border border-gray-200 rounded-lg p-3" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {permissionMatrix.menuItems
                            .filter(item => item.path && item.path !== '#')
                            .sort((a, b) => a.path.localeCompare(b.path))
                            .map(item => (
                              <div key={item.id} className="flex items-center p-2 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer" onClick={() => handleMenuInputChange('path', item.path)}>
                                <i className={`${item.icon} text-gray-500 mr-2`}></i>
                                <code className="text-sm text-blue-600 font-mono mr-2">
                                  {item.path}
                                </code>
                                <span className="text-xs text-gray-500">({item.name})</span>
                              </div>
                            ))}
                        </div>
                        {permissionMatrix.menuItems.filter(item => item.path && item.path !== '#').length === 0 && (
                          <div className="text-center text-gray-500 py-4">
                            <i className="bi bi-inbox text-3xl mb-2"></i>
                            <p className="text-sm">No existing paths found</p>
                          </div>
                        )}
                      </div>
                      <p className="mt-3 text-xs text-gray-600">
                        <i className="bi bi-info-circle mr-1"></i>
                        Click on any path above to use it as a template
                      </p>
                    </div>

                    {/* Enhanced Preview */}
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-5 border border-green-200">
                      <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                        <i className="bi bi-eye text-green-600 mr-2"></i>
                        Live Preview
                      </h4>
                      <div className="bg-white border-2 border-green-300 rounded-lg p-4">
                        {/* Menu Item Preview */}
                        <div className="flex items-center mb-4 p-3 bg-gradient-to-r from-blue-100 to-purple-100 rounded-lg border border-blue-300">
                          {newMenuItem.icon && <i className={`${newMenuItem.icon} text-3xl text-blue-600 mr-3`}></i>}
                          <div className="flex-1">
                            <div className="text-lg font-bold text-gray-800">{newMenuItem.name || 'Menu Name'}</div>
                            {newMenuItem.parent_id && (
                              <span className="inline-block px-3 py-1 bg-gray-700 text-white text-xs rounded-full mt-1">
                                Sub-menu of: {permissionMatrix.menuItems.find(item => item.id === newMenuItem.parent_id)?.name}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Path Information */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                          <div className="p-3 bg-blue-50 rounded-lg">
                            <div className="text-xs font-bold text-gray-600 mb-1">Original Path</div>
                            <code className="text-sm text-blue-700 font-mono">{newMenuItem.path || '/path'}</code>
                          </div>
                          <div className="p-3 bg-green-50 rounded-lg">
                            <div className="text-xs font-bold text-gray-600 mb-1">Resolved Path</div>
                            <code className="text-sm text-green-700 font-mono">{resolvePathPreview(newMenuItem.path)}</code>
                          </div>
                        </div>

                        {/* Additional Info */}
                        <div className="grid grid-cols-3 gap-3 p-3 bg-gray-50 rounded-lg border-t border-gray-200">
                          <div>
                            <div className="text-xs font-bold text-gray-600">Sort Order</div>
                            <div className="text-sm text-gray-800">{newMenuItem.sort_order}</div>
                          </div>
                          <div>
                            <div className="text-xs font-bold text-gray-600">Component</div>
                            <div className="text-sm text-gray-800">{newMenuItem.file_name || 'Not specified'}</div>
                          </div>
                          <div>
                            <div className="text-xs font-bold text-gray-600">Type</div>
                            <div className="text-sm text-gray-800">{newMenuItem.parent_id ? 'Sub-menu' : 'Root menu'}</div>
                          </div>
                        </div>

                        {/* Path Type Info */}
                        {newMenuItem.path && newMenuItem.path.includes('../') && (
                          <div className="mt-3 p-3 bg-blue-100 border-l-4 border-blue-500 rounded">
                            <div className="flex items-start">
                              <i className="bi bi-info-circle text-blue-600 text-xl mr-2"></i>
                              <div>
                                <div className="font-bold text-blue-900 text-sm">Relative Path Navigation</div>
                                <div className="text-xs text-blue-800 mt-1">
                                  This path will navigate relative to the current location. 
                                  From <code className="bg-white px-1 rounded">{window.location.pathname}</code>, 
                                  this resolves to <code className="bg-white px-1 rounded">{resolvePathPreview(newMenuItem.path)}</code>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Modal Footer */}
                  <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={resetAddMenuForm}
                      disabled={addingMenu}
                      className="px-5 py-2.5 bg-white border-2 border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-100 transition-all disabled:opacity-50"
                    >
                      <i className="bi bi-x-circle mr-2"></i>
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={addingMenu || !newMenuItem.name || !newMenuItem.path}
                      className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                    >
                      {addingMenu ? (
                        <>
                          <span className="inline-block animate-spin mr-2">⏳</span>
                          Creating...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-plus-circle mr-2"></i>
                          Create Menu Item
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Edit Menu Item Modal */}
        {showEditMenuForm && (
          <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
              {/* Background overlay */}
              <div className="fixed inset-0 bg-gray-900 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={resetEditMenuForm}></div>
              
              {/* Modal panel */}
              <div className="inline-block align-bottom bg-white rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full relative z-10">
                {/* Header */}
                <div className="bg-gradient-to-r from-amber-500 to-amber-600 px-6 py-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                        <i className="bi bi-pencil-square text-white text-2xl"></i>
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white">
                          Edit Menu Item
                        </h3>
                        <p className="text-sm text-amber-100 mt-0.5">
                          {editingMenu?.name}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={resetEditMenuForm}
                      disabled={updatingMenu}
                      className="p-2 text-white hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <i className="bi bi-x-lg text-xl"></i>
                    </button>
                  </div>
                </div>
                <form onSubmit={handleUpdateMenuItem}>
                  <div className="px-6 py-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Menu Name */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          <i className="bi bi-tag text-amber-600 mr-2"></i>
                          Menu Name
                          <span className="text-red-500 ml-1">*</span>
                        </label>
                        <input
                          type="text"
                          value={editMenuItem.name}
                          onChange={(e) => handleEditMenuInputChange('name', e.target.value)}
                          placeholder="e.g., User Management"
                          required
                          className="block w-full px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-colors"
                        />
                      </div>

                      {/* Route Path */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          <i className="bi bi-link text-amber-600 mr-2"></i>
                          Route Path
                          <span className="text-red-500 ml-1">*</span>
                        </label>
                        <div className="flex space-x-2">
                          <input
                            type="text"
                            value={editMenuItem.path}
                            onChange={(e) => handleEditMenuInputChange('path', e.target.value)}
                            placeholder="e.g., /users or # for parent"
                            required
                            className="flex-1 px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-colors"
                          />
                          <div className="flex space-x-1">
                            <button
                              type="button"
                              onClick={() => handleEditMenuInputChange('path', '/')}
                              className="px-3 py-2.5 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                              title="Root path"
                            >
                              <i className="bi bi-house"></i>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditMenuInputChange('path', '#')}
                              className="px-3 py-2.5 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                              title="Parent menu"
                            >
                              <i className="bi bi-folder"></i>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Icon */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          <i className="bi bi-palette text-amber-600 mr-2"></i>
                          Bootstrap Icon
                        </label>
                        <div className="flex space-x-2">
                          <input
                            type="text"
                            value={editMenuItem.icon}
                            onChange={(e) => handleEditMenuInputChange('icon', e.target.value)}
                            placeholder="e.g., bi-people"
                            className="flex-1 px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-colors"
                          />
                          <div className="flex space-x-1">
                            {['bi-house', 'bi-people', 'bi-gear', 'bi-file-earmark-text'].map(icon => (
                              <button
                                key={icon}
                                type="button"
                                onClick={() => handleEditMenuInputChange('icon', icon)}
                                className="px-3 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                              >
                                <i className={icon}></i>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* File Name */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          <i className="bi bi-file-code text-amber-600 mr-2"></i>
                          Component File Name
                        </label>
                        <input
                          type="text"
                          value={editMenuItem.file_name}
                          onChange={(e) => handleEditMenuInputChange('file_name', e.target.value)}
                          placeholder="e.g., UserManagement.jsx"
                          className="block w-full px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-colors"
                        />
                      </div>

                      {/* Parent Menu */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          <i className="bi bi-diagram-3 text-amber-600 mr-2"></i>
                          Parent Menu
                        </label>
                        <select
                          value={editMenuItem.parent_id || ''}
                          onChange={(e) => handleEditMenuInputChange('parent_id', e.target.value ? parseInt(e.target.value) : null)}
                          className="block w-full px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-colors"
                        >
                          <option value="">None (Root Menu)</option>
                          {permissionMatrix.menuItems
                            .filter(item => !item.parent_id && item.id !== editMenuItem.id)
                            .map(item => (
                              <option key={item.id} value={item.id}>
                                {item.name}
                              </option>
                            ))}
                        </select>
                      </div>

                      {/* Sort Order */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          <i className="bi bi-sort-numeric-up text-amber-600 mr-2"></i>
                          Sort Order
                        </label>
                        <input
                          type="number"
                          value={editMenuItem.sort_order}
                          onChange={(e) => handleEditMenuInputChange('sort_order', e.target.value)}
                          min="1"
                          placeholder="1"
                          className="block w-full px-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-colors"
                        />
                      </div>

                      {/* Active Status */}
                      <div className="md:col-span-2">
                        <div className="flex items-start space-x-3 p-4 bg-amber-50 rounded-lg border border-amber-200">
                          <div className="flex-shrink-0 pt-0.5">
                            <label htmlFor="editMenuActive" className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                id="editMenuActive"
                                checked={editMenuItem.is_active}
                                onChange={(e) => handleEditMenuInputChange('is_active', e.target.checked)}
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-amber-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                            </label>
                          </div>
                          <div className="flex-1">
                            <label htmlFor="editMenuActive" className="block text-sm font-semibold text-gray-900 cursor-pointer">
                              <i className="bi bi-toggle-on text-amber-600 mr-2"></i>
                              Menu Item is Active
                            </label>
                            <p className="text-xs text-gray-600 mt-1">
                              Inactive menu items will not appear in the navigation
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Preview */}
                    <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg p-5 border border-amber-200">
                      <h6 className="text-base font-bold text-gray-900 mb-3 flex items-center">
                        <i className="bi bi-eye text-amber-600 mr-2"></i>
                        Updated Preview
                      </h6>
                      <div className="space-y-4">
                        <div className="flex items-center flex-wrap gap-2">
                          {editMenuItem.icon && (
                            <div className="p-2 bg-white rounded-lg shadow-sm">
                              <i className={`${editMenuItem.icon} text-amber-600 text-lg`}></i>
                            </div>
                          )}
                          <span className="text-base font-semibold text-gray-900">{editMenuItem.name || 'Menu Name'}</span>
                          {editMenuItem.parent_id && (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              <i className="bi bi-arrow-return-right mr-1"></i>
                              Sub-menu of: {permissionMatrix.menuItems.find(item => item.id === editMenuItem.parent_id)?.name}
                            </span>
                          )}
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                            editMenuItem.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {editMenuItem.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                          <div>
                            <span className="font-semibold text-gray-700">Path:</span>
                            <code className="block mt-1 px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">{editMenuItem.path || '/path'}</code>
                          </div>
                          <div>
                            <span className="font-semibold text-gray-700">Resolved:</span>
                            <code className="block mt-1 px-2 py-1 bg-green-50 text-green-700 rounded text-xs">{resolvePathPreview(editMenuItem.path)}</code>
                          </div>
                          <div>
                            <span className="font-semibold text-gray-700">Sort Order:</span>
                            <p className="mt-1 text-gray-900">{editMenuItem.sort_order}</p>
                          </div>
                          <div>
                            <span className="font-semibold text-gray-700">Component:</span>
                            <p className="mt-1 text-gray-900">{editMenuItem.file_name || 'Not specified'}</p>
                          </div>
                          <div>
                            <span className="font-semibold text-gray-700">Type:</span>
                            <p className="mt-1 text-gray-900">{editMenuItem.parent_id ? 'Sub-menu' : 'Root menu'}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="bg-gray-50 px-6 py-4 flex items-center justify-end space-x-3 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={resetEditMenuForm}
                      disabled={updatingMenu}
                      className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={updatingMenu || !editMenuItem.name || !editMenuItem.path}
                      className="inline-flex items-center px-6 py-2.5 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {updatingMenu ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Updating...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-check-lg mr-2"></i>
                          Update Menu Item
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        <div className="dashboard-content">
          {/* Tab Content */}
          {activeTab === 'permissions' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Role Selection */}
            <div className="lg:col-span-3">
              <div className={`${theme.bg?.card || 'bg-white'} rounded-xl shadow-lg ${theme.border?.primary || 'border-gray-200'} border overflow-hidden transition-all duration-200 hover:shadow-xl`}>
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h6 className={`text-lg font-bold ${theme.text?.primary || 'text-gray-900'} flex items-center`}>
                      <i className="bi bi-people-fill mr-3 text-blue-600 text-xl"></i>
                      Select Role
                    </h6>
                    <span className="inline-flex items-center px-3 py-1 text-xs font-semibold text-white bg-blue-600 rounded-full">
                      {permissionMatrix.roles.length}
                    </span>
                  </div>

                  {permissionMatrix.roles.length === 0 ? (
                    <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-lg">
                      <div className="flex items-center">
                        <i className="bi bi-exclamation-triangle text-amber-600 text-xl mr-3"></i>
                        <p className="text-amber-800 text-sm font-medium">
                          No roles found. Please contact your administrator.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[calc(100vh-400px)] overflow-y-auto pr-2">
                      {permissionMatrix.roles.map(role => (
                        <button
                          key={role.role_id}
                          onClick={() => setSelectedRole(role.role_id)}
                          className={`w-full flex items-center justify-between p-4 rounded-lg border-2 transition-all duration-200 group ${
                            selectedRole === role.role_id
                              ? 'bg-blue-50 border-blue-500 shadow-md'
                              : `${theme.bg?.secondary || 'bg-gray-50'} ${theme.border?.light || 'border-gray-200'} hover:border-blue-300 hover:shadow-md`
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <div className={`p-2 rounded-lg ${
                              selectedRole === role.role_id ? 'bg-blue-100' : 'bg-white group-hover:bg-blue-50'
                            }`}>
                              <i className={`bi bi-person-badge text-lg ${
                                selectedRole === role.role_id ? 'text-blue-600' : 'text-gray-500 group-hover:text-blue-600'
                              }`}></i>
                            </div>
                            <div className="text-left">
                              <div className={`font-semibold ${
                                selectedRole === role.role_id ? 'text-blue-900' : theme.text?.primary || 'text-gray-900'
                              }`}>
                                {role.role_name}
                              </div>
                              <small className={`text-xs ${theme.text?.muted || 'text-gray-500'}`}>
                                Role ID: {role.role_id}
                              </small>
                            </div>
                          </div>
                          {selectedRole === role.role_id && (
                            <i className="bi bi-check-circle-fill text-green-600 text-xl"></i>
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Role Management Actions */}
                  <div className="mt-6">
                    <button
                      onClick={fetchPermissionMatrix}
                      disabled={loading}
                      className={`w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-blue-700 bg-blue-50 border-2 border-blue-200 hover:bg-blue-100 hover:border-blue-300 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${theme.interactive?.hover || ''}`}
                    >
                      <i className="bi bi-arrow-clockwise mr-2"></i>
                      Refresh Roles
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Permissions Matrix */}
            <div className="lg:col-span-9">
              <div className={`${theme.bg?.card || 'bg-white'} rounded-xl shadow-lg ${theme.border?.primary || 'border-gray-200'} border overflow-hidden`}>
                <div className="p-6">
                  <div className="flex items-center mb-6 pb-4 border-b ${theme.border?.primary || 'border-gray-200'}">
                    <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-md mr-4">
                      <i className="bi bi-shield-lock text-white text-2xl"></i>
                    </div>
                    <div>
                      <h6 className={`text-xl font-bold ${theme.text?.primary || 'text-gray-900'}`}>
                        Menu Permissions
                      </h6>
                      <p className={`text-sm ${theme.text?.secondary || 'text-gray-600'}`}>
                        {permissionMatrix.roles.find(r => r.role_id === selectedRole)?.role_name || 'Select a role'}
                      </p>
                    </div>
                  </div>

                  {selectedRole && (
                    <>
                      {/* Hierarchical Structure Overview */}
                      <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg mb-6">
                        <div className="flex items-start">
                          <i className="bi bi-info-circle text-blue-600 text-xl mr-3 mt-0.5"></i>
                          <div>
                            <p className="font-semibold text-blue-900 mb-2">Hierarchical Menu Structure</p>
                            <ul className="text-sm text-blue-800 space-y-1">
                              <li className="flex items-center">
                                <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold text-white bg-blue-600 rounded mr-2">Parent</span>
                                menus control their sub-items when permissions are changed
                              </li>
                              <li className="flex items-center">
                                <span className={`${theme.text?.muted || 'text-gray-600'} mr-2`}>Sub-items</span>
                                can be configured individually
                              </li>
                              <li>Use "Save All" on parent items to save the entire group</li>
                            </ul>
                          </div>
                        </div>
                      </div>

                      {/* Menu Structure Summary */}
                      <div className={`${theme.bg?.secondary || 'bg-gray-50'} rounded-lg p-4 mb-6 border ${theme.border?.primary || 'border-gray-200'}`}>
                        <h6 className={`text-base font-bold ${theme.text?.primary || 'text-gray-900'} mb-4 flex items-center`}>
                          <i className="bi bi-diagram-3 text-purple-600 text-lg mr-2"></i>
                          Menu Structure Summary
                        </h6>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {buildHierarchicalMenuStructure().slice(0, 6).map(parentItem => (
                            <div key={parentItem.id} className={`flex items-center p-3 rounded-lg ${theme.bg?.card || 'bg-white'} border ${theme.border?.light || 'border-gray-100'} hover:border-purple-300 transition-colors`}>
                              <i className={`${parentItem.icon} text-purple-600 text-lg mr-3`}></i>
                              <div>
                                <div className={`font-semibold text-sm ${theme.text?.primary || 'text-gray-900'}`}>{parentItem.name}</div>
                                <div className={`text-xs ${theme.text?.muted || 'text-gray-500'}`}>
                                  {parentItem.children.length} sub-items
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        {buildHierarchicalMenuStructure().length > 6 && (
                          <div className={`text-sm ${theme.text?.muted || 'text-gray-500'} mt-3 text-center`}>
                            ... and {buildHierarchicalMenuStructure().length - 6} more parent menus
                          </div>
                        )}
                      </div>

                      {/* Search Controls for Permissions */}
                      <div className={`${theme.bg?.card || 'bg-white'} rounded-lg p-4 mb-6 border ${theme.border?.primary || 'border-gray-200'} shadow-sm`}>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* Search Input */}
                            <div className="md:col-span-2">
                              <div className="input-group">
                                <span className="input-group-text">
                                  <i className="bi bi-search"></i>
                                </span>
                                <input
                                  type="text"
                                  className="form-control"
                                  placeholder="Search menu permissions by name, path, or file..."
                                  value={permissionsSearchTerm}
                                  onChange={(e) => setPermissionsSearchTerm(e.target.value)}
                                />
                                {permissionsSearchTerm && (
                                  <button
                                    className="btn btn-outline-secondary"
                                    type="button"
                                    onClick={() => setPermissionsSearchTerm('')}
                                    title="Clear search"
                                  >
                                    <i className="bi bi-x"></i>
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Permission Filter Buttons */}
                            <div className="md:col-span-1">
                              <div className="d-flex gap-1 flex-wrap">
                                <button
                                  className="btn btn-outline-success btn-sm"
                                  onClick={() => {
                                    // Filter to show only items with view permission
                                    const itemsWithView = permissionMatrix.menuItems.filter(item => {
                                      const permission = permissionMatrix.permissions.find(p =>
                                        p.role_id === selectedRole && p.menu_item_id === item.id
                                      );
                                      return permission?.can_view;
                                    });
                                    console.log('Items with view permission:', itemsWithView);
                                  }}
                                  title="Show items with view permission"
                                >
                                  <i className="bi bi-eye me-1"></i>
                                  View
                                </button>
                                <button
                                  className="btn btn-outline-primary btn-sm"
                                  onClick={() => {
                                    // Filter to show only items with edit permission
                                    const itemsWithEdit = permissionMatrix.menuItems.filter(item => {
                                      const permission = permissionMatrix.permissions.find(p =>
                                        p.role_id === selectedRole && p.menu_item_id === item.id
                                      );
                                      return permission?.can_edit;
                                    });
                                    console.log('Items with edit permission:', itemsWithEdit);
                                  }}
                                  title="Show items with edit permission"
                                >
                                  <i className="bi bi-pencil me-1"></i>
                                  Edit
                                </button>
                                <button
                                  className="btn btn-outline-danger btn-sm"
                                  onClick={() => {
                                    // Filter to show only items with delete permission
                                    const itemsWithDelete = permissionMatrix.menuItems.filter(item => {
                                      const permission = permissionMatrix.permissions.find(p =>
                                        p.role_id === selectedRole && p.menu_item_id === item.id
                                      );
                                      return permission?.can_delete;
                                    });
                                    console.log('Items with delete permission:', itemsWithDelete);
                                  }}
                                  title="Show items with delete permission"
                                >
                                  <i className="bi bi-trash me-1"></i>
                                  Delete
                                </button>
                              </div>
                            </div>
                          </div>
                          
                          {/* Search Results Summary */}
                          {permissionsSearchTerm && (
                            <div className="mt-3">
                              <small className="text-muted">
                                <i className="bi bi-funnel me-1"></i>
                                Showing {getFilteredPermissionsItems().length} of {permissionMatrix.menuItems.length} menu items
                                matching "{permissionsSearchTerm}"
                              </small>
                            </div>
                          )}
                      </div>
                    </>
                  )}

                  {selectedRole && (
                    <>
                      {/* Expand/Collapse Controls */}
                      <div className={`mb-4 flex items-center justify-between p-4 ${theme.bg?.secondary || 'bg-gray-50'} rounded-lg border ${theme.border?.primary || 'border-gray-200'}`}>
                        <div className="flex items-center space-x-3">
                          <i className="bi bi-arrows-expand text-blue-600 text-xl"></i>
                          <span className={`text-sm font-medium ${theme.text?.secondary || 'text-gray-600'}`}>
                            Child Menu Visibility
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={expandAll}
                            className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors"
                          >
                            <i className="bi bi-arrows-expand mr-2"></i>
                            Expand All
                          </button>
                          <button
                            onClick={collapseAll}
                            className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
                          >
                            <i className="bi bi-arrows-collapse mr-2"></i>
                            Collapse All
                          </button>
                        </div>
                      </div>

                      <div className="table-responsive max-h-[calc(100vh-500px)] overflow-y-auto">
                        <table className="mp-permission-table table table-striped">
                        <thead>
                          <tr>
                            <th>Menu Item</th>
                            <th>
                              <div className="d-flex flex-column align-items-center">
                                <span>View</span>
                                <div className="form-check mt-1">
                                  <input
                                    className="form-check-input"
                                    type="checkbox"
                                    id="select-all-view"
                                    onChange={(e) => handleSelectAll(selectedRole, 'can_view', e.target.checked)}
                                    title="Select/Deselect All View"
                                  />
                                  <label className="form-check-label small" htmlFor="select-all-view">
                                    All
                                  </label>
                                </div>
                              </div>
                            </th>
                            <th>
                              <div className="d-flex flex-column align-items-center">
                                <span>Create</span>
                                <div className="form-check mt-1">
                                  <input
                                    className="form-check-input"
                                    type="checkbox"
                                    id="select-all-create"
                                    onChange={(e) => handleSelectAll(selectedRole, 'can_create', e.target.checked)}
                                    title="Select/Deselect All Create"
                                  />
                                  <label className="form-check-label small" htmlFor="select-all-create">
                                    All
                                  </label>
                                </div>
                              </div>
                            </th>
                            <th>
                              <div className="d-flex flex-column align-items-center">
                                <span>Edit</span>
                                <div className="form-check mt-1">
                                  <input
                                    className="form-check-input"
                                    type="checkbox"
                                    id="select-all-edit"
                                    onChange={(e) => handleSelectAll(selectedRole, 'can_edit', e.target.checked)}
                                    title="Select/Deselect All Edit"
                                  />
                                  <label className="form-check-label small" htmlFor="select-all-edit">
                                    All
                                  </label>
                                </div>
                              </div>
                            </th>
                            <th>
                              <div className="d-flex flex-column align-items-center">
                                <span>Delete</span>
                                <div className="form-check mt-1">
                                  <input
                                    className="form-check-input"
                                    type="checkbox"
                                    id="select-all-delete"
                                    onChange={(e) => handleSelectAll(selectedRole, 'can_delete', e.target.checked)}
                                    title="Select/Deselect All Delete"
                                  />
                                  <label className="form-check-label small" htmlFor="select-all-delete">
                                    All
                                  </label>
                                </div>
                              </div>
                            </th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(() => {
                            const hierarchicalStructure = buildHierarchicalMenuStructure();
                            const totalItems = hierarchicalStructure.length;
                            const totalPages = Math.ceil(totalItems / itemsPerPage);
                            const startIndex = (currentPage - 1) * itemsPerPage;
                            const endIndex = startIndex + itemsPerPage;
                            const paginatedItems = hierarchicalStructure.slice(startIndex, endIndex);

                            return paginatedItems.map(parentItem => {
                              const isExpanded = expandedMenus.has(parentItem.id);
                              const childCount = parentItem.children.length;

                              return (
                                <React.Fragment key={`parent-${parentItem.id}`}>
                                  {/* Parent Menu Item */}
                                  {renderHierarchicalPermissionRow(parentItem, false, childCount)}

                                  {/* Child Menu Items - Only show when expanded */}
                                  {isExpanded && parentItem.children.map(childItem =>
                                    renderHierarchicalPermissionRow(childItem, true, 0)
                                  )}
                                </React.Fragment>
                              );
                            });
                          })()}
                        </tbody>
                      </table>
                    </div>
                    </>
                  )}

                  {/* Pagination Controls */}
                  {selectedRole && (() => {
                    const hierarchicalStructure = buildHierarchicalMenuStructure();
                    const totalItems = hierarchicalStructure.length;
                    const totalPages = Math.ceil(totalItems / itemsPerPage);
                    const startIndex = (currentPage - 1) * itemsPerPage;
                    const endIndex = startIndex + itemsPerPage;

                    if (totalPages <= 1) return null;

                    return (
                      <div className={`mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 p-4 ${theme.bg?.secondary || 'bg-gray-50'} rounded-lg border ${theme.border?.primary || 'border-gray-200'}`}>
                        {/* Items per page selector */}
                        <div className="flex items-center space-x-3">
                          <label className={`text-sm font-medium ${theme.text?.secondary || 'text-gray-600'}`}>
                            Items per page:
                          </label>
                          <select
                            value={itemsPerPage}
                            onChange={(e) => {
                              setItemsPerPage(Number(e.target.value));
                              setCurrentPage(1);
                            }}
                            className={`px-3 py-2 text-sm font-medium ${theme.bg?.card || 'bg-white'} border ${theme.border?.primary || 'border-gray-300'} rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors`}
                          >
                            <option value={5}>5</option>
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                          </select>
                          <span className={`text-sm ${theme.text?.muted || 'text-gray-500'}`}>
                            Showing {startIndex + 1}-{Math.min(endIndex, totalItems)} of {totalItems} parent menus
                          </span>
                        </div>

                        {/* Pagination buttons */}
                        <div className="flex items-center space-x-2">
                          {/* First page button */}
                          <button
                            onClick={() => setCurrentPage(1)}
                            disabled={currentPage === 1}
                            className={`px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                              currentPage === 1
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-white text-gray-700 hover:bg-blue-50 hover:text-blue-600 border border-gray-300'
                            }`}
                            title="First page"
                          >
                            <i className="bi bi-chevron-double-left"></i>
                          </button>

                          {/* Previous button */}
                          <button
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1}
                            className={`px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                              currentPage === 1
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-white text-gray-700 hover:bg-blue-50 hover:text-blue-600 border border-gray-300'
                            }`}
                          >
                            <i className="bi bi-chevron-left mr-1"></i>
                            Previous
                          </button>

                          {/* Page numbers */}
                          <div className="hidden sm:flex items-center space-x-1">
                            {(() => {
                              const pageNumbers = [];
                              const maxVisible = 5;
                              let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
                              let endPage = Math.min(totalPages, startPage + maxVisible - 1);

                              if (endPage - startPage < maxVisible - 1) {
                                startPage = Math.max(1, endPage - maxVisible + 1);
                              }

                              for (let i = startPage; i <= endPage; i++) {
                                pageNumbers.push(
                                  <button
                                    key={i}
                                    onClick={() => setCurrentPage(i)}
                                    className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
                                      currentPage === i
                                        ? 'bg-blue-600 text-white shadow-md'
                                        : 'bg-white text-gray-700 hover:bg-blue-50 hover:text-blue-600 border border-gray-300'
                                    }`}
                                  >
                                    {i}
                                  </button>
                                );
                              }

                              return pageNumbers;
                            })()}
                          </div>

                          {/* Mobile: Current page indicator */}
                          <div className="sm:hidden px-4 py-2 bg-white border border-gray-300 rounded-lg">
                            <span className="text-sm font-semibold text-gray-700">
                              {currentPage} / {totalPages}
                            </span>
                          </div>

                          {/* Next button */}
                          <button
                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={currentPage === totalPages}
                            className={`px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                              currentPage === totalPages
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-white text-gray-700 hover:bg-blue-50 hover:text-blue-600 border border-gray-300'
                            }`}
                          >
                            Next
                            <i className="bi bi-chevron-right ml-1"></i>
                          </button>

                          {/* Last page button */}
                          <button
                            onClick={() => setCurrentPage(totalPages)}
                            disabled={currentPage === totalPages}
                            className={`px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                              currentPage === totalPages
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-white text-gray-700 hover:bg-blue-50 hover:text-blue-600 border border-gray-300'
                            }`}
                            title="Last page"
                          >
                            <i className="bi bi-chevron-double-right"></i>
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Roles Summary */}
            <div className="col-span-full">
              <div className={`${theme.bg?.card || 'bg-white'} rounded-xl shadow-lg border ${theme.border?.primary || 'border-gray-200'} overflow-hidden mb-6`}>
                <div className="p-6">
                  <div className="flex items-center mb-6 pb-4 border-b ${theme.border?.primary || 'border-gray-200'}">
                    <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-md mr-4">
                      <i className="bi bi-people-fill text-white text-2xl"></i>
                    </div>
                    <div>
                      <h6 className={`text-xl font-bold ${theme.text?.primary || 'text-gray-900'}`}>
                        All Roles Summary
                      </h6>
                      <p className={`text-sm ${theme.text?.secondary || 'text-gray-600'}`}>
                        {permissionMatrix.roles.length} roles configured
                      </p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {permissionMatrix.roles.map(role => {
                      const rolePermissions = permissionMatrix.permissions.find(p => p.role_id === role.role_id);
                      const totalMenuItems = permissionMatrix.menuItems.length;
                      const accessibleItems = rolePermissions ? rolePermissions.menuPermissions.filter(p => p.can_view === 1).length : 0;
                      const percentage = totalMenuItems > 0 ? (accessibleItems / totalMenuItems) * 100 : 0;

                      return (
                        <div
                          key={role.role_id}
                          className={`group relative ${theme.bg?.secondary || 'bg-gray-50'} rounded-xl p-6 border-2 transition-all duration-300 hover:shadow-xl ${
                            selectedRole === role.role_id
                              ? 'border-blue-500 shadow-lg bg-blue-50'
                              : `${theme.border?.light || 'border-gray-200'} hover:border-purple-300`
                          }`}
                        >
                          {/* Role Header */}
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center space-x-3">
                              <div className={`p-2.5 rounded-lg ${
                                selectedRole === role.role_id
                                  ? 'bg-blue-100'
                                  : 'bg-white group-hover:bg-purple-50'
                              }`}>
                                <i className={`bi bi-person-badge text-xl ${
                                  selectedRole === role.role_id
                                    ? 'text-blue-600'
                                    : 'text-purple-600'
                                }`}></i>
                              </div>
                              <div>
                                <h6 className={`font-bold text-base ${theme.text?.primary || 'text-gray-900'}`}>
                                  {role.role_name}
                                </h6>
                                <p className={`text-xs ${theme.text?.muted || 'text-gray-500'}`}>
                                  ID: {role.role_id}
                                </p>
                              </div>
                            </div>
                            {selectedRole === role.role_id && (
                              <span className="inline-flex items-center px-2.5 py-1 text-xs font-semibold text-white bg-blue-600 rounded-full animate-pulse">
                                Active
                              </span>
                            )}
                          </div>

                          {/* Menu Access Stats */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span className={`text-sm font-medium ${theme.text?.secondary || 'text-gray-600'}`}>
                                Menu Access
                              </span>
                              <span className="text-sm font-bold text-purple-600">
                                {accessibleItems}/{totalMenuItems}
                              </span>
                            </div>
                            
                            {/* Progress Bar */}
                            <div className="relative">
                              <div className={`w-full h-2.5 ${theme.bg?.tertiary || 'bg-gray-200'} rounded-full overflow-hidden`}>
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    percentage >= 75
                                      ? 'bg-gradient-to-r from-green-500 to-green-600'
                                      : percentage >= 50
                                      ? 'bg-gradient-to-r from-blue-500 to-blue-600'
                                      : percentage >= 25
                                      ? 'bg-gradient-to-r from-amber-500 to-amber-600'
                                      : 'bg-gradient-to-r from-red-500 to-red-600'
                                  }`}
                                  style={{ width: `${percentage}%` }}
                                ></div>
                              </div>
                              <span className={`absolute -top-6 right-0 text-xs font-semibold ${
                                percentage >= 75 ? 'text-green-600' :
                                percentage >= 50 ? 'text-blue-600' :
                                percentage >= 25 ? 'text-amber-600' : 'text-red-600'
                              }`}>
                                {percentage.toFixed(0)}%
                              </span>
                            </div>
                          </div>

                          {/* Action Button */}
                          <button
                            onClick={() => setSelectedRole(role.role_id)}
                            className={`w-full mt-4 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all duration-200 ${
                              selectedRole === role.role_id
                                ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md'
                                : 'bg-white text-purple-700 border-2 border-purple-200 hover:border-purple-400 hover:bg-purple-50'
                            }`}
                          >
                            {selectedRole === role.role_id ? (
                              <span className="flex items-center justify-center">
                                <i className="bi bi-check-circle-fill mr-2"></i>
                                Currently Selected
                              </span>
                            ) : (
                              <span className="flex items-center justify-center">
                                <i className="bi bi-cursor mr-2"></i>
                                Select Role
                              </span>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Permission Guidelines */}
            <div className="col-span-full">
              <div className={`${theme.bg?.card || 'bg-white'} rounded-xl shadow-lg border ${theme.border?.primary || 'border-gray-200'} overflow-hidden`}>
                <div className="p-6">
                  {/* Header */}
                  <div className="flex items-center mb-6 pb-4 border-b ${theme.border?.primary || 'border-gray-200'}">
                    <div className="p-3 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-lg shadow-md mr-4">
                      <i className="bi bi-info-circle text-white text-2xl"></i>
                    </div>
                    <div>
                      <h6 className={`text-xl font-bold ${theme.text?.primary || 'text-gray-900'}`}>
                        Permission Guidelines
                      </h6>
                      <p className={`text-sm ${theme.text?.secondary || 'text-gray-600'}`}>
                        Understanding access control levels
                      </p>
                    </div>
                  </div>
                  
                  {/* Permission Cards Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    {/* View Permission */}
                    <div className="group bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-5 border-2 border-green-200 hover:border-green-400 transition-all duration-300 hover:shadow-lg">
                      <div className="flex items-center mb-3">
                        <div className="p-2.5 bg-green-500 rounded-lg mr-3">
                          <i className="bi bi-eye text-white text-xl"></i>
                        </div>
                        <h6 className="text-lg font-bold text-green-900">View</h6>
                      </div>
                      <p className={`text-sm ${theme.text?.secondary || 'text-gray-700'} leading-relaxed`}>
                        Allows access to view the menu item and its content. Required for all other permissions.
                      </p>
                      <div className="mt-4 pt-4 border-t border-green-200">
                        <span className="inline-flex items-center px-2.5 py-1 text-xs font-semibold text-green-700 bg-green-200 rounded-full">
                          <i className="bi bi-check-circle-fill mr-1.5"></i>
                          Essential
                        </span>
                      </div>
                    </div>

                    {/* Create Permission */}
                    <div className="group bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-5 border-2 border-blue-200 hover:border-blue-400 transition-all duration-300 hover:shadow-lg">
                      <div className="flex items-center mb-3">
                        <div className="p-2.5 bg-blue-500 rounded-lg mr-3">
                          <i className="bi bi-plus-circle text-white text-xl"></i>
                        </div>
                        <h6 className="text-lg font-bold text-blue-900">Create</h6>
                      </div>
                      <p className={`text-sm ${theme.text?.secondary || 'text-gray-700'} leading-relaxed`}>
                        Allows creating new records or content in this section. Enables add/new actions.
                      </p>
                      <div className="mt-4 pt-4 border-t border-blue-200">
                        <span className="inline-flex items-center px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-200 rounded-full">
                          <i className="bi bi-plus-lg mr-1.5"></i>
                          Action
                        </span>
                      </div>
                    </div>

                    {/* Edit Permission */}
                    <div className="group bg-gradient-to-br from-amber-50 to-amber-100 rounded-lg p-5 border-2 border-amber-200 hover:border-amber-400 transition-all duration-300 hover:shadow-lg">
                      <div className="flex items-center mb-3">
                        <div className="p-2.5 bg-amber-500 rounded-lg mr-3">
                          <i className="bi bi-pencil text-white text-xl"></i>
                        </div>
                        <h6 className="text-lg font-bold text-amber-900">Edit</h6>
                      </div>
                      <p className={`text-sm ${theme.text?.secondary || 'text-gray-700'} leading-relaxed`}>
                        Allows modifying existing records or content. Enables update/modify actions.
                      </p>
                      <div className="mt-4 pt-4 border-t border-amber-200">
                        <span className="inline-flex items-center px-2.5 py-1 text-xs font-semibold text-amber-700 bg-amber-200 rounded-full">
                          <i className="bi bi-pencil-square mr-1.5"></i>
                          Modify
                        </span>
                      </div>
                    </div>

                    {/* Delete Permission */}
                    <div className="group bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-5 border-2 border-red-200 hover:border-red-400 transition-all duration-300 hover:shadow-lg">
                      <div className="flex items-center mb-3">
                        <div className="p-2.5 bg-red-500 rounded-lg mr-3">
                          <i className="bi bi-trash text-white text-xl"></i>
                        </div>
                        <h6 className="text-lg font-bold text-red-900">Delete</h6>
                      </div>
                      <p className={`text-sm ${theme.text?.secondary || 'text-gray-700'} leading-relaxed`}>
                        Allows removing records or content permanently. Use with caution - this action is irreversible.
                      </p>
                      <div className="mt-4 pt-4 border-t border-red-200">
                        <span className="inline-flex items-center px-2.5 py-1 text-xs font-semibold text-red-700 bg-red-200 rounded-full">
                          <i className="bi bi-exclamation-triangle-fill mr-1.5"></i>
                          Critical
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Important Notes */}
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-indigo-500 rounded-lg p-5">
                    <div className="flex items-start">
                      <div className="flex-shrink-0">
                        <i className="bi bi-lightbulb-fill text-indigo-600 text-2xl"></i>
                      </div>
                      <div className="ml-4 flex-1">
                        <h6 className="text-base font-bold text-indigo-900 mb-2">Important Notes</h6>
                        <ul className="space-y-2 text-sm text-indigo-800">
                          <li className="flex items-start">
                            <i className="bi bi-check2-circle text-indigo-600 mr-2 mt-0.5 flex-shrink-0"></i>
                            <span><strong className="font-semibold">View permission is required</strong> to access any other permissions. Without view access, users cannot see the menu item.</span>
                          </li>
                          <li className="flex items-start">
                            <i className="bi bi-check2-circle text-indigo-600 mr-2 mt-0.5 flex-shrink-0"></i>
                            <span><strong className="font-semibold">Changes take effect immediately</strong> after saving. Users may need to refresh their browser to see updated permissions.</span>
                          </li>
                          <li className="flex items-start">
                            <i className="bi bi-check2-circle text-indigo-600 mr-2 mt-0.5 flex-shrink-0"></i>
                            <span><strong className="font-semibold">Hierarchical structure:</strong> Parent menu permissions automatically affect child menu visibility and access.</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          )}

          {/* Menu Management Tab */}
          {activeTab === 'menu-management' && (
            <div className="space-y-6">
              <div className={`${theme.bg?.card || 'bg-white'} rounded-xl shadow-lg border ${theme.border?.primary || 'border-gray-200'} overflow-hidden`}>
                <div className="p-6">
                  {/* Header */}
                  <div className="flex items-center justify-between mb-6 pb-4 border-b ${theme.border?.primary || 'border-gray-200'}">
                    <div className="flex items-center">
                      <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-md mr-4">
                        <i className="bi bi-list-ul text-white text-2xl"></i>
                      </div>
                      <div>
                        <h5 className={`text-xl font-bold ${theme.text?.primary || 'text-gray-900'}`}>
                          Menu Items Management
                        </h5>
                        <p className={`text-sm ${theme.text?.secondary || 'text-gray-600'}`}>
                          {permissionMatrix.menuItems.length} menu items configured
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setShowAddMenuForm(true)}
                      className="inline-flex items-center px-5 py-3 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
                    >
                      <i className="bi bi-plus-circle mr-2 text-lg"></i>
                      Add New Menu
                    </button>
                  </div>

                  {/* Search and Filter Controls */}
                  <div className={`${theme.bg?.secondary || 'bg-gray-50'} rounded-lg p-4 mb-6 border ${theme.border?.primary || 'border-gray-200'}`}>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      {/* Search Input */}
                      <div className="md:col-span-8">
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <i className="bi bi-search text-gray-400"></i>
                          </div>
                          <input
                            type="text"
                            value={menuListSearchTerm}
                            onChange={(e) => setMenuListSearchTerm(e.target.value)}
                            placeholder="Search menu items by name, path, file, or icon..."
                            className={`block w-full pl-10 pr-12 py-2.5 text-sm ${theme.bg?.card || 'bg-white'} border ${theme.border?.primary || 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors ${theme.text?.primary || 'text-gray-900'}`}
                          />
                          {menuListSearchTerm && (
                            <button
                              onClick={() => setMenuListSearchTerm('')}
                              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                              title="Clear search"
                            >
                              <i className="bi bi-x-circle"></i>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Quick Filter Buttons */}
                      <div className="md:col-span-4">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => setSearchFilters(prev => ({
                              ...prev,
                              parentFilter: prev.parentFilter === 'root' ? 'all' : 'root'
                            }))}
                            className={`flex-1 inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                              searchFilters.parentFilter === 'root'
                                ? 'bg-blue-600 text-white shadow-md'
                                : 'bg-white text-blue-700 border-2 border-blue-200 hover:border-blue-400 hover:bg-blue-50'
                            }`}
                          >
                            <i className="bi bi-diagram-3 mr-2"></i>
                            Root
                          </button>
                          <button
                            onClick={() => setSearchFilters(prev => ({
                              ...prev,
                              parentFilter: prev.parentFilter === 'child' ? 'all' : 'child'
                            }))}
                            className={`flex-1 inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                              searchFilters.parentFilter === 'child'
                                ? 'bg-cyan-600 text-white shadow-md'
                                : 'bg-white text-cyan-700 border-2 border-cyan-200 hover:border-cyan-400 hover:bg-cyan-50'
                            }`}
                          >
                            <i className="bi bi-arrow-return-right mr-2"></i>
                            Child
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Search Results Summary */}
                    {(menuListSearchTerm || searchFilters.parentFilter !== 'all') && (
                      <div className="mt-3 flex items-center space-x-2">
                        <i className="bi bi-funnel text-green-600"></i>
                        <span className={`text-sm font-medium ${theme.text?.secondary || 'text-gray-600'}`}>
                          Showing {getFilteredMenuListItems().length} of {permissionMatrix.menuItems.length} menu items
                          {menuListSearchTerm && (
                            <span className="ml-1 px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-semibold">
                              "{menuListSearchTerm}"
                            </span>
                          )}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Table */}
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y ${theme.border?.primary || 'divide-gray-200'}">
                      <thead className={`${theme.bg?.secondary || 'bg-gray-50'}`}>
                        <tr>
                          <th scope="col" className={`px-6 py-4 text-left text-xs font-semibold ${theme.text?.primary || 'text-gray-900'} uppercase tracking-wider`}>
                            Menu Item
                          </th>
                          <th scope="col" className={`px-6 py-4 text-left text-xs font-semibold ${theme.text?.primary || 'text-gray-900'} uppercase tracking-wider`}>
                            Path
                          </th>
                          <th scope="col" className={`px-6 py-4 text-left text-xs font-semibold ${theme.text?.primary || 'text-gray-900'} uppercase tracking-wider`}>
                            Parent
                          </th>
                          <th scope="col" className={`px-6 py-4 text-center text-xs font-semibold ${theme.text?.primary || 'text-gray-900'} uppercase tracking-wider`}>
                            Order
                          </th>
                          <th scope="col" className={`px-6 py-4 text-left text-xs font-semibold ${theme.text?.primary || 'text-gray-900'} uppercase tracking-wider`}>
                            File
                          </th>
                          <th scope="col" className={`px-6 py-4 text-center text-xs font-semibold ${theme.text?.primary || 'text-gray-900'} uppercase tracking-wider`}>
                            Status
                          </th>
                          <th scope="col" className={`px-6 py-4 text-center text-xs font-semibold ${theme.text?.primary || 'text-gray-900'} uppercase tracking-wider`}>
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className={`${theme.bg?.card || 'bg-white'} divide-y ${theme.border?.light || 'divide-gray-200'}`}>
                        {getFilteredMenuListItems().map((menuItem, index) => (
                          <tr key={menuItem.id} className={`hover:${theme.bg?.hover || 'hover:bg-gray-50'} transition-colors`}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-lg bg-gradient-to-br from-green-100 to-green-200">
                                  <i className={`${menuItem.icon} text-green-600 text-lg`}></i>
                                </div>
                                <div className="ml-4">
                                  <div className={`text-sm font-semibold ${theme.text?.primary || 'text-gray-900'}`}>
                                    {menuItem.name}
                                  </div>
                                  <div className={`text-xs ${theme.text?.muted || 'text-gray-500'}`}>
                                    ID: {menuItem.id}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <code className="px-2 py-1 text-xs font-mono bg-blue-50 text-blue-700 rounded">
                                {menuItem.path}
                              </code>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {menuItem.parent_id ? (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                  <i className="bi bi-arrow-return-right mr-1"></i>
                                  {permissionMatrix.menuItems.find(p => p.id === menuItem.parent_id)?.name || 'Unknown'}
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                  <i className="bi bi-diagram-3 mr-1"></i>
                                  Root
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-center">
                              <span className="inline-flex items-center justify-center h-6 w-6 rounded-full text-xs font-semibold bg-cyan-100 text-cyan-800">
                                {menuItem.sort_order}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {menuItem.file_name ? (
                                <code className="px-2 py-1 text-xs font-mono bg-green-50 text-green-700 rounded">
                                  {menuItem.file_name}
                                </code>
                              ) : (
                                <span className={`text-sm ${theme.text?.muted || 'text-gray-400'}`}>-</span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-center">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                                menuItem.is_active
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                <span className={`h-1.5 w-1.5 rounded-full mr-1.5 ${
                                  menuItem.is_active ? 'bg-green-500' : 'bg-red-500'
                                }`}></span>
                                {menuItem.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-center">
                              <div className="flex items-center justify-center space-x-2">
                                <button
                                  onClick={() => handleEditMenu(menuItem)}
                                  className="inline-flex items-center p-2 text-sm font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                                  title="Edit Menu Item"
                                >
                                  <i className="bi bi-pencil"></i>
                                </button>
                                <button
                                  className="inline-flex items-center p-2 text-sm font-medium text-red-700 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
                                  title="Delete Menu Item"
                                >
                                  <i className="bi bi-trash"></i>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Roles Overview Tab */}
          {activeTab === 'roles-overview' && (
            <div className="row g-4">
              {permissionMatrix.roles.map(role => {
                const rolePermissions = permissionMatrix.permissions.find(p => p.role_id === role.role_id);
                const totalMenuItems = permissionMatrix.menuItems.length;
                const accessibleItems = rolePermissions ? rolePermissions.menuPermissions.filter(p => p.can_view === 1).length : 0;
                const createPermissions = rolePermissions ? rolePermissions.menuPermissions.filter(p => p.can_create === 1).length : 0;
                const editPermissions = rolePermissions ? rolePermissions.menuPermissions.filter(p => p.can_edit === 1).length : 0;
                const deletePermissions = rolePermissions ? rolePermissions.menuPermissions.filter(p => p.can_delete === 1).length : 0;

                return (
                  <div key={role.role_id} className="col-lg-4">
                    <div className="mp-professional-table h-100">
                      <div className="mp-card-body">
                        <div className="d-flex align-items-center mb-3">
                          <i className="bi bi-person-badge fs-3 text-primary me-3"></i>
                          <div>
                            <h5 className="card-title mb-1">{role.role_name}</h5>
                            <small className="text-muted">Role ID: {role.role_id}</small>
                          </div>
                        </div>

                        <div className="row g-3">
                          <div className="col-6">
                            <div className="text-center">
                              <div className="fs-4 fw-bold text-primary">{accessibleItems}</div>
                              <small className="text-muted">View Access</small>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="text-center">
                              <div className="fs-4 fw-bold text-success">{createPermissions}</div>
                              <small className="text-muted">Create Access</small>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="text-center">
                              <div className="fs-4 fw-bold text-warning">{editPermissions}</div>
                              <small className="text-muted">Edit Access</small>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="text-center">
                              <div className="fs-4 fw-bold text-danger">{deletePermissions}</div>
                              <small className="text-muted">Delete Access</small>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="text-muted">Overall Access:</span>
                            <span className="fw-bold">{accessibleItems}/{totalMenuItems}</span>
                          </div>
                          <div className="progress" style={{ height: '8px' }}>
                            <div
                              className="progress-bar bg-primary"
                              style={{ width: `${totalMenuItems > 0 ? (accessibleItems / totalMenuItems) * 100 : 0}%` }}
                            ></div>
                          </div>
                        </div>

                        <div className="mt-3 d-grid gap-2">
                          <button
                            className="btn btn-outline-primary"
                            onClick={() => {
                              setSelectedRole(role.role_id);
                              setActiveTab('permissions');
                            }}
                          >
                            <i className="bi bi-gear me-2"></i>
                            Manage Permissions
                          </button>
                          <button
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => setActiveTab('menu-management')}
                          >
                            <i className="bi bi-list-ul me-2"></i>
                            View All Menus
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Menu Structure Tab */}
          {activeTab === 'menu-tree' && (
            <div className="row g-4">
              <div className="col-12">
                <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
                  {/* Modern Header */}
                  <div className="bg-gradient-to-r from-indigo-600 to-blue-600 px-6 py-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-white bg-opacity-20 rounded-lg">
                          <i className="bi bi-diagram-3 text-white text-2xl"></i>
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white">
                            Menu Hierarchical Structure
                          </h3>
                          <p className="text-sm text-blue-100 mt-0.5">
                            View and manage the complete menu tree
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            console.log('🔄 Manual refresh triggered');
                            forceRefreshHierarchy();
                          }}
                          disabled={loading}
                          className="px-4 py-2 bg-white bg-opacity-20 hover:bg-opacity-30 text-white font-medium rounded-lg transition-all disabled:opacity-50"
                        >
                          <i className="bi bi-arrow-clockwise mr-2"></i>
                          {loading ? 'Refreshing...' : 'Refresh'}
                        </button>
                        {process.env.NODE_ENV === 'development' && (
                          <button
                            onClick={() => {
                              console.log('🔍 Debug: Current menu items:', permissionMatrix.menuItems);
                              console.log('🔍 Debug: Root items:', permissionMatrix.menuItems.filter(item => !item.parent_id));
                              console.log('🔍 Debug: Child items:', permissionMatrix.menuItems.filter(item => item.parent_id));
                              if (editingMenu) {
                                debugMenuVisibility(editingMenu.id);
                              }
                            }}
                            title="Debug Menu Visibility"
                            className="px-3 py-2 bg-white bg-opacity-20 hover:bg-opacity-30 text-white rounded-lg transition-all"
                          >
                            <i className="bi bi-bug"></i>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="p-6 max-h-[calc(100vh-300px)] overflow-y-auto">
                    {/* Search and Filter Controls */}
                    <div className="bg-gradient-to-r from-gray-50 to-slate-50 rounded-xl p-4 mb-4 border border-gray-200">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Search Input */}
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            <i className="bi bi-search text-indigo-600 mr-1"></i>
                            Search Menus
                          </label>
                          <div className="flex">
                            <div className="relative flex-1">
                              <input
                                type="text"
                                className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                                placeholder="Search by name, path, file, or icon..."
                                value={hierarchySearchTerm}
                                onChange={(e) => setHierarchySearchTerm(e.target.value)}
                              />
                              <i className="bi bi-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                            </div>
                            {hierarchySearchTerm && (
                              <button
                                onClick={() => setHierarchySearchTerm('')}
                                className="px-4 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-r-lg transition-all"
                                title="Clear search"
                              >
                                <i className="bi bi-x text-xl"></i>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Filter Controls */}
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            <i className="bi bi-funnel text-indigo-600 mr-1"></i>
                            Filters
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {/* Status Filter */}
                            <div className="inline-flex rounded-lg border border-gray-300 bg-white">
                              <input
                                type="radio"
                                className="hidden"
                                name="statusFilter"
                                id="statusAll"
                                checked={!searchFilters.showActiveOnly && !searchFilters.showInactiveOnly}
                                onChange={() => setSearchFilters(prev => ({
                                  ...prev,
                                  showActiveOnly: false,
                                  showInactiveOnly: false
                                }))}
                              />
                              <label 
                                className={`px-4 py-2 cursor-pointer rounded-l-lg transition-all ${!searchFilters.showActiveOnly && !searchFilters.showInactiveOnly ? 'bg-gray-700 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
                                htmlFor="statusAll"
                              >
                                All
                              </label>

                              <input
                                type="radio"
                                className="hidden"
                                name="statusFilter"
                                id="statusActive"
                                checked={searchFilters.showActiveOnly}
                                onChange={() => setSearchFilters(prev => ({
                                  ...prev,
                                  showActiveOnly: true,
                                  showInactiveOnly: false
                                }))}
                              />
                              <label 
                                className={`px-4 py-2 cursor-pointer border-l border-gray-300 transition-all ${searchFilters.showActiveOnly ? 'bg-green-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
                                htmlFor="statusActive"
                              >
                                Active
                              </label>

                              <input
                                type="radio"
                                className="hidden"
                                name="statusFilter"
                                id="statusInactive"
                                checked={searchFilters.showInactiveOnly}
                                onChange={() => setSearchFilters(prev => ({
                                  ...prev,
                                  showActiveOnly: false,
                                  showInactiveOnly: true
                                }))}
                              />
                              <label 
                                className={`px-4 py-2 cursor-pointer border-l border-gray-300 rounded-r-lg transition-all ${searchFilters.showInactiveOnly ? 'bg-red-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`}
                                htmlFor="statusInactive"
                              >
                                Inactive
                              </label>
                            </div>

                            {/* Parent Filter */}
                            <select
                              className="px-4 py-2 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                              value={searchFilters.parentFilter}
                              onChange={(e) => setSearchFilters(prev => ({
                                ...prev,
                                parentFilter: e.target.value
                              }))}
                            >
                              <option value="all">All Items</option>
                              <option value="root">Root Only</option>
                              <option value="child">Children Only</option>
                            </select>

                            {/* Clear Filters */}
                            {(hierarchySearchTerm || searchFilters.showActiveOnly || searchFilters.showInactiveOnly || searchFilters.parentFilter !== 'all') && (
                              <button
                                onClick={clearAllSearchFilters}
                                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-lg transition-all"
                                title="Clear all filters"
                              >
                                <i className="bi bi-funnel-fill mr-1"></i>
                                Clear
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Search Results Summary */}
                      {(hierarchySearchTerm || searchFilters.showActiveOnly || searchFilters.showInactiveOnly || searchFilters.parentFilter !== 'all') && (
                        <div className="mt-3 p-3 bg-blue-50 border-l-4 border-blue-500 rounded">
                          <div className="flex items-center text-sm text-blue-800">
                            <i className="bi bi-funnel mr-2"></i>
                            <span>
                              Showing <strong>{getFilteredHierarchyItems().length}</strong> of <strong>{permissionMatrix.menuItems.length}</strong> menu items
                              {hierarchySearchTerm && ` matching "${hierarchySearchTerm}"`}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Stats Section */}
                    <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-xl p-4 mb-4 border border-indigo-200">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="flex items-center">
                          <div className="p-3 bg-indigo-500 rounded-lg mr-3">
                            <i className="bi bi-menu-button-wide text-white text-xl"></i>
                          </div>
                          <div>
                            <div className="text-xs text-gray-600">Total Items</div>
                            <div className="text-lg font-bold text-gray-800">{permissionMatrix.menuItems.length}</div>
                          </div>
                        </div>
                        <div className="flex items-center">
                          <div className="p-3 bg-blue-500 rounded-lg mr-3">
                            <i className="bi bi-folder text-white text-xl"></i>
                          </div>
                          <div>
                            <div className="text-xs text-gray-600">Root Items</div>
                            <div className="text-lg font-bold text-gray-800">{permissionMatrix.menuItems.filter(item => !item.parent_id).length}</div>
                          </div>
                        </div>
                        <div className="flex items-center">
                          <div className="p-3 bg-purple-500 rounded-lg mr-3">
                            <i className="bi bi-arrow-return-right text-white text-xl"></i>
                          </div>
                          <div>
                            <div className="text-xs text-gray-600">Child Items</div>
                            <div className="text-lg font-bold text-gray-800">{permissionMatrix.menuItems.filter(item => item.parent_id).length}</div>
                          </div>
                        </div>
                        <div className="flex items-center">
                          <div className="p-3 bg-gray-500 rounded-lg mr-3">
                            <i className="bi bi-clock text-white text-xl"></i>
                          </div>
                          <div>
                            <div className="text-xs text-gray-600">Last Updated</div>
                            <div className="text-sm font-bold text-gray-800">{new Date().toLocaleTimeString()}</div>
                          </div>
                        </div>
                      </div>
                      {editingMenu && (
                        <div className="mt-3 p-3 bg-amber-100 border-l-4 border-amber-500 rounded flex items-center">
                          <i className="bi bi-pencil text-amber-700 text-xl mr-2"></i>
                          <span className="text-sm text-amber-900">
                            Currently editing: <strong>{editingMenu.name}</strong>
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      {(() => {
                        const filteredItems = getFilteredHierarchyItems();
                        const rootItems = filteredItems
                          .filter(item => !item.parent_id)
                          .sort((a, b) => a.sort_order - b.sort_order);

                        // If searching, show all matching items in a flat list
                        if (hierarchySearchTerm.trim()) {
                          return filteredItems
                            .sort((a, b) => a.sort_order - b.sort_order)
                            .map(item => (
                              <div key={`search-${item.id}-${item.name}`} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all">
                                <div className="flex items-center">
                                  {item.parent_id && <i className="bi bi-arrow-return-right mr-3 text-gray-400 text-lg"></i>}
                                  <div className={`p-2 ${item.parent_id ? 'bg-gray-100' : 'bg-indigo-100'} rounded-lg mr-3`}>
                                    <i className={`${item.icon} ${item.parent_id ? 'text-gray-600' : 'text-indigo-600'} text-xl`}></i>
                                  </div>
                                  <div className="flex-1">
                                    <div className={`${item.parent_id ? 'text-base' : 'text-lg font-bold'} text-gray-800`}>{item.name}</div>
                                    <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-500">
                                      <span><i className="bi bi-link-45deg mr-1"></i>{item.path}</span>
                                      <span><i className="bi bi-sort-numeric-down mr-1"></i>Order: {item.sort_order}</span>
                                      {item.file_name && <span><i className="bi bi-file-code mr-1"></i>{item.file_name}</span>}
                                      {item.parent_id && (
                                        <span className="text-blue-600">
                                          <i className="bi bi-diagram-3 mr-1"></i>
                                          Child of: {permissionMatrix.menuItems.find(p => p.id === item.parent_id)?.name || 'Unknown'}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <span className={`px-3 py-1 ${item.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} text-xs font-semibold rounded-full mr-3`}>
                                    {item.is_active ? 'Active' : 'Inactive'}
                                  </span>
                                  <button
                                    onClick={() => {
                                      console.log('🖊️ Editing search result item:', item);
                                      handleEditMenu(item);
                                    }}
                                    className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white font-medium rounded-lg transition-all"
                                    title="Edit Menu Item"
                                  >
                                    <i className="bi bi-pencil mr-1"></i>Edit
                                  </button>
                                </div>
                              </div>
                            ));
                        }

                        // Normal hierarchical view
                        return rootItems.map(rootItem => {
                          const childItems = filteredItems
                            .filter(item => item.parent_id === rootItem.id)
                            .sort((a, b) => a.sort_order - b.sort_order);

                          return (
                            <div key={`root-${rootItem.id}-${rootItem.name}`} className="bg-white border-2 border-indigo-200 rounded-xl overflow-hidden shadow-md hover:shadow-lg transition-all">
                              {/* Root Item */}
                              <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-4 border-b border-indigo-200">
                                <div className="flex items-center">
                                  <div className="p-3 bg-indigo-500 rounded-lg mr-3">
                                    <i className={`${rootItem.icon} text-white text-2xl`}></i>
                                  </div>
                                  <div className="flex-1">
                                    <div className="text-lg font-bold text-gray-800">{rootItem.name}</div>
                                    <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-600">
                                      <span><i className="bi bi-link-45deg mr-1"></i>{rootItem.path}</span>
                                      <span><i className="bi bi-sort-numeric-down mr-1"></i>Order: {rootItem.sort_order}</span>
                                      {rootItem.file_name && <span><i className="bi bi-file-code mr-1"></i>{rootItem.file_name}</span>}
                                    </div>
                                  </div>
                                  <span className={`px-3 py-1 ${rootItem.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} text-xs font-semibold rounded-full mr-3`}>
                                    {rootItem.is_active ? 'Active' : 'Inactive'}
                                  </span>
                                  <button
                                    onClick={() => {
                                      console.log('🖊️ Editing root item:', rootItem);
                                      console.log('🔍 Before edit - Total items:', permissionMatrix.menuItems.length);
                                      handleEditMenu(rootItem);
                                    }}
                                    className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white font-medium rounded-lg transition-all"
                                    title="Edit Menu Item"
                                  >
                                    <i className="bi bi-pencil mr-1"></i>Edit
                                  </button>
                                </div>
                              </div>

                              {/* Child Items */}
                              {childItems.length > 0 && (
                                <div className="p-3 bg-gray-50 space-y-2">
                                  <div className="text-xs font-semibold text-gray-600 mb-2 flex items-center">
                                    <i className="bi bi-arrow-return-right mr-1"></i>
                                    Child Menus ({childItems.length})
                                  </div>
                                  {childItems.map(childItem => (
                                    <div key={`child-${childItem.id}-${childItem.name}-${childItem.parent_id}`} className="bg-white border border-gray-200 rounded-lg p-3 hover:border-indigo-300 hover:shadow-sm transition-all ml-4">
                                      <div className="flex items-center">
                                        <i className="bi bi-arrow-return-right mr-3 text-gray-400"></i>
                                        <div className="p-2 bg-gray-100 rounded-lg mr-3">
                                          <i className={`${childItem.icon} text-gray-600 text-lg`}></i>
                                        </div>
                                        <div className="flex-1">
                                          <div className="text-base font-medium text-gray-800">{childItem.name}</div>
                                          <div className="flex flex-wrap gap-2 mt-1 text-xs text-gray-500">
                                            <span><i className="bi bi-link-45deg mr-1"></i>{childItem.path}</span>
                                            <span><i className="bi bi-sort-numeric-down mr-1"></i>Order: {childItem.sort_order}</span>
                                            {childItem.file_name && <span><i className="bi bi-file-code mr-1"></i>{childItem.file_name}</span>}
                                          </div>
                                        </div>
                                        <span className={`px-3 py-1 ${childItem.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} text-xs font-semibold rounded-full mr-3`}>
                                          {childItem.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                        <button
                                          onClick={() => {
                                            console.log('🖊️ Editing child item:', childItem);
                                            console.log('🔍 Before edit - Total items:', permissionMatrix.menuItems.length);
                                            console.log('🔍 Before edit - Parent exists:', permissionMatrix.menuItems.some(item => item.id === childItem.parent_id));
                                            handleEditMenu(childItem);
                                          }}
                                          className="px-3 py-2 bg-gray-500 hover:bg-gray-600 text-white font-medium rounded-lg transition-all"
                                          title="Edit Menu Item"
                                        >
                                          <i className="bi bi-pencil mr-1"></i>Edit
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        });
                      })()}
                    </div>

                    {/* Show orphaned items (items with parent_id that doesn't exist) */}
                    {(() => {
                      const orphanedItems = permissionMatrix.menuItems.filter(item =>
                        item.parent_id && !permissionMatrix.menuItems.some(parent => parent.id === item.parent_id)
                      );

                      if (orphanedItems.length > 0) {
                        return (
                          <div className="mt-4 bg-amber-50 border-2 border-amber-300 rounded-xl p-5">
                            <div className="flex items-start mb-4">
                              <div className="p-2 bg-amber-500 rounded-lg mr-3">
                                <i className="bi bi-exclamation-triangle text-white text-xl"></i>
                              </div>
                              <div>
                                <h5 className="text-lg font-bold text-amber-900">Orphaned Menu Items</h5>
                                <p className="text-sm text-amber-800 mt-1">The following items have invalid parent references:</p>
                              </div>
                            </div>
                            <div className="space-y-2">
                              {orphanedItems.map(item => (
                                <div key={item.id} className="bg-white border border-amber-200 rounded-lg p-3 flex items-center justify-between">
                                  <div>
                                    <span className="font-bold text-gray-800">{item.name}</span>
                                    <span className="text-sm text-gray-600 ml-2">(Parent ID: {item.parent_id})</span>
                                  </div>
                                  <button
                                    onClick={() => handleEditMenu(item)}
                                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-lg transition-all"
                                    title="Fix this menu item"
                                  >
                                    <i className="bi bi-pencil mr-1"></i> Fix
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="row g-4">
              <div className="col-md-6">
                <div className="mp-professional-table">
                  <div className="mp-card-body">
                    <h6 className="mp-card-title">
                      <i className="bi bi-database me-2"></i>
                      System Statistics
                    </h6>
                    <div className="row g-3">
                      <div className="col-6">
                        <div className="mp-stats-card">
                          <div className="mp-stats-number mp-text-primary">{permissionMatrix.menuItems.length}</div>
                          <div className="mp-stats-label">Total Menus</div>
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="mp-stats-card">
                          <div className="mp-stats-number mp-text-success">{permissionMatrix.roles.length}</div>
                          <div className="mp-stats-label">Total Roles</div>
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="mp-stats-card">
                          <div className="mp-stats-number text-info">
                            {permissionMatrix.menuItems.filter(item => !item.parent_id).length}
                          </div>
                          <div className="mp-stats-label">Root Menus</div>
                        </div>
                      </div>
                      <div className="col-6">
                        <div className="mp-stats-card">
                          <div className="mp-stats-number text-warning">
                            {permissionMatrix.menuItems.filter(item => item.parent_id).length}
                          </div>
                          <div className="mp-stats-label">Sub Menus</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-md-6">
                <div className="mp-professional-table">
                  <div className="mp-card-body">
                    <h6 className="mp-card-title">
                      <i className="bi bi-tools me-2"></i>
                      Quick Actions
                    </h6>
                    <div className="d-grid gap-2">
                      <button
                        className="btn btn-outline-primary"
                        onClick={fetchPermissionMatrix}
                      >
                        <i className="bi bi-arrow-clockwise me-2"></i>
                        Refresh All Data
                      </button>
                      <button
                        className="btn btn-outline-success"
                        onClick={() => setShowAddMenuForm(true)}
                      >
                        <i className="bi bi-plus-circle me-2"></i>
                        Add New Menu Item
                      </button>
                      <button
                        className="btn btn-outline-info"
                        onClick={() => setActiveTab('menu-tree')}
                      >
                        <i className="bi bi-diagram-3 me-2"></i>
                        View Menu Structure
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-12">
                <div className="mp-info-card">
                  <div className="mp-card-body">
                    <h6 className="mp-card-title">
                      <i className="bi bi-info-circle me-2"></i>
                      System Information
                    </h6>
                    <div className="row">
                      <div className="col-md-3">
                        <strong>Menu Permission System</strong>
                        <p className="small text-muted">
                          Manage role-based access control for menu items. Control who can view, create, edit, and delete content.
                        </p>
                      </div>
                      <div className="col-md-3">
                        <strong>Hierarchical Menus</strong>
                        <p className="small text-muted">
                          Support for parent-child menu relationships with unlimited nesting levels and custom sorting.
                        </p>
                      </div>
                      <div className="col-md-3">
                        <strong>Dynamic Routing</strong>
                        <p className="small text-muted">
                          Flexible path configuration supporting absolute, relative, and custom routing patterns.
                        </p>
                      </div>
                      <div className="col-md-3">
                        <strong>Responsive Design</strong>
                        <p className="small text-muted">
                          Fully responsive layout that adapts to all screen sizes. Works seamlessly with sidebar navigation.
                        </p>
                        <div className="mt-2">
                          <small className="text-muted">
                            <strong>Screen Width:</strong> {window.innerWidth}px<br/>
                            <strong>Theme:</strong> {currentTheme?.displayName || 'Light'}<br/>
                            <strong>Layout:</strong> Enterprise-grade
                          </small>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* End dashboard-content */}
        
        </div>
        {/* End Main Content Container */}
      </div>
      {/* End Scrollable Content Area */}
    </div>
  );
};

export default MenuPermissions;
