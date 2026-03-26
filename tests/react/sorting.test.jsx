// tests/react/sorting.test.jsx - Sorting interaction tests
import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
  useGPUTable,
  getGPUCoreRowModel,
  getGPUSortedRowModel,
  flexRender,
} from '../../packages/react/index.js';
import { renderWithGPU } from './setup.js';

function SortableTable() {
  const [sorting, setSorting] = useState([]);

  const table = useGPUTable({
    data: [
      { name: 'Charlie', score: 70 },
      { name: 'Alice', score: 95 },
      { name: 'Bob', score: 85 },
    ],
    dataFormat: 'rows',
    columns: [
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'score', header: 'Score' },
    ],
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getGPUCoreRowModel(),
    getSortedRowModel: getGPUSortedRowModel(),
  });

  if (table.getIsLoading()) return null;

  return (
    <table>
      <thead>
        {table.getHeaderGroups().map(hg => (
          <tr key={hg.id}>
            {hg.headers.map(h => (
              <th key={h.id} onClick={h.column.getToggleSortingHandler()} data-testid={`header-${h.id}`}>
                {flexRender(h.column.columnDef.header, h.getContext())}
                {h.column.getIsSorted() === 'asc' && ' ↑'}
                {h.column.getIsSorted() === 'desc' && ' ↓'}
              </th>
            ))}
          </tr>
        ))}
      </thead>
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
  );
}

describe('SortableTable', () => {

  it('renders unsorted by default', async () => {
    renderWithGPU(<SortableTable />);

    await waitFor(() => {
      const rows = screen.getAllByTestId('row');
      expect(within(rows[0]).getByText('Charlie')).toBeInTheDocument();
    });
  });

  it('sorts ascending on first click', async () => {
    renderWithGPU(<SortableTable />);
    await waitFor(() => screen.getByTestId('header-score'));

    await userEvent.click(screen.getByTestId('header-score'));

    await waitFor(() => {
      const rows = screen.getAllByTestId('row');
      expect(within(rows[0]).getByText('70')).toBeInTheDocument();
      expect(within(rows[1]).getByText('85')).toBeInTheDocument();
      expect(within(rows[2]).getByText('95')).toBeInTheDocument();
    });
  });

  it('sorts descending on second click', async () => {
    renderWithGPU(<SortableTable />);
    await waitFor(() => screen.getByTestId('header-score'));

    await userEvent.click(screen.getByTestId('header-score'));
    await userEvent.click(screen.getByTestId('header-score'));

    await waitFor(() => {
      const rows = screen.getAllByTestId('row');
      expect(within(rows[0]).getByText('95')).toBeInTheDocument();
      expect(within(rows[2]).getByText('70')).toBeInTheDocument();
    });
  });

  it('shows sort indicator on sorted column', async () => {
    renderWithGPU(<SortableTable />);
    await waitFor(() => screen.getByTestId('header-score'));

    await userEvent.click(screen.getByTestId('header-score'));

    await waitFor(() => {
      expect(screen.getByTestId('header-score')).toHaveTextContent('Score ↑');
    });
  });
});
