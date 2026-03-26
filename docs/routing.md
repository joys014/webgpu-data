# Documentation Routing

Maps file patterns and keywords to their authoritative documentation.

## File-Pattern Routes

| Pattern | Owning Doc | Notes |
|---------|-----------|-------|
| `src/core/**` | `docs/features/gpu-table-core.md` | Schema, table class, column storage |
| `src/engine/**` | `docs/features/gpu-table-core.md` | GPU/CPU engines, planner |
| `src/ops/**` | `docs/features/gpu-table-core.md` | Operations: filter, sort, agg, etc. |
| `src/io/**` | `docs/features/gpu-table-core.md` | CSV, JSON, Arrow I/O |
| `packages/react/**` | `docs/features/gpu-table-react.md` | React bindings |
| `tests/**` | `docs/tests/` | Test plans |

## Keyword Routes

| Keyword | Route To |
|---------|----------|
| schema, column type, typed array | `docs/features/gpu-table-core.md` |
| filter, sort, agg, groupBy, join | `docs/features/gpu-table-core.md` |
| GPU buffer, WGSL, compute shader | `docs/features/gpu-table-core.md` |
| useGPUTable, provider, row model | `docs/features/gpu-table-react.md` |
| setup, install, dev server | `docs/operations/setup.md` |
| guardrail, contract, parity | `docs/operations/guardrails.md` |

## Top-Level Folders

| Folder | Purpose |
|--------|---------|
| `src/` | Core library source |
| `packages/` | Framework-specific packages (react) |
| `tests/` | All test files |
| `docs/` | Documentation |
