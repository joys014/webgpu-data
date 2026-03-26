// tests/core/groupby.test.js - GroupBy operation tests
import { describe, it, expect } from 'vitest';
import { GPUTable } from '../../src/index.js';

describe('groupBy()', () => {

  it('groups by category and aggregates', async () => {
    const table = await GPUTable.from([
      { region: 'NA',   revenue: 100 },
      { region: 'EU',   revenue: 200 },
      { region: 'NA',   revenue: 150 },
      { region: 'EU',   revenue: 250 },
      { region: 'APAC', revenue: 300 },
    ]);

    const result = table.groupBy('region').agg('revenue', 'sum');

    expect(result).toHaveLength(3);

    const na = result.find(r => r.region === 'NA');
    expect(na.revenue_sum).toBe(250);

    const eu = result.find(r => r.region === 'EU');
    expect(eu.revenue_sum).toBe(450);
  });

  it('groups by multiple columns', async () => {
    const table = await GPUTable.from([
      { region: 'NA', product: 'A', revenue: 100 },
      { region: 'NA', product: 'B', revenue: 200 },
      { region: 'NA', product: 'A', revenue: 150 },
      { region: 'EU', product: 'A', revenue: 300 },
    ]);

    const result = table.groupBy(['region', 'product']).agg('revenue', 'sum');

    expect(result).toHaveLength(3);
    const naA = result.find(r => r.region === 'NA' && r.product === 'A');
    expect(naA.revenue_sum).toBe(250);
  });

  it('multiple aggregation functions per column', async () => {
    const table = await GPUTable.from([
      { region: 'NA', revenue: 100, qty: 5 },
      { region: 'NA', revenue: 200, qty: 10 },
      { region: 'EU', revenue: 300, qty: 8 },
    ]);

    const result = table.groupBy('region').agg({
      revenue: ['sum', 'mean'],
      qty:     ['sum'],
    });

    const na = result.find(r => r.region === 'NA');
    expect(na.revenue_sum).toBe(300);
    expect(na.revenue_mean).toBe(150);
    expect(na.qty_sum).toBe(15);
  });

  it('groupBy with filter before', async () => {
    const table = await GPUTable.from([
      { region: 'NA', revenue: 100, active: true },
      { region: 'NA', revenue: 200, active: false },
      { region: 'EU', revenue: 300, active: true },
    ]);

    const result = table
      .filter('active', '==', true)
      .groupBy('region')
      .agg('revenue', 'sum');

    expect(result).toHaveLength(2);
    const na = result.find(r => r.region === 'NA');
    expect(na.revenue_sum).toBe(100);
  });
});
