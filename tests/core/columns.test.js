// tests/core/columns.test.js - Column operation tests
import { describe, it, expect, beforeEach } from 'vitest';
import { GPUTable } from '../../src/index.js';

describe('column operations', () => {
  let table;

  beforeEach(async () => {
    table = await GPUTable.from([
      { id: 1, name: 'Alice', score: 92.5 },
      { id: 2, name: 'Bob',   score: 87.3 },
    ]);
  });

  it('select returns only specified columns', () => {
    const result = table.select('id', 'score').toArray();
    expect(Object.keys(result[0])).toEqual(['id', 'score']);
    expect(result[0]).not.toHaveProperty('name');
  });

  it('drop removes specified columns', () => {
    const result = table.drop('name').toArray();
    expect(Object.keys(result[0])).toEqual(['id', 'score']);
  });

  it('rename changes column names', () => {
    const result = table.rename({ score: 'grade' }).toArray();
    expect(result[0]).toHaveProperty('grade');
    expect(result[0]).not.toHaveProperty('score');
    expect(result[0].grade).toBeCloseTo(92.5, 1);
  });

  it('addColumn creates a new derived column', () => {
    const result = table.addColumn('pass', 'bool', row => row.score >= 90).toArray();
    expect(result[0].pass).toBe(true);
    expect(result[1].pass).toBe(false);
  });
});
