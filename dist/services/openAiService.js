"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestAiRow = void 0;
const openai_1 = __importDefault(require("openai"));
const config_1 = __importDefault(require("../config"));
let cachedClient = null;
const getClient = () => {
    if (!config_1.default.openAiApiKey) {
        throw new Error('OPENAI_API_KEY is not set.');
    }
    if (!cachedClient) {
        cachedClient = new openai_1.default({ apiKey: config_1.default.openAiApiKey });
    }
    return cachedClient;
};
const buildCompactRecords = (records) => records.map((record) => ({
    pais: record.pais,
    continente: record.continente,
    categoria: record.categoria,
    descricao_correta: record.descricao_correta,
    quantidade: record.quantidade,
    valor: record.valor,
    valor_incluindo_iva: record.valor_incluindo_iva,
    nome_cliente: record.nome_cliente,
    nome_vendedor: record.nome_vendedor,
    data_documento_iso: record.data_documento_iso
}));
const RESPONSE_SCHEMA = {
    name: 'report_row',
    schema: {
        type: 'object',
        properties: {
            rowValues: {
                type: 'array',
                description: 'Row values in the same order as the template row 5.',
                items: { type: 'string' },
                minItems: 1
            },
            explanation: {
                type: 'string',
                description: 'Short explanation of how the row was derived.'
            }
        },
        required: ['rowValues'],
        additionalProperties: false
    }
};
const requestAiRow = async ({ templatePreview, referenceRow, summary, sampleRecords }) => {
    const client = getClient();
    const model = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';
    const compactRecords = buildCompactRecords(sampleRecords);
    const reportingWindow = `${summary.timeframe.from} to ${summary.timeframe.to}`;
    const userInstructions = [
        'Act as a senior sales strategy professional who writes executive-ready KPI reports.',
        `The reporting period is ${reportingWindow}; every insight must reflect only this window.`,
        'Use ONLY the supplied data: template preview (rows 1-4), summary JSON (contains totals, averages, monthlyPerformance, periodComparison, best/worst months, topClients, topProducts, etc.) and sample sales lines for qualitative flavor.',
        'Rewrite only row 5 with fresh metrics from this period, preserving the existing number and order of columns.',
        'Populate every Top 5 Clientes/Produtos slot using summary.topClients and summary.topProducts in descending order — never invent or duplicate entries unless the summary already contains duplicates.',
        'Use summary.bestMonth / summary.worstMonth and summary.periodComparison when discussing peak/low months or variation, and summary.monthlyPerformance for seasonality insights.',
        'Do not alter any other rows or add/remove columns. Keep numeric cells numeric (e.g., 1.414.692,65€) and qualitative cells concise.'
    ].join(' ');
    const prompt = `REPORT PERIOD\n${summary.timeframe.from} to ${summary.timeframe.to}\n\nCSV TEMPLATE (first rows)\n${templatePreview}\n\nROW 5 REFERENCE\n${referenceRow.join(', ')}\n\nSALES SUMMARY JSON\n${JSON.stringify(summary, null, 2)}\n\nSAMPLE SALES RECORDS\n${JSON.stringify(compactRecords, null, 2)}\n\nIMPORTANT: Only rewrite row 5; keep every other row exactly the same.`;
    const response = await client.chat.completions.create({
        model,
        temperature: 0.2,
        response_format: { type: 'json_schema', json_schema: RESPONSE_SCHEMA },
        messages: [
            {
                role: 'system',
                content: 'You are a seasoned sales professional rewriting only row 5 of a CSV sales report template. Respond solely with JSON that matches the schema.'
            },
            {
                role: 'user',
                content: `${userInstructions}\n\n${prompt}`
            }
        ]
    });
    const content = response.choices[0]?.message?.content;
    const textContent = typeof content === 'string'
        ? content
        : Array.isArray(content)
            ? content
                .map((chunk) => (chunk.text ? chunk.text : ''))
                .join('')
            : '';
    if (!textContent) {
        throw new Error('OpenAI did not return any content.');
    }
    const parsed = JSON.parse(textContent);
    if (!Array.isArray(parsed.rowValues)) {
        throw new Error('OpenAI response was missing rowValues.');
    }
    return {
        rowValues: parsed.rowValues.map((value) => String(value ?? '')),
        explanation: typeof parsed.explanation === 'string' ? parsed.explanation : 'No explanation provided.'
    };
};
exports.requestAiRow = requestAiRow;
