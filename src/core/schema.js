// src/core/schema.js - Schema definition and type inference for columnar storage

const VALID_TYPES = new Set(['f32', 'f64', 'i32', 'u32', 'bool', 'string', 'date', 'category']);

const TYPED_ARRAY_MAP = {
  f32: Float32Array,
  f64: Float64Array,
  i32: Int32Array,
  u32: Uint32Array,
  bool: Uint8Array,
  date: Float64Array,
  category: Uint16Array,
};

// Infer column type from a JS value
function inferType(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') return 'bool';
  if (typeof value === 'number') return 'f32';
  if (typeof value === 'string') return 'string';
  if (value instanceof Date) return 'date';
  return 'string';
}

// Infer schema from row objects by sampling first non-null value per column
function inferSchema(rows) {
  if (!rows.length) return { columns: [] };

  const columnNames = Object.keys(rows[0]);
  const columns = columnNames.map(name => {
    let type = null;
    for (const row of rows) {
      type = inferType(row[name]);
      if (type) break;
    }
    return { name, type: type || 'string' };
  });

  return { columns };
}

// Infer type from a TypedArray constructor
function inferTypeFromTypedArray(arr) {
  if (arr instanceof Float32Array) return 'f32';
  if (arr instanceof Float64Array) return 'f64';
  if (arr instanceof Int32Array) return 'i32';
  if (arr instanceof Uint32Array) return 'u32';
  if (arr instanceof Uint16Array) return 'category';
  if (arr instanceof Uint8Array) return 'bool';
  return 'f32';
}

// Validate a schema definition
function validateSchema(schema) {
  for (const col of schema.columns) {
    if (!col.name) throw new Error(`Column missing name`);
    if (!VALID_TYPES.has(col.type)) throw new Error(`Invalid column type: ${col.type}`);
    if (col.type === 'category' && !col.dict) {
      throw new Error(`Category column '${col.name}' requires a dict`);
    }
  }
}

// Get the TypedArray constructor for a column type
function getTypedArrayConstructor(type) {
  return TYPED_ARRAY_MAP[type] || null;
}

export {
  VALID_TYPES,
  TYPED_ARRAY_MAP,
  inferType,
  inferSchema,
  inferTypeFromTypedArray,
  validateSchema,
  getTypedArrayConstructor,
};
