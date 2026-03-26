// tests/core/async-pipeline.test.js - Async GPU pipeline tests
import { describe, it, expect, beforeEach } from 'vitest';
import { GPUTable } from '../../src/index.js';

describe('async GPU pipeline', () => {
  let table;

  beforeEach(async () => {
    table = await GPUTable.from([
      { id: 1, score: 92.5, region: 'NA', active: true },
      { id: 2, score: 87.3, region: 'EU', active: false },
      { id: 3, score: 95.1, region: 'NA', active: true },
      { id: 4, score: 78.0, region: 'APAC', active: true },
      { id: 5, score: 60.0, region: 'EU', active: false },
    ]);
    table._planner.setGPUAvailable(true);
  });

  it('toArrayAsync returns same results as toArray for filter', async () => {
    const syncResult = table.filter('score', '>', 80).toArray();
    const asyncResult = await table.filter('score', '>', 80).using('gpu').toArrayAsync();

    expect(asyncResult.length).toBe(syncResult.length);
    expect(asyncResult.map(r => r.id).sort()).toEqual(syncResult.map(r => r.id).sort());
  });

  it('toArrayAsync returns same results as toArray for filter+sort', async () => {
    const syncResult = table.filter('score', '>', 70).sort('score', 'desc').toArray();
    const asyncResult = await table.filter('score', '>', 70).sort('score', 'desc').using('gpu').toArrayAsync();

    expect(asyncResult.length).toBe(syncResult.length);
    expect(asyncResult.map(r => r.id)).toEqual(syncResult.map(r => r.id));
  });

  it('toArrayAsync handles filter+sort+slice', async () => {
    const syncResult = table.filter('score', '>', 60).sort('score', 'desc').first(2).toArray();
    const asyncResult = await table.filter('score', '>', 60).sort('score', 'desc').first(2).using('gpu').toArrayAsync();

    expect(asyncResult.length).toBe(2);
    expect(asyncResult.map(r => r.id)).toEqual(syncResult.map(r => r.id));
  });

  it('toArrayAsync handles chained AND filters', async () => {
    const syncResult = table.filter('score', '>', 80).filter('active', '==', true).toArray();
    const asyncResult = await table.filter('score', '>', 80).filter('active', '==', true).using('gpu').toArrayAsync();

    expect(asyncResult.length).toBe(syncResult.length);
    expect(asyncResult.map(r => r.id).sort()).toEqual(syncResult.map(r => r.id).sort());
  });

  it('toArrayAsync handles OR filters', async () => {
    const syncResult = table.filter(
      GPUTable.or(GPUTable.cond('score', '>', 95), GPUTable.cond('region', '==', 'APAC'))
    ).toArray();
    const asyncResult = await table.filter(
      GPUTable.or(GPUTable.cond('score', '>', 95), GPUTable.cond('region', '==', 'APAC'))
    ).using('gpu').toArrayAsync();

    expect(asyncResult.length).toBe(syncResult.length);
    expect(asyncResult.map(r => r.id).sort()).toEqual(syncResult.map(r => r.id).sort());
  });

  it('countAsync returns correct count', async () => {
    const syncCount = table.filter('score', '>', 80).count();

    table._planner.setGPUAvailable(true);
    const asyncCount = await table.filter('score', '>', 80).using('gpu').countAsync();

    expect(asyncCount).toBe(syncCount);
  });

  it('aggAsync returns correct results', async () => {
    table._planner.setGPUAvailable(true);

    const syncAgg = table.agg('score', ['sum', 'min', 'max', 'count', 'mean']);
    const asyncAgg = await table.using('gpu').aggAsync('score', ['sum', 'min', 'max', 'count', 'mean']);

    expect(asyncAgg.count).toBe(syncAgg.count);
    expect(asyncAgg.min).toBeCloseTo(syncAgg.min, 0);
    expect(asyncAgg.max).toBeCloseTo(syncAgg.max, 0);
    expect(asyncAgg.sum).toBeCloseTo(syncAgg.sum, 0);
    expect(asyncAgg.mean).toBeCloseTo(syncAgg.mean, 0);
  });

  it('aggAsync with filters returns correct results', async () => {
    const syncAgg = table.filter('score', '>', 80).agg('score', 'sum');

    table._planner.setGPUAvailable(true);
    const asyncAgg = await table.filter('score', '>', 80).using('gpu').aggAsync('score', 'sum');

    expect(asyncAgg).toBeCloseTo(syncAgg, 0);
  });
});

describe('async GPU pipeline parity at scale', () => {
  const dataset = Array.from({ length: 50_000 }, (_, i) => ({
    id: i,
    score: Math.round(Math.random() * 1000) / 10,
    category: ['A', 'B', 'C'][i % 3],
    active: i % 2 === 0,
  }));

  it('filter parity: sync CPU vs async GPU at 50K rows', async () => {
    const table = await GPUTable.from(dataset);
    table._planner.setGPUAvailable(true);

    const cpuResult = table.filter('score', '>', 50).using('cpu').toArray();
    const gpuResult = await table.filter('score', '>', 50).using('gpu').toArrayAsync();

    expect(gpuResult.length).toBe(cpuResult.length);
    expect(gpuResult.map(r => r.id).sort((a, b) => a - b))
      .toEqual(cpuResult.map(r => r.id).sort((a, b) => a - b));
  });

  it('filter+sort parity: sync CPU vs async GPU at 50K rows', async () => {
    const table = await GPUTable.from(dataset);
    table._planner.setGPUAvailable(true);

    const cpuResult = table.filter('score', '>', 50).sort('score', 'desc').first(100).using('cpu').toArray();
    const gpuResult = await table.filter('score', '>', 50).sort('score', 'desc').first(100).using('gpu').toArrayAsync();

    expect(gpuResult.length).toBe(cpuResult.length);
    // Both should be sorted descending
    for (let i = 1; i < gpuResult.length; i++) {
      expect(gpuResult[i - 1].score).toBeGreaterThanOrEqual(gpuResult[i].score);
    }
    // Same ids in same order
    expect(gpuResult.map(r => r.id)).toEqual(cpuResult.map(r => r.id));
  });
});
