import {
  Clinic,
  CostStructure,
  EquipmentItem,
  FinancialScenario,
  RevenueForecast,
  StaffRoleItem,
  CashflowMonthPoint,
} from '../types';

export interface ScenarioModifiers {
  id: FinancialScenario;
  label: string;
  shortLabel: string;
  patientMultiplier: number;
  arpMultiplier: number; // Average revenue per patient multiplier
  rentMultiplier: number;
  description: string;
}

export const SCENARIO_CONFIGS: Record<FinancialScenario, ScenarioModifiers> = {
  conservative: {
    id: 'conservative',
    label: 'Conservative',
    shortLabel: 'Conservative',
    patientMultiplier: 0.75,
    arpMultiplier: 0.9,
    rentMultiplier: 1.1,
    description: '-25% patients/day, -10% avg fee realization, +10% lease rent',
  },
  expected: {
    id: 'expected',
    label: 'Expected',
    shortLabel: 'Expected',
    patientMultiplier: 1.0,
    arpMultiplier: 1.0,
    rentMultiplier: 1.0,
    description: 'Baseline clinic plan inputs & regional healthcare benchmarks',
  },
  optimistic: {
    id: 'optimistic',
    label: 'Optimistic',
    shortLabel: 'Optimistic',
    patientMultiplier: 1.25,
    arpMultiplier: 1.12,
    rentMultiplier: 0.95,
    description: '+25% patients/day, +12% ancillary realization, -5% negotiated rent',
  },
};

export interface LocalityBenchmark {
  benchmarkRentPerSqFt: number;
  populationEstimate: string;
  incomeLevel: 'High' | 'Upper-Middle' | 'Middle' | 'Mixed';
  tier: 'Tier 1 Metro' | 'Tier 2 Hub' | 'Tier 3 Growth';
}

const CITY_BENCHMARKS: Record<string, LocalityBenchmark> = {
  mumbai: { benchmarkRentPerSqFt: 145, populationEstimate: '1.8L – 2.5L (3km catchment)', incomeLevel: 'High', tier: 'Tier 1 Metro' },
  delhi: { benchmarkRentPerSqFt: 120, populationEstimate: '1.6L – 2.2L (3km catchment)', incomeLevel: 'High', tier: 'Tier 1 Metro' },
  'new delhi': { benchmarkRentPerSqFt: 130, populationEstimate: '1.6L – 2.2L (3km catchment)', incomeLevel: 'High', tier: 'Tier 1 Metro' },
  bengaluru: { benchmarkRentPerSqFt: 105, populationEstimate: '1.4L – 2.0L (3km catchment)', incomeLevel: 'High', tier: 'Tier 1 Metro' },
  bangalore: { benchmarkRentPerSqFt: 105, populationEstimate: '1.4L – 2.0L (3km catchment)', incomeLevel: 'High', tier: 'Tier 1 Metro' },
  hyderabad: { benchmarkRentPerSqFt: 85, populationEstimate: '1.3L – 1.8L (3km catchment)', incomeLevel: 'Upper-Middle', tier: 'Tier 1 Metro' },
  chennai: { benchmarkRentPerSqFt: 88, populationEstimate: '1.2L – 1.7L (3km catchment)', incomeLevel: 'Upper-Middle', tier: 'Tier 1 Metro' },
  pune: { benchmarkRentPerSqFt: 82, populationEstimate: '1.1L – 1.6L (3km catchment)', incomeLevel: 'Upper-Middle', tier: 'Tier 1 Metro' },
  kolkata: { benchmarkRentPerSqFt: 75, populationEstimate: '1.3L – 1.9L (3km catchment)', incomeLevel: 'Upper-Middle', tier: 'Tier 1 Metro' },
  ahmedabad: { benchmarkRentPerSqFt: 58, populationEstimate: '95K – 1.4L (3km catchment)', incomeLevel: 'Upper-Middle', tier: 'Tier 2 Hub' },
  jaipur: { benchmarkRentPerSqFt: 48, populationEstimate: '85K – 1.25L (3km catchment)', incomeLevel: 'Upper-Middle', tier: 'Tier 2 Hub' },
  indore: { benchmarkRentPerSqFt: 44, populationEstimate: '75K – 1.1L (3km catchment)', incomeLevel: 'Middle', tier: 'Tier 2 Hub' },
  lucknow: { benchmarkRentPerSqFt: 46, populationEstimate: '80K – 1.2L (3km catchment)', incomeLevel: 'Middle', tier: 'Tier 2 Hub' },
  chandigarh: { benchmarkRentPerSqFt: 78, populationEstimate: '70K – 1.0L (3km catchment)', incomeLevel: 'High', tier: 'Tier 2 Hub' },
  surat: { benchmarkRentPerSqFt: 52, populationEstimate: '90K – 1.3L (3km catchment)', incomeLevel: 'Upper-Middle', tier: 'Tier 2 Hub' },
  kochi: { benchmarkRentPerSqFt: 62, populationEstimate: '75K – 1.05L (3km catchment)', incomeLevel: 'Upper-Middle', tier: 'Tier 2 Hub' },
  udaipur: { benchmarkRentPerSqFt: 42, populationEstimate: '55K – 85K (3km catchment)', incomeLevel: 'Middle', tier: 'Tier 2 Hub' },
  jodhpur: { benchmarkRentPerSqFt: 40, populationEstimate: '60K – 90K (3km catchment)', incomeLevel: 'Middle', tier: 'Tier 2 Hub' },
  kota: { benchmarkRentPerSqFt: 38, populationEstimate: '65K – 95K (3km catchment)', incomeLevel: 'Middle', tier: 'Tier 2 Hub' },
  nagpur: { benchmarkRentPerSqFt: 45, populationEstimate: '75K – 1.1L (3km catchment)', incomeLevel: 'Middle', tier: 'Tier 2 Hub' },
};

export function getLocalityBenchmark(city: string): LocalityBenchmark {
  const key = (city || '').trim().toLowerCase();
  for (const [k, val] of Object.entries(CITY_BENCHMARKS)) {
    if (key === k || key.includes(k)) return val;
  }
  return {
    benchmarkRentPerSqFt: 45,
    populationEstimate: '60K – 95K (3km catchment)',
    incomeLevel: 'Middle',
    tier: 'Tier 2 Hub',
  };
}

/**
 * Computes the ramp-up percentage for a given month (1-indexed).
 * Month 1 starts at rampStartPercent (default 30%), scaling linearly to 100% by rampFullMonth (default 6).
 * After Month 12, applies gentle 1% monthly organic growth capped at 130%.
 */
export function getRampPercentForMonth(
  month: number,
  rampStartPercent: number = 30,
  rampFullMonth: number = 6
): number {
  const start = Math.max(10, Math.min(100, rampStartPercent));
  const fullMonth = Math.max(1, Math.min(24, Math.round(rampFullMonth)));

  if (fullMonth === 1) return 100;
  if (month <= 1) return start;
  if (month < fullMonth) {
    const progress = (month - 1) / (fullMonth - 1);
    return Math.round(start + (100 - start) * progress);
  }
  if (month <= 12) return 100;
  // Gentle maturity growth in Years 2–3 (capped at 125%)
  const extraMonths = month - 12;
  return Math.min(125, Math.round(100 + extraMonths * 1.0));
}

export function computeCostStructureWithReserve(
  clinicId: string,
  clinic: Clinic,
  equipment: EquipmentItem[],
  staff: StaffRoleItem[],
  scenario: FinancialScenario = 'expected',
  overrides?: {
    initial?: Partial<CostStructure['initialCapital']>;
    monthly?: Partial<CostStructure['monthlyExpenses']>;
    workingCapitalMonths?: number;
  }
): CostStructure {
  const currency = clinic.budget.currency || '₹';
  const scen = SCENARIO_CONFIGS[scenario] || SCENARIO_CONFIGS.expected;
  const workingCapitalMonths =
    overrides?.workingCapitalMonths ??
    clinic.budget.workingCapitalMonths ??
    6;

  const baseRent = overrides?.monthly?.rent ?? clinic.budget.monthlyRentBudget ?? 38000;
  const effectiveRent = Math.round(baseRent * scen.rentMultiplier);

  const equipmentTotal = equipment.reduce((sum, item) => sum + (Number(item.estimatedTotalCost) || 0), 0);
  const staffMonthlyTotal = staff.reduce(
    (sum, item) => sum + (Number(item.monthlySalaryEstimate) || 0) * (Number(item.recommendedCount) || 0),
    0
  );

  const monthlyExpenses = {
    rent: effectiveRent,
    salaries: overrides?.monthly?.salaries ?? (staffMonthlyTotal > 0 ? staffMonthlyTotal : (clinic.budget.staffBudget || 110000)),
    electricity: overrides?.monthly?.electricity ?? 9000,
    internet: overrides?.monthly?.internet ?? 2000,
    maintenance: overrides?.monthly?.maintenance ?? 4500,
    consumables: overrides?.monthly?.consumables ?? 15000,
    marketing: overrides?.monthly?.marketing ?? 10000,
    software: overrides?.monthly?.software ?? 3500,
    miscellaneous: overrides?.monthly?.miscellaneous ?? 6000,
    total: 0,
  };

  monthlyExpenses.total =
    monthlyExpenses.rent +
    monthlyExpenses.salaries +
    monthlyExpenses.electricity +
    monthlyExpenses.internet +
    monthlyExpenses.maintenance +
    monthlyExpenses.consumables +
    monthlyExpenses.marketing +
    monthlyExpenses.software +
    monthlyExpenses.miscellaneous;

  const workingCapitalReserve =
    overrides?.initial?.workingCapitalReserve !== undefined
      ? Number(overrides.initial.workingCapitalReserve)
      : Math.round(monthlyExpenses.total * Math.max(0, workingCapitalMonths));

  const initialCapital = {
    securityDeposit: overrides?.initial?.securityDeposit ?? effectiveRent * 3,
    interiorSetup: overrides?.initial?.interiorSetup ?? (clinic.budget.interiorBudget || 240000),
    furniture: overrides?.initial?.furniture ?? 95000,
    medicalEquipment:
      overrides?.initial?.medicalEquipment ??
      (equipmentTotal > 0 ? equipmentTotal : (clinic.budget.equipmentBudget || 350000)),
    itEquipment: overrides?.initial?.itEquipment ?? 65000,
    registrationLegal: overrides?.initial?.registrationLegal ?? 35000,
    brandingSignage: overrides?.initial?.brandingSignage ?? 30000,
    initialInventory: overrides?.initial?.initialInventory ?? 45000,
    workingCapitalReserve,
    miscellaneous: overrides?.initial?.miscellaneous ?? 25000,
    total: 0,
  };

  initialCapital.total =
    initialCapital.securityDeposit +
    initialCapital.interiorSetup +
    initialCapital.furniture +
    initialCapital.medicalEquipment +
    initialCapital.itEquipment +
    initialCapital.registrationLegal +
    initialCapital.brandingSignage +
    initialCapital.initialInventory +
    initialCapital.workingCapitalReserve +
    initialCapital.miscellaneous;

  return {
    clinicId,
    currency,
    workingCapitalMonths,
    initialCapital,
    monthlyExpenses,
    totalInitialInvestment: initialCapital.total,
    totalMonthlyOperatingCost: monthlyExpenses.total,
    totalAnnualOperatingCost: monthlyExpenses.total * 12,
    lastUpdated: new Date().toISOString(),
  };
}

export interface ForecastOptions {
  rampStartPercent?: number;
  rampFullMonth?: number;
  scenario?: FinancialScenario;
  patientDeltaPercent?: number; // Sensitivity e.g. -20
  rentDeltaPercent?: number; // Sensitivity e.g. +15
  baseRent?: number;
}

/**
 * Computes full 12-month & 36-month ramp-up revenue, cumulative cash flow,
 * ramp-adjusted break-even month, 3-year profit, and 3-year ROI %.
 */
export function computeRampUpRevenueForecast(
  clinicId: string,
  patientsPerDay: number = 30,
  consultationFee: number = 500,
  workingDaysPerMonth: number = 26,
  otherServicesRevenuePerPatient: number = 180,
  monthlyOperatingExpenses: number = 215000,
  initialInvestment: number = 1500000,
  currency: string = '₹',
  options: ForecastOptions = {}
): RevenueForecast {
  const scenario = options.scenario || 'expected';
  const scen = SCENARIO_CONFIGS[scenario] || SCENARIO_CONFIGS.expected;
  const rampStartPercent = options.rampStartPercent ?? 30;
  const rampFullMonth = options.rampFullMonth ?? 6;

  const patientDeltaFactor = 1 + (options.patientDeltaPercent || 0) / 100;
  const safePatients = Math.max(0, Number(patientsPerDay) || 0);
  const effectivePatients = Math.max(0, Math.round(safePatients * scen.patientMultiplier * patientDeltaFactor * 10) / 10);

  const safeFee = Math.max(0, Number(consultationFee) || 0);
  const safeOther = Math.max(0, Number(otherServicesRevenuePerPatient) || 0);
  const safeDays = Math.max(1, Math.min(31, Number(workingDaysPerMonth) || 26));

  const averageRevenuePerPatient = Math.round((safeFee + safeOther) * scen.arpMultiplier);
  const dailyRevenue = Math.round(effectivePatients * averageRevenuePerPatient);
  const monthlyRevenue = Math.round(dailyRevenue * safeDays);
  const annualRevenue = monthlyRevenue * 12;

  // Apply rent sensitivity delta if specified
  const rentExtra =
    options.rentDeltaPercent && options.baseRent
      ? Math.round(options.baseRent * (options.rentDeltaPercent / 100))
      : 0;
  const effectiveOpEx = Math.max(0, Math.round((Number(monthlyOperatingExpenses) || 0) + rentExtra));
  const safeInitialCap = Math.max(0, Number(initialInvestment) || 0);

  const monthlyProfit = monthlyRevenue - effectiveOpEx;
  const annualProfit = monthlyProfit * 12;
  const profitMarginPercent = monthlyRevenue > 0 ? Math.round((monthlyProfit / monthlyRevenue) * 100) : 0;

  // Build 36-month ramp-up cash flow projection
  const monthlyProjections36: CashflowMonthPoint[] = [];
  let cumulativeCash = -safeInitialCap;
  let operatingBreakEvenMonth = 0;
  let exactBreakEvenMonths: number | null = null;
  let threeYearRevenue = 0;

  for (let m = 1; m <= 36; m++) {
    const rampPercent = getRampPercentForMonth(m, rampStartPercent, rampFullMonth);
    const rampFactor = rampPercent / 100;
    const monthPatients = Math.round(effectivePatients * rampFactor * 10) / 10;
    const mRev = Math.round(monthlyRevenue * rampFactor);
    const mExp = effectiveOpEx;
    const net = mRev - mExp;
    const prevCum = cumulativeCash;
    cumulativeCash += net;
    threeYearRevenue += mRev;

    if (operatingBreakEvenMonth === 0 && net >= 0) {
      operatingBreakEvenMonth = m;
    }

    if (exactBreakEvenMonths === null && cumulativeCash >= 0 && net > 0) {
      // Linear fractional interpolation within the break-even month
      const fraction = prevCum < 0 ? Math.abs(prevCum) / net : 0;
      exactBreakEvenMonths = Math.max(1, Math.round(((m - 1) + fraction) * 10) / 10);
    }

    monthlyProjections36.push({
      month: m,
      monthName: `M${m}`,
      rampPercent,
      patientsPerDay: monthPatients,
      revenue: mRev,
      expenses: mExp,
      netProfit: net,
      cumulativeCash: Math.round(cumulativeCash),
    });
  }

  // If break-even occurs after month 36, estimate using steady-state surplus
  let estimatedBreakEvenMonths = exactBreakEvenMonths ?? 99;
  if (exactBreakEvenMonths === null && monthlyProfit > 0) {
    const remainingDeficit = Math.abs(Math.min(0, cumulativeCash));
    estimatedBreakEvenMonths = Math.min(99, Math.round((36 + remainingDeficit / monthlyProfit) * 10) / 10);
  }

  const threeYearProfit = Math.round(cumulativeCash); // Net cumulative cash after recovering startup capital
  const totalNetOperating3Yr = threeYearProfit + safeInitialCap;
  const threeYearRoiPercent =
    safeInitialCap > 0 ? Math.round((totalNetOperating3Yr / safeInitialCap) * 100) : 0;

  return {
    clinicId,
    currency,
    patientsPerDay: safePatients,
    consultationFee: safeFee,
    workingDaysPerMonth: safeDays,
    otherServicesRevenuePerPatient: safeOther,
    averageRevenuePerPatient,
    dailyRevenue,
    monthlyRevenue,
    annualRevenue,
    monthlyOperatingExpenses: effectiveOpEx,
    monthlyProfit,
    annualProfit,
    profitMarginPercent,
    rampStartPercent,
    rampFullMonth,
    scenario,
    estimatedBreakEvenMonths,
    operatingBreakEvenMonth: operatingBreakEvenMonth || 99,
    threeYearRevenue,
    threeYearProfit,
    threeYearRoiPercent,
    cumulativeCashflow: monthlyProjections36.slice(0, 12),
    monthlyProjections36,
    lastUpdated: new Date().toISOString(),
  };
}

export interface RealityCheckWarning {
  id: string;
  severity: 'warning' | 'danger' | 'info';
  title: string;
  message: string;
  stage: string;
}

export function runRealityChecks(
  clinic: Clinic,
  costs: CostStructure,
  revenue: RevenueForecast
): RealityCheckWarning[] {
  const warnings: RealityCheckWarning[] = [];
  const bench = getLocalityBenchmark(clinic.location.city);
  const sqFt = Math.max(100, clinic.location.approxAreaSqFt || 850);
  const rentPerSqFt = Math.round((costs.monthlyExpenses.rent || 0) / sqFt);

  // 1. High day-1 patient volume check
  if (revenue.patientsPerDay >= 25) {
    const m1Patients = Math.round(revenue.patientsPerDay * ((revenue.rampStartPercent || 30) / 100));
    warnings.push({
      id: 'rc-patients',
      severity: 'warning',
      title: `${revenue.patientsPerDay} patients/day is ambitious for a new clinic in Month 1`,
      message: `New clinics typically see 25–35% of steady-state volume in Month 1 (~${m1Patients} patients/day). Your ramp-up model reaches 100% in Month ${revenue.rampFullMonth || 6}.`,
      stage: 'Revenue Forecast',
    });
  }

  // 2. Rent to steady-state revenue ratio
  const rentRatio = revenue.monthlyRevenue > 0 ? (costs.monthlyExpenses.rent / revenue.monthlyRevenue) * 100 : 100;
  if (rentRatio > 18) {
    warnings.push({
      id: 'rc-rent-ratio',
      severity: 'danger',
      title: `High rent-to-revenue ratio (${rentRatio.toFixed(1)}%)`,
      message: `Healthy outpatient clinics target rent below 12–15% of monthly revenue. Consider negotiating rent or a smaller initial footprint.`,
      stage: 'Location & Budget',
    });
  }

  // 3. Rent per sq.ft vs locality benchmark
  if (rentPerSqFt > bench.benchmarkRentPerSqFt * 1.25) {
    warnings.push({
      id: 'rc-rent-sqft',
      severity: 'warning',
      title: `Rent (₹${rentPerSqFt}/sq.ft) is ${Math.round(((rentPerSqFt - bench.benchmarkRentPerSqFt) / bench.benchmarkRentPerSqFt) * 100)}% above ${clinic.location.city} benchmark`,
      message: `Reference benchmark for ${clinic.location.city} is ~₹${bench.benchmarkRentPerSqFt}/sq.ft/mo. Negotiate a 30–45 day fit-out rent waiver.`,
      stage: 'Location & Market',
    });
  }

  // 4. Capital vs Target Budget gap
  if (costs.totalInitialInvestment > clinic.budget.totalBudget) {
    const gap = costs.totalInitialInvestment - clinic.budget.totalBudget;
    warnings.push({
      id: 'rc-budget-gap',
      severity: 'danger',
      title: `Startup capital exceeds target budget by ₹${gap.toLocaleString('en-IN')}`,
      message: `Includes ${costs.workingCapitalMonths} months working capital reserve. Switch non-critical equipment to refurbished or review financing.`,
      stage: 'Startup Budget',
    });
  }

  // 5. Long payback
  if (revenue.estimatedBreakEvenMonths > 24) {
    warnings.push({
      id: 'rc-breakeven',
      severity: 'warning',
      title: `Long capital recovery horizon (${revenue.estimatedBreakEvenMonths >= 99 ? '36+' : revenue.estimatedBreakEvenMonths} months)`,
      message: `Review consultation fee, add-on diagnostics, or phased equipment buying to target payback under 18–24 months.`,
      stage: 'Revenue Forecast',
    });
  }

  return warnings;
}
