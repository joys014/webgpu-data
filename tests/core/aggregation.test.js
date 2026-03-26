// tests/core/aggregation.test.js - Aggregation operation tests
import { describe, it, expect, beforeEach } from 'vitest';
import { GPUTable } from '../../src/index.js';

describe('agg()', () => {
  let table;

  beforeEach(async () => {
    table = await GPUTable.from([
      { score: 10 },
      { score: 20 },
      { score: 30 },
      { score: 40 },
    ]);
  });

  it('computes sum', () => {
    expect(table.agg('score', 'sum')).toBe(100);
  });

  it('computes mean', () => {
    expect(table.agg('score', 'mean')).toBe(25);
  });

  it('computes min', () => {
    expect(table.agg('score', 'min')).toBe(10);
  });

  it('computes max', () => {
    expect(table.agg('score', 'max')).toBe(40);
  });

  it('computes count', () => {
    expect(table.agg('score', 'count')).toBe(4);
  });

  it('computes std', () => {
    const std = table.agg('score', 'std');
    // std of [10,20,30,40] = sqrt(125) ~ 11.18
    expect(std).toBeCloseTo(11.18, 1);
  });

  it('computes median (even count)', () => {
    expect(table.agg('score', 'median')).toBe(25);
  });

  it('computes median (odd count)', async () => {
    const t = await GPUTable.from([{ v: 1 }, { v: 3 }, { v: 5 }]);
    expect(t.agg('v', 'median')).toBe(3);
  });

  it('computes multiple aggregations at once', () => {
    const result = table.agg('score', ['sum', 'mean', 'min', 'max']);
    expect(result).toEqual({ sum: 100, mean: 25, min: 10, max: 40 });
  });

  it('aggregation after filter', () => {
    const sum = table.filter('score', '>', 15).agg('score', 'sum');
    expect(sum).toBe(90);
  });

  it('aggregation on empty result returns null or 0', () => {
    const sum = table.filter('score', '>', 100).agg('score', 'sum');
    expect(sum).toBe(0);

    const count = table.filter('score', '>', 100).agg('score', 'count');
    expect(count).toBe(0);
  });
});
