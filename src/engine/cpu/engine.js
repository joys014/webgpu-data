// src/engine/cpu/engine.js - CPU engine: typed array operations for all table operations

class CPUEngine {
  // --- Filter ---

  // Apply a filter predicate, return matching indices from input indices
  filter(data, indices, predicate) {
    return indices.filter(predicate);
  }

  // Build a predicate function for a filter operation
  buildPredicate(data, colDef, operator, value, nullMask) {
    const isCategory = colDef.type === 'category';
    const isBool = colDef.type === 'bool';

    switch (operator) {
      case '==':
        if (isCategory) { const idx = colDef.dict.indexOf(value); return i => data[i] === idx; }
        if (isBool) { const bv = value ? 1 : 0; return i => data[i] === bv; }
        return i => data[i] === value;

      case '!=':
        if (isCategory) { const idx = colDef.dict.indexOf(value); return i => data[i] !== idx; }
        return i => data[i] !== value;

      case '>': return i => data[i] > value;
      case '>=': return i => data[i] >= value;
      case '<': return i => data[i] < value;
      case '<=': return i => data[i] <= value;

      case 'between':
        return i => data[i] >= value[0] && data[i] <= value[1];

      case 'in':
        if (isCategory) {
          const idxSet = new Set(value.map(v => colDef.dict.indexOf(v)));
          return i => idxSet.has(data[i]);
        }
        const valueSet = new Set(value);
        return i => valueSet.has(data[i]);

      case 'isNull':
        if (!nullMask) return () => false;
        return i => nullMask[i] === 0;

      case 'isNotNull':
        if (!nullMask) return () => true;
        return i => nullMask[i] === 1;

      default:
        throw new Error(`Unknown filter operator: ${operator}`);
    }
  }

  // --- Sort ---

  // Sort indices in place based on sort definitions
  sort(indices, sorts, columns, schema) {
    const sorted = [...indices];
    sorted.sort((a, b) => {
      for (const { column, order } of sorts) {
        const colDef = schema.columns.find(c => c.name === column);
        const data = columns[column];
        let va, vb;

        if (colDef.type === 'category') {
          va = colDef.dict[data[a]];
          vb = colDef.dict[data[b]];
        } else {
          va = data[a];
          vb = data[b];
        }

        let cmp = 0;
        if (typeof va === 'string' && typeof vb === 'string') {
          cmp = va.localeCompare(vb);
        } else {
          cmp = va < vb ? -1 : va > vb ? 1 : 0;
        }

        if (cmp !== 0) return order === 'desc' ? -cmp : cmp;
      }
      return 0;
    });
    return sorted;
  }

  // --- Aggregation ---

  computeAgg(values, fn) {
    const n = values.length;
    if (n === 0) {
      if (fn === 'count' || fn === 'sum') return 0;
      return null;
    }

    switch (fn) {
      case 'sum': {
        let s = 0;
        for (let i = 0; i < n; i++) s += values[i];
        return s;
      }
      case 'mean': {
        let s = 0;
        for (let i = 0; i < n; i++) s += values[i];
        return s / n;
      }
      case 'min': {
        let m = values[0];
        for (let i = 1; i < n; i++) if (values[i] < m) m = values[i];
        return m;
      }
      case 'max': {
        let m = values[0];
        for (let i = 1; i < n; i++) if (values[i] > m) m = values[i];
        return m;
      }
      case 'count':
        return n;
      case 'std': {
        let s = 0;
        for (let i = 0; i < n; i++) s += values[i];
        const mean = s / n;
        let ss = 0;
        for (let i = 0; i < n; i++) ss += (values[i] - mean) ** 2;
        return Math.sqrt(ss / n);
      }
      case 'variance': {
        let s = 0;
        for (let i = 0; i < n; i++) s += values[i];
        const mean = s / n;
        let ss = 0;
        for (let i = 0; i < n; i++) ss += (values[i] - mean) ** 2;
        return ss / n;
      }
      case 'median': {
        const sorted = [...values].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        if (sorted.length % 2 === 0) return (sorted[mid - 1] + sorted[mid]) / 2;
        return sorted[mid];
      }
      default:
        throw new Error(`Unknown aggregation function: ${fn}`);
    }
  }

  // Extract numeric values from a column at given indices
  extractValues(data, indices, nullMask) {
    const values = [];
    for (const i of indices) {
      if (nullMask && nullMask[i] === 0) continue;
      values.push(Number(data[i]));
    }
    return values;
  }

  // --- GroupBy ---

  groupBy(indices, groupColumns, columns, schema) {
    const groups = new Map();

    for (const idx of indices) {
      const key = groupColumns.map(col => {
        const colDef = schema.columns.find(c => c.name === col);
        const data = columns[col];
        if (colDef.type === 'category') return colDef.dict[data[idx]];
        if (colDef.type === 'bool') return data[idx] === 1;
        return data[idx];
      }).join('|||');

      if (!groups.has(key)) {
        const groupVals = {};
        for (const col of groupColumns) {
          const colDef = schema.columns.find(c => c.name === col);
          const data = columns[col];
          if (colDef.type === 'category') groupVals[col] = colDef.dict[data[idx]];
          else if (colDef.type === 'bool') groupVals[col] = data[idx] === 1;
          else if (colDef.type === 'string') groupVals[col] = data[idx];
          else groupVals[col] = data[idx];
        }
        groups.set(key, { groupVals, indices: [] });
      }
      groups.get(key).indices.push(idx);
    }

    return groups;
  }

  // --- Join ---

  join(leftIndices, rightTable, leftColumns, leftSchema, options) {
    const { left: leftKey, right: rightKey, on, how } = options;
    const lKey = leftKey || on;
    const rKey = rightKey || on;

    const rightIndices = Array.from({ length: rightTable._rowCount }, (_, i) => i);

    const rightMap = new Map();
    for (const ri of rightIndices) {
      const rData = rightTable._columns[rKey];
      const rColDef = rightTable._schema.columns.find(c => c.name === rKey);
      const val = rColDef.type === 'category' ? rColDef.dict[rData[ri]] : rData[ri];
      if (!rightMap.has(val)) rightMap.set(val, []);
      rightMap.get(val).push(ri);
    }

    const joinedRows = [];
    const leftColDef = leftSchema.columns.find(c => c.name === lKey);
    const leftData = leftColumns[lKey];
    const matchedRight = new Set();

    for (const li of leftIndices) {
      const lVal = leftColDef.type === 'category' ? leftColDef.dict[leftData[li]] : leftData[li];
      const rightMatches = rightMap.get(lVal);

      if (rightMatches && rightMatches.length > 0) {
        for (const ri of rightMatches) {
          matchedRight.add(ri);
          joinedRows.push(this._mergeRow(li, ri, leftColumns, leftSchema, rightTable, rKey));
        }
      } else if (how === 'left' || how === 'outer') {
        joinedRows.push(this._mergeRow(li, null, leftColumns, leftSchema, rightTable, rKey));
      }
    }

    if (how === 'right' || how === 'outer') {
      for (const ri of rightIndices) {
        if (!matchedRight.has(ri)) {
          joinedRows.push(this._mergeRow(null, ri, leftColumns, leftSchema, rightTable, rKey));
        }
      }
    }

    return joinedRows;
  }

  _mergeRow(leftIdx, rightIdx, leftColumns, leftSchema, rightTable, rightKey) {
    const row = {};

    for (const colDef of leftSchema.columns) {
      if (leftIdx !== null) {
        const data = leftColumns[colDef.name];
        if (colDef.type === 'category') row[colDef.name] = colDef.dict[data[leftIdx]];
        else if (colDef.type === 'bool') row[colDef.name] = data[leftIdx] === 1;
        else row[colDef.name] = data[leftIdx];
      } else {
        row[colDef.name] = null;
      }
    }

    for (const colDef of rightTable._schema.columns) {
      if (colDef.name === rightKey) continue;
      if (rightIdx !== null) {
        const data = rightTable._columns[colDef.name];
        if (colDef.type === 'category') row[colDef.name] = colDef.dict[data[rightIdx]];
        else if (colDef.type === 'bool') row[colDef.name] = data[rightIdx] === 1;
        else row[colDef.name] = data[rightIdx];
      } else {
        row[colDef.name] = null;
      }
    }

    return row;
  }
}

export { CPUEngine };
