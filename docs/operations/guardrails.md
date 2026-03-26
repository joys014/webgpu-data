# Guardrails

Things that silently break across modules if touched wrong. Each section explains what the contract is, where it's consumed, and what goes wrong if violated.

---

## 1. Column Type System Contract

GPU and CPU code paths must agree on column type mappings. The type string (e.g., `f32`, `u32`, `category`) determines which TypedArray is used on CPU and which buffer format on GPU.

### The contract

| Type | CPU Storage | GPU Storage |
|------|-------------|-------------|
| `f32` | `Float32Array` | `f32` buffer |
| `f64` | `Float64Array` | `f32` (downcast) |
| `i32` | `Int32Array` | `i32` buffer |
| `u32` | `Uint32Array` | `u32` buffer |
| `bool` | `Uint8Array` | `u32` (packed) |
| `string` | `string[]` | N/A (CPU-only) |
| `date` | `Float64Array` | `f32` (epoch s) |
| `category` | `Uint16Array` + dict | `u16` buffer |

### Where it's consumed

- `gpu-table/core/` — schema definition and validation
- `gpu-table/engine/gpu/` — buffer upload and shader generation
- `gpu-table/engine/cpu/` — typed array operations
- `gpu-table/io/` — CSV/JSON parsing writes into typed arrays

### What breaks if violated

Adding a new type to one engine without the other causes silent data corruption or shader compilation failures. GPU shaders reference the type to determine buffer bindings.

---

## 2. GPU/CPU Result Parity

Both engine paths must produce identical results for the same input and operation chain.

### The contract

For any operation (filter, sort, agg, groupBy, join), the CPU path and GPU path must return the same rows in the same order (for ordered operations) or the same set (for unordered operations). Float precision tolerance: f32 rounding is acceptable.

### Where it's consumed

- Every operation in `gpu-table/ops/`
- Engine routing in `gpu-table/engine/planner/`
- `tests/core/parity.test.ts`

### What breaks if violated

Users switching between CPU and GPU paths (or the auto-router choosing differently based on data size) get different results. No error, just wrong data.
