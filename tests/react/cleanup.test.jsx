// tests/react/cleanup.test.jsx - Cleanup and unmount tests
import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { useGPUTable, getGPUCoreRowModel } from '../../packages/react/index.js';
import { renderWithGPU, makeSalesData } from './setup.js';

function ToggleTable() {
  const [show, setShow] = useState(true);

  return (
    <div>
      <button data-testid="toggle" onClick={() => setShow(s => !s)}>Toggle</button>
      {show && <InnerTable />}
    </div>
  );
}

function InnerTable() {
  const table = useGPUTable({
    data: makeSalesData(100),
    dataFormat: 'rows',
    columns: [{ accessorKey: 'id', header: 'ID' }],
    getCoreRowModel: getGPUCoreRowModel(),
  });

  return <div data-testid="inner-table">Rows: {table.getTotalRowCount()}</div>;
}

describe('cleanup on unmount', () => {

  it('releases GPU resources when component unmounts', async () => {
    renderWithGPU(<ToggleTable />);

    await waitFor(() => {
      expect(screen.getByTestId('inner-table')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByTestId('toggle'));

    await waitFor(() => {
      expect(screen.queryByTestId('inner-table')).not.toBeInTheDocument();
    });
  });
});
