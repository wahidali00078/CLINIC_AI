import React, { useState, useEffect, useMemo } from 'react';
import { useClinic } from '../../context/ClinicContext';
import {
  HelpCircle,
  Sliders,
  Info,
  AlertTriangle,
  Activity,
  RotateCcw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { ModulePageShell } from './ModulePageShell';
import { DataBadge } from '../common/DataBadge';
import { FormulaHint } from '../common/FormulaHint';
import { CalculationExplanationModal } from '../common/CalculationExplanationModal';
import { AssumptionsModal } from '../common/AssumptionsModal';
import { formatINR, CalculationDetails } from '../../utils/formatters';
import {
  computeRampUpRevenueForecast,
  SCENARIO_CONFIGS,
  runRealityChecks,
} from '../../utils/financialEngine';
import { FinancialScenario } from '../../types';

export const RevenueForecastView: React.FC = () => {
  const {
    revenue,
    clinic,
    costs,
    scenario,
    setScenario,
    rampStartPercent,
    rampFullMonth,
    setRampUpConfig,
    updateRevenueAssumptions,
    setActiveView,
  } = useClinic();

  const [patientsPerDay, setPatientsPerDay] = useState(revenue.patientsPerDay);
  const [consultationFee, setConsultationFee] = useState(revenue.consultationFee);
  const [workingDaysPerMonth, setWorkingDaysPerMonth] = useState(revenue.workingDaysPerMonth);
  const [otherServices, setOtherServices] = useState(revenue.otherServicesRevenuePerPatient);

  // Horizon toggle: 12-month vs 36-month
  const [horizon, setHorizon] = useState<12 | 36>(36);

  // Live Sensitivity Stress-Test state
  const [patientDeltaPct, setPatientDeltaPct] = useState<number>(0);
  const [rentDeltaPct, setRentDeltaPct] = useState<number>(0);

  const [activeCalcModal, setActiveCalcModal] = useState<CalculationDetails | null>(null);
  const [assumptionsModalOpen, setAssumptionsModalOpen] = useState(false);

  useEffect(() => {
    setPatientsPerDay(revenue.patientsPerDay);
    setConsultationFee(revenue.consultationFee);
    setWorkingDaysPerMonth(revenue.workingDaysPerMonth);
    setOtherServices(revenue.otherServicesRevenuePerPatient);
  }, [revenue.patientsPerDay, revenue.consultationFee, revenue.workingDaysPerMonth, revenue.otherServicesRevenuePerPatient]);

  // Compute live sensitivity-adjusted forecast
  const activeForecast = useMemo(() => {
    if (patientDeltaPct === 0 && rentDeltaPct === 0) return revenue;
    return computeRampUpRevenueForecast(
      clinic.id,
      patientsPerDay,
      consultationFee,
      workingDaysPerMonth,
      otherServices,
      costs.totalMonthlyOperatingCost,
      costs.totalInitialInvestment,
      clinic.budget.currency,
      {
        rampStartPercent,
        rampFullMonth,
        scenario,
        patientDeltaPercent: patientDeltaPct,
        rentDeltaPercent: rentDeltaPct,
        baseRent: costs.monthlyExpenses.rent,
      }
    );
  }, [
    revenue,
    patientDeltaPct,
    rentDeltaPct,
    clinic.id,
    clinic.budget.currency,
    patientsPerDay,
    consultationFee,
    workingDaysPerMonth,
    otherServices,
    costs.totalMonthlyOperatingCost,
    costs.totalInitialInvestment,
    costs.monthlyExpenses.rent,
    rampStartPercent,
    rampFullMonth,
    scenario,
  ]);

  const realityWarnings = useMemo(() => runRealityChecks(clinic, costs, activeForecast), [clinic, costs, activeForecast]);

  const projectionRows = useMemo(() => {
    const list = activeForecast.monthlyProjections36 || activeForecast.cumulativeCashflow || [];
    return horizon === 12 ? list.slice(0, 12) : list;
  }, [activeForecast, horizon]);

  const breakEvenMonthMarker =
    activeForecast.estimatedBreakEvenMonths <= horizon
      ? `M${Math.ceil(activeForecast.estimatedBreakEvenMonths)}`
      : undefined;

  const scenCfg = SCENARIO_CONFIGS[scenario] || SCENARIO_CONFIGS.expected;
  const effPatients = Math.round(patientsPerDay * scenCfg.patientMultiplier * (1 + patientDeltaPct / 100) * 10) / 10;
  const revFormula = `${effPatients} patients/day × ${formatINR(activeForecast.averageRevenuePerPatient)} avg/patient × ${workingDaysPerMonth} days = ${formatINR(activeForecast.monthlyRevenue)}/mo (100% ramp)`;
  const surplusFormula = `${formatINR(activeForecast.monthlyRevenue)} steady revenue − ${formatINR(activeForecast.monthlyOperatingExpenses)} OpEx = ${formatINR(activeForecast.monthlyProfit)}/mo`;

  const revenueCalcDetails: CalculationDetails = {
    title: `Ramp-Up Revenue Model (${scenCfg.label})`,
    headline: `${formatINR(activeForecast.monthlyRevenue)}/mo at full ramp (Month ${rampFullMonth}); Month 1 starts at ${rampStartPercent}% (${formatINR(projectionRows[0]?.revenue || 0)}).`,
    formula: 'Monthly Revenue(m) = (Effective Patients/Day × Ramp%(m)) × Avg Revenue/Patient × Working Days',
    inputs: [
      { label: 'Target Daily Footfall', value: `${effPatients} patients/day`, source: 'input' },
      { label: 'Avg Revenue / Patient', value: formatINR(activeForecast.averageRevenuePerPatient), source: 'input' },
      { label: 'Ramp-Up Schedule', value: `${rampStartPercent}% (M1) → 100% (M${rampFullMonth})`, source: 'input' },
      { label: 'Working Days / Month', value: `${workingDaysPerMonth} days`, source: 'benchmark' },
    ],
    explanation: `Accounts for ${scenCfg.label} scenario (${scenCfg.description}) and live sensitivity adjustments.`,
    basisOneLiner: revFormula,
  };

  const breakEvenCalcDetails: CalculationDetails = {
    title: 'Ramp-Adjusted Capital Break-Even & 36-Month ROI',
    headline: `Operating break-even in Month ${activeForecast.operatingBreakEvenMonth}; full capital recovery in ~${activeForecast.estimatedBreakEvenMonths >= 99 ? '36+' : activeForecast.estimatedBreakEvenMonths} months.`,
    formula: 'Cumulative Cash(m) = -Total Startup Capital + Σ(Monthly Revenue(i) − Monthly OpEx)',
    inputs: [
      { label: 'Total Startup Capital (incl. Reserve)', value: formatINR(costs.totalInitialInvestment), source: 'estimate' },
      { label: 'Monthly Operating OpEx', value: formatINR(activeForecast.monthlyOperatingExpenses), source: 'estimate' },
      { label: '3-Year Net Profit', value: formatINR(activeForecast.threeYearProfit), source: 'estimate' },
      { label: '3-Year Capital ROI', value: `${activeForecast.threeYearRoiPercent}%`, source: 'estimate' },
    ],
    explanation: 'Integrates early ramp-up deficits so break-even reflects true bank balance recovery rather than optimistic day-1 capacity.',
    basisOneLiner: `Full capital recovery at Month ~${activeForecast.estimatedBreakEvenMonths >= 99 ? '36+' : activeForecast.estimatedBreakEvenMonths}.`,
  };

  return (
    <ModulePageShell
      stepNumber={7}
      totalSteps={8}
      title="Revenue Forecast, Ramp-Up Cashflow & Sensitivity"
      description="Model realistic Month 1 → Month N patient ramp-up, inspect 12-month & 36-month cumulative cash flows, and stress-test drops in patient footfall or rent hikes."
      statusBadge="In Progress"
      primaryActionLabel="Finalize & View Feasibility Report"
      onPrimaryAction={() => setActiveView('reports')}
      secondaryActionLabel="Back to Permits"
      onSecondaryAction={() => setActiveView('legal')}
      summaryMetrics={[
        {
          label: 'Steady-State Revenue',
          value: formatINR(activeForecast.monthlyRevenue),
          subtext: `M1 (${rampStartPercent}%): ${formatINR(projectionRows[0]?.revenue || 0, { compact: true })}`,
        },
        {
          label: 'Ramp-Adjusted Break-Even',
          value: `~${activeForecast.estimatedBreakEvenMonths >= 99 ? '36+' : activeForecast.estimatedBreakEvenMonths} Mo`,
          subtext: `Operating BE: Month ${activeForecast.operatingBreakEvenMonth}`,
          highlight: true,
        },
        {
          label: '3-Year Net Profit',
          value: formatINR(activeForecast.threeYearProfit, { compact: true }),
          subtext: `3-Yr ROI: ${activeForecast.threeYearRoiPercent}%`,
        },
        {
          label: 'Steady Monthly Surplus',
          value: formatINR(activeForecast.monthlyProfit),
          subtext: `${activeForecast.profitMarginPercent}% operating margin`,
        },
      ]}
    >
      {/* Reality Check Alerts */}
      {realityWarnings.length > 0 && (
        <div className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {realityWarnings.slice(0, 2).map(w => (
              <div key={w.id}>
                <strong>{w.title}:</strong> {w.message}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Global Scenario Sync Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 bg-slate-100 rounded-xl mb-6">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-slate-500 pl-2">Global Scenario:</span>
          {(['conservative', 'expected', 'optimistic'] as FinancialScenario[]).map(scen => (
            <button
              key={scen}
              onClick={() => setScenario(scen)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                scenario === scen ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              title={SCENARIO_CONFIGS[scen].description}
            >
              {SCENARIO_CONFIGS[scen].label}
            </button>
          ))}
        </div>

        <button
          onClick={() => setAssumptionsModalOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs self-end sm:self-auto"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Edit Assumptions</span>
        </button>
      </div>

      {/* Inputs + Ramp-Up Controls + Sensitivity Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* Left: Core Footfall, Fee & Ramp-Up Sliders */}
        <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900">Footfall, Fees & Patient Ramp-Up</h3>
            <DataBadge type="input" size="xs" lastUpdated={revenue.lastUpdated} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">Target Patients / Day</span>
                <span className="font-bold font-mono text-teal-800">{patientsPerDay}</span>
              </div>
              <input
                type="range" min={8} max={80} step={2} value={patientsPerDay}
                onChange={e => { const v = Number(e.target.value); setPatientsPerDay(v); updateRevenueAssumptions({ patientsPerDay: v }); }}
                className="w-full accent-teal-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">Consultation Fee</span>
                <span className="font-bold font-mono text-teal-800">{formatINR(consultationFee)}</span>
              </div>
              <input
                type="range" min={200} max={1500} step={50} value={consultationFee}
                onChange={e => { const v = Number(e.target.value); setConsultationFee(v); updateRevenueAssumptions({ consultationFee: v }); }}
                className="w-full accent-teal-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">Working Days / Month</span>
                <span className="font-bold font-mono text-teal-800">{workingDaysPerMonth} days</span>
              </div>
              <input
                type="range" min={20} max={30} step={1} value={workingDaysPerMonth}
                onChange={e => { const v = Number(e.target.value); setWorkingDaysPerMonth(v); updateRevenueAssumptions({ workingDaysPerMonth: v }); }}
                className="w-full accent-teal-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-semibold text-slate-700">Ancillary / Lab / Patient</span>
                <span className="font-bold font-mono text-teal-800">{formatINR(otherServices)}</span>
              </div>
              <input
                type="range" min={0} max={1500} step={50} value={otherServices}
                onChange={e => { const v = Number(e.target.value); setOtherServices(v); updateRevenueAssumptions({ otherServicesRevenuePerPatient: v }); }}
                className="w-full accent-teal-700 cursor-pointer"
              />
            </div>
          </div>

          {/* Ramp-up Controls */}
          <div className="pt-3 border-t border-slate-100 bg-teal-50/40 p-3.5 rounded-xl border border-teal-100 space-y-3">
            <div className="text-xs font-bold text-teal-900">Patient Ramp-Up Curve (No Unrealistic Day-1 Full Volume)</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-700">Month 1 Starting Volume</span>
                  <span className="font-mono font-bold text-teal-800">{rampStartPercent}%</span>
                </div>
                <input
                  type="range" min={15} max={80} step={5} value={rampStartPercent}
                  onChange={e => setRampUpConfig(Number(e.target.value), rampFullMonth)}
                  className="w-full accent-teal-700 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-700">Reach 100% Capacity By</span>
                  <span className="font-mono font-bold text-teal-800">Month {rampFullMonth}</span>
                </div>
                <input
                  type="range" min={2} max={15} step={1} value={rampFullMonth}
                  onChange={e => setRampUpConfig(rampStartPercent, Number(e.target.value))}
                  className="w-full accent-teal-700 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sensitivity Stress-Test Panel + Bottom Line */}
        <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-teal-700" />
                <span>Live "What-If" Sensitivity Stress-Test</span>
              </h3>
              {(patientDeltaPct !== 0 || rentDeltaPct !== 0) && (
                <button
                  type="button"
                  onClick={() => { setPatientDeltaPct(0); setRentDeltaPct(0); }}
                  className="text-[11px] font-bold text-teal-700 hover:underline flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              )}
            </div>

            {/* One-Click Preset Stress Tests */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => { setPatientDeltaPct(-20); setRentDeltaPct(0); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  patientDeltaPct === -20 && rentDeltaPct === 0 ? 'bg-amber-600 text-white border-amber-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50'
                }`}
              >
                Patients/day drops 20%
              </button>
              <button
                type="button"
                onClick={() => { setPatientDeltaPct(0); setRentDeltaPct(15); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  patientDeltaPct === 0 && rentDeltaPct === 15 ? 'bg-amber-600 text-white border-amber-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50'
                }`}
              >
                Rent rises 15%
              </button>
              <button
                type="button"
                onClick={() => { setPatientDeltaPct(-20); setRentDeltaPct(15); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  patientDeltaPct === -20 && rentDeltaPct === 15 ? 'bg-rose-600 text-white border-rose-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-rose-50'
                }`}
              >
                Both (-20% pts & +15% rent)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-600">Patient Volume Delta</span>
                  <span className={`font-mono font-bold ${patientDeltaPct < 0 ? 'text-rose-700' : patientDeltaPct > 0 ? 'text-emerald-700' : 'text-slate-700'}`}>
                    {patientDeltaPct > 0 ? `+${patientDeltaPct}%` : `${patientDeltaPct}%`}
                  </span>
                </div>
                <input
                  type="range" min={-40} max={40} step={5} value={patientDeltaPct}
                  onChange={e => setPatientDeltaPct(Number(e.target.value))}
                  className="w-full accent-amber-600 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-slate-600">Rent Shock Delta</span>
                  <span className={`font-mono font-bold ${rentDeltaPct > 0 ? 'text-rose-700' : rentDeltaPct < 0 ? 'text-emerald-700' : 'text-slate-700'}`}>
                    {rentDeltaPct > 0 ? `+${rentDeltaPct}%` : `${rentDeltaPct}%`}
                  </span>
                </div>
                <input
                  type="range" min={-20} max={40} step={5} value={rentDeltaPct}
                  onChange={e => setRentDeltaPct(Number(e.target.value))}
                  className="w-full accent-amber-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Live Resulting Bottom-Line */}
            <div className="space-y-2 pt-2">
              <div className="flex justify-between items-center text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-600 flex items-center gap-1">
                  <span>Steady Monthly Revenue</span>
                  <FormulaHint title="Revenue Formula" formula={revFormula} />
                </span>
                <span className="font-bold font-mono text-slate-900">{formatINR(activeForecast.monthlyRevenue)}</span>
              </div>
              <div className="flex justify-between items-center text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-600">Effective Monthly OpEx</span>
                <span className="font-bold font-mono text-rose-700">- {formatINR(activeForecast.monthlyOperatingExpenses)}</span>
              </div>
              <div className={`flex justify-between items-center text-sm p-3 rounded-xl border ${
                activeForecast.monthlyProfit >= 0 ? 'bg-teal-50 border-teal-200' : 'bg-rose-50 border-rose-200'
              }`}>
                <span className="font-bold text-slate-900 flex items-center gap-1">
                  <span>Monthly Surplus</span>
                  <FormulaHint title="Monthly Surplus Formula" formula={surplusFormula} />
                </span>
                <span className={`font-bold font-mono text-base ${activeForecast.monthlyProfit >= 0 ? 'text-teal-900' : 'text-rose-700'}`}>
                  {formatINR(activeForecast.monthlyProfit)}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-xs border-t border-slate-100">
            <button onClick={() => setActiveCalcModal(revenueCalcDetails)} className="text-teal-700 hover:underline font-semibold flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" /> Revenue Formula
            </button>
            <button onClick={() => setActiveCalcModal(breakEvenCalcDetails)} className="text-teal-700 hover:underline font-semibold flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" /> Break-Even Logic
            </button>
          </div>
        </div>
      </div>

      {/* 12-Month & 36-Month Cumulative Cash Flow Chart */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {horizon}-Month Cumulative Cash Flow & Break-Even Curve
            </h3>
            <p className="text-xs text-slate-500">
              Starts at −{formatINR(costs.totalInitialInvestment, { compact: true })} (incl. working capital) and tracks monthly ramp-up recovery
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex bg-slate-100 p-0.5 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setHorizon(12)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  horizon === 12 ? 'bg-teal-700 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                12 Months
              </button>
              <button
                type="button"
                onClick={() => setHorizon(36)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  horizon === 36 ? 'bg-teal-700 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                36 Months (3 Yr)
              </button>
            </div>
            <span className="text-xs font-bold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
              Break-Even: ~M{activeForecast.estimatedBreakEvenMonths >= 99 ? '36+' : activeForecast.estimatedBreakEvenMonths}
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={projectionRows}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="monthName" tick={{ fontSize: 10, fill: '#64748b' }} interval={horizon === 36 ? 2 : 0} />
              <YAxis tickFormatter={v => `₹${(v / 100000).toFixed(1)}L`} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip formatter={(val: number) => [formatINR(val), '']} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <ReferenceLine y={0} stroke="#dc2626" strokeDasharray="3 3" label={{ value: '₹0 Break-Even Line', fill: '#dc2626', fontSize: 10, position: 'insideTopLeft' }} />
              {breakEvenMonthMarker && (
                <ReferenceLine
                  x={breakEvenMonthMarker}
                  stroke="#059669"
                  strokeDasharray="4 4"
                  label={{ value: `BE ~M${activeForecast.estimatedBreakEvenMonths}`, fill: '#059669', fontSize: 10, position: 'top' }}
                />
              )}
              <Line type="monotone" dataKey="cumulativeCash" name="Cumulative Cash (₹)" stroke="#0f766e" strokeWidth={3} dot={horizon === 12 ? { r: 3 } : false} />
              <Line type="monotone" dataKey="revenue" name="Monthly Revenue (₹)" stroke="#64748b" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 12 / 36-Month Cash-Flow Schedule Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden mb-4">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">{horizon}-Month Cash-Flow Schedule</h3>
            <p className="text-[11px] text-slate-500">Month-by-month patient ramp-up %, revenue, OpEx, net surplus, and cumulative bank position</p>
          </div>
          <DataBadge type="estimate" size="xs" lastUpdated={activeForecast.lastUpdated} />
        </div>
        <div className="max-h-80 overflow-y-auto overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500 sticky top-0">
              <tr>
                <th className="py-2.5 px-3">Month</th>
                <th className="py-2.5 px-3 text-center">Ramp %</th>
                <th className="py-2.5 px-3 text-center">Pts/Day</th>
                <th className="py-2.5 px-3 text-right">Revenue</th>
                <th className="py-2.5 px-3 text-right">OpEx</th>
                <th className="py-2.5 px-3 text-right">Monthly Net</th>
                <th className="py-2.5 px-3 text-right">Cumulative Cash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {projectionRows.map(pt => {
                const isBreakEvenRow = breakEvenMonthMarker === pt.monthName;
                return (
                  <tr key={pt.month} className={isBreakEvenRow ? 'bg-emerald-50/70 font-bold' : 'hover:bg-slate-50'}>
                    <td className="py-2 px-3 font-sans font-bold text-slate-800">
                      {pt.monthName} {isBreakEvenRow && <span className="ml-1 text-[9px] bg-emerald-600 text-white px-1.5 py-0.5 rounded">Break-Even</span>}
                    </td>
                    <td className="py-2 px-3 text-center text-teal-700">{pt.rampPercent}%</td>
                    <td className="py-2 px-3 text-center text-slate-700">{pt.patientsPerDay}</td>
                    <td className="py-2 px-3 text-right text-slate-900">{formatINR(pt.revenue)}</td>
                    <td className="py-2 px-3 text-right text-slate-500">{formatINR(pt.expenses)}</td>
                    <td className={`py-2 px-3 text-right font-bold ${pt.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {formatINR(pt.netProfit)}
                    </td>
                    <td className={`py-2 px-3 text-right font-bold ${pt.cumulativeCash >= 0 ? 'text-teal-800' : 'text-slate-700'}`}>
                      {formatINR(pt.cumulativeCash)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 flex items-start gap-2">
        <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <span>Estimates only. Not financial, legal, or medical advice. Patient ramp-up depends on location visibility, referrals, and local marketing.</span>
      </div>

      <CalculationExplanationModal
        isOpen={!!activeCalcModal}
        onClose={() => setActiveCalcModal(null)}
        details={activeCalcModal}
        onOpenAssumptions={() => setAssumptionsModalOpen(true)}
      />
      <AssumptionsModal isOpen={assumptionsModalOpen} onClose={() => setAssumptionsModalOpen(false)} />
    </ModulePageShell>
  );
};
