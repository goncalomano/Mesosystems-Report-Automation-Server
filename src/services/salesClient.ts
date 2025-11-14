import config from '../config';
import { SalesRecord } from '../types/sales';

export interface SalesQuery {
  from: string;
  to: string;
}

const normalizeRecord = (record: SalesRecord): SalesRecord => ({
  ...record,
  quantidade: typeof record.quantidade === 'number' ? record.quantidade : Number(record.quantidade ?? 0)
});

export const fetchSalesData = async ({ from, to }: SalesQuery): Promise<SalesRecord[]> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.salesRequestTimeoutMs);

  try {
    const endpoint = new URL(config.salesApi.baseUrl);
    endpoint.searchParams.set('from', from);
    endpoint.searchParams.set('to', to);
    endpoint.searchParams.set('key', config.salesApi.key);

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

    const payload = (await response.json()) as unknown;

    if (!Array.isArray(payload)) {
      throw new Error('Unexpected response from Sales API. Expected an array.');
    }

    return payload.map((record) => normalizeRecord(record as SalesRecord));
  } finally {
    clearTimeout(timeout);
  }
};
