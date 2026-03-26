// transform.wgsl - Element-wise column transform (mutateGPU / addColumnGPU)
// Simple a*x+b form; more complex expressions use dynamically generated shaders

@group(0) @binding(0) var<storage, read> input : array<f32>;
@group(0) @binding(1) var<storage, read_write> output : array<f32>;
@group(0) @binding(2) var<uniform> params : TransformParams;

struct TransformParams {
  length : u32,
  scale : f32,   // multiply
  offset : f32,  // add
  _pad : u32,
}

@compute @workgroup_size(256)
fn main(@builtin(global_invocation_id) gid : vec3u) {
  let i = gid.x;
  if (i >= params.length) { return; }
  output[i] = input[i] * params.scale + params.offset;
}
