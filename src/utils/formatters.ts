/**
 * Indian Rupee (INR) and Healthcare Metric Formatters
 * Formats numbers in Indian localized style (₹4,50,000 / ₹4.5L)
 */

export function formatINR(
  amount: number | undefined | null,
  options?: { compact?: boolean; hideSymbol?: boolean; decimals?: number }
): string {
  if (amount === undefined || amount === null || Number.isNaN(amount) || !Number.isFinite(amount)) {
    return options?.hideSymbol ? '0' : '₹0';
  }

  const isNeg = amount < 0;
  const symbol = options?.hideSymbol ? '' : '₹';
  const sign = isNeg ? '-' : '';
  const absAmount = Math.abs(amount);

  if (options?.compact) {
    if (absAmount >= 10000000) {
      const cr = (absAmount / 10000000).toFixed(options.decimals ?? 2);
      return `${sign}${symbol}${cr} Cr`;
    }
    if (absAmount >= 100000) {
      const lk = (absAmount / 100000).toFixed(options.decimals ?? 2);
      return `${sign}${symbol}${lk} L`;
    }
    if (absAmount >= 1000) {
      const k = (absAmount / 1000).toFixed(options.decimals ?? 1);
      return `${sign}${symbol}${k} K`;
    }
  }

  try {
    const formatted = new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: options?.decimals ?? 0,
      minimumFractionDigits: options?.decimals ?? 0,
    }).format(absAmount);
    return `${sign}${symbol}${formatted}`;
  } catch {
    return `${sign}${symbol}${absAmount.toLocaleString()}`;
  }
}

export function formatArea(sqFt: number | undefined | null): string {
  if (!sqFt) return '0 sq. ft.';
  return `${sqFt.toLocaleString('en-IN')} sq. ft.`;
}

export function formatShortDate(iso?: string): string {
  if (!iso) {
    return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  try {
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
}

export type DataSourceType = 'input' | 'estimate' | 'benchmark' | 'verified';

export interface DataBadgeInfo {
  type: DataSourceType;
  label: string;
  description: string;
}

export const DATA_SOURCES: Record<DataSourceType, DataBadgeInfo> = {
  input: {
    type: 'input',
    label: 'Your input',
    description: 'Entered directly by you or configured during clinic setup',
  },
  estimate: {
    type: 'estimate',
    label: 'ClinicAI estimate',
    description: 'Calculated dynamically from your clinic specialty, patient ramp-up, and cost structure',
  },
  benchmark: {
    type: 'benchmark',
    label: 'Reference benchmark',
    description: 'Based on Indian healthcare equipment, salary, and commercial real-estate reference benchmarks',
  },
  verified: {
    type: 'verified',
    label: 'Verified data',
    description: 'Retrieved live from Google Places / verified statutory portals',
  },
};

export interface CalculationDetails {
  title: string;
  headline: string;
  formula: string;
  inputs: { label: string; value: string; source: DataSourceType }[];
  explanation: string;
  basisOneLiner: string;
}
