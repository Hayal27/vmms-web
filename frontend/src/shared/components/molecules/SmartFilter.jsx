/**
 * SmartFilter - Intelligent filtering with suggestions and presets
 * Atomic Design: Molecule Component
 */
import React, { useState, useEffect, useRef } from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

const SmartFilter = ({
  data = [],
  onFilter = () => {},
  placeholder = 'Search...',
  searchFields = ['name'],
  presets = [],
  showPresets = true,
  showSuggestions = true,
  className = ''
}) => {
  // State management
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestionsList, setShowSuggestionsList] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState(null);
  const [activeFilters, setActiveFilters] = useState({});
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);

  // Refs
  const searchInputRef = useRef(null);
  const suggestionsRef = useRef(null);

  // Configuration
  const smartFilteringEnabled = ConfigManager.get('features.smartFiltering', true);
  const searchDebounce = ConfigManager.get('performance.debouncing.search', 300);
  const maxSuggestions = ConfigManager.get('features.smartFiltering.maxSuggestions', 5);

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm.length > 0) {
        generateSuggestions(searchTerm);
        performSearch(searchTerm);
      } else {
        setSuggestions([]);
        setShowSuggestionsList(false);
        performSearch('');
      }
    }, searchDebounce);

    return () => clearTimeout(timer);
  }, [searchTerm, searchDebounce]);

  // Generate smart suggestions
  const generateSuggestions = (term) => {
    if (!smartFilteringEnabled || !showSuggestions || term.length < 2) {
      setSuggestions([]);
      return;
    }

    const termLower = term.toLowerCase();
    const suggestionSet = new Set();

    // Extract suggestions from data
    data.forEach(item => {
      searchFields.forEach(field => {
        const value = getNestedValue(item, field);
        if (value && typeof value === 'string') {
          const valueLower = value.toLowerCase();
          
          // Exact matches
          if (valueLower.includes(termLower)) {
            suggestionSet.add(value);
          }
          
          // Word matches
          const words = value.split(/\s+/);
          words.forEach(word => {
            if (word.toLowerCase().includes(termLower)) {
              suggestionSet.add(word);
            }
          });
        }
      });
    });

    // Convert to array and limit
    const suggestionsArray = Array.from(suggestionSet)
      .filter(s => s.toLowerCase() !== termLower)
      .slice(0, maxSuggestions);

    setSuggestions(suggestionsArray);
    setShowSuggestionsList(suggestionsArray.length > 0);
  };

  // Perform search and filtering
  const performSearch = (term) => {
    let filtered = [...data];

    // Apply text search
    if (term) {
      const termLower = term.toLowerCase();
      filtered = filtered.filter(item => {
        return searchFields.some(field => {
          const value = getNestedValue(item, field);
          return value && value.toString().toLowerCase().includes(termLower);
        });
      });
    }

    // Apply active filters
    Object.entries(activeFilters).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        filtered = filtered.filter(item => {
          const itemValue = getNestedValue(item, key);
          if (typeof value === 'boolean') {
            return itemValue === value;
          }
          if (Array.isArray(value)) {
            return value.includes(itemValue);
          }
          return itemValue === value;
        });
      }
    });

    onFilter(filtered, { searchTerm: term, filters: activeFilters });
  };

  // Helper function to get nested object values
  const getNestedValue = (obj, path) => {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  };

  // Handle search input change
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  // Handle suggestion selection
  const handleSuggestionSelect = (suggestion) => {
    setSearchTerm(suggestion);
    setShowSuggestionsList(false);
    searchInputRef.current?.focus();
  };

  // Handle preset selection
  const handlePresetSelect = (preset) => {
    setSelectedPreset(preset);
    setActiveFilters(preset.filters || {});
    setSearchTerm(preset.searchTerm || '');
    performSearch(preset.searchTerm || '');
  };

  // Handle filter change
  const handleFilterChange = (key, value) => {
    const newFilters = { ...activeFilters };
    if (value === '' || value === null || value === undefined) {
      delete newFilters[key];
    } else {
      newFilters[key] = value;
    }
    setActiveFilters(newFilters);
    performSearch(searchTerm);
  };

  // Clear all filters
  const clearAllFilters = () => {
    setSearchTerm('');
    setActiveFilters({});
    setSelectedPreset(null);
    setSuggestions([]);
    setShowSuggestionsList(false);
    onFilter(data, { searchTerm: '', filters: {} });
  };

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target)) {
        setShowSuggestionsList(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get unique values for filter dropdowns
  const getUniqueValues = (field) => {
    const values = new Set();
    data.forEach(item => {
      const value = getNestedValue(item, field);
      if (value !== null && value !== undefined) {
        values.add(value);
      }
    });
    return Array.from(values).sort();
  };

  const hasActiveFilters = Object.keys(activeFilters).length > 0 || searchTerm;

  return (
    <div className={`smart-filter ${className}`}>
      {/* Main Search Bar */}
      <div className="relative">
        <div className="relative">
          <i className="bi bi-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
          <input
            ref={searchInputRef}
            type="text"
            placeholder={placeholder}
            value={searchTerm}
            onChange={handleSearchChange}
            onFocus={() => suggestions.length > 0 && setShowSuggestionsList(true)}
            className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
          />
          
          {/* Clear button */}
          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              title="Clear all filters"
            >
              <i className="bi bi-x-lg"></i>
            </button>
          )}
        </div>

        {/* Suggestions Dropdown */}
        {showSuggestionsList && suggestions.length > 0 && (
          <div
            ref={suggestionsRef}
            className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto"
          >
            <div className="p-2">
              <div className="text-xs font-medium text-gray-500 mb-2">Suggestions</div>
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionSelect(suggestion)}
                  className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
                >
                  <i className="bi bi-search text-gray-400 mr-2"></i>
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filter Controls */}
      <div className="mt-4 space-y-4">
        {/* Presets */}
        {showPresets && presets.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Quick Filters
            </label>
            <div className="flex flex-wrap gap-2">
              {presets.map((preset, index) => (
                <button
                  key={index}
                  onClick={() => handlePresetSelect(preset)}
                  className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
                    selectedPreset === preset
                      ? 'bg-blue-100 border-blue-300 text-blue-700'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <i className={`${preset.icon || 'bi bi-filter'} mr-1`}></i>
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Advanced Filters Toggle */}
        <div>
          <button
            onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
            className="flex items-center text-sm font-medium text-gray-700 hover:text-gray-900"
          >
            <i className={`bi bi-chevron-${isAdvancedOpen ? 'down' : 'right'} mr-1`}></i>
            Advanced Filters
            {Object.keys(activeFilters).length > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full">
                {Object.keys(activeFilters).length}
              </span>
            )}
          </button>
        </div>

        {/* Advanced Filters */}
        {isAdvancedOpen && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={activeFilters.is_active || ''}
                onChange={(e) => handleFilterChange('is_active', e.target.value === '' ? null : e.target.value === 'true')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              >
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>

            {/* Parent Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type
              </label>
              <select
                value={activeFilters.parent_type || ''}
                onChange={(e) => handleFilterChange('parent_type', e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              >
                <option value="">All Items</option>
                <option value="root">Root Items</option>
                <option value="child">Child Items</option>
              </select>
            </div>

            {/* Custom Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sort Order
              </label>
              <select
                value={activeFilters.sort_order_range || ''}
                onChange={(e) => handleFilterChange('sort_order_range', e.target.value || null)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              >
                <option value="">All</option>
                <option value="1-10">1-10</option>
                <option value="11-20">11-20</option>
                <option value="21+">21+</option>
              </select>
            </div>
          </div>
        )}

        {/* Active Filters Display */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-gray-700">Active filters:</span>
            
            {searchTerm && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Search: "{searchTerm}"
                <button
                  onClick={() => setSearchTerm('')}
                  className="ml-1 text-blue-600 hover:text-blue-800"
                >
                  <i className="bi bi-x"></i>
                </button>
              </span>
            )}
            
            {Object.entries(activeFilters).map(([key, value]) => (
              <span
                key={key}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
              >
                {key}: {value.toString()}
                <button
                  onClick={() => handleFilterChange(key, null)}
                  className="ml-1 text-gray-600 hover:text-gray-800"
                >
                  <i className="bi bi-x"></i>
                </button>
              </span>
            ))}
            
            <button
              onClick={clearAllFilters}
              className="text-sm text-red-600 hover:text-red-800 font-medium"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SmartFilter;
