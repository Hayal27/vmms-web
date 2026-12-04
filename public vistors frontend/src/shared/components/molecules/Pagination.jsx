import React, { useMemo } from 'react';
import { ConfigManager } from '../../../core/config/SystemConfig';

/**
 * Enterprise Pagination Component - Molecular Design System
 * Advanced pagination with page size selector, jump to page, and responsive design
 * 
 * Features:
 * - First/Previous/Next/Last navigation
 * - Page size selector
 * - Jump to page input
 * - Results information display
 * - Mobile responsive
 * - Fully configurable via SystemConfig
 * 
 * @version 1.0.0
 * @organization Ethiopian IT Park Corporation
 */
const Pagination = ({
  currentPage = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = 25,
  pageSizeOptions = [5, 10, 25, 50, 100],
  onPageChange,
  onPageSizeChange,
  showPageSizeSelector = true,
  showJumpToPage = true,
  showPageInfo = true,
  compactMode = false,
  className = ''
}) => {
  // Configuration
  const config = ConfigManager.get('ui.components.pagination', {
    maxVisiblePages: 7,
    showFirstLast: true,
    showPrevNext: true,
    showEllipsis: true
  });

  // Calculate visible page numbers
  const visiblePages = useMemo(() => {
    const pages = [];
    const maxVisible = config.maxVisiblePages;
    
    if (totalPages <= maxVisible) {
      // Show all pages
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Show pages with ellipsis
      const leftSiblingIndex = Math.max(currentPage - 1, 1);
      const rightSiblingIndex = Math.min(currentPage + 1, totalPages);
      
      const shouldShowLeftDots = leftSiblingIndex > 2;
      const shouldShowRightDots = rightSiblingIndex < totalPages - 1;
      
      if (!shouldShowLeftDots && shouldShowRightDots) {
        // Show first pages + ellipsis + last page
        for (let i = 1; i <= Math.min(maxVisible - 2, totalPages); i++) {
          pages.push(i);
        }
        if (config.showEllipsis) pages.push('...');
        pages.push(totalPages);
      } else if (shouldShowLeftDots && !shouldShowRightDots) {
        // Show first page + ellipsis + last pages
        pages.push(1);
        if (config.showEllipsis) pages.push('...');
        for (let i = Math.max(totalPages - maxVisible + 3, 2); i <= totalPages; i++) {
          pages.push(i);
        }
      } else if (shouldShowLeftDots && shouldShowRightDots) {
        // Show first page + ellipsis + middle pages + ellipsis + last page
        pages.push(1);
        if (config.showEllipsis) pages.push('...');
        for (let i = leftSiblingIndex; i <= rightSiblingIndex; i++) {
          pages.push(i);
        }
        if (config.showEllipsis) pages.push('...');
        pages.push(totalPages);
      } else {
        // Fallback: show all pages
        for (let i = 1; i <= totalPages; i++) {
          pages.push(i);
        }
      }
    }
    
    return pages;
  }, [currentPage, totalPages, config.maxVisiblePages, config.showEllipsis]);

  // Calculate result range
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const startPercentage = totalItems === 0 ? 0 : ((startItem - 1) / totalItems * 100).toFixed(1);
  const endPercentage = totalItems === 0 ? 0 : (endItem / totalItems * 100).toFixed(1);

  // Handlers
  const handleFirstPage = () => onPageChange?.(1);
  const handlePreviousPage = () => onPageChange?.(Math.max(1, currentPage - 1));
  const handleNextPage = () => onPageChange?.(Math.min(totalPages, currentPage + 1));
  const handleLastPage = () => onPageChange?.(totalPages);
  const handlePageClick = (page) => {
    if (typeof page === 'number') {
      onPageChange?.(page);
    }
  };
  const handleJumpToPage = (page) => {
    const pageNum = parseInt(page);
    if (pageNum >= 1 && pageNum <= totalPages) {
      onPageChange?.(pageNum);
    }
  };

  if (totalPages <= 1 && !showPageSizeSelector) {
    return null;
  }

  return (
    <div className={`bg-white border-t border-gray-200 ${className}`}>
      {/* Page Size Selector */}
      {showPageSizeSelector && (
        <div className="px-6 py-3 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <label className="text-sm font-medium text-gray-700">Show:</label>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange?.(parseInt(e.target.value))}
              className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {pageSizeOptions.map(size => (
                <option key={size} value={size}>{size} per page</option>
              ))}
            </select>
          </div>
          {showJumpToPage && totalPages > 10 && (
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">Go to page:</label>
              <input
                type="number"
                min="1"
                max={totalPages}
                className="w-16 border border-gray-300 rounded-md px-2 py-1 text-sm text-center focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleJumpToPage(e.target.value);
                    e.target.value = '';
                  }
                }}
                placeholder={currentPage}
              />
            </div>
          )}
        </div>
      )}
      
      {/* Main Pagination Controls */}
      <div className="px-6 py-4 flex items-center justify-between">
        {/* Mobile Pagination */}
        <div className="flex-1 flex justify-between sm:hidden">
          <button
            onClick={handlePreviousPage}
            disabled={currentPage <= 1}
            className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            ← Previous
          </button>
          <span className="flex items-center text-sm text-gray-700">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={handleNextPage}
            disabled={currentPage >= totalPages}
            className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Next →
          </button>
        </div>
        
        {/* Desktop Pagination */}
        <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
          {/* Results Info */}
          {showPageInfo && (
            <div className="flex items-center space-x-4">
              <p className="text-sm text-gray-700">
                Showing{' '}
                <span className="font-medium">{startItem}</span>
                {' '}to{' '}
                <span className="font-medium">{endItem}</span>
                {' '}of{' '}
                <span className="font-medium">{totalItems}</span>
                {' '}results
              </p>
              {totalItems > 0 && !compactMode && (
                <div className="text-xs text-gray-500">
                  ({startPercentage}% - {endPercentage}%)
                </div>
              )}
            </div>
          )}
          
          {/* Navigation Controls */}
          {totalPages > 1 && (
            <div className="flex items-center space-x-1">
              {/* First Page */}
              {config.showFirstLast && (
                <button
                  onClick={handleFirstPage}
                  disabled={currentPage <= 1}
                  className="relative inline-flex items-center px-2 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors rounded-l-md"
                  title="First Page"
                >
                  ⏮️
                </button>
              )}
              
              {/* Previous Page */}
              {config.showPrevNext && (
                <button
                  onClick={handlePreviousPage}
                  disabled={currentPage <= 1}
                  className="relative inline-flex items-center px-3 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  title="Previous Page"
                >
                  ◀
                </button>
              )}
              
              {/* Page Numbers */}
              {visiblePages.map((page, index) => (
                <button
                  key={index}
                  onClick={() => handlePageClick(page)}
                  disabled={page === '...'}
                  className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium transition-colors ${
                    page === currentPage
                      ? 'z-10 bg-blue-600 border-blue-600 text-white'
                      : page === '...'
                      ? 'border-gray-300 bg-white text-gray-400 cursor-default'
                      : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              ))}
              
              {/* Next Page */}
              {config.showPrevNext && (
                <button
                  onClick={handleNextPage}
                  disabled={currentPage >= totalPages}
                  className="relative inline-flex items-center px-3 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  title="Next Page"
                >
                  ▶
                </button>
              )}
              
              {/* Last Page */}
              {config.showFirstLast && (
                <button
                  onClick={handleLastPage}
                  disabled={currentPage >= totalPages}
                  className="relative inline-flex items-center px-2 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors rounded-r-md"
                  title="Last Page"
                >
                  ⏭️
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Pagination;
