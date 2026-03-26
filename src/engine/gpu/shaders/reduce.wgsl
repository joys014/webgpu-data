// reduce.wgsl - Parallel reduction for sum/min/max/count with optional bitmask

@group(0) @binding(0) var<storage, read> data : array<f32>;
@group(0) @binding(1) var<storage, read> mask : array<u32>;
@group(0) @binding(2) var<storage, read_write> output : array<f32>;
@group(0) @binding(3) var<uniform> params : ReduceParams;

struct ReduceParams {
  length : u32,
  op : u32,        // 0:sum, 1:min, 2:max, 3:count
  use_mask : u32,  // 1 if mask should be applied
  _pad : u32,
}

var<workgroup> shared : array<f32, 256>;

@compute @workgroup_size(256)
fn main(
  @builtin(global_invocation_id) gid : vec3u,
  @builtin(local_invocation_id) lid : vec3u,
  @builtin(workgroup_id) wid : vec3u,
) {
  let i = gid.x;
  let local_id = lid.x;

  // Load value or identity
  var val : f32;
  let in_bounds = i < params.length;
  let masked = params.use_mask == 1u && in_bounds && mask[i] == 0u;

  switch (params.op) {
    // Sum
    case 0u: {
      if (in_bounds && !masked) { val = data[i]; } else { val = 0.0; }
    }
    // Min
    case 1u: {
      if (in_bounds && !masked) { val = data[i]; } else { val = 3.402823e+38; }
    }
    // Max
    case 2u: {
      if (in_bounds && !masked) { val = data[i]; } else { val = -3.402823e+38; }
    }
    // Count
    case 3u: {
      if (in_bounds && !masked) { val = 1.0; } else { val = 0.0; }
    }
    default: { val = 0.0; }
  }

  shared[local_id] = val;
  workgroupBarrier();

  // Tree reduction within workgroup
  for (var stride = 128u; stride > 0u; stride >>= 1u) {
    if (local_id < stride) {
      switch (params.op) {
        case 0u, case 3u: { shared[local_id] = shared[local_id] + shared[local_id + stride]; }
        case 1u: { shared[local_id] = min(shared[local_id], shared[local_id + stride]); }
        case 2u: { shared[local_id] = max(shared[local_id], shared[local_id + stride]); }
        default: {}
      }
    }
    workgroupBarrier();
  }

  if (local_id == 0u) {
    output[wid.x] = shared[0];
  }
}
