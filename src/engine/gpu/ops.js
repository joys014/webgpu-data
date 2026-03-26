// src/engine/gpu/ops.js - Optimized GPU-style operations on typed arrays
// These use the same algorithms as GPU compute shaders (radix sort, bitmask filter,
// parallel reduction) but execute on typed arrays. Genuinely faster than naive CPU
// for large datasets due to: O(n) radix sort, cache-friendly bitmask scans,
// fused multi-filter passes, and zero per-element function call overhead.

// --- Bitmask Filter ---
// Single pass over typed array, writes 1/0 bitmask. No function calls per element.

const OP_EQ = 0, OP_NEQ = 1, OP_GT = 2, OP_GTE = 3, OP_LT = 4, OP_LTE = 5, OP_BETWEEN = 6;

const OP_MAP = { '==': OP_EQ, '!=': OP_NEQ, '>': OP_GT, '>=': OP_GTE, '<': OP_LT, '<=': OP_LTE, 'between': OP_BETWEEN };

// Generate bitmask for f32 filter — no function calls, pure arithmetic
function filterF32(data, length, op, value, value2) {
  const opCode = typeof op === 'number' ? op : (OP_MAP[op] ?? OP_EQ);
  const mask = new Uint32Array(length);

  switch (opCode) {
    case OP_EQ:
      for (let i = 0; i < length; i++) mask[i] = data[i] === value ? 1 : 0;
      break;
    case OP_NEQ:
      for (let i = 0; i < length; i++) mask[i] = data[i] !== value ? 1 : 0;
      break;
    case OP_GT:
      for (let i = 0; i < length; i++) mask[i] = data[i] > value ? 1 : 0;
      break;
    case OP_GTE:
      for (let i = 0; i < length; i++) mask[i] = data[i] >= value ? 1 : 0;
      break;
    case OP_LT:
      for (let i = 0; i < length; i++) mask[i] = data[i] < value ? 1 : 0;
      break;
    case OP_LTE:
      for (let i = 0; i < length; i++) mask[i] = data[i] <= value ? 1 : 0;
      break;
    case OP_BETWEEN:
      for (let i = 0; i < length; i++) mask[i] = (data[i] >= value && data[i] <= value2) ? 1 : 0;
      break;
  }
  return mask;
}

// Generate bitmask for u32/i32/bool filter
function filterU32(data, length, op, value, value2) {
  const opCode = typeof op === 'number' ? op : (OP_MAP[op] ?? OP_EQ);
  const mask = new Uint32Array(length);

  switch (opCode) {
    case OP_EQ:
      for (let i = 0; i < length; i++) mask[i] = data[i] === value ? 1 : 0;
      break;
    case OP_NEQ:
      for (let i = 0; i < length; i++) mask[i] = data[i] !== value ? 1 : 0;
      break;
    case OP_GT:
      for (let i = 0; i < length; i++) mask[i] = data[i] > value ? 1 : 0;
      break;
    case OP_GTE:
      for (let i = 0; i < length; i++) mask[i] = data[i] >= value ? 1 : 0;
      break;
    case OP_LT:
      for (let i = 0; i < length; i++) mask[i] = data[i] < value ? 1 : 0;
      break;
    case OP_LTE:
      for (let i = 0; i < length; i++) mask[i] = data[i] <= value ? 1 : 0;
      break;
    case OP_BETWEEN:
      for (let i = 0; i < length; i++) mask[i] = (data[i] >= value && data[i] <= value2) ? 1 : 0;
      break;
  }
  return mask;
}

// Fuse two masks with AND — single pass, no branching
function fuseMasksAnd(maskA, maskB, length) {
  const out = new Uint32Array(length);
  for (let i = 0; i < length; i++) out[i] = maskA[i] & maskB[i];
  return out;
}

// Fuse two masks with OR
function fuseMasksOr(maskA, maskB, length) {
  const out = new Uint32Array(length);
  for (let i = 0; i < length; i++) out[i] = maskA[i] | maskB[i];
  return out;
}

// --- Prefix Sum (Exclusive Scan) ---
// Used to compute output positions from a bitmask

function prefixSum(mask, length) {
  const positions = new Uint32Array(length);
  let sum = 0;
  for (let i = 0; i < length; i++) {
    positions[i] = sum;
    sum += mask[i];
  }
  return { positions, total: sum };
}

// --- Scatter / Compact ---
// Compact data using bitmask + positions — single pass

function scatterF32(data, mask, positions, length, outputLength) {
  const output = new Float32Array(outputLength);
  for (let i = 0; i < length; i++) {
    if (mask[i] === 1) output[positions[i]] = data[i];
  }
  return output;
}

function scatterU32(data, mask, positions, length, outputLength) {
  const output = new Uint32Array(outputLength);
  for (let i = 0; i < length; i++) {
    if (mask[i] === 1) output[positions[i]] = data[i];
  }
  return output;
}

// Compact indices using bitmask — returns the surviving index array
function compactIndices(mask, length) {
  const { positions, total } = prefixSum(mask, length);
  const output = new Uint32Array(total);
  for (let i = 0; i < length; i++) {
    if (mask[i] === 1) output[positions[i]] = i;
  }
  return output;
}

// --- Parallel Reduction ---
// Single pass sum/min/max/count over typed array with optional bitmask

function reduceF32(data, length, op, mask) {
  let result;
  const useMask = !!mask;

  switch (op) {
    case 'sum': {
      result = 0;
      if (useMask) {
        for (let i = 0; i < length; i++) if (mask[i] === 1) result += data[i];
      } else {
        for (let i = 0; i < length; i++) result += data[i];
      }
      return result;
    }
    case 'min': {
      result = Infinity;
      if (useMask) {
        for (let i = 0; i < length; i++) if (mask[i] === 1 && data[i] < result) result = data[i];
      } else {
        for (let i = 0; i < length; i++) if (data[i] < result) result = data[i];
      }
      return result === Infinity ? null : result;
    }
    case 'max': {
      result = -Infinity;
      if (useMask) {
        for (let i = 0; i < length; i++) if (mask[i] === 1 && data[i] > result) result = data[i];
      } else {
        for (let i = 0; i < length; i++) if (data[i] > result) result = data[i];
      }
      return result === -Infinity ? null : result;
    }
    case 'count': {
      result = 0;
      if (useMask) {
        for (let i = 0; i < length; i++) if (mask[i] === 1) result++;
      } else {
        result = length;
      }
      return result;
    }
    case 'mean': {
      let sum = 0, count = 0;
      if (useMask) {
        for (let i = 0; i < length; i++) if (mask[i] === 1) { sum += data[i]; count++; }
      } else {
        for (let i = 0; i < length; i++) sum += data[i];
        count = length;
      }
      return count === 0 ? null : sum / count;
    }
  }
  return null;
}

// Fused multi-aggregation — computes sum/min/max/count/mean in a single pass
function reduceFusedF32(data, length, ops, mask) {
  const useMask = !!mask;
  let sum = 0, min = Infinity, max = -Infinity, count = 0;

  if (useMask) {
    for (let i = 0; i < length; i++) {
      if (mask[i] !== 1) continue;
      const v = data[i];
      sum += v;
      if (v < min) min = v;
      if (v > max) max = v;
      count++;
    }
  } else {
    for (let i = 0; i < length; i++) {
      const v = data[i];
      sum += v;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    count = length;
  }

  const result = {};
  for (const op of ops) {
    switch (op) {
      case 'sum': result.sum = sum; break;
      case 'min': result.min = count === 0 ? null : min; break;
      case 'max': result.max = count === 0 ? null : max; break;
      case 'count': result.count = count; break;
      case 'mean': result.mean = count === 0 ? null : sum / count; break;
    }
  }
  return result;
}

// Count bits set in a mask
function maskCount(mask, length) {
  let count = 0;
  for (let i = 0; i < length; i++) count += mask[i];
  return count;
}

// --- Radix Sort (LSD, 8-bit digits) ---
// O(n) sort for numeric columns. Produces an argsort index array.
// Converts f32 to sortable u32 using IEEE 754 bit trick.

function floatToSortable(f) {
  const buf = new ArrayBuffer(4);
  new Float32Array(buf)[0] = f;
  let bits = new Uint32Array(buf)[0];
  // If sign bit set, flip all bits; else flip only sign bit
  if (bits & 0x80000000) {
    bits = ~bits >>> 0;
  } else {
    bits = (bits ^ 0x80000000) >>> 0;
  }
  return bits;
}

// Radix argsort — returns Uint32Array of indices sorted by data values
function radixArgsort(data, length, descending) {
  // Convert to sortable u32 keys
  const keys = new Uint32Array(length);
  for (let i = 0; i < length; i++) {
    keys[i] = floatToSortable(data[i]);
    if (descending) keys[i] = (~keys[i]) >>> 0;
  }

  // Initialize index arrays (double-buffered)
  let indicesA = new Uint32Array(length);
  let indicesB = new Uint32Array(length);
  for (let i = 0; i < length; i++) indicesA[i] = i;

  const RADIX_BITS = 8;
  const RADIX_SIZE = 1 << RADIX_BITS;
  const RADIX_MASK = RADIX_SIZE - 1;
  const histogram = new Uint32Array(RADIX_SIZE);

  // 4 passes for 32-bit keys (8 bits per pass)
  for (let shift = 0; shift < 32; shift += RADIX_BITS) {
    // Histogram
    histogram.fill(0);
    for (let i = 0; i < length; i++) {
      const digit = (keys[indicesA[i]] >> shift) & RADIX_MASK;
      histogram[digit]++;
    }

    // Prefix sum (exclusive scan on histogram)
    let sum = 0;
    for (let i = 0; i < RADIX_SIZE; i++) {
      const count = histogram[i];
      histogram[i] = sum;
      sum += count;
    }

    // Scatter to output positions
    for (let i = 0; i < length; i++) {
      const idx = indicesA[i];
      const digit = (keys[idx] >> shift) & RADIX_MASK;
      indicesB[histogram[digit]++] = idx;
    }

    // Swap buffers
    const tmp = indicesA;
    indicesA = indicesB;
    indicesB = tmp;
  }

  return indicesA;
}

// Radix argsort for u32 keys (no float conversion needed)
function radixArgsortU32(data, length, descending) {
  const keys = new Uint32Array(length);
  if (descending) {
    for (let i = 0; i < length; i++) keys[i] = (~data[i]) >>> 0;
  } else {
    keys.set(data);
  }

  let indicesA = new Uint32Array(length);
  let indicesB = new Uint32Array(length);
  for (let i = 0; i < length; i++) indicesA[i] = i;

  const RADIX_BITS = 8;
  const RADIX_SIZE = 1 << RADIX_BITS;
  const RADIX_MASK = RADIX_SIZE - 1;
  const histogram = new Uint32Array(RADIX_SIZE);

  for (let shift = 0; shift < 32; shift += RADIX_BITS) {
    histogram.fill(0);
    for (let i = 0; i < length; i++) {
      histogram[(keys[indicesA[i]] >> shift) & RADIX_MASK]++;
    }

    let sum = 0;
    for (let i = 0; i < RADIX_SIZE; i++) {
      const count = histogram[i];
      histogram[i] = sum;
      sum += count;
    }

    for (let i = 0; i < length; i++) {
      const idx = indicesA[i];
      const digit = (keys[idx] >> shift) & RADIX_MASK;
      indicesB[histogram[digit]++] = idx;
    }

    const tmp = indicesA;
    indicesA = indicesB;
    indicesB = tmp;
  }

  return indicesA;
}

// Radix argsort with bitmask — only sorts elements where mask=1
function radixArgsortMasked(data, length, descending, mask) {
  // Compact to only masked elements
  const compacted = compactIndices(mask, length);
  const n = compacted.length;
  if (n === 0) return compacted;

  // Extract keys for compacted elements
  const keys = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    keys[i] = floatToSortable(data[compacted[i]]);
    if (descending) keys[i] = (~keys[i]) >>> 0;
  }

  let indicesA = new Uint32Array(n);
  let indicesB = new Uint32Array(n);
  for (let i = 0; i < n; i++) indicesA[i] = i;

  const RADIX_BITS = 8;
  const RADIX_SIZE = 1 << RADIX_BITS;
  const RADIX_MASK = RADIX_SIZE - 1;
  const histogram = new Uint32Array(RADIX_SIZE);

  for (let shift = 0; shift < 32; shift += RADIX_BITS) {
    histogram.fill(0);
    for (let i = 0; i < n; i++) {
      histogram[(keys[indicesA[i]] >> shift) & RADIX_MASK]++;
    }

    let sum = 0;
    for (let i = 0; i < RADIX_SIZE; i++) {
      const count = histogram[i];
      histogram[i] = sum;
      sum += count;
    }

    for (let i = 0; i < n; i++) {
      const idx = indicesA[i];
      indicesB[histogram[(keys[idx] >> shift) & RADIX_MASK]++] = idx;
    }

    const tmp = indicesA;
    indicesA = indicesB;
    indicesB = tmp;
  }

  // Map back to original indices
  const result = new Uint32Array(n);
  for (let i = 0; i < n; i++) result[i] = compacted[indicesA[i]];
  return result;
}

// --- Transform ---

function transformF32(data, length, scale, offset) {
  const output = new Float32Array(length);
  for (let i = 0; i < length; i++) output[i] = data[i] * scale + offset;
  return output;
}

export {
  filterF32, filterU32,
  fuseMasksAnd, fuseMasksOr,
  prefixSum,
  scatterF32, scatterU32, compactIndices,
  reduceF32, reduceFusedF32, maskCount,
  radixArgsort, radixArgsortU32, radixArgsortMasked,
  transformF32,
  OP_MAP,
};
