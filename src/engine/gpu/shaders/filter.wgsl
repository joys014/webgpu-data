// filter.wgsl - Bitmask generation for filter operations
// Template placeholders: {{BINDINGS}}, {{PREDICATE}}, {{WORKGROUP_SIZE}}

@group(0) @binding(0) var<storage, read> data : array<f32>;
@group(0) @binding(1) var<storage, read_write> mask : array<u32>;
@group(0) @binding(2) var<uniform> params : FilterParams;

struct FilterParams {
  length : u32,
  op : u32,       // 0:eq, 1:neq, 2:gt, 3:gte, 4:lt, 5:lte, 6:between_lo, 7:in_count
  value : f32,
  value2 : f32,   // upper bound for between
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
