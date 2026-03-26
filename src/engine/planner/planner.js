// src/engine/planner/planner.js - Decides whether to route operations to GPU or CPU

const THRESHOLDS = {
  filter: 10_000,
  sort: 50_000,
  agg: 100_000,
  groupBy: 50_000,
  join: 100_000,
  transform: 50_000,
};

const GPU_TYPES = new Set(['f32', 'f64', 'i32', 'u32', 'bool', 'category', 'date']);
const CPU_ONLY_TYPES = new Set(['string']);

class EnginePlanner {
  constructor(gpuAvailable = false) {
    this._gpuAvailable = gpuAvailable;
    this._thresholds = { ...THRESHOLDS };
  }

  get gpuAvailable() {
    return this._gpuAvailable;
  }

  setGPUAvailable(available) {
    this._gpuAvailable = available;
  }

  // Decide engine path for an operation
  route(operation, rowCount, colType, forcedEngine) {
    if (forcedEngine) return forcedEngine;
    if (!this._gpuAvailable) return 'cpu';
    if (colType && CPU_ONLY_TYPES.has(colType)) return 'cpu';

    const threshold = this._thresholds[operation];
    if (!threshold) return 'cpu';

    return rowCount > threshold ? 'gpu' : 'cpu';
  }

  // Check if a column type supports GPU operations
  isGPUCompatible(colType) {
    return GPU_TYPES.has(colType) && !CPU_ONLY_TYPES.has(colType);
  }
}

export { EnginePlanner, THRESHOLDS };
