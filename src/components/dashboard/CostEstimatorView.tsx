import React, { useState, useEffect } from 'react';
import { useClinic } from '../../context/ClinicContext';
import {
  HelpCircle,
  Sliders,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { ModulePageShell } from './ModulePageShell';
import { DataBadge } from '../common/DataBadge';
import { FormulaHint } from '../common/FormulaHint';
import { CalculationExplanationModal } from '../common/CalculationExplanationModal';
import { AssumptionsModal } from '../common/AssumptionsModal';
import { formatINR, CalculationDetails } from '../../utils/formatters';
import { InitialCostItems, MonthlyOperatingItems } from '../../types';

export const CostEstimatorView: React.FC = () => {
  const {
    costs,
    clinic,
    workingCapitalMonths,
    setWorkingCapitalMonths,
    updateCosts,
    setActiveView,
  } = useClinic();
  const [activeTab, setActiveTab] = useState<'capital' | 'monthly'>('capital');
  const [activeCalcModal, setActiveCalcModal] = useState<CalculationDetails | null>(null);
  const [assumptionsModalOpen, setAssumptionsModalOpen] = useState(false);

  const [capitalInputs, setCapitalInputs] = useState<InitialCostItems>(costs.initialCapital);
  const [monthlyInputs, setMonthlyInputs] = useState<MonthlyOperatingItems>(costs.monthlyExpenses);

  // Sync local inputs whenever scenario, working capital months, equipment or staff change
  useEffect(() => {
    setCapitalInputs(costs.initialCapital);
    setMonthlyInputs(costs.monthlyExpenses);
  }, [costs]);

  const handleCapitalChange = (key: keyof InitialCostItems, val: number) => {
    const updated = { ...capitalInputs, [key]: Math.max(0, Number(val) || 0) };
    setCapitalInputs(updated);
    updateCosts(updated, monthlyInputs);
  };

  const handleMonthlyChange = (key: keyof MonthlyOperatingItems, val: number) => {
    const updated = { ...monthlyInputs, [key]: Math.max(0, Number(val) || 0) };
    setMonthlyInputs(updated);
    updateCosts(capitalInputs, updated);
  };

  const capitalItems: { key: keyof InitialCostItems; label: string; desc: string; source: 'estimate' | 'benchmark' | 'input' }[] = [
    { key: 'workingCapitalReserve', label: `Working Capital Reserve (${workingCapitalMonths} Months OpEx)`, desc: 'Liquid cash cushion covering rent, payroll & bills during early patient ramp-up', source: 'benchmark' },
    { key: 'medicalEquipment', label: 'Medical Equipment & Diagnostic Tools', desc: 'Synced from Step 3 Medical Equipment catalog (New / Refurbished)', source: 'estimate' },
    { key: 'interiorSetup', label: 'Interior Fitout & Partitioning', desc: 'Doctor cabins, acoustic partitions, anti-skid flooring, lighting & washbasins', source: 'benchmark' },
    { key: 'securityDeposit', label: 'Commercial Lease Security Deposit', desc: 'Typically 3 months refundable security advance', source: 'benchmark' },
    { key: 'furniture', label: 'Clinical & Waiting Area Furniture', desc: 'Consultation desks, doctor chairs, reception counter, patient benches', source: 'estimate' },
    { key: 'itEquipment', label: 'IT Systems, Computers & Printer', desc: 'Reception desktop, laser prescription printer, UPS power backup, CCTV', source: 'benchmark' },
    { key: 'registrationLegal', label: 'Licenses, Permits & CEA Registration', desc: 'State CEA filing, Bio-Medical Waste authorization, Fire NOC & Shop Act', source: 'estimate' },
    { key: 'brandingSignage', label: 'Exterior LED Signboard & Identity', desc: 'Illuminated ACP glow board, directional signage & branding', source: 'estimate' },
    { key: 'initialInventory', label: 'Initial Stock of Consumables & Disposables', desc: 'Syringes, gloves, antiseptics, diagnostic reagents for Month 1', source: 'benchmark' },
    { key: 'miscellaneous', label: 'Contingency & Unforeseen CapEx Buffer', desc: 'Emergency setup reserve covering unexpected installations', source: 'estimate' },
  ];

  const monthlyItems: { key: keyof MonthlyOperatingItems; label: string; desc: string; source: 'estimate' | 'benchmark' | 'input' }[] = [
    { key: 'rent', label: 'Commercial Property Lease Rent', desc: 'Agreed monthly premises rental (adjusted by active scenario)', source: 'input' },
    { key: 'salaries', label: 'Staff Monthly Gross Payroll', desc: 'Aggregated wages from Step 4 Clinical Staff Planner', source: 'estimate' },
    { key: 'consumables', label: 'Medical Consumables & Disposables', desc: 'Monthly replenishment of gloves, needles, reagents, sanitizers', source: 'benchmark' },
    { key: 'electricity', label: 'Electricity & Commercial Power Tariff', desc: 'Air conditioning, lighting, autoclave & diagnostic power', source: 'benchmark' },
    { key: 'internet', label: 'High-Speed Broadband & Telephony', desc: 'Commercial broadband & dedicated clinic appointment number', source: 'benchmark' },
    { key: 'software', label: 'Practice Management & EMR Software', desc: 'Cloud appointment booking, digital prescriptions, WhatsApp reminders', source: 'benchmark' },
    { key: 'maintenance', label: 'Biomedical Equipment AMC & BMW Pickup', desc: 'Annual maintenance contracts, calibrations & CBWTF monthly waste fee', source: 'benchmark' },
    { key: 'marketing', label: 'Local Marketing & Patient Acquisition', desc: 'Google Business Profile, local search ads, community health camps', source: 'estimate' },
    { key: 'miscellaneous', label: 'General Overheads & Housekeeping', desc: 'Drinking water, sanitization supplies & routine office overheads', source: 'estimate' },
  ];

  const pieData = [
    { name: `Working Capital (${workingCapitalMonths}m)`, value: costs.initialCapital.workingCapitalReserve || 0, color: '#f59e0b' },
    { name: 'Medical Equipment', value: costs.initialCapital.medicalEquipment || 0, color: '#0f766e' },
    { name: 'Interior Setup', value: costs.initialCapital.interiorSetup || 0, color: '#0d9488' },
    { name: 'Security Deposit', value: costs.initialCapital.securityDeposit || 0, color: '#14b8a6' },
    { name: 'Furniture', value: costs.initialCapital.furniture || 0, color: '#2dd4bf' },
    { name: 'IT Infrastructure', value: costs.initialCapital.itEquipment || 0, color: '#475569' },
    { name: 'Permits & Legal', value: costs.initialCapital.registrationLegal || 0, color: '#64748b' },
    { name: 'Signage, Stock & Buffer', value: (costs.initialCapital.brandingSignage || 0) + (costs.initialCapital.initialInventory || 0) + (costs.initialCapital.miscellaneous || 0), color: '#94a3b8' },
  ].filter(d => d.value > 0);

  const wcFormula = `${workingCapitalMonths} months × ${formatINR(costs.totalMonthlyOperatingCost)}/mo fixed OpEx = ${formatINR(costs.initialCapital.workingCapitalReserve)}`;
  const opexFormula = `Rent (${formatINR(costs.monthlyExpenses.rent)}) + Payroll (${formatINR(costs.monthlyExpenses.salaries)}) + Consumables (${formatINR(costs.monthlyExpenses.consumables)}) + Utilities/Other = ${formatINR(costs.totalMonthlyOperatingCost)}/mo`;

  const capexExplanation: CalculationDetails = {
    title: 'Startup Capital + Working Capital Reserve',
    headline: `${formatINR(costs.totalInitialInvestment)} total launch capital (${formatINR(costs.totalInitialInvestment - costs.initialCapital.workingCapitalReserve)} hard CapEx + ${formatINR(costs.initialCapital.workingCapitalReserve)} working capital).`,
    formula: 'Total Startup Capital = Hard Setup CapEx + (Working Capital Months × Monthly Fixed OpEx)',
    inputs: [
      { label: `Working Capital (${workingCapitalMonths}m)`, value: formatINR(costs.initialCapital.workingCapitalReserve), source: 'benchmark' },
      { label: 'Equipment Inventory', value: formatINR(costs.initialCapital.medicalEquipment), source: 'estimate' },
      { label: 'Interior Fitout', value: formatINR(costs.initialCapital.interiorSetup), source: 'benchmark' },
      { label: 'Security Deposit', value: formatINR(costs.initialCapital.securityDeposit), source: 'estimate' },
    ],
    explanation: 'Banks and healthcare consultants recommend holding 4–6 months of fixed operating expenses in reserve to comfortably navigate the initial patient ramp-up curve.',
    basisOneLiner: `Includes ${workingCapitalMonths} months operating cash buffer plus 9 setup CapEx categories.`,
  };

  const monthlyExplanation: CalculationDetails = {
    title: 'Estimated Monthly Operating Expenses (OpEx)',
    headline: `${formatINR(costs.totalMonthlyOperatingCost)}/mo recurring cost (${formatINR(costs.totalAnnualOperatingCost)}/year).`,
    formula: 'Monthly OpEx = Rent + Staff Payroll + Consumables + Electricity + Internet + EMR + AMC + Marketing + Misc',
    inputs: [
      { label: 'Monthly Rent', value: formatINR(costs.monthlyExpenses.rent), source: 'input' },
      { label: 'Staff Payroll', value: formatINR(costs.monthlyExpenses.salaries), source: 'estimate' },
      { label: 'Consumables & Supplies', value: formatINR(costs.monthlyExpenses.consumables), source: 'benchmark' },
      { label: 'Marketing & Utilities', value: formatINR(costs.monthlyExpenses.marketing + costs.monthlyExpenses.electricity), source: 'benchmark' },
    ],
    explanation: 'Synced automatically with your Staff Planner, Premises Rent, and Marketing Budget.',
    basisOneLiner: opexFormula,
  };

  return (
    <ModulePageShell
      stepNumber={5}
      totalSteps={8}
      title="Startup Budget, Working Capital Reserve & OpEx"
      description="Transparent breakdown separating Day-1 hard CapEx, a configurable Working Capital Reserve (default 6 months OpEx), and monthly operating costs."
      statusBadge="In Progress"
      primaryActionLabel="Save & Continue to Permits"
      onPrimaryAction={() => setActiveView('legal')}
      secondaryActionLabel="Back to Staffing"
      onSecondaryAction={() => setActiveView('staff')}
      summaryMetrics={[
        {
          label: 'Total Startup Capital',
          value: formatINR(costs.totalInitialInvestment),
          subtext: `Target budget: ${formatINR(clinic.budget.totalBudget, { compact: true })}`,
        },
        {
          label: `Working Capital (${workingCapitalMonths}m)`,
          value: formatINR(costs.initialCapital.workingCapitalReserve),
          subtext: 'Operating runway buffer',
          highlight: true,
        },
        {
          label: 'Monthly Operating OpEx',
          value: formatINR(costs.totalMonthlyOperatingCost),
          subtext: `${formatINR(costs.totalAnnualOperatingCost, { compact: true })} / year`,
        },
        {
          label: 'Hard Setup CapEx',
          value: formatINR(costs.totalInitialInvestment - costs.initialCapital.workingCapitalReserve),
          subtext: 'Equipment, fitout, deposit & permits',
        },
      ]}
    >
      {/* Dedicated Working Capital Reserve Slider Banner */}
      <div className="mb-5 p-4 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-2.5 text-xs text-amber-950">
          <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold flex items-center gap-1.5">
              <span>Working Capital Reserve Buffer ({workingCapitalMonths} Months of Fixed OpEx)</span>
              <FormulaHint title="Working Capital Reserve Formula" formula={wcFormula} />
            </div>
            <p className="text-[11px] text-amber-900 mt-0.5">
              Ensures salaries, rent & bills are covered during Month 1–6 patient ramp-up. Currently reserving{' '}
              <strong className="font-mono">{formatINR(costs.initialCapital.workingCapitalReserve)}</strong>.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0 bg-white px-3.5 py-2 rounded-xl border border-amber-200">
          <span className="text-[11px] font-bold text-slate-700 whitespace-nowrap">Reserve Months:</span>
          <input
            type="range"
            min={0}
            max={12}
            step={1}
            value={workingCapitalMonths}
            onChange={e => setWorkingCapitalMonths(Number(e.target.value))}
            className="w-28 accent-amber-600 cursor-pointer"
          />
          <span className="text-xs font-extrabold font-mono text-amber-800 w-10 text-right">{workingCapitalMonths} mo</span>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-1.5 bg-slate-100 rounded-xl mb-6">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setActiveTab('capital')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'capital' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Startup Capital + Reserve ({formatINR(costs.totalInitialInvestment, { compact: true })})
          </button>
          <button
            onClick={() => setActiveTab('monthly')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'monthly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Monthly Operating OpEx ({formatINR(costs.totalMonthlyOperatingCost, { compact: true })}/mo)
          </button>
        </div>

        <button
          onClick={() => setAssumptionsModalOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Edit Assumptions</span>
        </button>
      </div>

      {activeTab === 'capital' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-teal-50/50 border border-teal-100 flex items-start justify-between gap-3 text-xs text-teal-900">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Estimated Startup Capital (Hard CapEx + Working Capital Reserve):</span>
                <span>All line items are editable and immediately recalculate 36-month cash flows & break-even.</span>
              </div>
            </div>
            <button onClick={() => setActiveCalcModal(capexExplanation)} className="text-xs font-bold text-teal-800 hover:underline shrink-0 flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Formula</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col items-center justify-center">
              <div className="h-60 w-full relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                      {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={(val: number) => [formatINR(val), 'Estimated']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Total Capital</span>
                  <span className="text-base font-bold text-slate-900">
                    {formatINR(costs.totalInitialInvestment, { compact: true })}
                  </span>
                </div>
              </div>
              <div className="w-full mt-3 space-y-1.5 text-[11px]">
                {pieData.slice(0, 5).map((p, i) => (
                  <div key={i} className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: p.color }} />
                      <span>{p.name}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-800">{formatINR(p.value, { compact: true })}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-2.5">
              {capitalItems.map(item => (
                <div
                  key={item.key}
                  className={`p-3.5 rounded-xl border transition-colors shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    item.key === 'workingCapitalReserve' ? 'bg-amber-50/40 border-amber-200' : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-900">{item.label}</span>
                      <DataBadge type={item.source} size="xs" lastUpdated={costs.lastUpdated} />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <span className="text-xs text-slate-400 font-medium">₹</span>
                    <input
                      type="number"
                      value={capitalInputs[item.key] || 0}
                      onChange={e => handleCapitalChange(item.key, Number(e.target.value))}
                      step={5000}
                      className="w-32 px-2.5 py-1 text-right text-xs font-mono font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-700"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'monthly' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-teal-50/50 border border-teal-100 flex items-start justify-between gap-3 text-xs text-teal-900">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold flex items-center gap-1.5">
                  <span>Estimated Monthly Operating Expenses (OpEx):</span>
                  <FormulaHint title="Monthly OpEx Formula" formula={opexFormula} />
                </span>
                <span>Changing monthly OpEx automatically scales your {workingCapitalMonths}-month Working Capital Reserve.</span>
              </div>
            </div>
            <button onClick={() => setActiveCalcModal(monthlyExplanation)} className="text-xs font-bold text-teal-800 hover:underline shrink-0 flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Formula</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {monthlyItems.map(item => (
              <div
                key={item.key}
                className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-900">{item.label}</span>
                    <DataBadge type={item.source} size="xs" lastUpdated={costs.lastUpdated} />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <span className="text-xs text-slate-400 font-medium">₹</span>
                  <input
                    type="number"
                    value={monthlyInputs[item.key] || 0}
                    onChange={e => handleMonthlyChange(item.key, Number(e.target.value))}
                    step={1000}
                    className="w-32 px-2.5 py-1 text-right text-xs font-mono font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-700"
                  />
                  <span className="text-[11px] text-slate-400 font-medium">/mo</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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
