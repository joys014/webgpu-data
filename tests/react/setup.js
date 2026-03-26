// tests/react/setup.js - React test utilities
import { render } from '@testing-library/react';
import { createElement } from 'react';
import { GPUTableProvider } from '../../packages/react/index.js';

// Wrap all test components with the provider in CPU fallback mode
function renderWithGPU(ui) {
  return render(
    createElement(GPUTableProvider, { fallback: 'cpu' }, ui)
  );
}

// Sample data factory
function makeSalesData(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    region: ['NA', 'EU', 'APAC'][i % 3],
    product: ['Widget', 'Gadget'][i % 2],
    revenue: Math.round(Math.random() * 10000) / 100,
    quantity: Math.floor(Math.random() * 100),
  }));
}

export { renderWithGPU, makeSalesData };
