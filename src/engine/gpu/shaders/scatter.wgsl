// scatter.wgsl - Compact filtered data using bitmask + prefix sum positions

@group(0) @binding(0) var<storage, read> data : array<f32>;
@group(0) @binding(1) var<storage, read> mask : array<u32>;
@group(0) @binding(2) var<storage, read> positions : array<u32>;
@group(0) @binding(3) var<storage, read_write> output : array<f32>;
@group(0) @binding(4) var<uniform> params : ScatterParams;

struct ScatterParams {
  length : u32,
}

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid : vec3u) {
  let i = gid.x;
  if (i >= params.length) { return; }

  if (mask[i] == 1u) {
    output[positions[i]] = data[i];
  }
}
