import React, { useState, useMemo } from 'react';
import { useClinic } from '../../context/ClinicContext';
import {
  MapPin,
  Sparkles,
  ArrowRight,
  Check,
  ChevronRight,
  PieChart as PieIcon,
  BarChart3,
  HelpCircle,
  Sliders,
  AlertCircle,
  AlertTriangle,
  ShieldAlert,
  GitCompare,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { SetupProgressStrip } from './SetupProgressStrip';
import { DataBadge } from '../common/DataBadge';
import { FormulaHint } from '../common/FormulaHint';
import { CalculationExplanationModal } from '../common/CalculationExplanationModal';
import { AssumptionsModal } from '../common/AssumptionsModal';
import { formatINR, CalculationDetails } from '../../utils/formatters';
import { RealClinicLocationMap } from '../maps/RealClinicLocationMap';
import { runRealityChecks, SCENARIO_CONFIGS } from '../../utils/financialEngine';

export const OverviewView: React.FC = () => {
  const {
    clinic,
    costs,
    revenue,
    scenario,
    setActiveView,
    equipment,
    staff,
    setIsFloatingAIAssistantOpen,
    runAIPlanReview,
  } = useClinic();

  const [activeChartTab, setActiveChartTab] = useState<'budget' | 'cashflow'>('budget');
  const [activeCalcModal, setActiveCalcModal] = useState<CalculationDetails | null>(null);
  const [assumptionsModalOpen, setAssumptionsModalOpen] = useState(false);

  const realityWarnings = useMemo(() => runRealityChecks(clinic, costs, revenue), [clinic, costs, revenue]);
  const scenCfg = SCENARIO_CONFIGS[scenario] || SCENARIO_CONFIGS.expected;

  const setupSteps = [
    {
      id: 'profile',
      stepNum: 1,
      title: 'Clinic Concept & Profile',
      desc: 'Specialty template, footprint & patient capacity',
      view: 'profile' as const,
      isDone: !!clinic.setupProgress.profile,
    },
    {
      id: 'location',
      stepNum: 2,
      title: 'Location & Catchment',
      desc: 'Google Places competitors, demographics & rent benchmark',
      view: 'location' as const,
      isDone: !!clinic.setupProgress.location,
    },
    {
      id: 'equipment',
      stepNum: 3,
      title: 'Essential Medical Equipment',
      desc: `${equipment.length} tools planned (${equipment.filter(e => e.priority === 'Essential').length} essential)`,
      view: 'equipment' as const,
      isDone: !!clinic.setupProgress.equipment,
    },
    {
      id: 'staff',
      stepNum: 4,
      title: 'Staffing & Payroll Roster',
      desc: `${staff.reduce((s, r) => s + r.recommendedCount, 0)} clinical and support roles`,
      view: 'staff' as const,
      isDone: !!clinic.setupProgress.staff,
    },
    {
      id: 'costs',
      stepNum: 5,
      title: 'Startup Budget & Reserve',
      desc: `${formatINR(costs.totalInitialInvestment, { compact: true })} incl. ${costs.workingCapitalMonths}m working capital`,
      view: 'costs' as const,
      isDone: !!clinic.setupProgress.budget,
    },
    {
      id: 'legal',
      stepNum: 6,
      title: 'Permits & Health Regulations',
      desc: `${clinic.location.state} statutory checklist & Gantt timeline`,
      view: 'legal' as const,
      isDone: !!clinic.setupProgress.legal,
    },
    {
      id: 'revenue',
      stepNum: 7,
      title: 'Revenue, Ramp-Up & Break-Even',
      desc: `Ramp-adjusted payback in ~${revenue.estimatedBreakEvenMonths >= 99 ? '36+' : revenue.estimatedBreakEvenMonths} months`,
      view: 'revenue' as const,
      isDone: !!clinic.setupProgress.revenue,
    },
    {
      id: 'reports',
      stepNum: 8,
      title: 'Executive Feasibility Report',
      desc: 'Bank-ready PDF, Excel (.xlsx) & shareable link',
      view: 'reports' as const,
      isDone: !!clinic.setupProgress.report,
    },
  ];

  const completedCount = setupSteps.filter(s => s.isDone).length;
  const totalCount = setupSteps.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);
  const nextStep = setupSteps.find(s => !s.isDone) || setupSteps[setupSteps.length - 1];
  const isAllComplete = completedCount === totalCount;

  const capitalChartData = [
    { name: `Working Capital Reserve (${costs.workingCapitalMonths}m)`, value: costs.initialCapital.workingCapitalReserve || 0, color: '#f59e0b' },
    { name: 'Medical Equipment', value: costs.initialCapital.medicalEquipment || 0, color: '#0f766e' },
    { name: 'Interior & Partitioning', value: costs.initialCapital.interiorSetup || 0, color: '#0d9488' },
    { name: 'Security Lease Deposit', value: costs.initialCapital.securityDeposit || 0, color: '#14b8a6' },
    { name: 'Furniture & Fixtures', value: costs.initialCapital.furniture || 0, color: '#2dd4bf' },
    { name: 'IT Systems & EMR', value: costs.initialCapital.itEquipment || 0, color: '#475569' },
    { name: 'Licenses & Registrations', value: costs.initialCapital.registrationLegal || 0, color: '#64748b' },
    { name: 'Consumables, Signage & Buffer', value: (costs.initialCapital.initialInventory || 0) + (costs.initialCapital.brandingSignage || 0) + (costs.initialCapital.miscellaneous || 0), color: '#94a3b8' },
  ].filter(d => d.value > 0);

  const monthlyProjectionData = (revenue.cumulativeCashflow || []).slice(0, 6).map(pt => ({
    month: `M${pt.month} (${pt.rampPercent}%)`,
    Revenue: pt.revenue,
    Expenses: pt.expenses,
  }));

  const effectivePatients = Math.round(revenue.patientsPerDay * scenCfg.patientMultiplier * 10) / 10;
  const capexFormula = `Equipment (${formatINR(costs.initialCapital.medicalEquipment)}) + Fitout & Deposit (${formatINR(costs.initialCapital.interiorSetup + costs.initialCapital.securityDeposit)}) + Working Capital (${costs.workingCapitalMonths}m × ${formatINR(costs.totalMonthlyOperatingCost)}) + Other = ${formatINR(costs.totalInitialInvestment)}`;
  const revFormula = `${effectivePatients} patients/day × ${formatINR(revenue.averageRevenuePerPatient)} avg/patient × ${revenue.workingDaysPerMonth} days = ${formatINR(revenue.monthlyRevenue)}/mo (steady state)`;
  const beFormula = `Month 1 starts at ${revenue.rampStartPercent}% capacity, scaling linearly to 100% by Month ${revenue.rampFullMonth}. Cumulative cash recovers ${formatINR(costs.totalInitialInvestment)} in ~${revenue.estimatedBreakEvenMonths >= 99 ? '36+' : revenue.estimatedBreakEvenMonths} months.`;

  const capexExplanation: CalculationDetails = {
    title: 'Estimated Startup Investment (CapEx + Working Capital)',
    headline: `${formatINR(costs.totalInitialInvestment)} total setup capital including ${costs.workingCapitalMonths}-month working capital reserve.`,
    formula: 'Total Capital = Medical Equipment + Interior + Deposit + Furniture + IT + Permits + Signage + Working Capital Reserve',
    inputs: [
      { label: 'Medical Equipment Total', value: formatINR(costs.initialCapital.medicalEquipment), source: 'estimate' },
      { label: `Working Capital (${costs.workingCapitalMonths} mo fixed OpEx)`, value: formatINR(costs.initialCapital.workingCapitalReserve), source: 'benchmark' },
      { label: 'Interior Fitout & Partitions', value: formatINR(costs.initialCapital.interiorSetup), source: 'benchmark' },
      { label: 'Security Deposit (3 Mo. Rent)', value: formatINR(costs.initialCapital.securityDeposit), source: 'estimate' },
    ],
    explanation: `Includes a ${costs.workingCapitalMonths}-month operating runway so your clinic stays cash-positive while patient volume ramps from ${revenue.rampStartPercent}% to 100%.`,
    basisOneLiner: `Includes ${formatINR(costs.initialCapital.workingCapitalReserve, { compact: true })} working capital reserve + ${equipment.length} equipment items.`,
  };

  const revenueExplanation: CalculationDetails = {
    title: `Steady-State Monthly Revenue (${scenCfg.label})`,
    headline: `${formatINR(revenue.monthlyRevenue)} monthly gross receipts once ramp-up reaches 100% in Month ${revenue.rampFullMonth}.`,
    formula: 'Monthly Revenue = (Patients/Day × Scenario Factor) × Avg Revenue/Patient × Working Days',
    inputs: [
      { label: 'Effective Daily Footfall', value: `${effectivePatients} patients/day`, source: 'input' },
      { label: 'Avg Revenue / Patient', value: formatINR(revenue.averageRevenuePerPatient), source: 'input' },
      { label: 'Working Days / Month', value: `${revenue.workingDaysPerMonth} days`, source: 'benchmark' },
      { label: 'Month 1 Ramp-Up Revenue', value: formatINR(revenue.cumulativeCashflow[0]?.revenue || 0), source: 'estimate' },
    ],
    explanation: `Accounts for ${scenCfg.label} scenario (${scenCfg.description}) and Month 1–${revenue.rampFullMonth} patient growth curve.`,
    basisOneLiner: `${effectivePatients} patients × ${formatINR(revenue.averageRevenuePerPatient)} × ${revenue.workingDaysPerMonth} days.`,
  };

  const breakEvenExplanation: CalculationDetails = {
    title: 'Ramp-Adjusted Capital Break-Even & 3-Year ROI',
    headline: `Operating break-even in Month ${revenue.operatingBreakEvenMonth}; full capital recovery in ~${revenue.estimatedBreakEvenMonths >= 99 ? '36+' : revenue.estimatedBreakEvenMonths} months.`,
    formula: 'Cumulative Cash(m) = -Initial Capital + Σ(Ramp Revenue(i) - Monthly OpEx)',
    inputs: [
      { label: 'Total Startup Capital', value: formatINR(costs.totalInitialInvestment), source: 'estimate' },
      { label: 'Ramp-Up Curve', value: `${revenue.rampStartPercent}% (M1) → 100% (M${revenue.rampFullMonth})`, source: 'input' },
      { label: '3-Year Cumulative Net Profit', value: formatINR(revenue.threeYearProfit), source: 'estimate' },
      { label: '3-Year Capital ROI', value: `${revenue.threeYearRoiPercent}%`, source: 'estimate' },
    ],
    explanation: 'Unlike naive calculators that assume full volume on Day 1, ClinicAI tracks cumulative monthly deficits during early ramp-up before marking true break-even.',
    basisOneLiner: `3-Yr Net Profit: ${formatINR(revenue.threeYearProfit, { compact: true })} (${revenue.threeYearRoiPercent}% ROI).`,
  };

  return (
    <div className="space-y-6">
      <SetupProgressStrip />

      {/* Reality Check Warnings Banner */}
      {realityWarnings.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Reality Check ({realityWarnings.length} assumption{realityWarnings.length > 1 ? 's' : ''} flagged in {scenCfg.label} scenario)</span>
            </div>
            <button
              onClick={() => runAIPlanReview()}
              className="text-[11px] font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-lg border border-amber-300 transition-colors flex items-center gap-1"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Run Full AI Risk Review</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {realityWarnings.slice(0, 2).map(w => (
              <div key={w.id} className="bg-white/80 rounded-xl p-2.5 border border-amber-200/70 text-[11px] text-amber-950">
                <div className="font-bold">{w.title}</div>
                <p className="text-amber-800 mt-0.5 leading-snug">{w.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Three-Question Status Briefing Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 divide-y md:divide-y-0 md:divide-x divide-slate-100">
          <div className="pr-0 md:pr-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              1. Where Am I?
            </span>
            <div className="flex items-center gap-2">
              {clinic.logoUrl && (
                <img src={clinic.logoUrl} alt="Clinic logo" className="w-7 h-7 rounded-lg object-contain border border-slate-200 shrink-0" />
              )}
              <h2 className="text-base font-bold text-slate-900 truncate">{clinic.name}</h2>
              <span className="text-[10px] font-semibold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200 shrink-0">
                {clinic.clinicType}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span>{clinic.location.area}, {clinic.location.city}, {clinic.location.state} ({clinic.location.approxAreaSqFt || 850} sq.ft)</span>
            </p>
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <DataBadge type="input" size="xs" lastUpdated={clinic.updatedAt} />
              <button
                onClick={() => setActiveView('profile')}
                className="text-[11px] font-semibold text-teal-700 hover:underline"
              >
                Edit Details →
              </button>
              <button
                onClick={() => setActiveView('compare')}
                className="text-[11px] font-semibold text-slate-600 hover:text-teal-700 flex items-center gap-1"
              >
                <GitCompare className="w-3 h-3" />
                <span>Compare Plans</span>
              </button>
            </div>
          </div>

          <div className="pt-4 md:pt-0 px-0 md:px-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              2. What Is Done?
            </span>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-slate-900">
                {completedCount} of {totalCount} Setup Stages Done
              </span>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                {progressPercent}%
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {isAllComplete
                ? 'All clinical parameters confirmed and verified.'
                : `${totalCount - completedCount} milestones remaining to finalize your feasibility plan.`}
            </p>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-3">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="pt-4 md:pt-0 pl-0 md:pl-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 block mb-1">
                3. What Do I Do Next?
              </span>
              <div className="text-xs font-bold text-slate-900">
                {isAllComplete ? 'Ready to Export Bank-Ready Report' : `Step ${nextStep.stepNum}: ${nextStep.title}`}
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-snug">
                {isAllComplete
                  ? 'Export your bank-ready PDF, Excel financial model, or shareable link.'
                  : nextStep.desc}
              </p>
            </div>

            <div className="mt-3">
              <button
                onClick={() => setActiveView(isAllComplete ? 'reports' : nextStep.view)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl shadow-xs transition-colors"
                id="overview-next-step-btn"
              >
                <span>{isAllComplete ? 'Open Feasibility Report' : `Continue Step ${nextStep.stepNum}`}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Three Transparent Metric Cards with Formula Hints & Last Updated */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs relative">
          <div className="flex items-center justify-between mb-2 gap-1">
            <span className="text-xs font-semibold text-slate-600">Startup Capital + Reserve</span>
            <DataBadge type="estimate" size="xs" lastUpdated={costs.lastUpdated} />
          </div>
          <div className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
            <span>{formatINR(costs.totalInitialInvestment)}</span>
            <FormulaHint title="Total Startup Capital Formula" formula={capexFormula} />
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
            {capexExplanation.basisOneLiner}
          </p>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <button
              onClick={() => setActiveCalcModal(capexExplanation)}
              className="font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>How calculated?</span>
            </button>
            <button
              onClick={() => setActiveView('costs')}
              className="text-slate-500 hover:text-slate-800 font-medium"
            >
              View breakdown →
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs relative">
          <div className="flex items-center justify-between mb-2 gap-1">
            <span className="text-xs font-semibold text-slate-600">Steady-State Revenue ({scenCfg.shortLabel})</span>
            <DataBadge type="estimate" size="xs" lastUpdated={revenue.lastUpdated} />
          </div>
          <div className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
            <span>{formatINR(revenue.monthlyRevenue)}</span>
            <span className="text-xs font-normal text-slate-500">/mo</span>
            <FormulaHint title="Steady-State Revenue Formula" formula={revFormula} />
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
            Month 1 ({revenue.rampStartPercent}%): {formatINR(revenue.cumulativeCashflow[0]?.revenue || 0)} → Full by M{revenue.rampFullMonth}
          </p>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <button
              onClick={() => setActiveCalcModal(revenueExplanation)}
              className="font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>How calculated?</span>
            </button>
            <button
              onClick={() => setActiveView('revenue')}
              className="text-slate-500 hover:text-slate-800 font-medium"
            >
              36-mo cashflow →
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs relative">
          <div className="flex items-center justify-between mb-2 gap-1">
            <span className="text-xs font-semibold text-slate-600">Ramp-Adjusted Break-Even</span>
            <DataBadge type="benchmark" size="xs" lastUpdated={revenue.lastUpdated} />
          </div>
          <div className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
            <span>~{revenue.estimatedBreakEvenMonths >= 99 ? '36+' : revenue.estimatedBreakEvenMonths} Months</span>
            <FormulaHint title="Ramp-Up Break-Even Logic" formula={beFormula} />
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
            3-Yr Net Profit: <strong className="text-emerald-700">{formatINR(revenue.threeYearProfit, { compact: true })}</strong> • 3-Yr ROI: <strong>{revenue.threeYearRoiPercent}%</strong>
          </p>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <button
              onClick={() => setActiveCalcModal(breakEvenExplanation)}
              className="font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>How calculated?</span>
            </button>
            <button
              onClick={() => setAssumptionsModalOpen(true)}
              className="text-teal-700 hover:text-teal-800 font-medium flex items-center gap-1"
            >
              <Sliders className="w-3 h-3" />
              <span>Assumptions</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabbed Financial Insights */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">Capital Allocation & Ramp-Up Cashflow</h3>
            <p className="text-xs text-slate-500">
              Includes {costs.workingCapitalMonths}-month working capital reserve and Month 1 ({revenue.rampStartPercent}%) → Month {revenue.rampFullMonth} (100%) patient ramp-up
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setActiveChartTab('budget')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeChartTab === 'budget'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <PieIcon className="w-3.5 h-3.5 text-teal-700" />
              <span>CapEx + Reserve</span>
            </button>
            <button
              onClick={() => setActiveChartTab('cashflow')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeChartTab === 'cashflow'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-teal-700" />
              <span>6-Month Ramp-Up</span>
            </button>
          </div>
        </div>

        {activeChartTab === 'budget' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 h-64 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={capitalChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {capitalChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [formatINR(val), 'Estimated']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Capital</span>
                <span className="text-lg font-bold text-slate-900">
                  {formatINR(costs.totalInitialInvestment, { compact: true })}
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-2">
              {capitalChartData.map((item, idx) => {
                const percent = Math.round((item.value / (costs.totalInitialInvestment || 1)) * 100);
                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-3 h-3 rounded-md shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="font-semibold text-slate-800">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-600 font-mono">{formatINR(item.value)}</span>
                      <span className="font-bold text-slate-900 w-10 text-right font-mono">{percent}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeChartTab === 'cashflow' && (
          <div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyProjectionData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis
                    tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip formatter={(val: number) => [formatINR(val), '']} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="Revenue" fill="#0f766e" radius={[4, 4, 0, 0]} name="Ramp-Adjusted Revenue" />
                  <Bar dataKey="Expenses" fill="#94a3b8" radius={[4, 4, 0, 0]} name="Monthly Operating Costs" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 p-3 rounded-xl bg-teal-50/50 border border-teal-100 text-xs text-teal-900 flex flex-wrap items-center justify-between gap-2">
              <span>Operating break-even reached in <strong>Month {revenue.operatingBreakEvenMonth}</strong> (M1 starts at {revenue.rampStartPercent}%)</span>
              <button
                onClick={() => setActiveView('revenue')}
                className="font-bold text-teal-800 hover:underline"
              >
                Open 12/36-Month Cashflow & Sensitivity →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Physical Clinic Premises & Catchment Map Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-700" />
                <span>Physical Clinic Premises & Catchment Map</span>
              </h3>
              <span className="text-[10px] font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full">
                Google Maps + Places
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live geospatial view of <strong>{clinic.name}</strong> ({clinic.location.area}, {clinic.location.city})
            </p>
          </div>

          <button
            onClick={() => setActiveView('location')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-xl transition-colors border border-teal-200 self-start sm:self-auto"
          >
            <span>Scan Competitors & Spaces</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <RealClinicLocationMap
          height="320px"
          showMicroMarkets={true}
          allowPinRelocation={true}
        />
      </div>

      {/* 8-Step Setup Roadmap Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">8-Stage Setup Roadmap</h3>
            <p className="text-xs text-slate-500">
              Complete each stage to build an accurate, bank-ready clinic launch plan
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
            {completedCount}/{totalCount} Completed
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {setupSteps.map(step => (
            <button
              key={step.id}
              onClick={() => setActiveView(step.view)}
              className={`p-4 rounded-xl border text-left transition-all group flex flex-col justify-between relative ${
                step.isDone
                  ? 'border-emerald-200 bg-emerald-50/30 hover:bg-emerald-50/60'
                  : 'border-slate-200 bg-slate-50/60 hover:bg-slate-50 hover:border-teal-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Step {step.stepNum}
                  </span>
                  {step.isDone ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                      <Check className="w-3 h-3" />
                      Done
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-200 px-2 py-0.5 rounded-full">
                      Pending
                    </span>
                  )}
                </div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-teal-800 transition-colors">
                  {step.title}
                </h4>
                <p className="text-xs text-slate-500 mt-1 leading-snug line-clamp-2">
                  {step.desc}
                </p>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs text-teal-700 font-semibold group-hover:translate-x-0.5 transition-transform">
                <span>{step.isDone ? 'Review Details' : 'Open Step'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* AI Copilot Quick Action Banner */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Ask Clinic Copilot — Grounded in Your Live Plan Numbers
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cites exact assumptions from your plan and suggests 1-click optimizations (e.g., refurbished equipment, rent targets).
            </p>
            <div className="flex flex-wrap gap-2 mt-2.5">
              <button
                onClick={() => setIsFloatingAIAssistantOpen(true)}
                className="text-[11px] px-2.5 py-1 bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-teal-800 rounded-lg border border-slate-200 transition-colors"
              >
                Reduce CapEx with refurbished gear
              </button>
              <button
                onClick={() => setIsFloatingAIAssistantOpen(true)}
                className="text-[11px] px-2.5 py-1 bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-teal-800 rounded-lg border border-slate-200 transition-colors"
              >
                {clinic.location.state} permits & timeline
              </button>
              <button
                onClick={() => setIsFloatingAIAssistantOpen(true)}
                className="text-[11px] px-2.5 py-1 bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-teal-800 rounded-lg border border-slate-200 transition-colors"
              >
                How to improve break-even
              </button>
            </div>
          </div>
        </div>

        <button
          onClick={() => setIsFloatingAIAssistantOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition-colors shadow-xs shrink-0"
        >
          <Sparkles className="w-4 h-4 text-teal-400" />
          <span>Ask AI Copilot</span>
        </button>
      </div>

      {/* Statutory Notice */}
      <div className="py-2.5 px-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
          <span>
            Estimates only. Not legal, financial or medical advice. Verify {clinic.location.state} Clinical Establishments & local municipal norms before lease signing.
          </span>
        </span>
        <button
          onClick={() => setActiveView('legal')}
          className="font-semibold text-teal-700 hover:underline shrink-0"
        >
          Review Legal Gantt →
        </button>
      </div>

      <CalculationExplanationModal
        isOpen={!!activeCalcModal}
        onClose={() => setActiveCalcModal(null)}
        details={activeCalcModal}
        onOpenAssumptions={() => setAssumptionsModalOpen(true)}
      />
      <AssumptionsModal
        isOpen={assumptionsModalOpen}
        onClose={() => setAssumptionsModalOpen(false)}
      />
    </div>
  );
};
