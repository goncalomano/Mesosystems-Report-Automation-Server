"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.templatePreview = exports.replaceRow = exports.stringifyTemplate = exports.parseTemplate = void 0;
const sync_1 = require("csv-parse/sync");
const sync_2 = require("csv-stringify/sync");
const parseTemplate = (buffer) => {
    const csvText = buffer.toString('utf8');
    return (0, sync_1.parse)(csvText, {
        skip_empty_lines: false,
        relax_column_count: true
    });
};
exports.parseTemplate = parseTemplate;
const stringifyTemplate = (rows) => (0, sync_2.stringify)(rows, { quoted_string: false });
exports.stringifyTemplate = stringifyTemplate;
const replaceRow = (rows, rowIndex, values) => {
    if (!rows[rowIndex]) {
        throw new Error(`Template must contain at least ${rowIndex + 1} rows.`);
    }
    const columnCount = Math.max(rows[rowIndex].length, values.length);
    const nextRow = new Array(columnCount).fill('');
    for (let i = 0; i < columnCount; i += 1) {
        nextRow[i] = values[i] !== undefined ? String(values[i]) : '';
    }
    const clone = [...rows];
    clone[rowIndex] = nextRow;
    return clone;
};
exports.replaceRow = replaceRow;
const templatePreview = (rows, maxRows = 5) => {
    const previewRows = rows.slice(0, maxRows);
    return (0, sync_2.stringify)(previewRows, { quoted_string: false }).trim();
};
exports.templatePreview = templatePreview;
