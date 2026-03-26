// src/io/csv.js - CSV parser for GPUTable

// Parse CSV string into row objects
function csvParse(csvString, options = {}) {
  const { delimiter = ',', hasHeader = true } = options;

  const lines = parseCSVLines(csvString, delimiter);
  if (lines.length === 0) return { rows: [], headers: [] };

  const headers = hasHeader ? lines[0] : lines[0].map((_, i) => `col_${i}`);
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const rows = dataLines.map(fields => {
    const row = {};
    for (let i = 0; i < headers.length; i++) {
      const raw = fields[i] ?? '';
      row[headers[i]] = parseValue(raw);
    }
    return row;
  });

  return { rows, headers };
}

// Parse CSV respecting quoted fields
function parseCSVLines(csvString, delimiter) {
  const lines = [];
  let current = [];
  let field = '';
  let inQuotes = false;
  let i = 0;

  while (i < csvString.length) {
    const ch = csvString[i];

    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < csvString.length && csvString[i + 1] === '"') {
          field += '"';
          i += 2;
        } else {
          inQuotes = false;
          i++;
        }
      } else {
        field += ch;
        i++;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
        i++;
      } else if (ch === delimiter) {
        current.push(field);
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        current.push(field);
        field = '';
        if (current.some(f => f !== '')) {
          lines.push(current);
        }
        current = [];
        if (ch === '\r' && i + 1 < csvString.length && csvString[i + 1] === '\n') {
          i += 2;
        } else {
          i++;
        }
      } else {
        field += ch;
        i++;
      }
    }
  }

  if (field !== '' || current.length > 0) {
    current.push(field);
    lines.push(current);
  }

  return lines;
}

// Attempt to parse a string value into a typed JS value
function parseValue(raw) {
  const trimmed = raw.trim();
  if (trimmed === '') return '';

  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;

  const num = Number(trimmed);
  if (!isNaN(num) && trimmed !== '') return num;

  return raw;
}

export { csvParse };
