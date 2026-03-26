// tests/core/filter.test.js - Filter operation tests
import { describe, it, expect, beforeEach } from 'vitest';
import { GPUTable } from '../../src/index.js';

describe('filter()', () => {
  let table;

  beforeEach(async () => {
    table = await GPUTable.from([
      { id: 1, score: 92.5, region: 'NA', active: true },
      { id: 2, score: 87.3, region: 'EU', active: false },
      { id: 3, score: 95.1, region: 'NA', active: true },
      { id: 4, score: 78.0, region: 'APAC', active: true },
      { id: 5, score: 60.0, region: 'EU', active: false },
    ]);
  });

  it('filters numeric column with > operator', () => {
    const result = table.filter('score', '>', 90).toArray();
    expect(result).toHaveLength(2);
    expect(result.map(r => r.id)).toEqual(expect.arrayContaining([1, 3]));
  });

  it('filters numeric column with >= operator', () => {
    const result = table.filter('score', '>=', 87.3).toArray();
    expect(result).toHaveLength(3);
  });

  it('filters numeric column with == operator', () => {
    const result = table.filter('score', '==', 78.0).toArray();
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(4);
  });

  it('filters with between operator (inclusive)', () => {
    const result = table.filter('score', 'between', [80, 93]).toArray();
    expect(result).toHaveLength(2);
    expect(result.map(r => r.id)).toEqual(expect.arrayContaining([1, 2]));
  });

  it('filters boolean column', () => {
    const result = table.filter('active', '==', true).toArray();
    expect(result).toHaveLength(3);
  });

  it('filters string column with == operator', () => {
    const result = table.filter('region', '==', 'NA').toArray();
    expect(result).toHaveLength(2);
  });

  it('filters with in operator on string column', () => {
    const result = table.filter('region', 'in', ['NA', 'EU']).toArray();
    expect(result).toHaveLength(4);
  });

  it('chains multiple filters (AND logic)', () => {
    const result = table
      .filter('score', '>', 80)
      .filter('active', '==', true)
      .toArray();
    expect(result).toHaveLength(2);
    expect(result.map(r => r.id)).toEqual(expect.arrayContaining([1, 3]));
  });

  it('supports OR filters via GPUTable.or()', () => {
    const result = table.filter(
      GPUTable.or(
        GPUTable.cond('score', '>', 95),
        GPUTable.cond('region', '==', 'APAC')
      )
    ).toArray();
    expect(result).toHaveLength(2);
    expect(result.map(r => r.id)).toEqual(expect.arrayContaining([3, 4]));
  });

  it('returns empty result when no rows match', () => {
    const result = table.filter('score', '>', 100).toArray();
    expect(result).toHaveLength(0);
  });

  it('returns all rows when filter matches everything', () => {
    const result = table.filter('score', '>', 0).toArray();
    expect(result).toHaveLength(5);
  });

  it('handles null values with isNull filter', async () => {
    const t = await GPUTable.from(
      [{ v: 10 }, { v: null }, { v: 30 }],
      { schema: { columns: [{ name: 'v', type: 'f32', nullable: true }] } }
    );
    expect(t.filter('v', 'isNull').count()).toBe(1);
    expect(t.filter('v', 'isNotNull').count()).toBe(2);
  });
});
