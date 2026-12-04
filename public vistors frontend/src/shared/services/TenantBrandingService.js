/**
 * Dynamic Tenant Branding Service
 * Handles real-time tenant branding and theme application
 * Ethiopian IT Park Corporation - VMMS v4.0
 */

class TenantBrandingService {
  constructor() {
    this.currentBranding = null;
    this.defaultBranding = {
      primary_color: '#0C7C92',
      secondary_color: '#6EC9C4',
      accent_color: '#16284F',
      logo_url: '',
      theme: 'ethiopian-it-park',
      custom_css: '',
      tenant_name: 'Ethiopian IT Park'
    };
    this.styleElement = null;
    this.observers = [];
  }

  /**
   * Initialize branding service
   */
  init() {
    this.createStyleElement();
    this.loadDefaultBranding();
    return this;
  }

  /**
   * Create dynamic style element for tenant branding
   */
  createStyleElement() {
    if (this.styleElement) {
      this.styleElement.remove();
    }
    
    this.styleElement = document.createElement('style');
    this.styleElement.id = 'tenant-branding-styles';
    document.head.appendChild(this.styleElement);
  }

  /**
   * Load default Ethiopian IT Park branding
   */
  loadDefaultBranding() {
    this.applyBranding(this.defaultBranding);
  }

  /**
   * Apply tenant branding dynamically
   * @param {Object} branding - Tenant branding configuration
   */
  applyBranding(branding) {
    if (!branding) {
      branding = this.defaultBranding;
    }

    this.currentBranding = { ...this.defaultBranding, ...branding };
    
    // Generate CSS variables and styles
    const css = this.generateBrandingCSS(this.currentBranding);
    
    // Apply styles
    if (this.styleElement) {
      this.styleElement.textContent = css;
    }

    // Update document properties
    this.updateDocumentProperties(this.currentBranding);
    
    // Notify observers
    this.notifyObservers(this.currentBranding);
    
    // Store in localStorage for persistence
    localStorage.setItem('tenant_branding', JSON.stringify(this.currentBranding));
  }

  /**
   * Generate CSS from branding configuration
   * @param {Object} branding - Branding configuration
   * @returns {string} Generated CSS
   */
  generateBrandingCSS(branding) {
    return `
      :root {
        --tenant-primary: ${branding.primary_color};
        --tenant-secondary: ${branding.secondary_color};
        --tenant-accent: ${branding.accent_color};
        --tenant-primary-rgb: ${this.hexToRgb(branding.primary_color)};
        --tenant-secondary-rgb: ${this.hexToRgb(branding.secondary_color)};
        --tenant-accent-rgb: ${this.hexToRgb(branding.accent_color)};
      }

      /* Bootstrap color overrides */
      .btn-primary {
        background-color: var(--tenant-primary) !important;
        border-color: var(--tenant-primary) !important;
      }
      
      .btn-primary:hover {
        background-color: ${this.darkenColor(branding.primary_color, 10)} !important;
        border-color: ${this.darkenColor(branding.primary_color, 10)} !important;
      }
      
      .btn-outline-primary {
        color: var(--tenant-primary) !important;
        border-color: var(--tenant-primary) !important;
      }
      
      .btn-outline-primary:hover {
        background-color: var(--tenant-primary) !important;
        border-color: var(--tenant-primary) !important;
      }

      .text-primary {
        color: var(--tenant-primary) !important;
      }

      .bg-primary {
        background-color: var(--tenant-primary) !important;
      }

      .border-primary {
        border-color: var(--tenant-primary) !important;
      }

      /* Progress bars */
      .progress-bar {
        background-color: var(--tenant-primary) !important;
      }

      /* Links */
      a {
        color: var(--tenant-primary);
      }
      
      a:hover {
        color: ${this.darkenColor(branding.primary_color, 15)};
      }

      /* Form controls focus */
      .form-control:focus,
      .form-select:focus {
        border-color: var(--tenant-primary);
        box-shadow: 0 0 0 0.25rem rgba(var(--tenant-primary-rgb), 0.25);
      }

      /* Navigation */
      .navbar-brand {
        color: var(--tenant-primary) !important;
      }

      /* Sidebar active items */
      .sidebar .nav-link.active {
        background-color: rgba(var(--tenant-primary-rgb), 0.1) !important;
        color: var(--tenant-primary) !important;
      }

      /* Cards with tenant branding */
      .card.tenant-branded {
        border-left: 4px solid var(--tenant-primary);
      }

      .card.tenant-branded .card-header {
        background-color: rgba(var(--tenant-primary-rgb), 0.05);
        border-bottom-color: rgba(var(--tenant-primary-rgb), 0.2);
      }

      /* Badges */
      .badge.tenant-primary {
        background-color: var(--tenant-primary) !important;
      }

      .badge.tenant-secondary {
        background-color: var(--tenant-secondary) !important;
      }

      /* Custom tenant styles */
      ${branding.custom_css || ''}
    `;
  }

  /**
   * Update document properties for branding
   * @param {Object} branding - Branding configuration
   */
  updateDocumentProperties(branding) {
    // Update page title if tenant name is provided
    if (branding.tenant_name && branding.tenant_name !== 'Ethiopian IT Park') {
      const originalTitle = document.title.replace(/ - .*$/, '');
      document.title = `${originalTitle} - ${branding.tenant_name}`;
    }

    // Update favicon if provided
    if (branding.favicon_url) {
      let favicon = document.querySelector('link[rel="icon"]');
      if (!favicon) {
        favicon = document.createElement('link');
        favicon.rel = 'icon';
        document.head.appendChild(favicon);
      }
      favicon.href = branding.favicon_url;
    }

    // Update meta theme color
    let themeColor = document.querySelector('meta[name="theme-color"]');
    if (!themeColor) {
      themeColor = document.createElement('meta');
      themeColor.name = 'theme-color';
      document.head.appendChild(themeColor);
    }
    themeColor.content = branding.primary_color;
  }

  /**
   * Load tenant branding from API
   * @param {string} tenantId - Tenant ID
   */
  async loadTenantBranding(tenantId) {
    try {
      const response = await fetch(`/api/tenants/${tenantId}/branding`);
      const result = await response.json();
      
      if (result.success) {
        this.applyBranding(result.data);
        return result.data;
      } else {
        console.warn('Failed to load tenant branding, using default');
        this.loadDefaultBranding();
        return this.defaultBranding;
      }
    } catch (error) {
      console.error('Error loading tenant branding:', error);
      this.loadDefaultBranding();
      return this.defaultBranding;
    }
  }

  /**
   * Save tenant branding to API
   * @param {string} tenantId - Tenant ID
   * @param {Object} branding - Branding configuration
   */
  async saveTenantBranding(tenantId, branding) {
    try {
      const response = await fetch(`/api/tenants/${tenantId}/branding`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(branding)
      });
      
      const result = await response.json();
      
      if (result.success) {
        this.applyBranding(branding);
        return true;
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error('Error saving tenant branding:', error);
      throw error;
    }
  }

  /**
   * Get current branding configuration
   * @returns {Object} Current branding
   */
  getCurrentBranding() {
    return this.currentBranding || this.defaultBranding;
  }

  /**
   * Reset to default branding
   */
  resetToDefault() {
    this.applyBranding(this.defaultBranding);
  }

  /**
   * Subscribe to branding changes
   * @param {Function} callback - Callback function
   */
  subscribe(callback) {
    this.observers.push(callback);
    return () => {
      this.observers = this.observers.filter(obs => obs !== callback);
    };
  }

  /**
   * Notify observers of branding changes
   * @param {Object} branding - New branding configuration
   */
  notifyObservers(branding) {
    this.observers.forEach(callback => {
      try {
        callback(branding);
      } catch (error) {
        console.error('Error in branding observer:', error);
      }
    });
  }

  /**
   * Convert hex color to RGB values
   * @param {string} hex - Hex color
   * @returns {string} RGB values
   */
  hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? 
      `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : 
      '0, 0, 0';
  }

  /**
   * Darken a color by percentage
   * @param {string} color - Hex color
   * @param {number} percent - Percentage to darken
   * @returns {string} Darkened hex color
   */
  darkenColor(color, percent) {
    const num = parseInt(color.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) - amt;
    const G = (num >> 8 & 0x00FF) - amt;
    const B = (num & 0x0000FF) - amt;
    return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
  }

  /**
   * Lighten a color by percentage
   * @param {string} color - Hex color
   * @param {number} percent - Percentage to lighten
   * @returns {string} Lightened hex color
   */
  lightenColor(color, percent) {
    const num = parseInt(color.replace("#", ""), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
  }

  /**
   * Generate complementary color
   * @param {string} color - Hex color
   * @returns {string} Complementary hex color
   */
  getComplementaryColor(color) {
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    
    const compR = 255 - r;
    const compG = 255 - g;
    const compB = 255 - b;
    
    return `#${compR.toString(16).padStart(2, '0')}${compG.toString(16).padStart(2, '0')}${compB.toString(16).padStart(2, '0')}`;
  }

  /**
   * Check if color is light or dark
   * @param {string} color - Hex color
   * @returns {boolean} True if light, false if dark
   */
  isLightColor(color) {
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    
    const brightness = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return brightness > 155;
  }

  /**
   * Generate color palette from primary color
   * @param {string} primaryColor - Primary hex color
   * @returns {Object} Color palette
   */
  generateColorPalette(primaryColor) {
    return {
      primary: primaryColor,
      secondary: this.lightenColor(primaryColor, 20),
      accent: this.darkenColor(primaryColor, 15),
      light: this.lightenColor(primaryColor, 40),
      dark: this.darkenColor(primaryColor, 30),
      complementary: this.getComplementaryColor(primaryColor)
    };
  }

  /**
   * Cleanup service
   */
  destroy() {
    if (this.styleElement) {
      this.styleElement.remove();
      this.styleElement = null;
    }
    this.observers = [];
    this.currentBranding = null;
  }
}

// Create singleton instance
const tenantBrandingService = new TenantBrandingService().init();

export default tenantBrandingService;
