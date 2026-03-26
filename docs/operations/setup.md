# Setup

Installation and development guide for GPUTable.

## Prerequisites

- Node.js 22 LTS
- npm 10.x

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

## Testing

```bash
npm test
```

## Project Structure

```
gpu-table/                  # Core library (framework-agnostic)
├── src/
│   ├── core/               # Schema, table class, column storage
│   ├── engine/
│   │   ├── gpu/            # WebGPU compute shaders, buffer management
│   │   ├── cpu/            # Typed array CPU implementations
│   │   └── planner/        # Auto-routing between GPU/CPU
│   ├── io/                 # CSV, JSON, Arrow parsers
│   ├── ops/                # Filter, sort, agg, group, join, transform
│   └── index.ts            # Public API
├── tests/
│   ├── core/               # Core library unit tests
│   ├── react/              # React integration tests
│   └── bench/              # Performance benchmarks
└── packages/
    └── react/              # @gpu-table/react bindings
```
