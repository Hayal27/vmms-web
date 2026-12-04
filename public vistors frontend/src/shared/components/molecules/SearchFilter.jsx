/**
 * SearchFilter Molecule Component
 * Advanced search and filtering component following Atomic Design
 */

import React, { useState, useCallback, useMemo } from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

const SearchFilter = ({
  onSearch,
  onFilterChange,
  filters = {},
  searchPlaceholder = 'Search...',
  className = '',
  showFilters = true,
  filterOptions = {}
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState({});

  const config = ConfigManager.get('ui.components.searchFilter', {
    debounceDelay: 300,
    maxFilterItems: 10,
    showFilterCount: true
  });

  // Debounced search
  const debouncedSearch = useCallback(
    debounce((query) => {
      onSearch?.(query);
    }, config.debounceDelay),
    [onSearch, config.debounceDelay]
  );

  const handleSearchChange = useCallback((e) => {
    const value = e.target.value;
    setSearchQuery(value);
    debouncedSearch(value);
  }, [debouncedSearch]);

  const handleFilterChange = useCallback((filterKey, filterValue) => {
    const newFilters = {
      ...activeFilters,
      [filterKey]: filterValue
    };
    
    // Remove filter if value is 'all' or empty
    if (filterValue === 'all' || filterValue === '') {
      delete newFilters[filterKey];
    }
    
    setActiveFilters(newFilters);
    onFilterChange?.(filterKey, filterValue);
  }, [activeFilters, onFilterChange]);

  const clearAllFilters = useCallback(() => {
    setActiveFilters({});
    setSearchQuery('');
    onSearch?.('');
    Object.keys(filterOptions).forEach(key => {
      onFilterChange?.(key, 'all');
    });
  }, [onSearch, onFilterChange, filterOptions]);

  const activeFilterCount = Object.keys(activeFilters).length;

  return (
    <div className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}>
      {/* Search Bar */}
      <div className="flex items-center space-x-4 mb-4">
        <div className="flex-1 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder={searchPlaceholder}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        
        {showFilters && (
          <button
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className={`px-4 py-2 border rounded-md text-sm font-medium transition-colors ${
              isFilterOpen || activeFilterCount > 0
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center space-x-2">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.414A1 1 0 013 6.707V4z" />
              </svg>
              <span>Filters</span>
              {config.showFilterCount && activeFilterCount > 0 && (
                <span className="bg-blue-600 text-white text-xs rounded-full px-2 py-0.5">
                  {activeFilterCount}
                </span>
              )}
            </div>
          </button>
        )}
      </div>

      {/* Filter Panel */}
      {showFilters && isFilterOpen && (
        <div className="border-t border-gray-200 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(filterOptions).map(([filterKey, options]) => (
              <div key={filterKey} className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 capitalize">
                  {filterKey.replace(/([A-Z])/g, ' $1').toLowerCase()}
                </label>
                <select
                  value={activeFilters[filterKey] || 'all'}
                  onChange={(e) => handleFilterChange(filterKey, e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                >
                  <option value="all">All</option>
                  {options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          
          {activeFilterCount > 0 && (
            <div className="mt-4 flex justify-between items-center">
              <span className="text-sm text-gray-600">
                {activeFilterCount} filter{activeFilterCount !== 1 ? 's' : ''} applied
              </span>
              <button
                onClick={clearAllFilters}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Debounce utility function
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

export default SearchFilter;
