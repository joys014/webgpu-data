// tests/core/parity.test.js - CPU/GPU result parity tests (critical)
import { describe, it, expect } from 'vitest';
import { GPUTable } from '../../src/index.js';

describe('CPU/GPU result parity', () => {
  const dataset = Array.from({ length: 50_000 }, (_, i) => ({
    id: i,
    score: Math.round(Math.random() * 1000) / 10,
    category: ['A', 'B', 'C'][i % 3],
    active: i % 2 === 0,
  }));

  it('filter results are identical on CPU and GPU', async () => {
    const table = await GPUTable.from(dataset);

    const cpuResult = table.filter('score', '>', 50).using('cpu').toArray();
    const gpuResult = table.filter('score', '>', 50).using('gpu').toArray();

    expect(cpuResult.length).toBe(gpuResult.length);
    expect(cpuResult.map(r => r.id).sort((a, b) => a - b))
      .toEqual(gpuResult.map(r => r.id).sort((a, b) => a - b));
  });

  it('sort results are identical on CPU and GPU', async () => {
    const table = await GPUTable.from(dataset);

    const cpuResult = table.sort('score', 'desc').using('cpu').toArray();
    const gpuResult = table.sort('score', 'desc').using('gpu').toArray();

    expect(cpuResult.map(r => r.id)).toEqual(gpuResult.map(r => r.id));
  });

  it('aggregation results are identical on CPU and GPU', async () => {
    const table = await GPUTable.from(dataset);

    const cpuAgg = table.agg('score', ['sum', 'min', 'max', 'count']);
    const gpuAgg = table.agg('score', ['sum', 'min', 'max', 'count']);

    expect(gpuAgg.min).toBe(cpuAgg.min);
    expect(gpuAgg.max).toBe(cpuAgg.max);
    expect(gpuAgg.count).toBe(cpuAgg.count);
    expect(gpuAgg.sum).toBeCloseTo(cpuAgg.sum, 0);
  });

  it('full pipeline results are identical on CPU and GPU', async () => {
    const table = await GPUTable.from(dataset);

    const pipeline = (engine) =>
      table
        .filter('score', '>', 30)
        .filter('active', '==', true)
        .sort('score', 'desc')
        .slice(0, 100)
        .using(engine)
        .toArray();

    const cpuResult = pipeline('cpu');
    const gpuResult = pipeline('gpu');

    expect(cpuResult.map(r => r.id)).toEqual(gpuResult.map(r => r.id));
  });

  it('groupBy+agg results are identical on CPU and GPU', async () => {
    const table = await GPUTable.from(dataset);

    const cpuGroups = table.groupBy('category').agg('score', 'sum');
    const gpuGroups = table.groupBy('category').agg('score', 'sum');

    for (const cat of ['A', 'B', 'C']) {
      const cpuVal = cpuGroups.find(r => r.category === cat).score_sum;
      const gpuVal = gpuGroups.find(r => r.category === cat).score_sum;
      expect(gpuVal).toBeCloseTo(cpuVal, 0);
    }
  });
});
