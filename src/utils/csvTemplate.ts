import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

export const parseTemplate = (buffer: Buffer): string[][] => {
  const csvText = buffer.toString('utf8');

  return parse(csvText, {
    skip_empty_lines: false,
    relax_column_count: true
  });
};

export const stringifyTemplate = (rows: string[][]): string =>
  stringify(rows, { quoted_string: false });

export const replaceRow = (rows: string[][], rowIndex: number, values: string[]): string[][] => {
  if (!rows[rowIndex]) {
    throw new Error(`Template must contain at least ${rowIndex + 1} rows.`);
  }

  const columnCount = Math.max(rows[rowIndex].length, values.length);
  const nextRow: string[] = new Array(columnCount).fill('');

  for (let i = 0; i < columnCount; i += 1) {
    nextRow[i] = values[i] !== undefined ? String(values[i]) : '';
  }

  const clone = [...rows];
  clone[rowIndex] = nextRow;
  return clone;
};

export const templatePreview = (rows: string[][], maxRows = 5): string => {
  const previewRows = rows.slice(0, maxRows);
  return stringify(previewRows, { quoted_string: false }).trim();
};
