# 🎨 VMMS Theme Integration Guide

## Complete Instructions for Integrating Theme System to All Components

This guide provides step-by-step instructions to integrate the theme system into every component and element in the VMMS application.

---

## 📋 Table of Contents

1. [Quick Start](#quick-start)
2. [Basic Integration Steps](#basic-integration-steps)
3. [Theme Classes Reference](#theme-classes-reference)
4. [Component Examples](#component-examples)
5. [Pre-built Theme Components](#pre-built-theme-components)
6. [Advanced Integration](#advanced-integration)
7. [Best Practices](#best-practices)
8. [Troubleshooting](#troubleshooting)

---

## 🚀 Quick Start

### Step 1: Import Theme Hook
```jsx
import { useTheme } from '../contexts/ThemeContext'; // Adjust path as needed
```

### Step 2: Use Theme Hook
```jsx
const MyComponent = () => {
  const { getThemeClasses, currentTheme, changeTheme } = useTheme();
  
  return (
    <div className={`${getThemeClasses('bg', 'primary')} ${getThemeClasses('text', 'primary')}`}>
      Theme-aware content
    </div>
  );
};
```

---

## 🔧 Basic Integration Steps

### For Any Component:

1. **Import the theme hook:**
   ```jsx
   import { useTheme } from '../contexts/ThemeContext';
   ```

2. **Add theme hook to component:**
   ```jsx
   const MyComponent = () => {
     const { getThemeClasses } = useTheme();
     // ... rest of component
   };
   ```

3. **Replace static classes with theme classes:**
   ```jsx
   // ❌ Before (static classes)
   <div className="bg-white text-gray-900 border-gray-200">
   
   // ✅ After (theme-aware classes)
   <div className={`${getThemeClasses('bg', 'card')} ${getThemeClasses('text', 'primary')} ${getThemeClasses('border', 'primary')}`}>
   ```

4. **Add transition classes for smooth theme changes:**
   ```jsx
   <div className={`${getThemeClasses('bg', 'card')} transition-colors duration-300`}>
   ```

---

## 🎨 Theme Classes Reference

### Background Colors
```jsx
getThemeClasses('bg', 'primary')    // Main background
getThemeClasses('bg', 'secondary')  // Secondary background
getThemeClasses('bg', 'tertiary')   // Tertiary background
getThemeClasses('bg', 'card')       // Card/container background
getThemeClasses('bg', 'overlay')    // Overlay background
getThemeClasses('bg', 'backdrop')   // Backdrop background
```

### Text Colors
```jsx
getThemeClasses('text', 'primary')    // Primary text
getThemeClasses('text', 'secondary')  // Secondary text
getThemeClasses('text', 'tertiary')   // Tertiary text
getThemeClasses('text', 'muted')      // Muted text
getThemeClasses('text', 'inverse')    // Inverse text
```

### Border Colors
```jsx
getThemeClasses('border', 'primary')    // Primary border
getThemeClasses('border', 'secondary')  // Secondary border
getThemeClasses('border', 'light')      // Light border
getThemeClasses('border', 'focus')      // Focus border
```

### Interactive Elements
```jsx
getThemeClasses('interactive', 'hover')   // Hover state
getThemeClasses('interactive', 'active')  // Active state
getThemeClasses('interactive', 'focus')   // Focus state
```

### Status Colors
```jsx
getThemeClasses('status', 'success')  // Success color
getThemeClasses('status', 'warning')  // Warning color
getThemeClasses('status', 'error')    // Error color
getThemeClasses('status', 'info')     // Info color
```

---

## 📝 Component Examples

### 1. Basic Container
```jsx
import { useTheme } from '../contexts/ThemeContext';

const Container = ({ children }) => {
  const { getThemeClasses } = useTheme();
  
  return (
    <div className={`
      ${getThemeClasses('bg', 'primary')} 
      ${getThemeClasses('text', 'primary')} 
      transition-colors duration-300 
      min-h-screen p-6
    `}>
      {children}
    </div>
  );
};
```

### 2. Card Component
```jsx
const Card = ({ title, children }) => {
  const { getThemeClasses } = useTheme();
  
  return (
    <div className={`
      ${getThemeClasses('bg', 'card')} 
      ${getThemeClasses('border', 'primary')} 
      border rounded-lg shadow-sm p-6 
      transition-colors duration-300
    `}>
      {title && (
        <h3 className={`${getThemeClasses('text', 'primary')} text-lg font-semibold mb-4`}>
          {title}
        </h3>
      )}
      <div className={getThemeClasses('text', 'secondary')}>
        {children}
      </div>
    </div>
  );
};
```

### 3. Button Component
```jsx
const Button = ({ children, variant = 'primary', ...props }) => {
  const { getThemeClasses } = useTheme();
  
  const getButtonClasses = () => {
    switch (variant) {
      case 'secondary':
        return `${getThemeClasses('bg', 'secondary')} ${getThemeClasses('text', 'primary')} ${getThemeClasses('border', 'primary')} border`;
      case 'outline':
        return `${getThemeClasses('bg', 'primary')} ${getThemeClasses('text', 'primary')} ${getThemeClasses('border', 'primary')} border`;
      default:
        return 'bg-blue-600 hover:bg-blue-700 text-white';
    }
  };
  
  return (
    <button 
      className={`
        ${getButtonClasses()} 
        px-4 py-2 rounded-lg font-medium 
        transition-all duration-200 
        ${getThemeClasses('interactive', 'hover')}
        focus:outline-none focus:ring-2 focus:ring-blue-500/20
      `}
      {...props}
    >
      {children}
    </button>
  );
};
```

### 4. Form Input
```jsx
const Input = ({ label, error, ...props }) => {
  const { getThemeClasses } = useTheme();
  
  return (
    <div className="space-y-1">
      {label && (
        <label className={`block text-sm font-medium ${getThemeClasses('text', 'secondary')}`}>
          {label}
        </label>
      )}
      <input
        className={`
          w-full px-3 py-2 
          ${getThemeClasses('bg', 'primary')} 
          ${getThemeClasses('border', 'primary')} 
          border rounded-lg 
          ${getThemeClasses('text', 'primary')} 
          transition-colors duration-200
          focus:outline-none focus:ring-2 focus:ring-blue-500/20
          ${error ? 'border-red-500' : ''}
        `}
        {...props}
      />
      {error && <p className="text-red-500 text-sm">{error}</p>}
    </div>
  );
};
```

### 5. Table Component
```jsx
const Table = ({ headers, data }) => {
  const { getThemeClasses } = useTheme();
  
  return (
    <div className="overflow-x-auto">
      <table className={`min-w-full ${getThemeClasses('bg', 'card')} rounded-lg overflow-hidden`}>
        <thead className={getThemeClasses('bg', 'secondary')}>
          <tr>
            {headers.map((header, index) => (
              <th 
                key={index}
                className={`px-6 py-3 text-left text-xs font-medium ${getThemeClasses('text', 'tertiary')} uppercase tracking-wider`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={`${getThemeClasses('bg', 'card')} divide-y ${getThemeClasses('border', 'light')}`}>
          {data.map((row, rowIndex) => (
            <tr key={rowIndex} className={`${getThemeClasses('interactive', 'hover')} transition-colors duration-150`}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className={`px-6 py-4 whitespace-nowrap text-sm ${getThemeClasses('text', 'primary')}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
```

### 6. Modal Component
```jsx
const Modal = ({ isOpen, onClose, title, children }) => {
  const { getThemeClasses } = useTheme();
  
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />
        
        <div className={`
          relative max-w-lg w-full 
          ${getThemeClasses('bg', 'card')} 
          rounded-lg shadow-xl 
          transition-colors duration-300
        `}>
          {title && (
            <div className={`px-6 py-4 ${getThemeClasses('bg', 'secondary')} ${getThemeClasses('border', 'primary')} border-b`}>
              <h3 className={`text-lg font-medium ${getThemeClasses('text', 'primary')}`}>
                {title}
              </h3>
            </div>
          )}
          
          <div className="px-6 py-4">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
```

---

## 🧩 Pre-built Theme Components

Import and use pre-built theme-aware components:

```jsx
import { 
  ThemeCard, 
  ThemeButton, 
  ThemeInput, 
  ThemeSelect, 
  ThemeTable, 
  ThemeModal, 
  ThemeAlert, 
  ThemeLoading 
} from './components/admin/ThemeAwareComponents';

const MyComponent = () => {
  return (
    <ThemeCard className="p-6">
      <ThemeInput label="Username" placeholder="Enter username" />
      <ThemeButton variant="primary">Save</ThemeButton>
      <ThemeAlert type="success" message="Operation completed!" />
    </ThemeCard>
  );
};
```

---

## 🔥 Advanced Integration

### 1. Dynamic Theme Classes
```jsx
const DynamicComponent = ({ status }) => {
  const { getThemeClasses } = useTheme();
  
  const getStatusColor = () => {
    switch (status) {
      case 'success': return getThemeClasses('status', 'success');
      case 'error': return getThemeClasses('status', 'error');
      case 'warning': return getThemeClasses('status', 'warning');
      default: return getThemeClasses('status', 'info');
    }
  };
  
  return (
    <div className={`p-4 rounded-lg ${getStatusColor()}`}>
      Status: {status}
    </div>
  );
};
```

### 2. Theme-aware Charts (Chart.js)
```jsx
const ThemedChart = ({ data }) => {
  const { currentTheme, getThemeClasses } = useTheme();
  
  const chartOptions = {
    plugins: {
      legend: {
        labels: {
          color: currentTheme === 'dark' ? '#e2e8f0' : '#374151'
        }
      }
    },
    scales: {
      x: {
        ticks: {
          color: currentTheme === 'dark' ? '#9ca3af' : '#6b7280'
        }
      },
      y: {
        ticks: {
          color: currentTheme === 'dark' ? '#9ca3af' : '#6b7280'
        }
      }
    }
  };
  
  return (
    <div className={`${getThemeClasses('bg', 'card')} p-6 rounded-lg`}>
      <Bar data={data} options={chartOptions} />
    </div>
  );
};
```

### 3. Conditional Theme Classes
```jsx
const ConditionalComponent = ({ isActive, isError }) => {
  const { getThemeClasses } = useTheme();
  
  return (
    <div className={`
      ${getThemeClasses('bg', 'card')} 
      ${isActive ? getThemeClasses('border', 'focus') : getThemeClasses('border', 'primary')}
      ${isError ? 'border-red-500' : ''}
      border rounded-lg p-4 transition-all duration-300
    `}>
      Content
    </div>
  );
};
```

---

## ✅ Best Practices

### 1. Always Add Transitions
```jsx
// ✅ Good - smooth theme transitions
<div className={`${getThemeClasses('bg', 'card')} transition-colors duration-300`}>

// ❌ Avoid - abrupt theme changes
<div className={getThemeClasses('bg', 'card')}>
```

### 2. Use Semantic Theme Classes
```jsx
// ✅ Good - semantic meaning
<div className={getThemeClasses('bg', 'card')}>
<p className={getThemeClasses('text', 'muted')}>

// ❌ Avoid - specific color classes
<div className="bg-white dark:bg-gray-800">
<p className="text-gray-500 dark:text-gray-400">
```

### 3. Group Related Classes
```jsx
// ✅ Good - organized and readable
const cardClasses = `
  ${getThemeClasses('bg', 'card')} 
  ${getThemeClasses('border', 'primary')} 
  ${getThemeClasses('text', 'primary')}
  border rounded-lg p-6 
  transition-colors duration-300
`;

return <div className={cardClasses}>Content</div>;
```

### 4. Handle Loading States
```jsx
const ThemedComponent = () => {
  const { getThemeClasses } = useTheme();
  const [loading, setLoading] = useState(true);
  
  if (loading) {
    return (
      <div className={`${getThemeClasses('bg', 'primary')} flex items-center justify-center p-8`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  return <div>Content</div>;
};
```

---

## 🐛 Troubleshooting

### Common Issues:

1. **Theme classes not applying:**
   - Ensure component is wrapped in `<ThemeProvider>`
   - Check import path for `useTheme`
   - Verify `getThemeClasses` is called correctly

2. **Abrupt theme changes:**
   - Add `transition-colors duration-300` to elements
   - Ensure all theme-aware elements have transitions

3. **Missing theme context:**
   ```jsx
   // ❌ Error: useTheme must be used within a ThemeProvider
   
   // ✅ Solution: Wrap app with ThemeProvider
   <ThemeProvider>
     <App />
   </ThemeProvider>
   ```

4. **Performance issues:**
   - Use `useMemo` for complex theme calculations
   - Avoid calling `getThemeClasses` in render loops

---

## 🎯 Integration Checklist

For each component, ensure:

- [ ] Import `useTheme` hook
- [ ] Add `getThemeClasses` to component
- [ ] Replace static background classes
- [ ] Replace static text classes
- [ ] Replace static border classes
- [ ] Add transition classes
- [ ] Test with all 5 themes (Light, Dark, Blue, Green, Purple)
- [ ] Verify responsive behavior
- [ ] Check accessibility (contrast ratios)

---

## 🚀 Quick Integration Script

Use this template for rapid integration:

```jsx
import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

const ComponentName = () => {
  const { getThemeClasses } = useTheme();
  
  return (
    <div className={`
      ${getThemeClasses('bg', 'primary')} 
      ${getThemeClasses('text', 'primary')} 
      transition-colors duration-300
    `}>
      {/* Your component content */}
    </div>
  );
};

export default ComponentName;
```

---

## 📞 Support

If you encounter issues:
1. Check this guide first
2. Verify theme context is properly set up
3. Test with different themes
4. Check browser console for errors

---

**🎉 Congratulations!** You now have everything needed to integrate the theme system into any component in the VMMS application. The theme system will automatically handle all color schemes and provide smooth transitions between themes.
