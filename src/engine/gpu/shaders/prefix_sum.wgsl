// prefix_sum.wgsl - Exclusive prefix sum (scan) on u32 array
// Used to compact filtered indices: scan the bitmask to get output positions

@group(0) @binding(0) var<storage, read> input : array<u32>;
@group(0) @binding(1) var<storage, read_write> output : array<u32>;
@group(0) @binding(2) var<storage, read_write> block_sums : array<u32>;
@group(0) @binding(3) var<uniform> params : ScanParams;

struct ScanParams {
  length : u32,
  _pad1 : u32,
  _pad2 : u32,
  _pad3 : u32,
}

var<workgroup> shared : array<u32, 512>;

// Blelloch scan within a workgroup
@compute @workgroup_size(256)
fn scan_blocks(
  @builtin(global_invocation_id) gid : vec3u,
  @builtin(local_invocation_id) lid : vec3u,
  @builtin(workgroup_id) wid : vec3u,
) {
  let block_offset = wid.x * 512u;
  let local_id = lid.x;

  // Load two elements per thread
  let ai = local_id;
  let bi = local_id + 256u;

  let ga = block_offset + ai;
  let gb = block_offset + bi;

  shared[ai] = select(0u, input[ga], ga < params.length);
  shared[bi] = select(0u, input[gb], gb < params.length);
  workgroupBarrier();

  // Up-sweep (reduce)
  var offset = 1u;
  for (var d = 256u; d > 0u; d >>= 1u) {
    workgroupBarrier();
    if (local_id < d) {
      let ai_idx = offset * (2u * local_id + 1u) - 1u;
      let bi_idx = offset * (2u * local_id + 2u) - 1u;
      if (bi_idx < 512u) {
        shared[bi_idx] += shared[ai_idx];
      }
    }
    offset <<= 1u;
  }

  // Store block sum and clear last element
  if (local_id == 0u) {
    block_sums[wid.x] = shared[511];
    shared[511] = 0u;
  }

  // Down-sweep
  for (var d = 1u; d < 512u; d <<= 1u) {
    offset >>= 1u;
    workgroupBarrier();
    if (local_id < d) {
      let ai_idx = offset * (2u * local_id + 1u) - 1u;
      let bi_idx = offset * (2u * local_id + 2u) - 1u;
      if (bi_idx < 512u) {
        let tmp = shared[ai_idx];
        shared[ai_idx] = shared[bi_idx];
        shared[bi_idx] += tmp;
      }
    }
  }
  workgroupBarrier();

  // Write output
  if (ga < params.length) { output[ga] = shared[ai]; }
  if (gb < params.length) { output[gb] = shared[bi]; }
}

// Add block sums to produce final prefix sum
@compute @workgroup_size(256)
fn add_block_sums(
  @builtin(global_invocation_id) gid : vec3u,
  @builtin(workgroup_id) wid : vec3u,
) {
  let i = gid.x;
  if (i >= params.length) { return; }
  if (wid.x > 0u) {
    output[i] += block_sums[wid.x];
  }
}
