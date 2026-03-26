---
owns:
  - packages/react/**
touches:
  - src/core/**
depends_on:
  - docs/features/gpu-table-core.md
---

# GPUTable React

**Goal:** React bindings for GPUTable following TanStack Table's API pattern — one hook, one instance, GPU-accelerated row models.

## Key Exports

- `GPUTableProvider` — Context provider, initializes WebGPU device
- `useGPUTable(options)` — Main hook, returns table instance
- `useGPUDevice()` — Access the shared GPUDevice
- `getGPUCoreRowModel()` — Core row model
- `getGPUFilteredRowModel()` — GPU-accelerated filtering
- `getGPUSortedRowModel()` — GPU-accelerated sorting
- `getGPUPaginationRowModel()` — GPU-accelerated pagination
- `flexRender()` — Render helper (same as TanStack)

## Files

- `packages/react/provider.tsx` — GPUTableProvider, useGPUDevice
- `packages/react/useGPUTable.ts` — Main hook
- `packages/react/rowModels/` — GPU row model implementations
- `packages/react/filterFns/` — GPU filter functions
- `packages/react/aggregationFns/` — GPU aggregation functions
