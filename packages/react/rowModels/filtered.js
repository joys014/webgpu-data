// packages/react/rowModels/filtered.js - GPU-accelerated filtered row model

function getGPUFilteredRowModel() {
  return function filteredRowModel() {
    return {
      type: 'filtered',
    };
  };
}

// Apply column filters to a GPUTable, return filtered table reference
function applyFilters(gpuTable, columnFilters, columns) {
  if (!columnFilters || columnFilters.length === 0) return gpuTable;

  let result = gpuTable;
  for (const filter of columnFilters) {
    const { id, value } = filter;
    if (value === undefined || value === null) continue;

    const colDef = columns.find(c => c.accessorKey === id);
    const filterFn = colDef?.filterFn || 'gpuEquals';

    switch (filterFn) {
      case 'gpuEquals':
        result = result.filter(id, '==', value);
        break;
      case 'gpuNotEquals':
        result = result.filter(id, '!=', value);
        break;
      case 'gpuGreaterThan':
        result = result.filter(id, '>', value);
        break;
      case 'gpuGreaterEqual':
        result = result.filter(id, '>=', value);
        break;
      case 'gpuLessThan':
        result = result.filter(id, '<', value);
        break;
      case 'gpuLessEqual':
        result = result.filter(id, '<=', value);
        break;
      case 'gpuRange':
        if (Array.isArray(value)) result = result.filter(id, 'between', value);
        break;
      case 'gpuInSet':
        if (Array.isArray(value)) result = result.filter(id, 'in', value);
        break;
      case 'gpuIsNull':
        result = result.filter(id, 'isNull');
        break;
      case 'gpuIsNotNull':
        result = result.filter(id, 'isNotNull');
        break;
      case 'gpuThreshold':
        result = result.filter(id, '>=', value);
        break;
      default:
        result = result.filter(id, '==', value);
    }
  }

  return result;
}

export { getGPUFilteredRowModel, applyFilters };
