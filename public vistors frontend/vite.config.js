import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0', // Allows access from other devices on the same network
    port: 5174, // Independent port for Public Visitors Portal
    open: true, // Automatically open browser
    strictPort: false, // Allow Vite to use alternative ports
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/login': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
    },
  },
  clearScreen: false,
  logLevel: 'info',
  build: {
    sourcemap: false, // Disable source maps in build to avoid issues
  },
  css: {
    devSourcemap: true, // Enable CSS source maps for development
  },
});
