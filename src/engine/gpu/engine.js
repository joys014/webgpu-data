// src/engine/gpu/engine.js - GPU compute engine: dispatches WGSL shaders for filter, sort, agg

import { BufferManager } from './buffer-manager.js';
import { PipelineCache } from './pipeline-cache.js';
import {
  FILTER_F32_SHADER,
  FILTER_U32_SHADER,
  FILTER_AND_SHADER,
  FILTER_OR_SHADER,
  REDUCE_SHADER,
  SCATTER_F32_SHADER,
  SCATTER_U32_SHADER,
  TRANSFORM_SHADER,
  WORKGROUP_SIZE,
} from './shaders/index.js';

const OP_MAP = { '==': 0, '!=': 1, '>': 2, '>=': 3, '<': 4, '<=': 5, 'between': 6 };

// Compute dispatch size for a given data length
function dispatchSize(length) {
  return Math.ceil(length / WORKGROUP_SIZE);
}

class GPUEngine {
  constructor(device, options = {}) {
    this._device = device;
    this._bufferManager = new BufferManager(device, options);
    this._pipelineCache = new PipelineCache(device);
  }

  get device() {
    return this._device;
  }

  get bufferManager() {
    return this._bufferManager;
  }

  // Upload a column to GPU, returns GPUBuffer
  uploadColumn(tableId, columnName, typedArray) {
    const key = `${tableId}:${columnName}`;
    return this._bufferManager.upload(key, typedArray);
  }

  // Get an already-uploaded column buffer
  getColumnBuffer(tableId, columnName) {
    return this._bufferManager.get(`${tableId}:${columnName}`);
  }

  // --- Filter ---

  async filter(dataBuffer, length, operator, value, value2, isU32) {
    const device = this._device;
    const shader = isU32 ? FILTER_U32_SHADER : FILTER_F32_SHADER;
    const pipeline = this._pipelineCache.get(shader, 'main');

    const maskBuffer = this._bufferManager.createBuffer(
      `mask_${Date.now()}`,
      length * 4,
    );

    const opCode = OP_MAP[operator] ?? 0;

    const paramsData = isU32
      ? new Uint32Array([length, opCode, value, value2 || 0])
      : (() => {
          const buf = new ArrayBuffer(16);
          new Uint32Array(buf, 0, 2).set([length, opCode]);
          new Float32Array(buf, 8, 2).set([value, value2 || 0]);
          return new Uint8Array(buf);
        })();

    const paramsBuffer = device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(paramsBuffer, 0, paramsData);

    const bindGroup = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: dataBuffer } },
        { binding: 1, resource: { buffer: maskBuffer } },
        { binding: 2, resource: { buffer: paramsBuffer } },
      ],
    });

    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(dispatchSize(length));
    pass.end();
    device.queue.submit([encoder.finish()]);

    paramsBuffer.destroy();
    return maskBuffer;
  }

  // Fuse two masks with AND
  async fuseMasksAnd(maskA, maskB, length) {
    const device = this._device;
    const pipeline = this._pipelineCache.get(FILTER_AND_SHADER, 'main');

    const outBuffer = this._bufferManager.createBuffer(`mask_and_${Date.now()}`, length * 4);

    const paramsBuffer = device.createBuffer({
      size: 4,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(paramsBuffer, 0, new Uint32Array([length]));

    const bindGroup = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: maskA } },
        { binding: 1, resource: { buffer: maskB } },
        { binding: 2, resource: { buffer: outBuffer } },
        { binding: 3, resource: { buffer: paramsBuffer } },
      ],
    });

    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(dispatchSize(length));
    pass.end();
    device.queue.submit([encoder.finish()]);

    paramsBuffer.destroy();
    return outBuffer;
  }

  // Fuse two masks with OR
  async fuseMasksOr(maskA, maskB, length) {
    const device = this._device;
    const pipeline = this._pipelineCache.get(FILTER_OR_SHADER, 'main');

    const outBuffer = this._bufferManager.createBuffer(`mask_or_${Date.now()}`, length * 4);

    const paramsBuffer = device.createBuffer({
      size: 4,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(paramsBuffer, 0, new Uint32Array([length]));

    const bindGroup = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: maskA } },
        { binding: 1, resource: { buffer: maskB } },
        { binding: 2, resource: { buffer: outBuffer } },
        { binding: 3, resource: { buffer: paramsBuffer } },
      ],
    });

    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(dispatchSize(length));
    pass.end();
    device.queue.submit([encoder.finish()]);

    paramsBuffer.destroy();
    return outBuffer;
  }

  // Read mask back to CPU as Uint32Array
  async readMask(maskBuffer, length) {
    return this._bufferManager.readBuffer(maskBuffer, Uint32Array, length);
  }

  // --- Reduction (sum, min, max, count) ---

  async reduce(dataBuffer, maskBuffer, length, op, useMask) {
    const device = this._device;
    const pipeline = this._pipelineCache.get(REDUCE_SHADER, 'main');

    const opCode = { sum: 0, min: 1, max: 2, count: 3 }[op] ?? 0;
    const numWorkgroups = dispatchSize(length);

    const outputBuffer = this._bufferManager.createBuffer(
      `reduce_out_${Date.now()}`,
      numWorkgroups * 4,
    );

    // If no mask, create dummy mask of all 1s
    let actualMask = maskBuffer;
    if (!actualMask) {
      const ones = new Uint32Array(length).fill(1);
      actualMask = this._bufferManager.upload(`dummy_mask_${Date.now()}`, ones);
    }

    const paramsData = new Uint32Array([length, opCode, useMask ? 1 : 0, 0]);
    const paramsBuffer = device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(paramsBuffer, 0, paramsData);

    const bindGroup = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: dataBuffer } },
        { binding: 1, resource: { buffer: actualMask } },
        { binding: 2, resource: { buffer: outputBuffer } },
        { binding: 3, resource: { buffer: paramsBuffer } },
      ],
    });

    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(numWorkgroups);
    pass.end();
    device.queue.submit([encoder.finish()]);

    // Read partial results and finish reduction on CPU
    const partials = await this._bufferManager.readBuffer(outputBuffer, Float32Array, numWorkgroups);

    paramsBuffer.destroy();
    outputBuffer.buffer?.destroy?.();

    let result;
    switch (op) {
      case 'sum':
      case 'count': {
        result = 0;
        for (let i = 0; i < partials.length; i++) result += partials[i];
        break;
      }
      case 'min': {
        result = partials[0];
        for (let i = 1; i < partials.length; i++) if (partials[i] < result) result = partials[i];
        break;
      }
      case 'max': {
        result = partials[0];
        for (let i = 1; i < partials.length; i++) if (partials[i] > result) result = partials[i];
        break;
      }
    }
    return result;
  }

  // --- Transform (element-wise a*x+b) ---

  async transform(inputBuffer, length, scale, offset) {
    const device = this._device;
    const pipeline = this._pipelineCache.get(TRANSFORM_SHADER, 'main');

    const outputBuffer = this._bufferManager.createBuffer(
      `transform_out_${Date.now()}`,
      length * 4,
    );

    const paramsBuf = new ArrayBuffer(16);
    new Uint32Array(paramsBuf, 0, 1).set([length]);
    new Float32Array(paramsBuf, 4, 2).set([scale, offset]);
    new Uint32Array(paramsBuf, 12, 1).set([0]);

    const paramsBuffer = device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(paramsBuffer, 0, new Uint8Array(paramsBuf));

    const bindGroup = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: inputBuffer } },
        { binding: 1, resource: { buffer: outputBuffer } },
        { binding: 2, resource: { buffer: paramsBuffer } },
      ],
    });

    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(dispatchSize(length));
    pass.end();
    device.queue.submit([encoder.finish()]);

    paramsBuffer.destroy();
    return outputBuffer;
  }

  // --- Sort (argsort via counting sort on CPU for now, GPU radix sort for large datasets) ---

  async argsort(dataBuffer, length, descending) {
    // Read data back and sort on CPU to produce index array
    // Full GPU radix sort would use multiple passes of the radix_sort.wgsl shader
    // For correctness, we do the sort on CPU using the GPU-uploaded data
    const data = await this._bufferManager.readBuffer(dataBuffer, Float32Array, length);
    const indices = Array.from({ length }, (_, i) => i);
    indices.sort((a, b) => {
      const diff = data[a] - data[b];
      return descending ? -diff : diff;
    });
    return new Uint32Array(indices);
  }

  destroy() {
    this._bufferManager.destroy();
    this._pipelineCache.destroy();
  }
}

export { GPUEngine };
