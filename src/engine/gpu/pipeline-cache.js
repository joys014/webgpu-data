// src/engine/gpu/pipeline-cache.js - Cache compiled compute pipelines by shader source + entry point

class PipelineCache {
  constructor(device) {
    this._device = device;
    this._cache = new Map();
  }

  // Get or create a compute pipeline for a given shader source and entry point
  get(shaderSource, entryPoint = 'main') {
    const key = shaderSource + '::' + entryPoint;
    if (this._cache.has(key)) return this._cache.get(key);

    const module = this._device.createShaderModule({ code: shaderSource });
    const pipeline = this._device.createComputePipeline({
      layout: 'auto',
      compute: { module, entryPoint },
    });

    this._cache.set(key, pipeline);
    return pipeline;
  }

  destroy() {
    this._cache.clear();
  }
}

export { PipelineCache };
