---
owns:
  - src/core/**
  - src/engine/**
  - src/ops/**
  - src/io/**
touches: []
depends_on:
  - docs/architecture/system-design.md
---

# GPUTable Core

**Goal:** Headless, WebGPU-accelerated tabular data manipulation library with columnar storage, lazy pipelines, and automatic GPU/CPU routing.

## Column Types

| Type | JS Storage | GPU Storage |
|------|-----------|-------------|
| `f32` | `Float32Array` | `f32` buffer |
| `f64` | `Float64Array` | `f32` (downcast) |
| `i32` | `Int32Array` | `i32` buffer |
| `u32` | `Uint32Array` | `u32` buffer |
| `bool` | `Uint8Array` | `u32` (packed) |
| `string` | `string[]` | N/A (CPU-only) |
| `date` | `Float64Array` | `f32` (epoch s) |
| `category` | `Uint16Array` + dict | `u16` buffer |

## Operations

- **Filter** — `==`, `!=`, `>`, `>=`, `<`, `<=`, `between`, `in`, `isNull`, `isNotNull`
- **Sort** — single/multi-column, asc/desc
- **Aggregation** — sum, mean, min, max, count, std, variance, median
- **GroupBy** — single/multi-column with aggregation
- **Join** — inner, left, right, outer (equi-join)
- **Column ops** — select, drop, rename, addColumn, mutate
- **Search** — exact match, prefix, numeric range

## Engine Routing Thresholds

| Operation | GPU Threshold |
|-----------|--------------|
| Filter (numeric) | >10K rows |
| Sort | >50K rows |
| Aggregation | >100K rows |
| GroupBy + Agg | >50K rows |
| Join (hash) | >100K rows |
| Column transform | >50K rows |

## Files

- `src/core/` — Schema, table class, column storage
- `src/engine/gpu/` — WebGPU compute, buffer pool
- `src/engine/cpu/` — TypedArray CPU implementations
- `src/engine/planner/` — Auto-routing logic
- `src/ops/` — Operation implementations
- `src/io/` — CSV, JSON, Arrow parsers
