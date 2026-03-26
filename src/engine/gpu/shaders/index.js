// src/engine/gpu/shaders/index.js - WGSL shader source strings

export const FILTER_F32_SHADER = /* wgsl */`
@group(0) @binding(0) var<storage, read> data : array<f32>;
@group(0) @binding(1) var<storage, read_write> mask : array<u32>;
@group(0) @binding(2) var<uniform> params : FilterParams;

struct FilterParams {
  length : u32,
  op : u32,
  value : f32,
  value2 : f32,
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
`;

export const FILTER_U32_SHADER = /* wgsl */`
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
`;

export const FILTER_AND_SHADER = /* wgsl */`
@group(0) @binding(0) var<storage, read> mask_a : array<u32>;
@group(0) @binding(1) var<storage, read> mask_b : array<u32>;
@group(0) @binding(2) var<storage, read_write> mask_out : array<u32>;
@group(0) @binding(3) var<uniform> params : MaskParams;
struct MaskParams { length : u32, }

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid : vec3u) {
  let i = gid.x;
  if (i >= params.length) { return; }
  mask_out[i] = mask_a[i] & mask_b[i];
}
`;

export const FILTER_OR_SHADER = /* wgsl */`
@group(0) @binding(0) var<storage, read> mask_a : array<u32>;
@group(0) @binding(1) var<storage, read> mask_b : array<u32>;
@group(0) @binding(2) var<storage, read_write> mask_out : array<u32>;
@group(0) @binding(3) var<uniform> params : MaskParams;
struct MaskParams { length : u32, }

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid : vec3u) {
  let i = gid.x;
  if (i >= params.length) { return; }
  mask_out[i] = mask_a[i] | mask_b[i];
}
`;

export const REDUCE_SHADER = /* wgsl */`
@group(0) @binding(0) var<storage, read> data : array<f32>;
@group(0) @binding(1) var<storage, read> mask : array<u32>;
@group(0) @binding(2) var<storage, read_write> output : array<f32>;
@group(0) @binding(3) var<uniform> params : ReduceParams;

struct ReduceParams {
  length : u32,
  op : u32,
  use_mask : u32,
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
  let in_bounds = i < params.length;
  let masked = params.use_mask == 1u && in_bounds && mask[i] == 0u;
  var val : f32;
  switch (params.op) {
    case 0u: { val = select(0.0, select(0.0, data[i], in_bounds), !masked); }
    case 1u: { val = select(3.402823e+38, select(3.402823e+38, data[i], in_bounds), !masked); }
    case 2u: { val = select(-3.402823e+38, select(-3.402823e+38, data[i], in_bounds), !masked); }
    case 3u: { val = select(0.0, 1.0, in_bounds && !masked); }
    default: { val = 0.0; }
  }
  shared[local_id] = val;
  workgroupBarrier();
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
`;

export const PREFIX_SUM_SHADER = /* wgsl */`
@group(0) @binding(0) var<storage, read> input : array<u32>;
@group(0) @binding(1) var<storage, read_write> output : array<u32>;
@group(0) @binding(2) var<storage, read_write> block_sums : array<u32>;
@group(0) @binding(3) var<uniform> params : ScanParams;
struct ScanParams { length : u32, _pad1 : u32, _pad2 : u32, _pad3 : u32, }

var<workgroup> shared : array<u32, 512>;

@compute @workgroup_size(256)
fn scan_blocks(
  @builtin(global_invocation_id) gid : vec3u,
  @builtin(local_invocation_id) lid : vec3u,
  @builtin(workgroup_id) wid : vec3u,
) {
  let block_offset = wid.x * 512u;
  let local_id = lid.x;
  let ai = local_id;
  let bi = local_id + 256u;
  let ga = block_offset + ai;
  let gb = block_offset + bi;
  shared[ai] = select(0u, input[ga], ga < params.length);
  shared[bi] = select(0u, input[gb], gb < params.length);
  workgroupBarrier();
  var offset = 1u;
  for (var d = 256u; d > 0u; d >>= 1u) {
    workgroupBarrier();
    if (local_id < d) {
      let ai_idx = offset * (2u * local_id + 1u) - 1u;
      let bi_idx = offset * (2u * local_id + 2u) - 1u;
      if (bi_idx < 512u) { shared[bi_idx] += shared[ai_idx]; }
    }
    offset <<= 1u;
  }
  if (local_id == 0u) {
    block_sums[wid.x] = shared[511];
    shared[511] = 0u;
  }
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
  if (ga < params.length) { output[ga] = shared[ai]; }
  if (gb < params.length) { output[gb] = shared[bi]; }
}
`;

export const SCATTER_F32_SHADER = /* wgsl */`
@group(0) @binding(0) var<storage, read> data : array<f32>;
@group(0) @binding(1) var<storage, read> mask : array<u32>;
@group(0) @binding(2) var<storage, read> positions : array<u32>;
@group(0) @binding(3) var<storage, read_write> output : array<f32>;
@group(0) @binding(4) var<uniform> params : ScatterParams;
struct ScatterParams { length : u32, }

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid : vec3u) {
  let i = gid.x;
  if (i >= params.length) { return; }
  if (mask[i] == 1u) { output[positions[i]] = data[i]; }
}
`;

export const SCATTER_U32_SHADER = /* wgsl */`
@group(0) @binding(0) var<storage, read> data : array<u32>;
@group(0) @binding(1) var<storage, read> mask : array<u32>;
@group(0) @binding(2) var<storage, read> positions : array<u32>;
@group(0) @binding(3) var<storage, read_write> output : array<u32>;
@group(0) @binding(4) var<uniform> params : ScatterParams;
struct ScatterParams { length : u32, }

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid : vec3u) {
  let i = gid.x;
  if (i >= params.length) { return; }
  if (mask[i] == 1u) { output[positions[i]] = data[i]; }
}
`;

export const TRANSFORM_SHADER = /* wgsl */`
@group(0) @binding(0) var<storage, read> input : array<f32>;
@group(0) @binding(1) var<storage, read_write> output : array<f32>;
@group(0) @binding(2) var<uniform> params : TransformParams;
struct TransformParams { length : u32, scale : f32, offset : f32, _pad : u32, }

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid : vec3u) {
  let i = gid.x;
  if (i >= params.length) { return; }
  output[i] = input[i] * params.scale + params.offset;
}
`;

export const WORKGROUP_SIZE = 256;
