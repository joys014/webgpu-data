// vitest.config.js - Vitest configuration for gpu-table
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.{js,jsx}'],
    globals: true,
    setupFiles: ['./tests/react/vitest-setup.js'],
    environmentMatchGlobs: [
      ['tests/react/**', 'jsdom'],
    ],
  },
  esbuild: {
    jsx: 'automatic',
    jsxImportSource: 'react',
  },
});
