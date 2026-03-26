// tests/core/sort.test.js - Sort operation tests
import { describe, it, expect, beforeEach } from 'vitest';
import { GPUTable } from '../../src/index.js';

describe('sort()', () => {
  let table;

  beforeEach(async () => {
    table = await GPUTable.from([
      { id: 1, score: 92.5, name: 'Alice' },
      { id: 2, score: 87.3, name: 'Bob' },
      { id: 3, score: 95.1, name: 'Carol' },
      { id: 4, score: 78.0, name: 'Dave' },
      { id: 5, score: 87.3, name: 'Eve' },
    ]);
  });

  it('sorts numeric column ascending', () => {
    const result = table.sort('score', 'asc').toArray();
    const scores = result.map(r => r.score);
    expect(scores[0]).toBeCloseTo(78.0, 0);
    expect(scores[1]).toBeCloseTo(87.3, 0);
    expect(scores[2]).toBeCloseTo(87.3, 0);
    expect(scores[3]).toBeCloseTo(92.5, 0);
    expect(scores[4]).toBeCloseTo(95.1, 0);
    // Verify ordering
    for (let i = 1; i < scores.length; i++) {
      expect(scores[i]).toBeGreaterThanOrEqual(scores[i - 1]);
    }
  });

  it('sorts numeric column descending', () => {
    const result = table.sort('score', 'desc').toArray();
    const scores = result.map(r => r.score);
    expect(scores[0]).toBeCloseTo(95.1, 0);
    expect(scores[1]).toBeCloseTo(92.5, 0);
    expect(scores[2]).toBeCloseTo(87.3, 0);
    expect(scores[3]).toBeCloseTo(87.3, 0);
    expect(scores[4]).toBeCloseTo(78.0, 0);
    for (let i = 1; i < scores.length; i++) {
      expect(scores[i]).toBeLessThanOrEqual(scores[i - 1]);
    }
  });

  it('sorts string column alphabetically', () => {
    const result = table.sort('name', 'asc').toArray();
    expect(result.map(r => r.name)).toEqual(['Alice', 'Bob', 'Carol', 'Dave', 'Eve']);
  });

  it('multi-column sort', () => {
    const result = table.sort([
      { column: 'score', order: 'desc' },
      { column: 'name',  order: 'asc' },
    ]).toArray();

    expect(result[0].name).toBe('Carol');
    expect(result[1].name).toBe('Alice');
    expect(result[2].name).toBe('Bob');
    expect(result[3].name).toBe('Eve');
    expect(result[4].name).toBe('Dave');
  });

  it('sort + filter chain works correctly', () => {
    const result = table
      .filter('score', '>', 80)
      .sort('score', 'asc')
      .toArray();

    expect(result).toHaveLength(4);
    expect(result[0].score).toBeCloseTo(87.3, 0);
    expect(result[result.length - 1].score).toBeCloseTo(95.1, 0);
  });

  it('sort preserves all rows', () => {
    const result = table.sort('score', 'asc').toArray();
    expect(result).toHaveLength(5);
  });
});
