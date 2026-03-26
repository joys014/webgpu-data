// src/engine/gpu/buffer-manager.js - GPU buffer pool with reference counting and LRU eviction

const BUFFER_USAGE = {
  STORAGE: 0x80,       // GPUBufferUsage.STORAGE
  COPY_SRC: 0x04,      // GPUBufferUsage.COPY_SRC
  COPY_DST: 0x08,      // GPUBufferUsage.COPY_DST
  MAP_READ: 0x01,      // GPUBufferUsage.MAP_READ
};

class BufferEntry {
  constructor(buffer, size, key) {
    this.buffer = buffer;
    this.size = size;
    this.key = key;
    this.refCount = 1;
    this.lastUsed = performance.now();
  }

  retain() {
    this.refCount++;
    this.lastUsed = performance.now();
  }

  release() {
    this.refCount--;
    return this.refCount <= 0;
  }
}

class BufferManager {
  constructor(device, options = {}) {
    this._device = device;
    this._buffers = new Map();
    this._totalBytes = 0;
    this._maxBytes = (options.maxMemoryMB || 512) * 1024 * 1024;
    this._onMemoryPressure = options.onMemoryPressure || null;
  }

  get device() {
    return this._device;
  }

  get totalBytes() {
    return this._totalBytes;
  }

  get maxBytes() {
    return this._maxBytes;
  }

  // Upload a typed array to a GPU storage buffer
  upload(key, typedArray) {
    if (this._buffers.has(key)) {
      const entry = this._buffers.get(key);
      entry.retain();
      return entry.buffer;
    }

    const byteLength = typedArray.byteLength;
    // Align to 4 bytes (WebGPU requirement)
    const alignedSize = Math.ceil(byteLength / 4) * 4;

    this._ensureCapacity(alignedSize);

    const buffer = this._device.createBuffer({
      size: alignedSize,
      usage: BUFFER_USAGE.STORAGE | BUFFER_USAGE.COPY_SRC | BUFFER_USAGE.COPY_DST,
      mappedAtCreation: true,
    });

    const mapped = new typedArray.constructor(buffer.getMappedRange(0, byteLength));
    mapped.set(typedArray);
    buffer.unmap();

    const entry = new BufferEntry(buffer, alignedSize, key);
    this._buffers.set(key, entry);
    this._totalBytes += alignedSize;

    this._checkMemoryPressure();

    return buffer;
  }

  // Create an empty storage buffer of given byte size
  createBuffer(key, byteLength, usage) {
    if (this._buffers.has(key)) {
      const entry = this._buffers.get(key);
      entry.retain();
      return entry.buffer;
    }

    const alignedSize = Math.ceil(byteLength / 4) * 4;
    this._ensureCapacity(alignedSize);

    const buffer = this._device.createBuffer({
      size: alignedSize,
      usage: usage || (BUFFER_USAGE.STORAGE | BUFFER_USAGE.COPY_SRC | BUFFER_USAGE.COPY_DST),
    });

    const entry = new BufferEntry(buffer, alignedSize, key);
    this._buffers.set(key, entry);
    this._totalBytes += alignedSize;

    return buffer;
  }

  // Create a staging buffer for readback (MAP_READ)
  createStagingBuffer(byteLength) {
    const alignedSize = Math.ceil(byteLength / 4) * 4;

    return this._device.createBuffer({
      size: alignedSize,
      usage: BUFFER_USAGE.MAP_READ | BUFFER_USAGE.COPY_DST,
    });
  }

  // Read data back from GPU buffer to CPU
  async readBuffer(gpuBuffer, TypedArrayConstructor, elementCount) {
    const byteLength = elementCount * TypedArrayConstructor.BYTES_PER_ELEMENT;
    const alignedSize = Math.ceil(byteLength / 4) * 4;

    const staging = this.createStagingBuffer(alignedSize);

    const encoder = this._device.createCommandEncoder();
    encoder.copyBufferToBuffer(gpuBuffer, 0, staging, 0, alignedSize);
    this._device.queue.submit([encoder.finish()]);

    await staging.mapAsync(BUFFER_USAGE.MAP_READ);
    const mapped = new TypedArrayConstructor(staging.getMappedRange(0, byteLength));
    const result = new TypedArrayConstructor(mapped);
    staging.unmap();
    staging.destroy();

    return result;
  }

  // Read a single value from a GPU buffer
  async readScalar(gpuBuffer, TypedArrayConstructor) {
    const result = await this.readBuffer(gpuBuffer, TypedArrayConstructor, 1);
    return result[0];
  }

  // Get buffer if already uploaded
  get(key) {
    const entry = this._buffers.get(key);
    if (entry) {
      entry.lastUsed = performance.now();
      return entry.buffer;
    }
    return null;
  }

  // Release a buffer reference
  release(key) {
    const entry = this._buffers.get(key);
    if (!entry) return;

    if (entry.release()) {
      entry.buffer.destroy();
      this._totalBytes -= entry.size;
      this._buffers.delete(key);
    }
  }

  // Evict LRU buffers to make room
  _ensureCapacity(neededBytes) {
    if (this._totalBytes + neededBytes <= this._maxBytes) return;

    const entries = [...this._buffers.values()]
      .filter(e => e.refCount <= 0)
      .sort((a, b) => a.lastUsed - b.lastUsed);

    for (const entry of entries) {
      if (this._totalBytes + neededBytes <= this._maxBytes) break;
      entry.buffer.destroy();
      this._totalBytes -= entry.size;
      this._buffers.delete(entry.key);
    }
  }

  _checkMemoryPressure() {
    if (this._totalBytes > this._maxBytes * 0.8 && this._onMemoryPressure) {
      this._onMemoryPressure({
        usedBytes: this._totalBytes,
        limitBytes: this._maxBytes,
      });
    }
  }

  // Destroy all buffers
  destroy() {
    for (const entry of this._buffers.values()) {
      entry.buffer.destroy();
    }
    this._buffers.clear();
    this._totalBytes = 0;
  }
}

export { BufferManager, BUFFER_USAGE };
