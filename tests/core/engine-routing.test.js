// tests/core/engine-routing.test.js - Engine routing tests
import { describe, it, expect } from 'vitest';
import { GPUTable } from '../../src/index.js';

describe('engine routing', () => {

  it('uses CPU for small datasets', async () => {
    const table = await GPUTable.from(
      Array.from({ length: 100 }, (_, i) => ({ score: i }))
    );

    const events = [];
    table.on('execute', e => events.push(e));

    table.filter('score', '>', 50).toArray();

    expect(events[0].path).toBe('cpu');
  });

  it('uses GPU for large numeric datasets when GPU is available', async () => {
    const data = Array.from({ length: 100_000 }, (_, i) => ({ score: i }));
    const table = await GPUTable.from(data);

    // Simulate GPU being available by setting the planner flag
    table._planner.setGPUAvailable(true);

    const events = [];
    table.on('execute', e => events.push(e));

    table.filter('score', '>', 50000).toArray();

    const filterEvent = events.find(e => e.operation === 'filter');
    expect(filterEvent.path).toBe('gpu');
  });

  it('falls back to CPU for string column filter', async () => {
    const data = Array.from({ length: 100_000 }, (_, i) => ({
      name: `user_${i}`, score: i,
    }));
    const table = await GPUTable.from(data);

    const events = [];
    table.on('fallback', e => events.push(e));

    table.filter('name', '==', 'user_500').toArray();

    expect(events[0].reason).toBe('string_column');
  });

  it('respects forced GPU execution via using()', async () => {
    const table = await GPUTable.from([
      { score: 10 }, { score: 20 },
    ]);

    const events = [];
    table.on('execute', e => events.push(e));

    table.filter('score', '>', 15).using('gpu').toArray();

    const filterEvent = events.find(e => e.operation === 'filter');
    expect(filterEvent.path).toBe('gpu');
  });

  it('respects forced CPU execution via using()', async () => {
    const data = Array.from({ length: 100_000 }, (_, i) => ({ score: i }));
    const table = await GPUTable.from(data);

    const events = [];
    table.on('execute', e => events.push(e));

    table.filter('score', '>', 50000).using('cpu').toArray();

    const filterEvent = events.find(e => e.operation === 'filter');
    expect(filterEvent.path).toBe('cpu');
  });
});
