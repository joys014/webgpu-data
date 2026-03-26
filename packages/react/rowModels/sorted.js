// packages/react/rowModels/sorted.js - GPU-accelerated sorted row model

function getGPUSortedRowModel() {
  return function sortedRowModel() {
    return {
      type: 'sorted',
    };
  };
}

// Apply sorting state to a GPUTable reference
function applySorting(gpuTable, sorting) {
  if (!sorting || sorting.length === 0) return gpuTable;

  const sorts = sorting.map(s => ({
    column: s.id,
    order: s.desc ? 'desc' : 'asc',
  }));

  return gpuTable.sort(sorts);
}

export { getGPUSortedRowModel, applySorting };
