"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchSalesData = void 0;
const config_1 = __importDefault(require("../config"));
const normalizeRecord = (record) => ({
    ...record,
    quantidade: typeof record.quantidade === 'number' ? record.quantidade : Number(record.quantidade ?? 0)
});
const fetchSalesData = async ({ from, to }) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config_1.default.salesRequestTimeoutMs);
    try {
        const endpoint = new URL(config_1.default.salesApi.baseUrl);
        endpoint.searchParams.set('from', from);
        endpoint.searchParams.set('to', to);
        endpoint.searchParams.set('key', config_1.default.salesApi.key);
        const response = await fetch(endpoint, {
            signal: controller.signal,
            headers: {
                Accept: 'application/json'
            }
        });
        if (!response.ok) {
            const message = await response.text();
            throw new Error(`Sales API request failed (${response.status}): ${message}`);
        }
        const payload = (await response.json());
        if (!Array.isArray(payload)) {
            throw new Error('Unexpected response from Sales API. Expected an array.');
        }
        return payload.map((record) => normalizeRecord(record));
    }
    finally {
        clearTimeout(timeout);
    }
};
exports.fetchSalesData = fetchSalesData;
