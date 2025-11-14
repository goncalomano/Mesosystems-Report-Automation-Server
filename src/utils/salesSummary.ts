import { AggregatedMetric, MonthlyPerformance, PeriodComparison, SalesRecord, SalesSummary } from '../types/sales';

const DEFAULT_TOP = 5;

const toNumber = (value: unknown): number => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  const parsed = Number.parseFloat(String(value ?? 0));
  return Number.isFinite(parsed) ? parsed : 0;
};

const aggregate = (
  records: SalesRecord[],
  key: keyof SalesRecord,
  limit = DEFAULT_TOP
): AggregatedMetric[] => {
  const bucket = new Map<string, { value: number; quantity: number }>();

  for (const record of records) {
    const bucketKey = String(record[key] ?? 'Unknown');
    const next = bucket.get(bucketKey) ?? { value: 0, quantity: 0 };

    next.value += toNumber(record.valor);
    next.quantity += toNumber(record.quantidade);

    bucket.set(bucketKey, next);
  }

  return Array.from(bucket.entries())
    .map(([label, metrics]) => ({ label, value: Number(metrics.value.toFixed(2)), quantity: metrics.quantity }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
};

const formatMonthLabel = (year: number, month: number): string => {
  const paddedMonth = String(month).padStart(2, '0');
  return `${paddedMonth}.${year}`;
};

const buildMonthlyPerformance = (records: SalesRecord[]): { monthlyPerformance: MonthlyPerformance[]; totalInvoices: number } => {
  const monthBuckets = new Map<
    string,
    {
      month: number;
      year: number;
      totalValue: number;
      totalValueWithTax: number;
      totalQuantity: number;
      invoiceIds: Set<string>;
    }
  >();
  const globalInvoices = new Set<string>();

  for (const record of records) {
    const year = Number(record.ano);
    const month = Number(record.mes);
    const key = `${year}-${String(month).padStart(2, '0')}`;
    const invoiceId = String(record.id_fatura ?? record.n_documento ?? record.id);
    const bucket =
      monthBuckets.get(key) ??
      {
        month,
        year,
        totalValue: 0,
        totalValueWithTax: 0,
        totalQuantity: 0,
        invoiceIds: new Set<string>()
      };

    bucket.totalValue += toNumber(record.valor);
    bucket.totalValueWithTax += toNumber(record.valor_incluindo_iva);
    bucket.totalQuantity += toNumber(record.quantidade);
    bucket.invoiceIds.add(invoiceId);

    monthBuckets.set(key, bucket);
    globalInvoices.add(invoiceId);
  }

  const monthlyPerformance = Array.from(monthBuckets.entries())
    .sort(([a], [b]) => (a > b ? 1 : -1))
    .map(([, bucket]) => {
      const invoiceCount = bucket.invoiceIds.size;
      const averageTicket = invoiceCount === 0 ? 0 : bucket.totalValue / invoiceCount;

      return {
        label: formatMonthLabel(bucket.year, bucket.month),
        month: bucket.month,
        year: bucket.year,
        totalValue: Number(bucket.totalValue.toFixed(2)),
        totalValueWithTax: Number(bucket.totalValueWithTax.toFixed(2)),
        invoiceCount,
        totalQuantity: Number(bucket.totalQuantity.toFixed(2)),
        averageTicket: Number(averageTicket.toFixed(2))
      };
    });

  return { monthlyPerformance, totalInvoices: globalInvoices.size };
};

const pickExtremes = (monthlyPerformance: MonthlyPerformance[]): {
  bestMonth: MonthlyPerformance | null;
  worstMonth: MonthlyPerformance | null;
} => {
  if (monthlyPerformance.length === 0) {
    return { bestMonth: null, worstMonth: null };
  }

  const sorted = [...monthlyPerformance].sort((a, b) => b.totalValue - a.totalValue);
  return {
    bestMonth: sorted[0] ?? null,
    worstMonth: sorted[sorted.length - 1] ?? null
  };
};

const buildPeriodComparison = (monthlyPerformance: MonthlyPerformance[]): PeriodComparison => {
  if (monthlyPerformance.length < 2) {
    return {
      firstMonth: monthlyPerformance[0] ?? null,
      lastMonth: monthlyPerformance[0] ?? null,
      valueChangeAbsolute: null,
      valueChangePct: null,
      invoiceChangeAbsolute: null,
      invoiceChangePct: null
    };
  }

  const firstMonth = monthlyPerformance[0];
  const lastMonth = monthlyPerformance[monthlyPerformance.length - 1];
  const valueChangeAbsolute = lastMonth.totalValue - firstMonth.totalValue;
  const valueChangePct =
    firstMonth.totalValue === 0 ? null : Number(((valueChangeAbsolute / firstMonth.totalValue) * 100).toFixed(2));
  const invoiceChangeAbsolute = lastMonth.invoiceCount - firstMonth.invoiceCount;
  const invoiceChangePct =
    firstMonth.invoiceCount === 0
      ? null
      : Number(((invoiceChangeAbsolute / firstMonth.invoiceCount) * 100).toFixed(2));

  return {
    firstMonth,
    lastMonth,
    valueChangeAbsolute: Number(valueChangeAbsolute.toFixed(2)),
    valueChangePct,
    invoiceChangeAbsolute,
    invoiceChangePct
  };
};

export const buildSalesSummary = (
  records: SalesRecord[],
  period: { from: string; to: string }
): SalesSummary => {
  const recordsCount = records.length;
  const uniqueClients = new Set(records.map((record) => record.nome_cliente)).size;
  const uniqueCountries = new Set(records.map((record) => record.pais)).size;
  const uniqueProducts = new Set(records.map((record) => record.n_unico)).size;
  const totalQuantity = records.reduce((acc, record) => acc + toNumber(record.quantidade), 0);
  const totalValue = records.reduce((acc, record) => acc + toNumber(record.valor), 0);
  const totalValueWithTax = records.reduce(
    (acc, record) => acc + toNumber(record.valor_incluindo_iva),
    0
  );

  const averageOrderValue = recordsCount === 0 ? 0 : totalValue / recordsCount;
  const { monthlyPerformance, totalInvoices } = buildMonthlyPerformance(records);
  const monthCount = monthlyPerformance.length || 1;
  const averageMonthlyRevenue = totalValue / monthCount;
  const averageMonthlyInvoices = totalInvoices / monthCount;
  const { bestMonth, worstMonth } = pickExtremes(monthlyPerformance);
  const periodComparison = buildPeriodComparison(monthlyPerformance);

  return {
    recordsCount,
    uniqueClients,
    uniqueCountries,
    uniqueProducts,
    totalInvoices,
    totalQuantity,
    totalValue: Number(totalValue.toFixed(2)),
    totalValueWithTax: Number(totalValueWithTax.toFixed(2)),
    averageOrderValue: Number(averageOrderValue.toFixed(2)),
    averageMonthlyRevenue: Number(averageMonthlyRevenue.toFixed(2)),
    averageMonthlyInvoices: Number(averageMonthlyInvoices.toFixed(2)),
    timeframe: period,
    monthlyPerformance,
    bestMonth,
    worstMonth,
    periodComparison,
    topCountries: aggregate(records, 'pais'),
    topCategories: aggregate(records, 'categoria'),
    topClients: aggregate(records, 'nome_cliente'),
    topProducts: aggregate(records, 'descricao_correta'),
    topSellers: aggregate(records, 'nome_vendedor')
  };
};

export const pickSampleRecords = (records: SalesRecord[], limit = 20): SalesRecord[] =>
  records.slice(0, limit);
