# System Design

High-level architecture for GPUTable.

## Overview

GPUTable is a headless, WebGPU-accelerated tabular data manipulation library. It provides columnar storage with typed arrays, lazy pipeline evaluation, and automatic GPU/CPU routing.

## Architecture

```
┌──────────────────────────────────────────────────┐
│  User API (GPUTable class)                       │
│  .from() .filter() .sort() .agg() .toArray()     │
└────────────────────┬─────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────┐
│  Pipeline (Lazy DAG)                             │
│  Builds operation chain, fuses filters,          │
│  pushes projections, optimizes limits            │
└────────────────────┬─────────────────────────────┘
                     │
┌────────────────────▼─────────────────────────────┐
│  Engine Planner                                  │
│  Routes ops to GPU or CPU based on:              │
│  - Data size thresholds                          │
│  - Column types (string = CPU)                   │
│  - Forced engine via .using()                    │
└───────┬──────────────────────────┬───────────────┘
        │                          │
┌───────▼──────────┐  ┌───────────▼───────────────┐
│  CPU Engine       │  │  GPU Engine               │
│  Typed array ops  │  │  WGSL compute shaders     │
│  String handling  │  │  Buffer pool management   │
│  Small datasets   │  │  Bitmask/index pipelines  │
└──────────────────┘  └───────────────────────────┘
```

## Data Flow

```
Input (rows/columns/CSV)
    │
    ▼
Schema Validation + Type Inference
    │
    ▼
Columnar Storage (TypedArrays)
    │
    ▼
Lazy Pipeline Construction
    │
    ▼
Terminal Method Called (.toArray, .count, etc.)
    │
    ▼
Engine Planner Routes Operations
    │
    ├── GPU Path: Upload → Compute → Readback
    │
    └── CPU Path: TypedArray Operations
    │
    ▼
Result Materialization
```

## Key Design Decisions

1. **Columnar storage** — Cache-friendly on CPU, maps directly to GPU buffers
2. **Lazy evaluation** — Enables filter fusion, projection pushdown, limit optimization
3. **Immutable by default** — Operations return new references, COW for buffers
4. **Progressive enhancement** — Full CPU fallback when WebGPU unavailable
5. **Threshold-based routing** — GPU overhead only pays off at scale
