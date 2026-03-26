// packages/react/rowModels/core.js - Core row model: loads data into GPUTable and produces base rows

import { GPUTable } from '../../../src/index.js';

function getGPUCoreRowModel() {
  return function coreRowModel() {
    return {
      type: 'core',
    };
  };
}

// Load data into a GPUTable instance
async function loadData(data, dataFormat, schema, device) {
  if (data instanceof GPUTable) return data;

  if (typeof data === 'function') return data();

  if (dataFormat === 'columns') {
    return GPUTable.fromColumns(data);
  }

  if (dataFormat === 'csv' && typeof data === 'string') {
    return GPUTable.fromCSV(data, { hasHeader: true, schema });
  }

  // Default: row objects
  return GPUTable.from(data, { schema, device });
}

export { getGPUCoreRowModel, loadData };
