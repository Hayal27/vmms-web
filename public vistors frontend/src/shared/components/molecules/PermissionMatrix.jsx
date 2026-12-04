/**
 * PermissionMatrix - Advanced permission matrix with filtering, grouping, and bulk operations
 * Atomic Design: Molecule Component
 */
import React, { useState, useEffect, useMemo } from 'react';
import PermissionToggle from '../atoms/PermissionToggle';
import StatusBadge from '../atoms/StatusBadge';
import { ConfigManager } from '../../../core/config/SystemConfig';

const PermissionMatrix = ({
  menuItems = [],
  roles = [],
  permissions = [],
  selectedRole = null,
  onPermissionChange = () => {},
  onBulkChange = () => {},
  loading = false,
  className = ''
}) => {
  // State management
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
  const [filterConfig, setFilterConfig] = useState({ status: 'all', parent: 'all' });
  const [groupBy, setGroupBy] = useState('none');
  const [expandedGroups, setExpandedGroups] = useState(new Set());

  // Configuration
  const bulkOpsEnabled = ConfigManager.get('features.bulkOperations', true);
  const smartFilteringEnabled = ConfigManager.get('features.smartFiltering', true);
  const conflictDetectionEnabled = ConfigManager.get('features.conflictDetection', true);

  // Helper functions
  const hasPermission = (roleId, menuItemId) => {
    return permissions.some(p => 
      p.role_id === roleId && 
      p.menu_item_id === menuItemId && 
      p.has_access
    );
  };

  const getParentItem = (parentId) => {
    return menuItems.find(item => item.id === parentId);
  };

  const detectConflicts = (menuItem) => {
    if (!conflictDetectionEnabled) return [];
    
    const conflicts = [];
    const hasAccess = hasPermission(selectedRole, menuItem.id);
    
    // Check parent-child conflicts
    if (menuItem.parent_id) {
      const parentHasAccess = hasPermission(selectedRole, menuItem.parent_id);
      if (hasAccess && !parentHasAccess) {
        conflicts.push({
          type: 'parent_access',
          message: 'Child has access but parent does not'
        });
      }
    }

    // Check child conflicts
    const children = menuItems.filter(item => item.parent_id === menuItem.id);
    children.forEach(child => {
      const childHasAccess = hasPermission(selectedRole, child.id);
      if (!hasAccess && childHasAccess) {
        conflicts.push({
          type: 'child_access',
          message: `Child "${child.name}" has access but parent does not`
        });
      }
    });

    return conflicts;
  };

  // Filtered and sorted menu items
  const processedMenuItems = useMemo(() => {
    let filtered = [...menuItems];

    // Apply search filter
    if (searchTerm && smartFilteringEnabled) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(search) ||
        item.path.toLowerCase().includes(search) ||
        (item.icon && item.icon.toLowerCase().includes(search))
      );
    }

    // Apply status filter
    if (filterConfig.status !== 'all') {
      filtered = filtered.filter(item => {
        if (filterConfig.status === 'active') return item.is_active;
        if (filterConfig.status === 'inactive') return !item.is_active;
        return true;
      });
    }

    // Apply parent filter
    if (filterConfig.parent !== 'all') {
      if (filterConfig.parent === 'root') {
        filtered = filtered.filter(item => !item.parent_id);
      } else if (filterConfig.parent === 'child') {
        filtered = filtered.filter(item => item.parent_id);
      }
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];

      // Handle special cases
      if (sortConfig.key === 'parent') {
        const aParent = getParentItem(a.parent_id);
        const bParent = getParentItem(b.parent_id);
        aValue = aParent ? aParent.name : '';
        bValue = bParent ? bParent.name : '';
      }

      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [menuItems, searchTerm, filterConfig, sortConfig, smartFilteringEnabled]);

  // Grouped menu items
  const groupedMenuItems = useMemo(() => {
    if (groupBy === 'none') {
      return { 'All Items': processedMenuItems };
    }

    const groups = {};

    processedMenuItems.forEach(item => {
      let groupKey = 'Ungrouped';

      switch (groupBy) {
        case 'parent':
          if (item.parent_id) {
            const parent = getParentItem(item.parent_id);
            groupKey = parent ? parent.name : 'Unknown Parent';
          } else {
            groupKey = 'Root Items';
          }
          break;
        case 'status':
          groupKey = item.is_active ? 'Active' : 'Inactive';
          break;
        case 'access':
          groupKey = hasPermission(selectedRole, item.id) ? 'Has Access' : 'No Access';
          break;
        default:
          groupKey = 'All Items';
      }

      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(item);
    });

    return groups;
  }, [processedMenuItems, groupBy, selectedRole, permissions]);

  // Bulk operations
  const handleSelectAll = () => {
    if (selectedItems.size === processedMenuItems.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(processedMenuItems.map(item => item.id)));
    }
  };

  const handleItemSelect = (itemId) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(itemId)) {
      newSelected.delete(itemId);
    } else {
      newSelected.add(itemId);
    }
    setSelectedItems(newSelected);
  };

  const handleBulkPermissionChange = (hasAccess) => {
    if (selectedItems.size === 0) return;
    
    const updates = Array.from(selectedItems).map(itemId => ({
      role_id: selectedRole,
      menu_item_id: itemId,
      has_access: hasAccess
    }));

    onBulkChange(updates);
    setSelectedItems(new Set());
  };

  // Sort handler
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // Group toggle
  const toggleGroup = (groupName) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(groupName)) {
      newExpanded.delete(groupName);
    } else {
      newExpanded.add(groupName);
    }
    setExpandedGroups(newExpanded);
  };

  // Initialize expanded groups
  useEffect(() => {
    setExpandedGroups(new Set(Object.keys(groupedMenuItems)));
  }, [groupedMenuItems]);

  if (!selectedRole) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
          <i className="bi bi-person-gear text-2xl text-gray-400"></i>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Role</h3>
        <p className="text-gray-500">Choose a role to view and manage its permissions</p>
      </div>
    );
  }

  const selectedRoleName = roles.find(r => r.id == selectedRole)?.role_name || 'Unknown Role';

  return (
    <div className={`permission-matrix ${className}`}>
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <i className="bi bi-shield-check text-blue-600 mr-2"></i>
              Permission Matrix - {selectedRoleName}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Manage access permissions for menu items and system features
            </p>
          </div>
          
          {bulkOpsEnabled && selectedItems.size > 0 && (
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                {selectedItems.size} selected
              </span>
              <button
                onClick={() => handleBulkPermissionChange(true)}
                className="px-3 py-1.5 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
              >
                Grant Access
              </button>
              <button
                onClick={() => handleBulkPermissionChange(false)}
                className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition-colors"
              >
                Revoke Access
              </button>
            </div>
          )}
        </div>

        {/* Filters and Controls */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          {smartFilteringEnabled && (
            <div className="relative">
              <i className="bi bi-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
              <input
                type="text"
                placeholder="Search menu items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          )}

          {/* Status Filter */}
          <select
            value={filterConfig.status}
            onChange={(e) => setFilterConfig(prev => ({ ...prev, status: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>

          {/* Parent Filter */}
          <select
            value={filterConfig.parent}
            onChange={(e) => setFilterConfig(prev => ({ ...prev, parent: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Items</option>
            <option value="root">Root Items</option>
            <option value="child">Child Items</option>
          </select>

          {/* Group By */}
          <select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="none">No Grouping</option>
            <option value="parent">Group by Parent</option>
            <option value="status">Group by Status</option>
            <option value="access">Group by Access</option>
          </select>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {bulkOpsEnabled && (
                  <th className="px-6 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selectedItems.size === processedMenuItems.length && processedMenuItems.length > 0}
                      onChange={handleSelectAll}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                )}
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Menu Item</span>
                    {sortConfig.key === 'name' && (
                      <i className={`bi bi-chevron-${sortConfig.direction === 'asc' ? 'up' : 'down'}`}></i>
                    )}
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('path')}
                >
                  <div className="flex items-center space-x-1">
                    <span>Path</span>
                    {sortConfig.key === 'path' && (
                      <i className={`bi bi-chevron-${sortConfig.direction === 'asc' ? 'up' : 'down'}`}></i>
                    )}
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Parent
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Access
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                {conflictDetectionEnabled && (
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Conflicts
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Object.entries(groupedMenuItems).map(([groupName, items]) => (
                <React.Fragment key={groupName}>
                  {groupBy !== 'none' && (
                    <tr className="bg-gray-50">
                      <td colSpan={bulkOpsEnabled ? 7 : 6} className="px-6 py-3">
                        <button
                          onClick={() => toggleGroup(groupName)}
                          className="flex items-center space-x-2 text-sm font-medium text-gray-700 hover:text-gray-900"
                        >
                          <i className={`bi bi-chevron-${expandedGroups.has(groupName) ? 'down' : 'right'}`}></i>
                          <span>{groupName}</span>
                          <span className="text-gray-500">({items.length})</span>
                        </button>
                      </td>
                    </tr>
                  )}
                  
                  {(groupBy === 'none' || expandedGroups.has(groupName)) && items.map((menuItem) => {
                    const hasAccess = hasPermission(selectedRole, menuItem.id);
                    const parentItem = getParentItem(menuItem.parent_id);
                    const conflicts = detectConflicts(menuItem);
                    const isSelected = selectedItems.has(menuItem.id);

                    return (
                      <tr 
                        key={menuItem.id}
                        className={`hover:bg-gray-50 ${isSelected ? 'bg-blue-50' : ''}`}
                      >
                        {bulkOpsEnabled && (
                          <td className="px-6 py-4">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleItemSelect(menuItem.id)}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                          </td>
                        )}
                        
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                              <i className={`${menuItem.icon || 'bi bi-circle'} text-gray-600`}></i>
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {menuItem.name}
                              </div>
                              {menuItem.parent_id && (
                                <div className="text-xs text-gray-500">
                                  Child of {parentItem?.name || 'Unknown'}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        
                        <td className="px-6 py-4">
                          <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                            {menuItem.path}
                          </code>
                        </td>
                        
                        <td className="px-6 py-4">
                          {parentItem && (
                            <span className="text-sm text-gray-600">
                              {parentItem.name}
                            </span>
                          )}
                        </td>
                        
                        <td className="px-6 py-4 text-center">
                          <PermissionToggle
                            isEnabled={hasAccess}
                            onChange={(newValue) => onPermissionChange(selectedRole, menuItem.id, newValue)}
                            size="sm"
                            variant={conflicts.length > 0 ? 'warning' : 'default'}
                          />
                        </td>
                        
                        <td className="px-6 py-4 text-center">
                          <StatusBadge
                            status={menuItem.is_active ? 'active' : 'inactive'}
                            size="sm"
                          />
                        </td>
                        
                        {conflictDetectionEnabled && (
                          <td className="px-6 py-4 text-center">
                            {conflicts.length > 0 && (
                              <div className="relative group">
                                <StatusBadge
                                  status="warning"
                                  size="sm"
                                  icon="exclamation-triangle"
                                />
                                <div className="absolute z-10 invisible group-hover:visible bg-black text-white text-xs rounded py-1 px-2 -top-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap">
                                  {conflicts[0].message}
                                </div>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Empty State */}
        {processedMenuItems.length === 0 && (
          <div className="text-center py-12">
            <i className="bi bi-search text-4xl text-gray-300 mb-4"></i>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No menu items found</h3>
            <p className="text-gray-500">Try adjusting your search or filter criteria</p>
          </div>
        )}
      </div>

      {/* Summary */}
      <div className="mt-6 bg-gray-50 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-gray-900">{processedMenuItems.length}</div>
            <div className="text-sm text-gray-600">Total Items</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-green-600">
              {processedMenuItems.filter(item => hasPermission(selectedRole, item.id)).length}
            </div>
            <div className="text-sm text-gray-600">With Access</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-red-600">
              {processedMenuItems.filter(item => !hasPermission(selectedRole, item.id)).length}
            </div>
            <div className="text-sm text-gray-600">No Access</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-600">
              {processedMenuItems.filter(item => item.is_active).length}
            </div>
            <div className="text-sm text-gray-600">Active Items</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PermissionMatrix;
