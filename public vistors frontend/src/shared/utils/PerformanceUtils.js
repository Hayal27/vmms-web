/**
 * 🏆 Enterprise-Grade Performance Utilities v7.0
 * 
 * Comprehensive performance optimization utilities:
 * - Lazy loading components and images
 * - Memoization and caching
 * - Debouncing and throttling
 * - Virtual scrolling
 * - Code splitting helpers
 * - Memory management
 * 
 * @author VMMS Development Team
 * @version 7.0.0
 */

import { ConfigManager } from '../../core/config/SystemConfig.js';

/**
 * Debounce utility with configurable delay
 */
export const debounce = (func, delay = null) => {
  const config = ConfigManager.get('performance.optimization', {});
  const debounceDelay = delay || config.debounceDelay || 300;
  
  let timeoutId;
  
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(this, args), debounceDelay);
  };
};

/**
 * Throttle utility with configurable delay
 */
export const throttle = (func, delay = null) => {
  const config = ConfigManager.get('performance.optimization', {});
  const throttleDelay = delay || config.throttleDelay || 100;
  
  let lastCall = 0;
  
  return function (...args) {
    const now = Date.now();
    
    if (now - lastCall >= throttleDelay) {
      lastCall = now;
      return func.apply(this, args);
    }
  };
};

/**
 * Memoization utility with TTL support
 */
export class MemoCache {
  constructor(config = {}) {
    this.cache = new Map();
    this.config = {
      maxSize: config.maxSize || ConfigManager.get('performance.caching.maxCacheSize', 100),
      ttl: config.ttl || ConfigManager.get('performance.caching.cacheTimeout', 300000), // 5 minutes
      enabled: config.enabled !== false && ConfigManager.get('performance.optimization.enableMemoization', true)
    };
  }
  
  /**
   * Get cached value
   */
  get(key) {
    if (!this.config.enabled) return undefined;
    
    const cached = this.cache.get(key);
    
    if (!cached) return undefined;
    
    // Check TTL
    if (Date.now() - cached.timestamp > this.config.ttl) {
      this.cache.delete(key);
      return undefined;
    }
    
    return cached.value;
  }
  
  /**
   * Set cached value
   */
  set(key, value) {
    if (!this.config.enabled) return;
    
    // Enforce max size
    if (this.cache.size >= this.config.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    
    this.cache.set(key, {
      value,
      timestamp: Date.now()
    });
  }
  
  /**
   * Check if key exists and is valid
   */
  has(key) {
    const cached = this.get(key);
    return cached !== undefined;
  }
  
  /**
   * Clear cache
   */
  clear() {
    this.cache.clear();
  }
  
  /**
   * Get cache size
   */
  size() {
    return this.cache.size;
  }
  
  /**
   * Clean expired entries
   */
  cleanup() {
    const now = Date.now();
    
    for (const [key, cached] of this.cache.entries()) {
      if (now - cached.timestamp > this.config.ttl) {
        this.cache.delete(key);
      }
    }
  }
}

/**
 * Global memo cache instance
 */
export const globalMemoCache = new MemoCache();

/**
 * Memoize function with automatic caching
 */
export const memoize = (func, keyGenerator = null) => {
  const cache = new MemoCache();
  
  return function (...args) {
    const key = keyGenerator ? keyGenerator(...args) : JSON.stringify(args);
    
    let result = cache.get(key);
    
    if (result === undefined) {
      result = func.apply(this, args);
      cache.set(key, result);
    }
    
    return result;
  };
};

/**
 * Lazy loading utility for components
 */
export const createLazyComponent = (importFunc, fallback = null) => {
  const config = ConfigManager.get('performance.lazy', {});
  
  if (!config.enableComponentLazyLoading) {
    // If lazy loading is disabled, import immediately
    return importFunc;
  }
  
  return React.lazy(importFunc);
};

/**
 * Intersection Observer for lazy loading
 */
export class LazyLoader {
  constructor(config = {}) {
    this.config = {
      threshold: config.threshold || ConfigManager.get('performance.lazy.lazyLoadThreshold', 100),
      rootMargin: config.rootMargin || '50px',
      enabled: config.enabled !== false && ConfigManager.get('performance.lazy.enableLazyLoading', true),
      ...config
    };
    
    this.observer = null;
    this.callbacks = new Map();
    
    if (this.config.enabled && 'IntersectionObserver' in window) {
      this.observer = new IntersectionObserver(
        this.handleIntersection.bind(this),
        {
          rootMargin: this.config.rootMargin,
          threshold: 0.1
        }
      );
    }
  }
  
  /**
   * Handle intersection events
   */
  handleIntersection(entries) {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const callback = this.callbacks.get(entry.target);
        if (callback) {
          callback(entry.target);
          this.unobserve(entry.target);
        }
      }
    });
  }
  
  /**
   * Observe element for lazy loading
   */
  observe(element, callback) {
    if (!this.observer || !this.config.enabled) {
      // If not supported or disabled, execute immediately
      callback(element);
      return;
    }
    
    this.callbacks.set(element, callback);
    this.observer.observe(element);
  }
  
  /**
   * Stop observing element
   */
  unobserve(element) {
    if (this.observer) {
      this.observer.unobserve(element);
      this.callbacks.delete(element);
    }
  }
  
  /**
   * Disconnect observer
   */
  disconnect() {
    if (this.observer) {
      this.observer.disconnect();
      this.callbacks.clear();
    }
  }
}

/**
 * Global lazy loader instance
 */
export const globalLazyLoader = new LazyLoader();

/**
 * Image lazy loading utility
 */
export const lazyLoadImage = (img, src, placeholder = null) => {
  const config = ConfigManager.get('performance.lazy', {});
  
  if (!config.enableImageLazyLoading) {
    img.src = src;
    return;
  }
  
  if (placeholder) {
    img.src = placeholder;
  }
  
  globalLazyLoader.observe(img, () => {
    img.src = src;
    img.classList.add('loaded');
  });
};

/**
 * Virtual scrolling utility
 */
export class VirtualScroller {
  constructor(container, config = {}) {
    this.container = container;
    this.config = {
      itemHeight: config.itemHeight || 50,
      bufferSize: config.bufferSize || 5,
      enabled: config.enabled !== false && ConfigManager.get('performance.optimization.enableVirtualization', true),
      ...config
    };
    
    this.scrollTop = 0;
    this.containerHeight = 0;
    this.totalItems = 0;
    this.visibleStart = 0;
    this.visibleEnd = 0;
    
    if (this.config.enabled) {
      this.setupScrollListener();
    }
  }
  
  /**
   * Setup scroll event listener
   */
  setupScrollListener() {
    const handleScroll = throttle(() => {
      this.updateVisibleRange();
    }, 16); // ~60fps
    
    this.container.addEventListener('scroll', handleScroll);
  }
  
  /**
   * Update visible range based on scroll position
   */
  updateVisibleRange() {
    this.scrollTop = this.container.scrollTop;
    this.containerHeight = this.container.clientHeight;
    
    const visibleItemCount = Math.ceil(this.containerHeight / this.config.itemHeight);
    
    this.visibleStart = Math.max(0, 
      Math.floor(this.scrollTop / this.config.itemHeight) - this.config.bufferSize
    );
    
    this.visibleEnd = Math.min(this.totalItems - 1,
      this.visibleStart + visibleItemCount + (this.config.bufferSize * 2)
    );
    
    // Trigger update callback if provided
    if (this.onUpdate) {
      this.onUpdate({
        visibleStart: this.visibleStart,
        visibleEnd: this.visibleEnd,
        totalItems: this.totalItems
      });
    }
  }
  
  /**
   * Set total items count
   */
  setTotalItems(count) {
    this.totalItems = count;
    this.updateVisibleRange();
  }
  
  /**
   * Set update callback
   */
  onVisibleRangeUpdate(callback) {
    this.onUpdate = callback;
  }
  
  /**
   * Get visible items range
   */
  getVisibleRange() {
    return {
      start: this.visibleStart,
      end: this.visibleEnd,
      total: this.totalItems
    };
  }
  
  /**
   * Scroll to specific item
   */
  scrollToItem(index) {
    const scrollTop = index * this.config.itemHeight;
    this.container.scrollTop = scrollTop;
  }
}

/**
 * Code splitting utility
 */
export const createAsyncComponent = (importFunc, options = {}) => {
  const config = ConfigManager.get('performance.lazy', {});
  
  return {
    component: createLazyComponent(importFunc, options.fallback),
    preload: config.enablePreloading ? importFunc : () => Promise.resolve(),
    ...options
  };
};

/**
 * Memory management utilities
 */
export const MemoryManager = {
  /**
   * Clean up event listeners
   */
  cleanupEventListeners: (element, events = []) => {
    events.forEach(({ event, handler }) => {
      element.removeEventListener(event, handler);
    });
  },
  
  /**
   * Clean up timers
   */
  cleanupTimers: (timers = []) => {
    timers.forEach(timer => {
      if (timer.type === 'timeout') {
        clearTimeout(timer.id);
      } else if (timer.type === 'interval') {
        clearInterval(timer.id);
      }
    });
  },
  
  /**
   * Clean up observers
   */
  cleanupObservers: (observers = []) => {
    observers.forEach(observer => {
      if (observer && typeof observer.disconnect === 'function') {
        observer.disconnect();
      }
    });
  },
  
  /**
   * Monitor memory usage (if available)
   */
  getMemoryUsage: () => {
    if ('memory' in performance) {
      return {
        used: performance.memory.usedJSHeapSize,
        total: performance.memory.totalJSHeapSize,
        limit: performance.memory.jsHeapSizeLimit
      };
    }
    return null;
  },
  
  /**
   * Force garbage collection (development only)
   */
  forceGC: () => {
    if (window.gc && typeof window.gc === 'function') {
      window.gc();
    }
  }
};

/**
 * Performance monitoring utilities
 */
export const PerformanceMonitor = {
  /**
   * Measure function execution time
   */
  measureFunction: (func, name = 'function') => {
    return function (...args) {
      const start = performance.now();
      const result = func.apply(this, args);
      const end = performance.now();
      
      console.log(`${name} execution time: ${end - start}ms`);
      
      return result;
    };
  },
  
  /**
   * Measure async function execution time
   */
  measureAsyncFunction: (func, name = 'async function') => {
    return async function (...args) {
      const start = performance.now();
      const result = await func.apply(this, args);
      const end = performance.now();
      
      console.log(`${name} execution time: ${end - start}ms`);
      
      return result;
    };
  },
  
  /**
   * Create performance mark
   */
  mark: (name) => {
    if ('mark' in performance) {
      performance.mark(name);
    }
  },
  
  /**
   * Measure between marks
   */
  measure: (name, startMark, endMark) => {
    if ('measure' in performance) {
      performance.measure(name, startMark, endMark);
      
      const measures = performance.getEntriesByName(name, 'measure');
      if (measures.length > 0) {
        console.log(`${name}: ${measures[0].duration}ms`);
      }
    }
  }
};

/**
 * Bundle size optimization utilities
 */
export const BundleOptimizer = {
  /**
   * Dynamic import with error handling
   */
  dynamicImport: async (importFunc, fallback = null) => {
    try {
      return await importFunc();
    } catch (error) {
      console.error('Dynamic import failed:', error);
      return fallback;
    }
  },
  
  /**
   * Preload critical resources
   */
  preloadResource: (href, as = 'script') => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = href;
    link.as = as;
    document.head.appendChild(link);
  },
  
  /**
   * Prefetch non-critical resources
   */
  prefetchResource: (href) => {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = href;
    document.head.appendChild(link);
  }
};

/**
 * Export all utilities
 */
export const PerformanceUtils = {
  debounce,
  throttle,
  memoize,
  MemoCache,
  LazyLoader,
  VirtualScroller,
  createLazyComponent,
  createAsyncComponent,
  lazyLoadImage,
  MemoryManager,
  PerformanceMonitor,
  BundleOptimizer,
  globalMemoCache,
  globalLazyLoader
};

export default PerformanceUtils;
