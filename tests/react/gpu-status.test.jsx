// tests/react/gpu-status.test.jsx - GPU status and loading state tests
import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { useGPUTable, getGPUCoreRowModel } from '../../packages/react/index.js';
import { renderWithGPU, makeSalesData } from './setup.js';

function StatusTable({ data }) {
  const table = useGPUTable({
    data,
    dataFormat: 'rows',
    columns: [{ accessorKey: 'id', header: 'ID' }],
    getCoreRowModel: getGPUCoreRowModel(),
  });

  return (
    <div>
      <span data-testid="loading">{String(table.getIsLoading())}</span>
      <span data-testid="computing">{String(table.getIsComputing())}</span>
      <span data-testid="total-rows">{table.getTotalRowCount()}</span>
      <span data-testid="engine">{table.getEnginePath() ?? 'none'}</span>
    </div>
  );
}

describe('GPU status', () => {

  it('reports loading = false after data is ready', async () => {
    renderWithGPU(<StatusTable data={makeSalesData(10)} />);

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
  });

  it('reports correct total row count', async () => {
    renderWithGPU(<StatusTable data={makeSalesData(42)} />);

    await waitFor(() => {
      expect(screen.getByTestId('total-rows')).toHaveTextContent('42');
    });
  });
});
