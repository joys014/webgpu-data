// tests/react/table-render.test.jsx - Basic table rendering tests
import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
  useGPUTable,
  getGPUCoreRowModel,
  getGPUPaginationRowModel,
  flexRender,
} from '../../packages/react/index.js';
import { renderWithGPU, makeSalesData } from './setup.js';

function BasicTable({ data }) {
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 5 });

  const table = useGPUTable({
    data,
    dataFormat: 'rows',
    columns: [
      { accessorKey: 'id', header: 'ID' },
      { accessorKey: 'region', header: 'Region' },
      { accessorKey: 'revenue', header: 'Revenue' },
    ],
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getGPUCoreRowModel(),
    getPaginationRowModel: getGPUPaginationRowModel(),
  });

  if (table.getIsLoading()) return <div data-testid="loading">Loading...</div>;

  return (
    <div>
      <table data-testid="table">
        <thead>
          {table.getHeaderGroups().map(hg => (
            <tr key={hg.id}>
              {hg.headers.map(h => (
                <th key={h.id}>{flexRender(h.column.columnDef.header, h.getContext())}</th>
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
      <button data-testid="next" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
        Next
      </button>
      <button data-testid="prev" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
        Previous
      </button>
      <span data-testid="page-info">
        Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
      </span>
    </div>
  );
}

describe('BasicTable rendering', () => {

  it('renders header cells from column definitions', async () => {
    const data = makeSalesData(10);
    renderWithGPU(<BasicTable data={data} />);

    await waitFor(() => {
      expect(screen.getByText('ID')).toBeInTheDocument();
      expect(screen.getByText('Region')).toBeInTheDocument();
      expect(screen.getByText('Revenue')).toBeInTheDocument();
    });
  });

  it('renders correct number of rows per page', async () => {
    const data = makeSalesData(20);
    renderWithGPU(<BasicTable data={data} />);

    await waitFor(() => {
      const rows = screen.getAllByTestId('row');
      expect(rows).toHaveLength(5);
    });
  });

  it('shows correct page count', async () => {
    const data = makeSalesData(20);
    renderWithGPU(<BasicTable data={data} />);

    await waitFor(() => {
      expect(screen.getByTestId('page-info')).toHaveTextContent('Page 1 of 4');
    });
  });

  it('navigates to next page', async () => {
    const data = makeSalesData(20);
    renderWithGPU(<BasicTable data={data} />);

    await waitFor(() => screen.getByTestId('next'));
    await userEvent.click(screen.getByTestId('next'));

    await waitFor(() => {
      expect(screen.getByTestId('page-info')).toHaveTextContent('Page 2 of 4');
    });
  });

  it('disables previous button on first page', async () => {
    const data = makeSalesData(20);
    renderWithGPU(<BasicTable data={data} />);

    await waitFor(() => {
      expect(screen.getByTestId('prev')).toBeDisabled();
    });
  });

  it('disables next button on last page', async () => {
    const data = makeSalesData(5);
    renderWithGPU(<BasicTable data={data} />);

    await waitFor(() => {
      expect(screen.getByTestId('next')).toBeDisabled();
    });
  });
});
