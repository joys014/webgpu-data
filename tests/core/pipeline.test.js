// tests/core/pipeline.test.js - Lazy pipeline evaluation tests
import { describe, it, expect, vi } from 'vitest';
import { GPUTable } from '../../src/index.js';

describe('lazy pipeline', () => {

  it('does not execute until terminal method is called', async () => {
    const table = await GPUTable.from([
      { score: 10 }, { score: 20 }, { score: 30 },
    ]);

    const executeSpy = vi.spyOn(table, '_executeInternal');

    // Build pipeline — no execution yet
    const pipeline = table.filter('score', '>', 15).sort('score', 'desc');
    expect(executeSpy).not.toHaveBeenCalled();
  });

  it('filter + sort + slice chain produces correct results', async () => {
    const data = Array.from({ length: 100 }, (_, i) => ({
      id: i, score: Math.random() * 100,
    }));
    const table = await GPUTable.from(data);

    const result = table
      .filter('score', '>', 50)
      .sort('score', 'desc')
      .slice(0, 5)
      .toArray();

    // All scores should be > 50
    result.forEach(r => expect(r.score).toBeGreaterThan(50));

    // Should be sorted descending
    for (let i = 1; i < result.length; i++) {
      expect(result[i - 1].score).toBeGreaterThanOrEqual(result[i].score);
    }

    // Should have at most 5 rows
    expect(result.length).toBeLessThanOrEqual(5);
  });

  it('count() returns correct filtered count without materializing rows', async () => {
    const table = await GPUTable.from([
      { score: 10 }, { score: 20 }, { score: 30 }, { score: 40 },
    ]);

    const count = table.filter('score', '>', 15).count();
    expect(count).toBe(3);
  });

  it('immutability — original table is unchanged after operations', async () => {
    const table = await GPUTable.from([
      { score: 10 }, { score: 20 }, { score: 30 },
    ]);

    table.filter('score', '>', 15).sort('score', 'desc').toArray();

    // Original table still has all rows
    expect(table.toArray()).toHaveLength(3);
  });
});
