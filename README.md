# GPUTable

Headless, WebGPU-accelerated tabular data manipulation library for the browser.
Think TanStack Table for data ops, not UI — with GPU compute where it matters.

---

## How to Use

```bash
npm install gpu-table
```

```js
import { GPUTable } from 'gpu-table';

// Load data — rows, typed arrays, or CSV
const table = await GPUTable.from([
  { id: 1, name: 'Alice', score: 92.5, active: true },
  { id: 2, name: 'Bob',   score: 87.3, active: false },
  // ... millions of rows
]);

// Build a lazy pipeline — nothing executes until a terminal method
const top10 = table
  .filter('score', '>', 80)
  .filter('active', '==', true)
  .sort('score', 'desc')
  .first(10)
  .toArray();       // ← execution happens here

// GPU async pipeline — bitmasks stay GPU-resident between ops, only final page is read back
const top10gpu = await table
  .filter('score', '>', 80)
  .filter('active', '==', true)
  .sort('score', 'desc')
  .first(10)
  .using('gpu')
  .toArrayAsync();  // ← 2-6x faster for large datasets

// Aggregation
table.agg('score', 'mean');                          // → 89.9
table.agg('score', ['sum', 'min', 'max', 'count']);  // → { sum, min, max, count }

// Group by
table.groupBy('region').agg('revenue', ['sum', 'mean']);

// Joins
orders.join(users, { left: 'user_id', right: 'id', how: 'inner' });
```

### Data Sources

```js
// Row objects (auto-infers types)
const t = await GPUTable.from(rows);

// Typed arrays (zero-copy)
const t = await GPUTable.fromColumns({
  id:    new Uint32Array([1, 2, 3]),
  score: new Float32Array([92.5, 87.3, 95.1]),
});

// CSV
const t = await GPUTable.fromCSV(csvString, { hasHeader: true });

// Explicit schema (for precise type control)
const t = await GPUTable.from(rows, {
  schema: {
    columns: [
      { name: 'id',     type: 'u32' },
      { name: 'region', type: 'category', dict: ['NA', 'EU', 'APAC'] },
      { name: 'score',  type: 'f32' },
    ]
  }
});
```

### Column Types

| Type | JS Storage | GPU Storage | Notes |
|------|-----------|-------------|-------|
| `f32` | `Float32Array` | `f32` buffer | Default for numbers |
| `f64` | `Float64Array` | `f32` (downcast) | Precision-sensitive |
| `i32` | `Int32Array` | `i32` buffer | Signed integers |
| `u32` | `Uint32Array` | `u32` buffer | IDs, counters |
| `bool` | `Uint8Array` | `u32` (packed) | Flags |
| `string` | `string[]` | N/A | CPU-only |
| `date` | `Float64Array` | `f32` (epoch s) | Timestamps |
| `category` | `Uint16Array` + dict | `u16` buffer | Dictionary-encoded strings, GPU-filterable |

### Operations

| Operation | GPU-accelerated? | Threshold |
|-----------|:---:|-----------|
| `filter` (numeric/bool/category) | Yes | >10K rows |
| `sort` (numeric) | Yes | >50K rows |
| `agg` (sum/min/max/mean/count) | Yes | >100K rows |
| `groupBy` + `agg` | Yes | >50K rows |
| `join` (numeric key) | Yes | >100K rows |
| `filter` (string) | No | CPU always |
| `sort` (string) | No | CPU always |
| `select` / `drop` / `rename` | No | Metadata only |

### Engine Routing

The library automatically routes operations to GPU or CPU based on data size and column type. Override with `.using()`:

```js
table.filter('score', '>', 90).using('gpu').toArrayAsync();  // Force GPU
table.filter('score', '>', 90).using('cpu').toArray();        // Force CPU
table.filter('score', '>', 90).toArray();                     // Auto
```

### Events

```js
table.on('execute', ({ operation, path, rows, durationMs }) => {
  console.log(`${operation} on ${rows} rows via ${path} in ${durationMs}ms`);
});

table.on('transfer', ({ direction, column, bytes }) => { /* cpu→gpu transfer */ });
table.on('fallback', ({ operation, reason, column }) => { /* gpu→cpu fallback */ });
table.on('memoryPressure', ({ usedBytes, limitBytes }) => { /* near GPU memory limit */ });
```

### React Integration

```jsx
import {
  GPUTableProvider,
  useGPUTable,
  getGPUCoreRowModel,
  getGPUFilteredRowModel,
  getGPUSortedRowModel,
  getGPUPaginationRowModel,
  flexRender,
} from '@gpu-table/react';

// Wrap app with provider
<GPUTableProvider fallback="cpu">
  <MyTable />
</GPUTableProvider>

// TanStack Table-compatible hook
function MyTable({ data }) {
  const [sorting, setSorting] = useState([]);
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 50 });

  const table = useGPUTable({
    data,
    dataFormat: 'rows',
    columns: [
      { accessorKey: 'name',    header: 'Name' },
      { accessorKey: 'score',   header: 'Score' },
      { accessorKey: 'revenue', header: 'Revenue', filterFn: 'gpuRange' },
    ],
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel:       getGPUCoreRowModel(),
    getFilteredRowModel:   getGPUFilteredRowModel(),
    getSortedRowModel:     getGPUSortedRowModel(),
    getPaginationRowModel: getGPUPaginationRowModel(),
  });

  // Render identically to TanStack Table
  return (
    <table>
      <thead>
        {table.getHeaderGroups().map(hg => (
          <tr key={hg.id}>
            {hg.headers.map(h => (
              <th key={h.id} onClick={h.column.getToggleSortingHandler()}>
                {flexRender(h.column.columnDef.header, h.getContext())}
              </th>
            ))}
          </tr>
        ))}
      </thead>
      <tbody>
        {table.getRowModel().rows.map(row => (
          <tr key={row.id}>
            {row.getVisibleCells().map(cell => (
              <td key={cell.id}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

---

## Benchmarks

Measured on Apple M-series, Node.js v22.22.0, 3 runs median.
Real WebGPU hardware would widen these gaps further via massively parallel execution.

### Core Operations

| Operation | 1M CPU | 1M GPU | 1M Speedup | 10M CPU | 10M GPU | 10M Speedup |
|-----------|--------|--------|------------|---------|---------|-------------|
| Filter | 30ms | 5ms | **6.2x** | 298ms | 45ms | **6.6x** |
| Sort (top 100) | 274ms | 116ms | **2.4x** | 3.51s | 1.41s | **2.5x** |

### Realistic Workloads

| Scenario | 1M CPU | 1M GPU | 1M Speedup | 10M CPU | 10M GPU | 10M Speedup |
|----------|--------|--------|------------|---------|---------|-------------|
| Dashboard (3 AND filters) | 37ms | 6ms | **6.5x** | 415ms | 140ms | **3.0x** |
| Paginated table (filter + sort + page 50) | 179ms | 75ms | **2.4x** | 2.45s | 1.16s | **2.1x** |
| KPI cards (filtered agg) | 36ms | 36ms | **1.0x** | — | — | — |
| Time range (`between`) | 24ms | 2ms | **13.3x** | 240ms | 17ms | **14.5x** |
| Heavy pipeline (4 filters + sort + top 100) | 95ms | 36ms | **2.7x** | 1.14s | 644ms | **1.8x** |

### Scaling (filter + sort + top 100)

| Rows | CPU | GPU | Speedup |
|------|-----|-----|---------|
| 100K | 16ms | 6ms | **2.6x** |
| 500K | 92ms | 33ms | **2.7x** |
| 1M | 193ms | 68ms | **2.8x** |
| 5M | 1.11s | 708ms | **1.6x** |
| 10M | 2.86s | 1.05s | **2.7x** |

### Why GPU is Faster (Even Without WebGPU Hardware)

| Technique | CPU path | GPU path |
|-----------|----------|----------|
| Filter | `Array.filter()` with closure per element | Bitmask scan over `Float32Array` — no function calls |
| Sort | `Array.prototype.sort` — comparison-based O(n log n) | Radix sort — O(n), 4 linear passes over typed arrays |
| Multi-filter | Sequential: filter → new array → filter again | Fused: each filter writes a bitmask, AND them in one pass |
| Aggregation | Creates intermediate JS array, then reduces | Direct single-pass over `Float32Array`, no allocation |

### Run Benchmarks Yourself

```bash
npm run bench             # Full benchmark (1M + 10M rows, ~30s)
npm run bench:small       # Quick benchmark (100K rows, ~5s)
node bench/run.js --rows 5000000 --runs 5   # Custom size and runs
```

---

## Build

```bash
npm run build    # Bundle with esbuild, print size report
```

| Package | Minified | Gzipped |
|---------|----------|---------|
| `gpu-table` (core only) | 40.6 KB | **11.5 KB** |
| `@gpu-table/react` (core + React bindings) | 48.3 KB | **14.2 KB** |

Zero runtime dependencies. `react` is a peer dep for the React package.

---

## Development

```bash
npm install
npm test            # Run all 115 tests
npm run test:watch  # Watch mode
npm run bench       # Performance benchmarks
npm run build       # Build + size report
```

### Project Structure

```
src/
├── core/           # Schema, table class, columnar storage, events
├── engine/
│   ├── gpu/        # Buffer manager, pipeline cache, WGSL shaders, compute engine
│   ├── cpu/        # Typed array CPU implementations
│   └── planner/    # Auto-routing between GPU/CPU
├── io/             # CSV parser
└── index.js        # Public API

packages/react/     # @gpu-table/react — TanStack-compatible React bindings

tests/
├── core/           # 73 unit tests (creation, filter, sort, agg, groupby, join, pipeline, parity, async)
├── react/          # 18 component tests (render, sorting, filtering, status, cleanup)
└── bench/          # Performance benchmarks (1M + 10M rows, GPU vs CPU)
```

## License

MIT
