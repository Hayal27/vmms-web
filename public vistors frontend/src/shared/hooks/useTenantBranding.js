import { useState, useEffect, useCallback } from 'react';
import tenantBrandingService from '../services/TenantBrandingService';

/**
 * Custom hook for tenant branding management
 * Provides reactive access to tenant branding state and operations
 */
export const useTenantBranding = (tenantId = null) => {
  const [branding, setBranding] = useState(tenantBrandingService.getCurrentBranding());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Subscribe to branding changes
  useEffect(() => {
    const unsubscribe = tenantBrandingService.subscribe((newBranding) => {
      setBranding(newBranding);
    });

    return unsubscribe;
  }, []);

  // Load tenant branding when tenantId changes
  useEffect(() => {
    if (tenantId) {
      loadTenantBranding(tenantId);
    }
  }, [tenantId]);

  const loadTenantBranding = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    
    try {
      const brandingData = await tenantBrandingService.loadTenantBranding(id);
      setBranding(brandingData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const saveBranding = useCallback(async (id, brandingData) => {
    setLoading(true);
    setError(null);
    
    try {
      await tenantBrandingService.saveTenantBranding(id, brandingData);
      setBranding(brandingData);
      return true;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const applyBranding = useCallback((brandingData) => {
    tenantBrandingService.applyBranding(brandingData);
  }, []);

  const resetToDefault = useCallback(() => {
    tenantBrandingService.resetToDefault();
  }, []);

  const generatePalette = useCallback((primaryColor) => {
    return tenantBrandingService.generateColorPalette(primaryColor);
  }, []);

  return {
    branding,
    loading,
    error,
    loadTenantBranding,
    saveBranding,
    applyBranding,
    resetToDefault,
    generatePalette,
    isLightColor: tenantBrandingService.isLightColor.bind(tenantBrandingService),
    darkenColor: tenantBrandingService.darkenColor.bind(tenantBrandingService),
    lightenColor: tenantBrandingService.lightenColor.bind(tenantBrandingService)
  };
};
