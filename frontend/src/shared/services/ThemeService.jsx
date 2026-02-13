import React, { createContext, useContext, useEffect, useState } from 'react';
import { PreferencesStorage } from '../../infrastructure/index.js';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Theme configurations
export const themes = {
  light: {
    name: 'light',
    displayName: 'Light',
    icon: 'bi-sun',
    colors: {
      // Background colors - Ethiopian IT Park Theme
      bg: {
        primary: 'bg-white',
        secondary: 'bg-slate-50',
        tertiary: 'bg-slate-100',
        card: 'bg-white',
        overlay: 'bg-white/95',
        backdrop: 'bg-white/98',
        brand: 'bg-[#0C7C92]', // Ethiopian IT Park Teal
        accent: 'bg-[#6EC9C4]'  // Ethiopian IT Park Light Teal
      },
      // Text colors - Ethiopian IT Park Theme
      text: {
        primary: 'text-slate-900',
        secondary: 'text-slate-700',
        tertiary: 'text-slate-600',
        muted: 'text-slate-500',
        inverse: 'text-white',
        brand: 'text-[#0C7C92]',    // Ethiopian IT Park Teal
        accent: 'text-[#6EC9C4]',   // Ethiopian IT Park Light Teal
        navy: 'text-[#16284F]'      // Ethiopian IT Park Navy
      },
      // Border colors
      border: {
        primary: 'border-slate-200',
        secondary: 'border-slate-300',
        light: 'border-slate-100',
        focus: 'border-blue-500'
      },
      // Interactive elements
      interactive: {
        hover: 'hover:bg-slate-100',
        active: 'active:bg-slate-200',
        focus: 'focus:ring-blue-500/20'
      },
      // Status colors
      status: {
        success: 'text-green-600',
        warning: 'text-amber-600',
        error: 'text-red-600',
        info: 'text-blue-600'
      }
    }
  },
  dark: {
    name: 'dark',
    displayName: 'Dark',
    icon: 'bi-moon',
    colors: {
      // Background colors
      bg: {
        primary: 'bg-slate-900',
        secondary: 'bg-slate-800',
        tertiary: 'bg-slate-700',
        card: 'bg-slate-800',
        overlay: 'bg-slate-900/95',
        backdrop: 'bg-slate-900/98'
      },
      // Text colors
      text: {
        primary: 'text-slate-100',
        secondary: 'text-slate-200',
        tertiary: 'text-slate-300',
        muted: 'text-slate-400',
        inverse: 'text-slate-900'
      },
      // Border colors
      border: {
        primary: 'border-slate-700',
        secondary: 'border-slate-600',
        light: 'border-slate-800',
        focus: 'border-blue-400'
      },
      // Interactive elements
      interactive: {
        hover: 'hover:bg-slate-700',
        active: 'active:bg-slate-600',
        focus: 'focus:ring-blue-400/20'
      },
      // Status colors
      status: {
        success: 'text-green-400',
        warning: 'text-amber-400',
        error: 'text-red-400',
        info: 'text-blue-400'
      }
    }
  },
  blue: {
    name: 'blue',
    displayName: 'Ocean Blue',
    icon: 'bi-droplet',
    colors: {
      // Background colors
      bg: {
        primary: 'bg-blue-50',
        secondary: 'bg-blue-100',
        tertiary: 'bg-blue-200',
        card: 'bg-white',
        overlay: 'bg-blue-50/95',
        backdrop: 'bg-blue-50/98'
      },
      // Text colors
      text: {
        primary: 'text-blue-900',
        secondary: 'text-blue-800',
        tertiary: 'text-blue-700',
        muted: 'text-blue-600',
        inverse: 'text-white'
      },
      // Border colors
      border: {
        primary: 'border-blue-200',
        secondary: 'border-blue-300',
        light: 'border-blue-100',
        focus: 'border-blue-500'
      },
      // Interactive elements
      interactive: {
        hover: 'hover:bg-blue-100',
        active: 'active:bg-blue-200',
        focus: 'focus:ring-blue-500/20'
      },
      // Status colors
      status: {
        success: 'text-emerald-600',
        warning: 'text-amber-600',
        error: 'text-red-600',
        info: 'text-blue-600'
      }
    }
  },
  green: {
    name: 'green',
    displayName: 'Forest Green',
    icon: 'bi-tree',
    colors: {
      // Background colors
      bg: {
        primary: 'bg-emerald-50',
        secondary: 'bg-emerald-100',
        tertiary: 'bg-emerald-200',
        card: 'bg-white',
        overlay: 'bg-emerald-50/95',
        backdrop: 'bg-emerald-50/98'
      },
      // Text colors
      text: {
        primary: 'text-emerald-900',
        secondary: 'text-emerald-800',
        tertiary: 'text-emerald-700',
        muted: 'text-emerald-600',
        inverse: 'text-white'
      },
      // Border colors
      border: {
        primary: 'border-emerald-200',
        secondary: 'border-emerald-300',
        light: 'border-emerald-100',
        focus: 'border-emerald-500'
      },
      // Interactive elements
      interactive: {
        hover: 'hover:bg-emerald-100',
        active: 'active:bg-emerald-200',
        focus: 'focus:ring-emerald-500/20'
      },
      // Status colors
      status: {
        success: 'text-green-600',
        warning: 'text-amber-600',
        error: 'text-red-600',
        info: 'text-blue-600'
      }
    }
  },
  purple: {
    name: 'purple',
    displayName: 'Royal Purple',
    icon: 'bi-gem',
    colors: {
      // Background colors
      bg: {
        primary: 'bg-purple-50',
        secondary: 'bg-purple-100',
        tertiary: 'bg-purple-200',
        card: 'bg-white',
        overlay: 'bg-purple-50/95',
        backdrop: 'bg-purple-50/98'
      },
      // Text colors
      text: {
        primary: 'text-purple-900',
        secondary: 'text-purple-800',
        tertiary: 'text-purple-700',
        muted: 'text-purple-600',
        inverse: 'text-white'
      },
      // Border colors
      border: {
        primary: 'border-purple-200',
        secondary: 'border-purple-300',
        light: 'border-purple-100',
        focus: 'border-purple-500'
      },
      // Interactive elements
      interactive: {
        hover: 'hover:bg-purple-100',
        active: 'active:bg-purple-200',
        focus: 'focus:ring-purple-500/20'
      },
      // Status colors
      status: {
        success: 'text-green-600',
        warning: 'text-amber-600',
        error: 'text-red-600',
        info: 'text-blue-600'
      }
    }
  }
};

export const ThemeProvider = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState('light');
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Load theme from infrastructure storage on mount
  useEffect(() => {
    const savedTheme = PreferencesStorage.getTheme();
    if (savedTheme && themes[savedTheme]) {
      setCurrentTheme(savedTheme);
    } else {
      // Auto-detect system preference
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const defaultTheme = prefersDark ? 'dark' : 'light';
      setCurrentTheme(defaultTheme);
      PreferencesStorage.setTheme(defaultTheme);
    }
  }, []);

  // Apply theme to document
  useEffect(() => {
    const theme = themes[currentTheme];
    if (theme) {
      // Add theme class to document
      document.documentElement.className = `theme-${theme.name}`;
      
      // Update meta theme-color for mobile browsers
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) {
        const themeColor = theme.name === 'dark' ? '#0f172a' : '#ffffff';
        metaThemeColor.setAttribute('content', themeColor);
      }
    }
  }, [currentTheme]);

  const changeTheme = (themeName) => {
    if (themes[themeName] && themeName !== currentTheme) {
      setIsTransitioning(true);
      
      // Add transition class
      document.documentElement.classList.add('theme-transitioning');
      
      setTimeout(() => {
        setCurrentTheme(themeName);
        PreferencesStorage.setTheme(themeName);
        
        setTimeout(() => {
          setIsTransitioning(false);
          document.documentElement.classList.remove('theme-transitioning');
        }, 150);
      }, 75);
    }
  };

  const getThemeClasses = (category, type = 'primary') => {
    const theme = themes[currentTheme];
    return theme?.colors[category]?.[type] || '';
  };

  const value = {
    currentTheme,
    theme: themes[currentTheme],
    themes,
    changeTheme,
    getThemeClasses,
    isTransitioning
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeProvider;
