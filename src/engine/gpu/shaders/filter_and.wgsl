// filter_and.wgsl - Fuse two bitmasks with AND operation

@group(0) @binding(0) var<storage, read> mask_a : array<u32>;
@group(0) @binding(1) var<storage, read> mask_b : array<u32>;
@group(0) @binding(2) var<storage, read_write> mask_out : array<u32>;
@group(0) @binding(3) var<uniform> params : MaskParams;

struct MaskParams {
  length : u32,
}

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid : vec3u) {
  let i = gid.x;
  if (i >= params.length) { return; }
  mask_out[i] = mask_a[i] & mask_b[i];
}
