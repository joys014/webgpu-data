// src/core/columns.js - Columnar storage: convert rows to typed arrays and manage null bitmasks

import { getTypedArrayConstructor } from './schema.js';

// Convert row objects into columnar typed arrays
function rowsToColumns(rows, schema) {
  const columnCount = schema.columns.length;
  const rowCount = rows.length;
  const columns = {};
  const nullMasks = {};

  for (const colDef of schema.columns) {
    const { name, type, nullable } = colDef;

    if (type === 'string') {
      columns[name] = rows.map(row => row[name] ?? null);
    } else if (type === 'category') {
      const dict = colDef.dict;
      const dictMap = new Map(dict.map((v, i) => [v, i]));
      const arr = new Uint16Array(rowCount);
      for (let i = 0; i < rowCount; i++) {
        const val = rows[i][name];
        arr[i] = val != null ? (dictMap.get(val) ?? 0) : 0;
      }
      columns[name] = arr;
    } else if (type === 'bool') {
      const arr = new Uint8Array(rowCount);
      for (let i = 0; i < rowCount; i++) {
        const val = rows[i][name];
        arr[i] = val ? 1 : 0;
      }
      columns[name] = arr;
    } else if (type === 'date') {
      const arr = new Float64Array(rowCount);
      for (let i = 0; i < rowCount; i++) {
        const val = rows[i][name];
        arr[i] = val instanceof Date ? val.getTime() : (typeof val === 'number' ? val : 0);
      }
      columns[name] = arr;
    } else {
      const TypedArr = getTypedArrayConstructor(type);
      const arr = new TypedArr(rowCount);
      for (let i = 0; i < rowCount; i++) {
        const val = rows[i][name];
        arr[i] = val ?? 0;
      }
      columns[name] = arr;
    }

    if (nullable) {
      const mask = new Uint8Array(rowCount);
      for (let i = 0; i < rowCount; i++) {
        mask[i] = rows[i][name] != null ? 1 : 0;
      }
      nullMasks[name] = mask;
    }
  }

  return { columns, nullMasks };
}

// Materialize a single row object from columnar storage
function materializeRow(columns, schema, index, nullMasks) {
  const row = {};
  for (const colDef of schema.columns) {
    const { name, type, nullable } = colDef;

    if (nullable && nullMasks[name] && nullMasks[name][index] === 0) {
      row[name] = null;
      continue;
    }

    if (type === 'string') {
      row[name] = columns[name][index];
    } else if (type === 'category') {
      row[name] = colDef.dict[columns[name][index]];
    } else if (type === 'bool') {
      row[name] = columns[name][index] === 1;
    } else if (type === 'date') {
      row[name] = new Date(columns[name][index]);
    } else {
      row[name] = columns[name][index];
    }
  }
  return row;
}

// Materialize multiple rows by index array
function materializeRows(columns, schema, indices, nullMasks) {
  return indices.map(i => materializeRow(columns, schema, i, nullMasks));
}

export { rowsToColumns, materializeRow, materializeRows };
