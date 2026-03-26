// tests/react/filtering.test.jsx - Filtering interaction tests
import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
  useGPUTable,
  getGPUCoreRowModel,
  getGPUFilteredRowModel,
  flexRender,
} from '../../packages/react/index.js';
import { renderWithGPU } from './setup.js';

const FILTER_DATA = [
  { name: 'Alice', score: 95, region: 'NA' },
  { name: 'Bob', score: 60, region: 'EU' },
  { name: 'Carol', score: 85, region: 'NA' },
  { name: 'Dave', score: 45, region: 'APAC' },
];

function FilterableTable() {
  const [columnFilters, setColumnFilters] = useState([]);

  const table = useGPUTable({
    data: FILTER_DATA,
    dataFormat: 'rows',
    columns: [
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'score', header: 'Score', filterFn: 'gpuGreaterEqual' },
      { accessorKey: 'region', header: 'Region', filterFn: 'gpuEquals' },
    ],
    state: { columnFilters },
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getGPUCoreRowModel(),
    getFilteredRowModel: getGPUFilteredRowModel(),
  });

  if (table.getIsLoading()) return null;

  return (
    <div>
      <input
        data-testid="score-filter"
        type="number"
        placeholder="Min score"
        onChange={e => {
          const val = Number(e.target.value) || undefined;
          setColumnFilters(prev => {
            const filtered = prev.filter(f => f.id !== 'score');
            if (!val) return filtered;
            return [...filtered, { id: 'score', value: val }];
          });
        }}
      />
      <select
        data-testid="region-filter"
        onChange={e => {
          const val = e.target.value || undefined;
          setColumnFilters(prev => {
            const filtered = prev.filter(f => f.id !== 'region');
            if (!val) return filtered;
            return [...filtered, { id: 'region', value: val }];
          });
        }}
      >
        <option value="">All</option>
        <option value="NA">NA</option>
        <option value="EU">EU</option>
        <option value="APAC">APAC</option>
      </select>
      <span data-testid="row-count">{table.getFilteredRowCount()} rows</span>
      <table>
        <tbody>
          {table.getRowModel().rows.map(row => (
            <tr key={row.id} data-testid="row">
              {row.getVisibleCells().map(cell => (
                <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

describe('FilterableTable', () => {

  it('shows all rows by default', async () => {
    renderWithGPU(<FilterableTable />);
    await waitFor(() => {
      expect(screen.getByTestId('row-count')).toHaveTextContent('4 rows');
    });
  });

  it('filters by numeric threshold', async () => {
    renderWithGPU(<FilterableTable />);
    await waitFor(() => screen.getByTestId('score-filter'));

    await userEvent.type(screen.getByTestId('score-filter'), '80');

    await waitFor(() => {
      expect(screen.getByTestId('row-count')).toHaveTextContent('2 rows');
    });
  });

  it('filters by category selection', async () => {
    renderWithGPU(<FilterableTable />);
    await waitFor(() => screen.getByTestId('region-filter'));

    await userEvent.selectOptions(screen.getByTestId('region-filter'), 'NA');

    await waitFor(() => {
      expect(screen.getByTestId('row-count')).toHaveTextContent('2 rows');
    });
  });

  it('combines multiple filters', async () => {
    renderWithGPU(<FilterableTable />);
    await waitFor(() => screen.getByTestId('score-filter'));

    await userEvent.type(screen.getByTestId('score-filter'), '80');
    await userEvent.selectOptions(screen.getByTestId('region-filter'), 'NA');

    await waitFor(() => {
      expect(screen.getByTestId('row-count')).toHaveTextContent('2 rows');
    });
  });

  it('clearing filter restores all rows', async () => {
    renderWithGPU(<FilterableTable />);
    await waitFor(() => screen.getByTestId('region-filter'));

    await userEvent.selectOptions(screen.getByTestId('region-filter'), 'EU');
    await waitFor(() => {
      expect(screen.getByTestId('row-count')).toHaveTextContent('1 rows');
    });

    await userEvent.selectOptions(screen.getByTestId('region-filter'), '');
    await waitFor(() => {
      expect(screen.getByTestId('row-count')).toHaveTextContent('4 rows');
    });
  });
});
