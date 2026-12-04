/**
 * Enterprise-Grade Centralized Configuration System Bridge
 * 
 * This file provides backward compatibility with the legacy configuration
 * while redirecting to the new Infrastructure layer configuration.
 * 
 * @deprecated This file bridges to the new Infrastructure layer
 * @see src/infrastructure/configuration/index.js
 * @author VMMS Development Team
 * @version 4.0.0
 */

// Import the centralized SystemConfig
import { SystemConfig, ConfigManager } from './SystemConfig.js';

// Export the centralized configuration as default for backward compatibility
export default SystemConfig;

// Legacy exports for backward compatibility
export const AppInfo = SystemConfig.app;
export const ApiConfig = SystemConfig.api;
export const SecurityConfig = SystemConfig.security;
export const ThemeConfig = SystemConfig.ui.theme;
export const UIConfig = SystemConfig.ui;
export const FeatureFlags = SystemConfig.features;
export const PerformanceConfig = SystemConfig.performance;
export const LoggingConfig = { level: SystemConfig.environment.logLevel };

// Export configuration utilities
export { ConfigManager };
