"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateReport = void 0;
const salesClient_1 = require("./salesClient");
const openAiService_1 = require("./openAiService");
const csvTemplate_1 = require("../utils/csvTemplate");
const salesSummary_1 = require("../utils/salesSummary");
const normalizeIsoDate = (value, label) => {
    if (!value) {
        throw new Error(`Missing ${label} parameter.`);
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        throw new Error(`Invalid ${label} date. Expected ISO format.`);
    }
    return date.toISOString().slice(0, 10);
};
const generateReport = async ({ template, from, to }) => {
    const fromDate = normalizeIsoDate(from, 'from');
    const toDate = normalizeIsoDate(to, 'to');
    if (fromDate > toDate) {
        throw new Error('`from` must be before or equal to `to`.');
    }
    const rows = (0, csvTemplate_1.parseTemplate)(template);
    if (rows.length < 5) {
        throw new Error('Template must contain at least 5 rows.');
    }
    const sales = await (0, salesClient_1.fetchSalesData)({ from: fromDate, to: toDate });
    if (sales.length === 0) {
        throw new Error('No sales were returned for the selected period.');
    }
    const summary = (0, salesSummary_1.buildSalesSummary)(sales, { from: fromDate, to: toDate });
    const sampleRecords = (0, salesSummary_1.pickSampleRecords)(sales, 25);
    const aiResult = await (0, openAiService_1.requestAiRow)({
        templatePreview: (0, csvTemplate_1.templatePreview)(rows),
        referenceRow: rows[4],
        summary,
        sampleRecords
    });
    const updatedRows = (0, csvTemplate_1.replaceRow)(rows, 4, aiResult.rowValues);
    const csv = (0, csvTemplate_1.stringifyTemplate)(updatedRows);
    return {
        csv,
        summary,
        aiExplanation: aiResult.explanation,
        rowValues: aiResult.rowValues
    };
};
exports.generateReport = generateReport;
