// packages/react/useGPUTable.js - Main hook: TanStack-compatible API with GPU-accelerated row models
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { loadData } from './rowModels/core.js';
import { applyFilters } from './rowModels/filtered.js';
import { applySorting } from './rowModels/sorted.js';
import { applyPagination } from './rowModels/paginated.js';
import { useGPUContext } from './provider.jsx';

let tableIdCounter = 0;

function useGPUTable(options) {
  const {
    data,
    dataFormat = 'rows',
    schema,
    columns,
    state = {},
    initialState = {},
    onSortingChange,
    onColumnFiltersChange,
    onPaginationChange,
    onColumnVisibilityChange,
    onRowSelectionChange,
    onGlobalFilterChange,
    getCoreRowModel,
    getFilteredRowModel,
    getSortedRowModel,
    getPaginationRowModel,
    gpuOptions = {},
  } = options;

  const gpuContext = useGPUContext();
  const device = gpuContext?.device || gpuOptions.device || null;

  const [gpuTable, setGpuTable] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isComputing, setIsComputing] = useState(false);
  const [enginePath, setEnginePath] = useState(null);

  const tableIdRef = useRef(`react_table_${++tableIdCounter}`);
  const destroyRef = useRef(null);
  const dataRef = useRef(data);
  const dataLoadedRef = useRef(false);

  const sorting = state.sorting ?? initialState.sorting ?? [];
  const columnFilters = state.columnFilters ?? initialState.columnFilters ?? [];
  const pagination = state.pagination ?? initialState.pagination ?? { pageIndex: 0, pageSize: 10 };
  const columnVisibility = state.columnVisibility ?? initialState.columnVisibility ?? {};
  const rowSelection = state.rowSelection ?? initialState.rowSelection ?? {};
  const globalFilter = state.globalFilter ?? initialState.globalFilter ?? '';

  // Load data into GPUTable (only once, or when data reference actually changes)
  useEffect(() => {
    if (dataLoadedRef.current && dataRef.current === data) return;
    dataRef.current = data;
    dataLoadedRef.current = true;

    let cancelled = false;

    async function init() {
      setIsLoading(true);
      try {
        const table = await loadData(data, dataFormat, schema, device);
        if (!cancelled) {
          setGpuTable(table);
          setIsLoading(false);
          setEnginePath(table._planner?.gpuAvailable ? 'gpu' : 'cpu');
          destroyRef.current = table;
        }
      } catch (err) {
        if (!cancelled) setIsLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
      if (destroyRef.current) {
        destroyRef.current.destroy();
        destroyRef.current = null;
      }
    };
  }, [data, dataFormat]);

  // Compute the processed table pipeline
  const processedResult = useMemo(() => {
    if (!gpuTable || !gpuTable._schema) return { rows: [], totalRowCount: 0, filteredRowCount: 0 };

    let pipeline = gpuTable;

    // Apply filters
    if (getFilteredRowModel) {
      pipeline = applyFilters(pipeline, columnFilters, columns);
    }

    const filteredRowCount = pipeline.count();

    // Apply sorting
    if (getSortedRowModel) {
      pipeline = applySorting(pipeline, sorting);
    }

    const totalRowCount = gpuTable.rowCount;

    // Apply pagination
    let pageRows;
    if (getPaginationRowModel) {
      pageRows = applyPagination(pipeline, pagination).toArray();
    } else {
      pageRows = pipeline.toArray();
    }

    return { rows: pageRows, totalRowCount, filteredRowCount };
  }, [gpuTable, columnFilters, sorting, pagination, columns, getFilteredRowModel, getSortedRowModel, getPaginationRowModel]);

  const { rows: pageRows, totalRowCount, filteredRowCount } = processedResult;

  // Build row model (TanStack-compatible)
  const visibleColumns = useMemo(() => {
    return columns.filter(col => {
      const key = col.accessorKey || col.id;
      return columnVisibility[key] !== false;
    });
  }, [columns, columnVisibility]);

  const rowModel = useMemo(() => {
    return {
      rows: pageRows.map((rowData, index) => ({
        id: String(rowData.id ?? index),
        index,
        original: rowData,
        getValue: (columnId) => rowData[columnId],
        getVisibleCells: () => visibleColumns.map(col => ({
          id: `${index}_${col.accessorKey || col.id}`,
          column: buildColumnInstance(col, sorting, columnFilters, columnVisibility, onSortingChange, onColumnFiltersChange),
          getValue: () => rowData[col.accessorKey || col.id],
          getContext: () => ({
            getValue: () => rowData[col.accessorKey || col.id],
            row: { original: rowData },
            column: buildColumnInstance(col, sorting, columnFilters, columnVisibility, onSortingChange, onColumnFiltersChange),
            table: null,
          }),
        })),
      })),
      flatRows: pageRows.map((rowData, index) => ({
        id: String(rowData.id ?? index),
        original: rowData,
      })),
    };
  }, [pageRows, visibleColumns, sorting, columnFilters, columnVisibility]);

  // Build header groups (TanStack-compatible)
  const headerGroups = useMemo(() => {
    return [{
      id: 'header_0',
      headers: visibleColumns.map(col => ({
        id: col.accessorKey || col.id,
        column: buildColumnInstance(col, sorting, columnFilters, columnVisibility, onSortingChange, onColumnFiltersChange),
        getContext: () => ({
          column: buildColumnInstance(col, sorting, columnFilters, columnVisibility, onSortingChange, onColumnFiltersChange),
          header: { id: col.accessorKey || col.id },
          table: null,
        }),
      })),
    }];
  }, [visibleColumns, sorting, columnFilters, columnVisibility]);

  const flatHeaders = useMemo(() => {
    return headerGroups.flatMap(hg => hg.headers);
  }, [headerGroups]);

  // Pagination helpers
  const pageCount = Math.ceil(filteredRowCount / pagination.pageSize);

  const canPreviousPage = pagination.pageIndex > 0;
  const canNextPage = pagination.pageIndex < pageCount - 1;

  const nextPage = useCallback(() => {
    if (onPaginationChange && canNextPage) {
      onPaginationChange(prev => ({ ...prev, pageIndex: prev.pageIndex + 1 }));
    }
  }, [onPaginationChange, canNextPage]);

  const previousPage = useCallback(() => {
    if (onPaginationChange && canPreviousPage) {
      onPaginationChange(prev => ({ ...prev, pageIndex: prev.pageIndex - 1 }));
    }
  }, [onPaginationChange, canPreviousPage]);

  const setPageIndex = useCallback((index) => {
    if (onPaginationChange) {
      onPaginationChange(prev => ({ ...prev, pageIndex: index }));
    }
  }, [onPaginationChange]);

  const setPageSize = useCallback((size) => {
    if (onPaginationChange) {
      onPaginationChange(prev => ({ ...prev, pageSize: size, pageIndex: 0 }));
    }
  }, [onPaginationChange]);

  // Sorting helpers
  const setSorting = useCallback((updater) => {
    if (onSortingChange) onSortingChange(updater);
  }, [onSortingChange]);

  const resetSorting = useCallback(() => {
    if (onSortingChange) onSortingChange([]);
  }, [onSortingChange]);

  // Filter helpers
  const setColumnFilters = useCallback((updater) => {
    if (onColumnFiltersChange) onColumnFiltersChange(updater);
  }, [onColumnFiltersChange]);

  const resetColumnFilters = useCallback(() => {
    if (onColumnFiltersChange) onColumnFiltersChange([]);
  }, [onColumnFiltersChange]);

  const setGlobalFilter = useCallback((value) => {
    if (onGlobalFilterChange) onGlobalFilterChange(value);
  }, [onGlobalFilterChange]);

  // Visibility helpers
  const setColumnVisibility = useCallback((updater) => {
    if (onColumnVisibilityChange) onColumnVisibilityChange(updater);
  }, [onColumnVisibilityChange]);

  // Selection helpers
  const setRowSelection = useCallback((updater) => {
    if (onRowSelectionChange) onRowSelectionChange(updater);
  }, [onRowSelectionChange]);

  // Build the table instance
  return {
    // Row model
    getRowModel: () => rowModel,
    getHeaderGroups: () => headerGroups,
    getFlatHeaders: () => flatHeaders,
    getPrePaginationRowModel: () => ({ rows: [], flatRows: [] }),

    // State
    getState: () => ({
      sorting,
      columnFilters,
      globalFilter,
      pagination,
      columnVisibility,
      rowSelection,
      gpu: {
        isLoading,
        isComputing,
        enginePath,
        totalRowCount,
        filteredRowCount,
        timing: null,
        memoryUsed: 0,
      },
    }),

    // Sorting
    setSorting,
    resetSorting,

    // Filters
    setColumnFilters,
    resetColumnFilters,
    setGlobalFilter,

    // Pagination
    setPagination: onPaginationChange || (() => {}),
    setPageIndex,
    setPageSize,
    getPageCount: () => pageCount,
    getCanPreviousPage: () => canPreviousPage,
    getCanNextPage: () => canNextPage,
    previousPage,
    nextPage,

    // Visibility
    setColumnVisibility,
    getVisibleFlatColumns: () => visibleColumns.map(col =>
      buildColumnInstance(col, sorting, columnFilters, columnVisibility, onSortingChange, onColumnFiltersChange)
    ),

    // Selection
    setRowSelection,
    getSelectedRowModel: () => ({ rows: [], flatRows: [] }),
    getIsAllRowsSelected: () => false,
    toggleAllRowsSelected: () => {},

    // GPU extensions
    getIsLoading: () => isLoading,
    getIsComputing: () => isComputing,
    getEnginePath: () => enginePath,
    getTiming: () => null,
    getMemoryUsage: () => 0,
    getTotalRowCount: () => totalRowCount,
    getFilteredRowCount: () => filteredRowCount,
    getGPUTable: () => gpuTable,
    invalidate: () => {},
    destroy: () => {
      if (destroyRef.current) {
        destroyRef.current.destroy();
        destroyRef.current = null;
      }
    },
  };
}

// Build a column instance object (TanStack-compatible)
function buildColumnInstance(colDef, sorting, columnFilters, columnVisibility, onSortingChange, onColumnFiltersChange) {
  const id = colDef.accessorKey || colDef.id;

  const sortEntry = sorting.find(s => s.id === id);
  const filterEntry = columnFilters.find(f => f.id === id);
  const isVisible = columnVisibility[id] !== false;

  return {
    id,
    columnDef: {
      ...colDef,
      cell: colDef.cell || (info => info.getValue()),
    },
    getIsSorted: () => sortEntry ? (sortEntry.desc ? 'desc' : 'asc') : false,
    getToggleSortingHandler: () => () => {
      if (!onSortingChange) return;
      onSortingChange(prev => {
        const existing = prev.find(s => s.id === id);
        if (!existing) return [{ id, desc: false }];
        if (!existing.desc) return [{ id, desc: true }];
        return prev.filter(s => s.id !== id);
      });
    },
    getCanSort: () => true,
    getIsFiltered: () => !!filterEntry,
    getFilterValue: () => filterEntry?.value,
    setFilterValue: (value) => {
      if (!onColumnFiltersChange) return;
      onColumnFiltersChange(prev => {
        const filtered = prev.filter(f => f.id !== id);
        if (value === undefined || value === null || value === '') return filtered;
        return [...filtered, { id, value }];
      });
    },
    getCanFilter: () => true,
    getIsGrouped: () => false,
    getToggleGroupingHandler: () => () => {},
    getIsVisible: () => isVisible,
    getToggleVisibilityHandler: () => () => {},
  };
}

export { useGPUTable };
