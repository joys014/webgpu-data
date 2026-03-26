// radix_sort.wgsl - Radix sort building blocks for f32 keys
// Sorts by producing index arrays (argsort), not by reordering data

// Convert f32 to sortable u32 (IEEE 754 bit trick)
fn float_to_sortable(f : f32) -> u32 {
  let bits = bitcast<u32>(f);
  // If sign bit set, flip all bits; else flip only sign bit
  let mask = select(0x80000000u, 0xFFFFFFFFu, (bits & 0x80000000u) != 0u);
  return bits ^ mask;
}

// Phase 1: Count histogram for 8-bit digit at given shift
@group(0) @binding(0) var<storage, read> keys : array<f32>;
@group(0) @binding(1) var<storage, read> indices_in : array<u32>;
@group(0) @binding(2) var<storage, read_write> histogram : array<atomic<u32>>;
@group(0) @binding(3) var<uniform> sort_params : SortParams;

struct SortParams {
  length : u32,
  shift : u32,   // bit shift for current digit (0, 8, 16, 24)
  descending : u32,
  _pad : u32,
}

@compute @workgroup_size(256)
fn histogram_pass(@builtin(global_invocation_id) gid : vec3u) {
  let i = gid.x;
  if (i >= sort_params.length) { return; }

  let idx = indices_in[i];
  var sortable = float_to_sortable(keys[idx]);
  if (sort_params.descending == 1u) {
    sortable = ~sortable;
  }
  let digit = (sortable >> sort_params.shift) & 0xFFu;
  atomicAdd(&histogram[digit], 1u);
}

// Phase 2: Scatter elements to sorted positions using prefix-summed histogram
@group(0) @binding(0) var<storage, read> keys2 : array<f32>;
@group(0) @binding(1) var<storage, read> indices_in2 : array<u32>;
@group(0) @binding(2) var<storage, read_write> indices_out : array<u32>;
@group(0) @binding(3) var<storage, read_write> offsets : array<atomic<u32>>;
@group(0) @binding(4) var<uniform> sort_params2 : SortParams;

@compute @workgroup_size(256)
fn scatter_pass(@builtin(global_invocation_id) gid : vec3u) {
  let i = gid.x;
  if (i >= sort_params2.length) { return; }

  let idx = indices_in2[i];
  var sortable = float_to_sortable(keys2[idx]);
  if (sort_params2.descending == 1u) {
    sortable = ~sortable;
  }
  let digit = (sortable >> sort_params2.shift) & 0xFFu;
  let pos = atomicAdd(&offsets[digit], 1u);
  indices_out[pos] = idx;
}
