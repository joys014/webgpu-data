// tests/core/join.test.js - Join operation tests
import { describe, it, expect } from 'vitest';
import { GPUTable } from '../../src/index.js';

describe('join()', () => {

  it('inner join on matching key', async () => {
    const orders = await GPUTable.from([
      { order_id: 1, user_id: 10, amount: 50 },
      { order_id: 2, user_id: 20, amount: 75 },
      { order_id: 3, user_id: 10, amount: 30 },
      { order_id: 4, user_id: 99, amount: 10 },
    ]);

    const users = await GPUTable.from([
      { id: 10, name: 'Alice' },
      { id: 20, name: 'Bob' },
      { id: 30, name: 'Carol' },
    ]);

    const result = orders.join(users, {
      left: 'user_id', right: 'id', how: 'inner'
    }).toArray();

    expect(result).toHaveLength(3);
    expect(result.find(r => r.order_id === 1).name).toBe('Alice');
    expect(result.find(r => r.order_id === 2).name).toBe('Bob');
  });

  it('left join preserves all left rows', async () => {
    const orders = await GPUTable.from([
      { order_id: 1, user_id: 10, amount: 50 },
      { order_id: 2, user_id: 99, amount: 75 },
    ]);

    const users = await GPUTable.from([
      { id: 10, name: 'Alice' },
    ]);

    const result = orders.join(users, {
      left: 'user_id', right: 'id', how: 'left'
    }).toArray();

    expect(result).toHaveLength(2);
    expect(result.find(r => r.order_id === 2).name).toBeNull();
  });
});
