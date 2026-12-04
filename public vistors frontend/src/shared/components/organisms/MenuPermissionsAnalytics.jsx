/**
 * MenuPermissionsAnalytics - Real-time analytics and insights panel
 * Atomic Design: Organism Component
 */
import React, { useState, useEffect } from 'react';
import StatusBadge from '../atoms/StatusBadge';
import { ConfigManager } from '../../../core/config/SystemConfig';

const MenuPermissionsAnalytics = ({
  menuItems = [],
  roles = [],
  permissions = [],
  selectedRole = null,
  className = ''
}) => {
  const [analytics, setAnalytics] = useState({
    totalPermissions: 0,
    activePermissions: 0,
    roleDistribution: [],
    accessPatterns: [],
    securityScore: 0,
    recommendations: []
  });

  // Configuration
  const analyticsEnabled = ConfigManager.get('features.analytics', true);
  const realTimeUpdates = ConfigManager.get('features.analytics.realTimeUpdates', true);

  // Calculate analytics
  useEffect(() => {
    if (!analyticsEnabled) return;

    const calculateAnalytics = () => {
      // Basic metrics
      const totalPermissions = permissions.length;
      const activePermissions = permissions.filter(p => p.has_access).length;

      // Role distribution
      const roleDistribution = roles.map(role => {
        const rolePermissions = permissions.filter(p => p.role_id === role.id);
        const activeRolePermissions = rolePermissions.filter(p => p.has_access);
        
        return {
          roleId: role.id,
          roleName: role.role_name,
          totalPermissions: rolePermissions.length,
          activePermissions: activeRolePermissions.length,
          percentage: rolePermissions.length > 0 
            ? Math.round((activeRolePermissions.length / rolePermissions.length) * 100)
            : 0
        };
      });

      // Access patterns
      const accessPatterns = menuItems.map(item => {
        const itemPermissions = permissions.filter(p => p.menu_item_id === item.id);
        const activeItemPermissions = itemPermissions.filter(p => p.has_access);
        
        return {
          itemId: item.id,
          itemName: item.name,
          itemPath: item.path,
          totalRoles: itemPermissions.length,
          accessibleRoles: activeItemPermissions.length,
          accessPercentage: itemPermissions.length > 0
            ? Math.round((activeItemPermissions.length / itemPermissions.length) * 100)
            : 0
        };
      }).sort((a, b) => b.accessPercentage - a.accessPercentage);

      // Security score calculation
      const securityScore = calculateSecurityScore(roleDistribution, accessPatterns);

      // Generate recommendations
      const recommendations = generateRecommendations(roleDistribution, accessPatterns);

      setAnalytics({
        totalPermissions,
        activePermissions,
        roleDistribution,
        accessPatterns,
        securityScore,
        recommendations
      });
    };

    calculateAnalytics();
  }, [menuItems, roles, permissions, analyticsEnabled]);

  // Calculate security score
  const calculateSecurityScore = (roleDistribution, accessPatterns) => {
    let score = 100;

    // Deduct points for overly permissive roles
    roleDistribution.forEach(role => {
      if (role.percentage > 80) {
        score -= 10; // High access roles
      }
    });

    // Deduct points for widely accessible items
    accessPatterns.forEach(pattern => {
      if (pattern.accessPercentage > 90) {
        score -= 5; // Widely accessible items
      }
    });

    // Deduct points for unused permissions
    const unusedItems = accessPatterns.filter(p => p.accessPercentage === 0);
    score -= Math.min(unusedItems.length * 2, 20);

    return Math.max(score, 0);
  };

  // Generate smart recommendations
  const generateRecommendations = (roleDistribution, accessPatterns) => {
    const recommendations = [];

    // Check for overly permissive roles
    roleDistribution.forEach(role => {
      if (role.percentage > 85) {
        recommendations.push({
          type: 'warning',
          title: 'Overly Permissive Role',
          message: `Role "${role.roleName}" has access to ${role.percentage}% of menu items. Consider reviewing permissions.`,
          action: 'review_role',
          roleId: role.roleId
        });
      }
    });

    // Check for unused menu items
    const unusedItems = accessPatterns.filter(p => p.accessPercentage === 0);
    if (unusedItems.length > 0) {
      recommendations.push({
        type: 'info',
        title: 'Unused Menu Items',
        message: `${unusedItems.length} menu items have no role access. Consider removing or assigning permissions.`,
        action: 'review_unused',
        items: unusedItems.slice(0, 3)
      });
    }

    // Check for widely accessible items
    const widelyAccessible = accessPatterns.filter(p => p.accessPercentage > 90);
    if (widelyAccessible.length > 0) {
      recommendations.push({
        type: 'warning',
        title: 'Widely Accessible Items',
        message: `${widelyAccessible.length} menu items are accessible to most roles. Verify if this is intended.`,
        action: 'review_access',
        items: widelyAccessible.slice(0, 3)
      });
    }

    // Check for roles with minimal access
    const restrictedRoles = roleDistribution.filter(r => r.percentage < 20 && r.totalPermissions > 0);
    if (restrictedRoles.length > 0) {
      recommendations.push({
        type: 'info',
        title: 'Restricted Roles',
        message: `${restrictedRoles.length} roles have limited access. Ensure they have necessary permissions.`,
        action: 'review_restricted',
        roles: restrictedRoles
      });
    }

    return recommendations.slice(0, 5); // Limit to 5 recommendations
  };

  if (!analyticsEnabled) {
    return null;
  }

  const getSecurityScoreColor = (score) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getSecurityScoreStatus = (score) => {
    if (score >= 80) return 'success';
    if (score >= 60) return 'warning';
    return 'error';
  };

  return (
    <div className={`menu-permissions-analytics ${className}`}>
      {/* Analytics Header */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <i className="bi bi-graph-up text-blue-600 mr-2"></i>
            Permission Analytics
          </h3>
          {realTimeUpdates && (
            <div className="flex items-center text-sm text-gray-500">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
              Real-time
            </div>
          )}
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-gray-900 mb-1">
              {analytics.totalPermissions}
            </div>
            <div className="text-sm text-gray-600">Total Permissions</div>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 mb-1">
              {analytics.activePermissions}
            </div>
            <div className="text-sm text-gray-600">Active Permissions</div>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 mb-1">
              {analytics.totalPermissions > 0 
                ? Math.round((analytics.activePermissions / analytics.totalPermissions) * 100)
                : 0}%
            </div>
            <div className="text-sm text-gray-600">Access Rate</div>
          </div>
          
          <div className="text-center">
            <div className={`text-3xl font-bold mb-1 ${getSecurityScoreColor(analytics.securityScore)}`}>
              {analytics.securityScore}
            </div>
            <div className="text-sm text-gray-600 flex items-center justify-center">
              Security Score
              <StatusBadge 
                status={getSecurityScoreStatus(analytics.securityScore)}
                size="xs"
                className="ml-2"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Role Distribution */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-md font-semibold text-gray-900 mb-4 flex items-center">
            <i className="bi bi-people text-purple-600 mr-2"></i>
            Role Distribution
          </h4>
          
          <div className="space-y-4">
            {analytics.roleDistribution.map((role) => (
              <div key={role.roleId} className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-900">
                      {role.roleName}
                    </span>
                    <span className="text-sm text-gray-600">
                      {role.activePermissions}/{role.totalPermissions}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${
                        role.percentage > 80 ? 'bg-red-500' :
                        role.percentage > 60 ? 'bg-yellow-500' :
                        'bg-green-500'
                      }`}
                      style={{ width: `${role.percentage}%` }}
                    ></div>
                  </div>
                </div>
                <div className="ml-4 text-right">
                  <div className="text-sm font-medium text-gray-900">
                    {role.percentage}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Access Patterns */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-md font-semibold text-gray-900 mb-4 flex items-center">
            <i className="bi bi-bar-chart text-indigo-600 mr-2"></i>
            Access Patterns
          </h4>
          
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {analytics.accessPatterns.slice(0, 8).map((pattern) => (
              <div key={pattern.itemId} className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">
                    {pattern.itemName}
                  </div>
                  <div className="text-xs text-gray-500 truncate">
                    {pattern.itemPath}
                  </div>
                </div>
                <div className="ml-4 flex items-center space-x-2">
                  <div className="text-xs text-gray-600">
                    {pattern.accessibleRoles}/{pattern.totalRoles}
                  </div>
                  <StatusBadge
                    status={
                      pattern.accessPercentage > 80 ? 'warning' :
                      pattern.accessPercentage > 0 ? 'success' :
                      'inactive'
                    }
                    size="xs"
                  >
                    {pattern.accessPercentage}%
                  </StatusBadge>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommendations */}
      {analytics.recommendations.length > 0 && (
        <div className="mt-6 bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-md font-semibold text-gray-900 mb-4 flex items-center">
            <i className="bi bi-lightbulb text-yellow-600 mr-2"></i>
            Smart Recommendations
          </h4>
          
          <div className="space-y-4">
            {analytics.recommendations.map((rec, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border-l-4 ${
                  rec.type === 'warning' ? 'bg-yellow-50 border-yellow-400' :
                  rec.type === 'error' ? 'bg-red-50 border-red-400' :
                  'bg-blue-50 border-blue-400'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h5 className="text-sm font-medium text-gray-900 mb-1">
                      {rec.title}
                    </h5>
                    <p className="text-sm text-gray-700">
                      {rec.message}
                    </p>
                    
                    {/* Additional details */}
                    {rec.items && (
                      <div className="mt-2">
                        <div className="text-xs text-gray-600 mb-1">Affected items:</div>
                        <div className="flex flex-wrap gap-1">
                          {rec.items.map((item, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800"
                            >
                              {item.itemName || item.roleName}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <button className="ml-4 text-sm text-blue-600 hover:text-blue-800 font-medium">
                    Review
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MenuPermissionsAnalytics;
