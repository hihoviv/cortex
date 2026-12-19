/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    // The charting library alone is ~500 kB minified (~140 kB gzip); it is one cached file.
    chunkSizeWarningLimit: 550,
    rolldownOptions: {
      output: {
        // Split large libraries into their own cacheable files.
        codeSplitting: {
          groups: [
            { name: 'vendor-charts', priority: 1, test: /node_modules[\\/](recharts|d3-|victory-vendor|es-toolkit|immer|reselect|redux|@reduxjs)/ },
            { name: 'vendor-motion', priority: 2, test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)/ },
            { name: 'vendor-react', priority: 3, test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
