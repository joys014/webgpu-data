// packages/react/rowModels/paginated.js - GPU-accelerated pagination row model

function getGPUPaginationRowModel() {
  return function paginationRowModel() {
    return {
      type: 'paginated',
    };
  };
}

// Apply pagination to a GPUTable reference, return page rows
function applyPagination(gpuTable, pagination) {
  if (!pagination) return gpuTable;

  const { pageIndex, pageSize } = pagination;
  const offset = pageIndex * pageSize;
  return gpuTable.slice(offset, pageSize);
}

export { getGPUPaginationRowModel, applyPagination };
