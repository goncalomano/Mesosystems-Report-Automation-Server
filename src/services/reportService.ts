import { fetchSalesData } from './salesClient';
import { requestAiRow } from './openAiService';
import { parseTemplate, replaceRow, stringifyTemplate, templatePreview } from '../utils/csvTemplate';
import { buildSalesSummary, pickSampleRecords } from '../utils/salesSummary';
import { SalesSummary } from '../types/sales';

export interface ReportPayload {
  template: Buffer;
  from: string;
  to: string;
}

export interface ReportResult {
  csv: string;
  summary: SalesSummary;
  aiExplanation: string;
  rowValues: string[];
}

const normalizeIsoDate = (value: string, label: string): string => {
  if (!value) {
    throw new Error(`Missing ${label} parameter.`);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid ${label} date. Expected ISO format.`);
  }

  return date.toISOString().slice(0, 10);
};

export const generateReport = async ({ template, from, to }: ReportPayload): Promise<ReportResult> => {
  const fromDate = normalizeIsoDate(from, 'from');
  const toDate = normalizeIsoDate(to, 'to');

  if (fromDate > toDate) {
    throw new Error('`from` must be before or equal to `to`.');
  }

  const rows = parseTemplate(template);

  if (rows.length < 5) {
    throw new Error('Template must contain at least 5 rows.');
  }

  const sales = await fetchSalesData({ from: fromDate, to: toDate });

  if (sales.length === 0) {
    throw new Error('No sales were returned for the selected period.');
  }

  const summary = buildSalesSummary(sales, { from: fromDate, to: toDate });
  const sampleRecords = pickSampleRecords(sales, 25);

  const aiResult = await requestAiRow({
    templatePreview: templatePreview(rows),
    referenceRow: rows[4],
    summary,
    sampleRecords
  });

  const updatedRows = replaceRow(rows, 4, aiResult.rowValues);
  const csv = stringifyTemplate(updatedRows);

  return {
    csv,
    summary,
    aiExplanation: aiResult.explanation,
    rowValues: aiResult.rowValues
  };
};
