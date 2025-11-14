export interface SalesRecord {
  id: string;
  created_at: string;
  updated_at: string | null;
  empresa: string;
  fatura_a_n_cliente: string;
  nome_cliente: string;
  n_documento: string;
  id_fatura: string;
  pais: string;
  continente: string;
  data_documento: number;
  mes: number;
  ano: number;
  tipo: string;
  n_item: string;
  n_unico: string;
  descricao_correta: string;
  marca: string;
  categoria: string;
  quantidade: number;
  preco_unitario_excl_iva: string;
  valor: string;
  valor_incluindo_iva: string;
  nome_vendedor: string;
  codigo_vendedor: string;
  cleaned_doc: string;
  doc_date: string;
  data_documento_iso: string;
  [key: string]: unknown;
}

export interface AggregatedMetric {
  label: string;
  value: number;
  quantity?: number;
}

export interface MonthlyPerformance {
  label: string;
  month: number;
  year: number;
  totalValue: number;
  totalValueWithTax: number;
  invoiceCount: number;
  totalQuantity: number;
  averageTicket: number;
}

export interface PeriodComparison {
  firstMonth: MonthlyPerformance | null;
  lastMonth: MonthlyPerformance | null;
  valueChangeAbsolute: number | null;
  valueChangePct: number | null;
  invoiceChangeAbsolute: number | null;
  invoiceChangePct: number | null;
}

export interface SalesSummary {
  recordsCount: number;
  uniqueClients: number;
  uniqueCountries: number;
  uniqueProducts: number;
  totalInvoices: number;
  totalQuantity: number;
  totalValue: number;
  totalValueWithTax: number;
  averageOrderValue: number;
  averageMonthlyRevenue: number;
  averageMonthlyInvoices: number;
  timeframe: {
    from: string;
    to: string;
  };
  monthlyPerformance: MonthlyPerformance[];
  bestMonth: MonthlyPerformance | null;
  worstMonth: MonthlyPerformance | null;
  periodComparison: PeriodComparison;
  topCountries: AggregatedMetric[];
  topCategories: AggregatedMetric[];
  topClients: AggregatedMetric[];
  topProducts: AggregatedMetric[];
  topSellers: AggregatedMetric[];
}
