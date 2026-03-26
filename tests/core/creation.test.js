// tests/core/creation.test.js - Table creation tests
import { describe, it, expect } from 'vitest';
import { GPUTable } from '../../src/index.js';

describe('GPUTable.from()', () => {

  it('creates table from row objects with type inference', async () => {
    const table = await GPUTable.from([
      { id: 1, name: 'Alice', score: 92.5, active: true },
      { id: 2, name: 'Bob',   score: 87.3, active: false },
      { id: 3, name: 'Carol', score: 95.1, active: true },
    ]);

    expect(table.rowCount).toBe(3);
    expect(table.columnNames).toEqual(['id', 'name', 'score', 'active']);
    expect(table.columnType('id')).toBe('f32');
    expect(table.columnType('name')).toBe('string');
    expect(table.columnType('active')).toBe('bool');
  });

  it('creates table with explicit schema overriding inference', async () => {
    const table = await GPUTable.from(
      [{ id: 1, score: 92.5 }, { id: 2, score: 87.3 }],
      {
        schema: {
          columns: [
            { name: 'id',    type: 'u32' },
            { name: 'score', type: 'f32' },
          ]
        }
      }
    );

    expect(table.columnType('id')).toBe('u32');
  });

  it('creates table with category columns and dictionary', async () => {
    const dict = ['NA', 'EU', 'APAC'];
    const table = await GPUTable.from(
      [{ region: 'NA' }, { region: 'EU' }, { region: 'NA' }],
      {
        schema: {
          columns: [{ name: 'region', type: 'category', dict }]
        }
      }
    );

    expect(table.columnType('region')).toBe('category');
    expect(table.distinct('region')).toEqual(expect.arrayContaining(['NA', 'EU']));
  });

  it('creates table with nullable columns and tracks nulls', async () => {
    const table = await GPUTable.from(
      [{ score: 92.5 }, { score: null }, { score: 78.0 }],
      {
        schema: {
          columns: [{ name: 'score', type: 'f32', nullable: true }]
        }
      }
    );

    expect(table.rowCount).toBe(3);
    const result = table.filter('score', 'isNotNull').toArray();
    expect(result).toHaveLength(2);
  });

  it('handles empty dataset', async () => {
    const table = await GPUTable.from([]);
    expect(table.rowCount).toBe(0);
    expect(table.columnNames).toEqual([]);
  });
});

describe('GPUTable.fromColumns()', () => {

  it('creates table from typed arrays (zero-copy path)', async () => {
    const id    = new Uint32Array([1, 2, 3, 4]);
    const score = new Float32Array([92.5, 87.3, 95.1, 78.0]);

    const table = await GPUTable.fromColumns({ id, score });

    expect(table.rowCount).toBe(4);
    expect(table.columnType('id')).toBe('u32');
    expect(table.columnType('score')).toBe('f32');
  });

  it('rejects columns with mismatched lengths', async () => {
    const id    = new Uint32Array([1, 2, 3]);
    const score = new Float32Array([92.5, 87.3]);

    await expect(GPUTable.fromColumns({ id, score }))
      .rejects.toThrow(/length mismatch/i);
  });
});

describe('GPUTable.fromCSV()', () => {

  it('parses CSV string with header row', async () => {
    const csv = 'id,name,score\n1,Alice,92.5\n2,Bob,87.3\n3,Carol,95.1';
    const table = await GPUTable.fromCSV(csv, { hasHeader: true });

    expect(table.rowCount).toBe(3);
    expect(table.columnNames).toEqual(['id', 'name', 'score']);
  });

  it('parses CSV with custom delimiter', async () => {
    const tsv = 'id\tname\n1\tAlice\n2\tBob';
    const table = await GPUTable.fromCSV(tsv, { delimiter: '\t', hasHeader: true });

    expect(table.rowCount).toBe(2);
  });

  it('handles quoted fields with commas and newlines', async () => {
    const csv = 'name,bio\n"Smith, John","Line 1\nLine 2"';
    const table = await GPUTable.fromCSV(csv, { hasHeader: true });

    const rows = table.toArray();
    expect(rows[0].name).toBe('Smith, John');
  });
});
