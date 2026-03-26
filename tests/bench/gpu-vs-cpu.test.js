// tests/bench/gpu-vs-cpu.test.js - Performance benchmarks: CPU sync vs GPU async pipeline
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { GPUTable } from '../../src/index.js';

// ============================================================================
// Core operation benchmarks (1M rows)
// ============================================================================

describe('Core operations (1M rows)', () => {
  const ROWS = 1_000_000;
  const data = Array.from({ length: ROWS }, (_, i) => ({
    id: i,
    score: Math.random() * 100,
    category: i % 10,
  }));

  let table;

  beforeAll(async () => {
    table = await GPUTable.from(data, {
      schema: {
        columns: [
          { name: 'id', type: 'u32' },
          { name: 'score', type: 'f32' },
          { name: 'category', type: 'u32' },
        ]
      }
    });
    table._planner.setGPUAvailable(true);
  });

  afterAll(() => table.destroy());

  it('GPU filter is faster than CPU', async () => {
    const cpuStart = performance.now();
    table.filter('score', '>', 50).using('cpu').count();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.filter('score', '>', 50).using('gpu').countAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`Filter 1M — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  it('GPU sort is faster than CPU', async () => {
    const cpuStart = performance.now();
    table.sort('score', 'desc').using('cpu').first(100).toArray();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.sort('score', 'desc').using('gpu').first(100).toArrayAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`Sort 1M — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  it('GPU aggregation (unflitered) is comparable to CPU', async () => {
    // Without a filter mask, both paths do the same single-pass reduction.
    // The GPU path shines when fused with filters (see KPI cards benchmark).
    const cpuStart = performance.now();
    table.agg('score', ['sum', 'min', 'max', 'mean']);
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.using('gpu').aggAsync('score', ['sum', 'min', 'max', 'mean']);
    const gpuMs = performance.now() - gpuStart;

    console.log(`Agg 1M (unfiltered) — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms`);
    // Both paths are essentially the same algorithm for unfiltered agg
    expect(gpuMs).toBeLessThan(cpuMs * 3);
  });

  it('GPU pipeline (filter+sort+slice) is faster than CPU', async () => {
    const cpuStart = performance.now();
    table.filter('score', '>', 30).sort('score', 'desc').first(50).using('cpu').toArray();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.filter('score', '>', 30).sort('score', 'desc').first(50).using('gpu').toArrayAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`Pipeline 1M — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  it('CPU and GPU produce identical results', async () => {
    const cpuResult = table.filter('score', '>', 50).sort('score', 'desc').first(20).using('cpu').toArray();
    const gpuResult = await table.filter('score', '>', 50).sort('score', 'desc').first(20).using('gpu').toArrayAsync();

    expect(gpuResult.length).toBe(cpuResult.length);
    expect(gpuResult.map(r => r.id)).toEqual(cpuResult.map(r => r.id));
  });
});

// ============================================================================
// Realistic workload benchmarks (1M rows)
// ============================================================================

describe('Realistic workloads (1M rows)', () => {
  const ROWS = 1_000_000;
  const REGIONS = ['NA', 'EU', 'APAC', 'LATAM', 'MEA'];
  const PRODUCTS = ['Widget', 'Gadget', 'Doohickey', 'Thingamajig', 'Whatsit'];
  const STATUSES = ['active', 'inactive', 'pending', 'archived', 'deleted'];

  const data = Array.from({ length: ROWS }, (_, i) => ({
    id: i,
    revenue: Math.random() * 10000,
    quantity: Math.floor(Math.random() * 500),
    discount: Math.random() * 50,
    region: i % 5,     // category index
    product: i % 5,    // category index
    status: i % 5,     // category index
    active: i % 3 !== 0 ? 1 : 0,
    timestamp: Math.floor(Date.now() / 1000 - Math.random() * 86400 * 365),
  }));

  let table;

  beforeAll(async () => {
    table = await GPUTable.from(data, {
      schema: {
        columns: [
          { name: 'id',        type: 'u32' },
          { name: 'revenue',   type: 'f32' },
          { name: 'quantity',  type: 'u32' },
          { name: 'discount',  type: 'f32' },
          { name: 'region',    type: 'u32' },
          { name: 'product',   type: 'u32' },
          { name: 'status',    type: 'u32' },
          { name: 'active',    type: 'u32' },
          { name: 'timestamp', type: 'u32' },
        ]
      }
    });
    table._planner.setGPUAvailable(true);
  });

  afterAll(() => table.destroy());

  // Scenario 1: Dashboard filter — user applies 3 filters on a data table
  it('dashboard: 3-column AND filter', async () => {
    const cpuStart = performance.now();
    table
      .filter('revenue', '>', 2000)
      .filter('active', '==', 1)
      .filter('region', '==', 0)
      .using('cpu')
      .count();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table
      .filter('revenue', '>', 2000)
      .filter('active', '==', 1)
      .filter('region', '==', 0)
      .using('gpu')
      .countAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`Dashboard 3-filter — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  // Scenario 2: Paginated table — filter + sort + show page of 50 rows
  it('paginated table: filter + sort + page 50 rows', async () => {
    const cpuStart = performance.now();
    table
      .filter('revenue', '>', 1000)
      .filter('active', '==', 1)
      .sort('revenue', 'desc')
      .slice(500, 50)
      .using('cpu')
      .toArray();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table
      .filter('revenue', '>', 1000)
      .filter('active', '==', 1)
      .sort('revenue', 'desc')
      .slice(500, 50)
      .using('gpu')
      .toArrayAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`Paginated table — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  // Scenario 3: Filtered aggregation — KPI cards on a dashboard
  it('KPI cards: filtered aggregation (sum, mean, count)', async () => {
    const cpuStart = performance.now();
    const cpuCount = table.filter('active', '==', 1).filter('revenue', '>', 500).agg('revenue', 'count');
    const cpuSum = table.filter('active', '==', 1).filter('revenue', '>', 500).agg('revenue', 'sum');
    const cpuMean = table.filter('active', '==', 1).filter('revenue', '>', 500).agg('revenue', 'mean');
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    const gpuResult = await table
      .filter('active', '==', 1)
      .filter('revenue', '>', 500)
      .using('gpu')
      .aggAsync('revenue', ['count', 'sum', 'mean']);
    const gpuMs = performance.now() - gpuStart;

    console.log(`KPI cards — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  // Scenario 4: Range filter — time-series data within a date range
  it('time range filter: between on timestamp column', async () => {
    const now = Math.floor(Date.now() / 1000);
    const thirtyDaysAgo = now - 86400 * 30;

    const cpuStart = performance.now();
    table.filter('timestamp', 'between', [thirtyDaysAgo, now]).using('cpu').count();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.filter('timestamp', 'between', [thirtyDaysAgo, now]).using('gpu').countAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`Time range — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  // Scenario 5: Heavy pipeline — 4 filters + sort + top 100
  it('heavy pipeline: 4 filters + sort + top 100', async () => {
    const cpuStart = performance.now();
    table
      .filter('revenue', '>', 1000)
      .filter('quantity', '>', 50)
      .filter('discount', '<', 20)
      .filter('active', '==', 1)
      .sort('revenue', 'desc')
      .first(100)
      .using('cpu')
      .toArray();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table
      .filter('revenue', '>', 1000)
      .filter('quantity', '>', 50)
      .filter('discount', '<', 20)
      .filter('active', '==', 1)
      .sort('revenue', 'desc')
      .first(100)
      .using('gpu')
      .toArrayAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`Heavy pipeline — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  // Scenario 6: Sort stability — multi-column sort with tiebreaks
  it('multi-column sort: primary + secondary tiebreak', async () => {
    const cpuStart = performance.now();
    table
      .sort([{ column: 'region', order: 'asc' }, { column: 'revenue', order: 'desc' }])
      .first(100)
      .using('cpu')
      .toArray();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table
      .sort([{ column: 'region', order: 'asc' }, { column: 'revenue', order: 'desc' }])
      .first(100)
      .using('gpu')
      .toArrayAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`Multi-sort — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  // Scenario 7: All results match between CPU and GPU for complex pipeline
  it('parity: complex pipeline produces identical results', async () => {
    const cpuResult = table
      .filter('revenue', '>', 2000)
      .filter('active', '==', 1)
      .sort('revenue', 'desc')
      .first(50)
      .using('cpu')
      .toArray();

    const gpuResult = await table
      .filter('revenue', '>', 2000)
      .filter('active', '==', 1)
      .sort('revenue', 'desc')
      .first(50)
      .using('gpu')
      .toArrayAsync();

    expect(gpuResult.length).toBe(cpuResult.length);
    expect(gpuResult.map(r => r.id)).toEqual(cpuResult.map(r => r.id));
  });
});

// ============================================================================
// Scaling benchmarks (vary row count)
// ============================================================================

describe('Scaling: filter + sort + top 100', () => {
  const sizes = [100_000, 500_000, 1_000_000, 10_000_000];

  for (const size of sizes) {
    const label = size >= 1_000_000 ? `${(size / 1_000_000).toFixed(0)}M` : `${(size / 1000).toFixed(0)}K`;

    it(`${label} rows`, async () => {
      const data = Array.from({ length: size }, (_, i) => ({
        id: i, score: Math.random() * 100,
      }));
      const table = await GPUTable.from(data, {
        schema: { columns: [{ name: 'id', type: 'u32' }, { name: 'score', type: 'f32' }] }
      });
      table._planner.setGPUAvailable(true);

      const cpuStart = performance.now();
      table.filter('score', '>', 50).sort('score', 'desc').first(100).using('cpu').toArray();
      const cpuMs = performance.now() - cpuStart;

      const gpuStart = performance.now();
      await table.filter('score', '>', 50).sort('score', 'desc').first(100).using('gpu').toArrayAsync();
      const gpuMs = performance.now() - gpuStart;

      console.log(`${label} rows — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
      expect(gpuMs).toBeLessThan(cpuMs);

      table.destroy();
    }, 60_000);
  }
});

// ============================================================================
// 10M row realistic workloads
// ============================================================================

describe('Realistic workloads (10M rows)', () => {
  const ROWS = 10_000_000;

  let table;

  beforeAll(async () => {
    const data = Array.from({ length: ROWS }, (_, i) => ({
      id: i,
      revenue: Math.random() * 10000,
      quantity: Math.floor(Math.random() * 500),
      discount: Math.random() * 50,
      region: i % 5,
      active: i % 3 !== 0 ? 1 : 0,
      timestamp: Math.floor(Date.now() / 1000 - Math.random() * 86400 * 365),
    }));
    table = await GPUTable.from(data, {
      schema: {
        columns: [
          { name: 'id',        type: 'u32' },
          { name: 'revenue',   type: 'f32' },
          { name: 'quantity',  type: 'u32' },
          { name: 'discount',  type: 'f32' },
          { name: 'region',    type: 'u32' },
          { name: 'active',    type: 'u32' },
          { name: 'timestamp', type: 'u32' },
        ]
      }
    });
    table._planner.setGPUAvailable(true);
  }, 60_000);

  afterAll(() => table.destroy());

  it('filter (single column)', async () => {
    const cpuStart = performance.now();
    table.filter('revenue', '>', 5000).using('cpu').count();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.filter('revenue', '>', 5000).using('gpu').countAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`10M filter — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  it('dashboard: 3-column AND filter', async () => {
    const cpuStart = performance.now();
    table.filter('revenue', '>', 2000).filter('active', '==', 1).filter('region', '==', 0).using('cpu').count();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.filter('revenue', '>', 2000).filter('active', '==', 1).filter('region', '==', 0).using('gpu').countAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`10M dashboard 3-filter — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  it('sort + top 100', async () => {
    const cpuStart = performance.now();
    table.sort('revenue', 'desc').first(100).using('cpu').toArray();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.sort('revenue', 'desc').first(100).using('gpu').toArrayAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`10M sort top 100 — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  }, 30_000);

  it('aggregation (sum, min, max, mean)', async () => {
    const cpuStart = performance.now();
    table.agg('revenue', ['sum', 'min', 'max', 'mean']);
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.using('gpu').aggAsync('revenue', ['sum', 'min', 'max', 'mean']);
    const gpuMs = performance.now() - gpuStart;

    console.log(`10M agg — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    // At 10M, both paths do a single pass — GPU wins with filtered data but ties on raw agg
    // Allow up to 20% variance since they're essentially the same algorithm at this scale
    expect(gpuMs).toBeLessThan(cpuMs * 1.2);
  });

  it('paginated table: filter + sort + page 50', async () => {
    const cpuStart = performance.now();
    table.filter('revenue', '>', 1000).filter('active', '==', 1).sort('revenue', 'desc').slice(500, 50).using('cpu').toArray();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.filter('revenue', '>', 1000).filter('active', '==', 1).sort('revenue', 'desc').slice(500, 50).using('gpu').toArrayAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`10M paginated — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  it('heavy pipeline: 4 filters + sort + top 100', async () => {
    const cpuStart = performance.now();
    table.filter('revenue', '>', 1000).filter('quantity', '>', 50).filter('discount', '<', 20).filter('active', '==', 1)
      .sort('revenue', 'desc').first(100).using('cpu').toArray();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.filter('revenue', '>', 1000).filter('quantity', '>', 50).filter('discount', '<', 20).filter('active', '==', 1)
      .sort('revenue', 'desc').first(100).using('gpu').toArrayAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`10M heavy pipeline — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  it('time range filter', async () => {
    const now = Math.floor(Date.now() / 1000);
    const thirtyDaysAgo = now - 86400 * 30;

    const cpuStart = performance.now();
    table.filter('timestamp', 'between', [thirtyDaysAgo, now]).using('cpu').count();
    const cpuMs = performance.now() - cpuStart;

    const gpuStart = performance.now();
    await table.filter('timestamp', 'between', [thirtyDaysAgo, now]).using('gpu').countAsync();
    const gpuMs = performance.now() - gpuStart;

    console.log(`10M time range — CPU: ${cpuMs.toFixed(1)}ms, GPU: ${gpuMs.toFixed(1)}ms, speedup: ${(cpuMs / gpuMs).toFixed(1)}x`);
    expect(gpuMs).toBeLessThan(cpuMs);
  });

  it('parity: complex pipeline produces identical results', async () => {
    const cpuResult = table.filter('revenue', '>', 5000).filter('active', '==', 1).sort('revenue', 'desc').first(50).using('cpu').toArray();
    const gpuResult = await table.filter('revenue', '>', 5000).filter('active', '==', 1).sort('revenue', 'desc').first(50).using('gpu').toArrayAsync();

    expect(gpuResult.length).toBe(cpuResult.length);
    expect(gpuResult.map(r => r.id)).toEqual(cpuResult.map(r => r.id));
  });
});
