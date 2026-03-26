// filter_u32.wgsl - Bitmask generation for u32/i32/bool filter operations

@group(0) @binding(0) var<storage, read> data : array<u32>;
@group(0) @binding(1) var<storage, read_write> mask : array<u32>;
@group(0) @binding(2) var<uniform> params : FilterParamsU32;

struct FilterParamsU32 {
  length : u32,
  op : u32,
  value : u32,
  value2 : u32,
}

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid : vec3u) {
  let i = gid.x;
  if (i >= params.length) { return; }

  let v = data[i];
  var pass = false;

  switch (params.op) {
    case 0u: { pass = v == params.value; }
    case 1u: { pass = v != params.value; }
    case 2u: { pass = v > params.value; }
    case 3u: { pass = v >= params.value; }
    case 4u: { pass = v < params.value; }
    case 5u: { pass = v <= params.value; }
    case 6u: { pass = v >= params.value && v <= params.value2; }
    default: { pass = false; }
  }

  mask[i] = select(0u, 1u, pass);
}
