import React, { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { useClinic } from '../../context/ClinicContext';
import {
  Printer,
  Share2,
  Stethoscope,
  Sparkles,
  FileSpreadsheet,
  Upload,
  Lock,
  Copy,
  Check,
  X,
  ShieldAlert,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { ModulePageShell } from './ModulePageShell';
import { formatINR } from '../../utils/formatters';
import { runRealityChecks, SCENARIO_CONFIGS } from '../../utils/financialEngine';

export const ReportGeneratorView: React.FC = () => {
  const {
    clinic,
    costs,
    revenue,
    locationAnalysis,
    equipment,
    staff,
    legalChecklist,
    scenario,
    reportNarrative,
    isNarrativeLoading,
    generateAIReportSummary,
    aiPlanReview,
    runAIPlanReview,
    updateClinic,
    trackReportDownload,
    addToast,
    setActiveView,
  } = useClinic();

  const printRef = useRef<HTMLDivElement>(null);

  // Share Link Modal state
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [sharePassword, setSharePassword] = useState('');
  const [shareExpiryDays, setShareExpiryDays] = useState(14);
  const [generatedShareUrl, setGeneratedShareUrl] = useState<string | null>(null);
  const [isCreatingShare, setIsCreatingShare] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const realityRisks = runRealityChecks(clinic, costs, revenue);
  const scenCfg = SCENARIO_CONFIGS[scenario] || SCENARIO_CONFIGS.expected;
  const projections36 = revenue.monthlyProjections36 || revenue.cumulativeCashflow || [];

  const handlePrint = () => {
    trackReportDownload();
    window.print();
  };

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Executive Summary
    const summaryRows = [
      ['ClinicAI — Bank-Ready Feasibility Model'],
      ['Clinic Name', clinic.name],
      ['Speciality', clinic.clinicType],
      ['Location', `${clinic.location.area}, ${clinic.location.city}, ${clinic.location.state}`],
      ['Carpet Area (sq.ft)', clinic.location.approxAreaSqFt],
      ['Scenario', scenCfg.label],
      ['Ramp-Up Curve', `Month 1 at ${revenue.rampStartPercent}% → 100% by Month ${revenue.rampFullMonth}`],
      [''],
      ['Key Financial Metrics', 'Value (INR)'],
      ['Total Startup Capital (incl. Working Capital Reserve)', costs.totalInitialInvestment],
      [`Working Capital Reserve (${costs.workingCapitalMonths} months)`, costs.initialCapital.workingCapitalReserve],
      ['Hard CapEx (excl. Working Capital)', costs.totalInitialInvestment - costs.initialCapital.workingCapitalReserve],
      ['Monthly Operating Expenses (OpEx)', costs.totalMonthlyOperatingCost],
      ['Steady-State Monthly Revenue', revenue.monthlyRevenue],
      ['Steady-State Monthly Net Profit', revenue.monthlyProfit],
      ['Operating Margin %', `${revenue.profitMarginPercent}%`],
      ['Ramp-Adjusted Break-Even (Months)', revenue.estimatedBreakEvenMonths],
      ['3-Year Cumulative Net Profit', revenue.threeYearProfit],
      ['3-Year Capital ROI %', `${revenue.threeYearRoiPercent}%`],
      [''],
      ['Disclaimer', 'Estimates only. Not legal, financial or medical advice.'],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Summary');

    // Sheet 2: Budget & OpEx
    const budgetRows = [
      ['Type', 'Line Item', 'Amount (INR)'],
      ['Startup Capital', 'Medical Equipment', costs.initialCapital.medicalEquipment],
      ['Startup Capital', 'Interior Fitout & Partitioning', costs.initialCapital.interiorSetup],
      ['Startup Capital', 'Security Deposit', costs.initialCapital.securityDeposit],
      ['Startup Capital', 'Furniture & Fixtures', costs.initialCapital.furniture],
      ['Startup Capital', 'IT Systems & EMR', costs.initialCapital.itEquipment],
      ['Startup Capital', 'Registrations & Legal', costs.initialCapital.registrationLegal],
      ['Startup Capital', 'Signage & Branding', costs.initialCapital.brandingSignage],
      ['Startup Capital', 'Initial Inventory', costs.initialCapital.initialInventory],
      ['Startup Capital', `Working Capital Reserve (${costs.workingCapitalMonths}m)`, costs.initialCapital.workingCapitalReserve],
      ['Startup Capital', 'Contingency / Misc', costs.initialCapital.miscellaneous],
      ['Startup Capital', 'TOTAL STARTUP CAPITAL', costs.totalInitialInvestment],
      ['', '', ''],
      ['Monthly OpEx', 'Rent', costs.monthlyExpenses.rent],
      ['Monthly OpEx', 'Staff Salaries', costs.monthlyExpenses.salaries],
      ['Monthly OpEx', 'Consumables', costs.monthlyExpenses.consumables],
      ['Monthly OpEx', 'Electricity', costs.monthlyExpenses.electricity],
      ['Monthly OpEx', 'Internet & Telephony', costs.monthlyExpenses.internet],
      ['Monthly OpEx', 'Maintenance & AMC', costs.monthlyExpenses.maintenance],
      ['Monthly OpEx', 'Marketing', costs.monthlyExpenses.marketing],
      ['Monthly OpEx', 'EMR / Software', costs.monthlyExpenses.software],
      ['Monthly OpEx', 'Miscellaneous', costs.monthlyExpenses.miscellaneous],
      ['Monthly OpEx', 'TOTAL MONTHLY OPEX', costs.totalMonthlyOperatingCost],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(budgetRows), 'Budget & OpEx');

    // Sheet 3: Equipment
    const eqRows = [
      ['Equipment Name', 'Category', 'Priority', 'Condition', 'Qty', 'Unit Cost (INR)', 'Total Cost (INR)', 'Vendor Type'],
      ...equipment.map(e => [
        e.name, e.category, e.priority, e.condition === 'refurbished' ? 'Refurbished' : 'Brand-New',
        e.quantity, e.estimatedUnitCost, e.estimatedTotalCost, e.vendorType || 'Medical OEM',
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(eqRows), 'Equipment');

    // Sheet 4: Staffing
    const staffRows = [
      ['Role Title', 'Category', 'Headcount', 'Monthly Salary (INR)', 'Monthly Total (INR)', 'Annual Total (INR)'],
      ...staff.map(s => [
        s.roleTitle, s.category, s.recommendedCount, s.monthlySalaryEstimate,
        s.recommendedCount * s.monthlySalaryEstimate, s.recommendedCount * s.monthlySalaryEstimate * 12,
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(staffRows), 'Staffing');

    // Sheet 5: 36-Month Cashflow
    const cfRows = [
      ['Month', 'Ramp %', 'Patients/Day', 'Revenue (INR)', 'OpEx (INR)', 'Monthly Net (INR)', 'Cumulative Cash (INR)'],
      ...projections36.map(pt => [
        pt.monthName, `${pt.rampPercent}%`, pt.patientsPerDay, pt.revenue, pt.expenses, pt.netProfit, pt.cumulativeCash,
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(cfRows), '36-Month Cashflow');

    // Sheet 6: Legal Checklist
    const legalRows = [
      ['Permit / Approval', 'Category', 'Authority', 'Start Week', 'Duration (Days)', 'Est. Govt Fee (INR)', 'Status', 'Where to Apply'],
      ...legalChecklist.map(l => [
        l.name, l.category, l.issuingAuthority, `Week ${l.startWeek || 1}`, l.estimatedDays,
        l.estimatedGovtFee || 0, l.status, l.whereToApply || '',
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(legalRows), 'Legal Permits');

    XLSX.writeFile(wb, `${clinic.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_financial_model.xlsx`);
    trackReportDownload();
    addToast('Downloaded 6-sheet Excel financial model (.xlsx)', 'success');
  };

  const handleCreateShareLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingShare(true);
    try {
      const res = await fetch('/api/reports/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clinicId: clinic.id,
          password: sharePassword.trim() || undefined,
          expiresInDays: shareExpiryDays,
          payload: {
            clinic,
            costs,
            revenue,
            locationAnalysis,
            equipment,
            staff,
            legalChecklist,
            scenario,
            narrative: reportNarrative,
            generatedAt: new Date().toISOString(),
          },
        }),
      });
      if (!res.ok) throw new Error('Share link failed');
      const data = await res.json();
      const fullUrl = `${window.location.origin}/?share=${data.token}`;
      setGeneratedShareUrl(fullUrl);
      addToast('View-only share link created!', 'success');
    } catch {
      addToast('Could not create share link right now.', 'error');
    } finally {
      setIsCreatingShare(false);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      addToast('Please upload a logo under 1 MB', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateClinic({ logoUrl: String(reader.result || '') });
      addToast('White-label clinic logo applied to report', 'success');
    };
    reader.readAsDataURL(file);
  };

  const defaultExecSummary = `This bank-ready feasibility blueprint outlines the launch and 36-month financial roadmap for ${clinic.name}, a ${clinic.clinicType} located in ${clinic.location.area}, ${clinic.location.city}, ${clinic.location.state}. Modeled under the ${scenCfg.label} scenario with a realistic patient ramp-up (${revenue.rampStartPercent}% in Month 1 reaching 100% by Month ${revenue.rampFullMonth}), the project requires ${formatINR(costs.totalInitialInvestment)} in total launch capital (including a ${costs.workingCapitalMonths}-month working capital buffer of ${formatINR(costs.initialCapital.workingCapitalReserve)}) and achieves capital payback in approximately ${revenue.estimatedBreakEvenMonths >= 99 ? '36+' : revenue.estimatedBreakEvenMonths} months.`;

  const defaultFiveYearVision = `Over the next 5 years, ${clinic.name} aims to become the preferred neighbourhood ${clinic.clinicType.toLowerCase()} for ${clinic.location.area}, scaling from ${clinic.capacity.expectedPatientsPerDay} daily visits to multi-shift specialist coverage, preventive annual membership packages, and integrated in-house diagnostic capabilities while targeting ${formatINR(revenue.threeYearProfit)} in net cumulative surplus by Year 3.`;

  return (
    <ModulePageShell
      stepNumber={8}
      totalSteps={8}
      title="Bank-Ready Business Plan & Financial Exports"
      description="White-label PDF dossier with AI executive summary, 3-year cashflow chart, risk review, real Excel (.xlsx) workbook, and password-protected share links."
      statusBadge="Ready"
      primaryActionLabel="Print / Save Bank-Ready PDF"
      onPrimaryAction={handlePrint}
      secondaryActionLabel="Back to Revenue"
      onSecondaryAction={() => setActiveView('revenue')}
      summaryMetrics={[
        {
          label: 'Total Launch Capital',
          value: formatINR(costs.totalInitialInvestment),
          subtext: `Incl. ${costs.workingCapitalMonths}m working capital`,
        },
        {
          label: '3-Year Net Profit',
          value: formatINR(revenue.threeYearProfit, { compact: true }),
          subtext: `3-Yr ROI: ${revenue.threeYearRoiPercent}%`,
          highlight: true,
        },
        {
          label: 'Ramp Break-Even',
          value: `~${revenue.estimatedBreakEvenMonths >= 99 ? '36+' : revenue.estimatedBreakEvenMonths} Mo`,
          subtext: `${scenCfg.label} scenario`,
        },
        {
          label: 'Compliance Readiness',
          value: `${legalChecklist.filter(l => l.status === 'Completed').length}/${legalChecklist.length}`,
          subtext: `${clinic.location.state} permits tracked`,
        },
      ]}
    >
      {/* Export & White-Label Toolbar (Hidden when printing) */}
      <div className="print:hidden flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-6 p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2 flex-wrap">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl border border-slate-200 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-teal-700" />
            <span>{clinic.logoUrl ? 'Change White-Label Logo' : 'Upload Clinic Logo'}</span>
            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
          </label>
          <button
            type="button"
            disabled={isNarrativeLoading}
            onClick={() => generateAIReportSummary()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-xl border border-teal-200 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isNarrativeLoading ? 'animate-spin' : ''}`} />
            <span>{isNarrativeLoading ? 'Writing Summary...' : 'AI Write Executive Summary'}</span>
          </button>
          <button
            type="button"
            onClick={() => runAIPlanReview()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 rounded-xl border border-amber-200"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
            <span>Attach AI Risk Audit</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-xl border border-emerald-200 flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setGeneratedShareUrl(null);
              setShareModalOpen(true);
            }}
            className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl border border-slate-200 flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share View-Only Link</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 shadow-2xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Download / Print PDF</span>
          </button>
        </div>
      </div>

      {/* PRINTABLE BANK-READY BUSINESS PLAN CANVAS */}
      <div
        ref={printRef}
        className="bg-white rounded-2xl border border-slate-300 shadow-xs p-6 sm:p-10 max-w-4xl mx-auto space-y-8 print:p-0 print:border-none print:shadow-none text-slate-900"
      >
        {/* COVER HEADER */}
        <div className="border-b-2 border-teal-800 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {clinic.logoUrl ? (
              <img src={clinic.logoUrl} alt={clinic.name} className="w-16 h-16 rounded-xl object-contain border border-slate-200 p-1 bg-white" />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
                <Stethoscope className="w-7 h-7" />
              </div>
            )}
            <div>
              <div className="text-teal-800 font-bold text-[11px] uppercase tracking-widest">
                Bank-Ready Clinic Feasibility Business Plan
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 mt-0.5">{clinic.name}</h1>
              <p className="text-xs font-semibold text-slate-600">
                {clinic.clinicType} • {clinic.location.area}, {clinic.location.city}, {clinic.location.state}
                {clinic.clientName ? ` • Prepared for ${clinic.clientName}` : ''}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right text-[11px] text-slate-500 font-mono">
            <div>Ref: CAI-{clinic.id.slice(-8).toUpperCase()}</div>
            <div>Date: {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            <div className="text-teal-800 font-bold uppercase">Scenario: {scenCfg.label}</div>
          </div>
        </div>

        {/* 1. EXECUTIVE SUMMARY & 5-YEAR VISION */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
            1. Executive Summary & 5-Year Vision
          </h2>
          <p className="text-xs text-slate-700 leading-relaxed">
            {reportNarrative?.executiveSummary || defaultExecSummary}
          </p>
          <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200 text-xs text-teal-950">
            <div className="font-bold text-teal-900 mb-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-700" />
              <span>5-Year Clinical Growth Vision</span>
            </div>
            <p className="leading-relaxed">{reportNarrative?.fiveYearVision || defaultFiveYearVision}</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Total Capital</span>
              <span className="font-bold text-slate-900 text-sm font-mono">{formatINR(costs.totalInitialInvestment)}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Working Capital ({costs.workingCapitalMonths}m)</span>
              <span className="font-bold text-amber-800 text-sm font-mono">{formatINR(costs.initialCapital.workingCapitalReserve)}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">Ramp Break-Even</span>
              <span className="font-bold text-teal-800 text-sm font-mono">~{revenue.estimatedBreakEvenMonths >= 99 ? '36+' : revenue.estimatedBreakEvenMonths} Mo</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-500 font-bold uppercase block">3-Year Net Profit</span>
              <span className="font-bold text-emerald-700 text-sm font-mono">{formatINR(revenue.threeYearProfit, { compact: true })} ({revenue.threeYearRoiPercent}%)</span>
            </div>
          </div>
        </section>

        {/* 2. MARKET & LOCATION ANALYSIS */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
            2. Market Analysis & Catchment Intelligence
          </h2>
          <p className="text-xs text-slate-700 leading-relaxed">
            Target premises: <strong>{clinic.location.preferredLocation || clinic.location.area}</strong> ({clinic.location.approxAreaSqFt} sq.ft) in{' '}
            <strong>{clinic.location.city}, {clinic.location.state}</strong>. Aggregate location viability score:{' '}
            <strong>{locationAnalysis.overallScore}/100</strong>. Catchment population estimate:{' '}
            <strong>{locationAnalysis.populationEstimate || '85K – 1.25L (3km)'}</strong> ({locationAnalysis.incomeLevel || 'Upper-Middle'} income tier).
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">Demand Score</span>
              <span className="font-bold text-slate-900">{locationAnalysis?.demandScore ?? 88}/100</span>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">Competition Balance</span>
              <span className="font-bold text-slate-900">{locationAnalysis?.competitionScore ?? 78}/100</span>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">Transit Access</span>
              <span className="font-bold text-slate-900">{locationAnalysis?.accessibilityScore ?? 86}/100</span>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">Rent / Sq.Ft</span>
              <span className="font-bold text-slate-900 font-mono">
                ₹{Math.round(costs.monthlyExpenses.rent / Math.max(100, clinic.location.approxAreaSqFt || 850))}/sq.ft
              </span>
            </div>
          </div>
        </section>

        {/* 3. BUDGET & OPEX BREAKDOWN */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
            3. Startup Capital & Monthly Operating Budget
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-50 px-3 py-2 font-bold text-slate-700 border-b border-slate-200">
                One-Time Startup Capital + Reserve
              </div>
              <div className="divide-y divide-slate-100 px-3">
                {[
                  ['Medical Equipment', costs.initialCapital.medicalEquipment],
                  ['Interior Fitout & Partitions', costs.initialCapital.interiorSetup],
                  ['Lease Security Deposit', costs.initialCapital.securityDeposit],
                  ['Furniture & IT Systems', costs.initialCapital.furniture + costs.initialCapital.itEquipment],
                  ['Permits, Signage & Opening Stock', costs.initialCapital.registrationLegal + costs.initialCapital.brandingSignage + costs.initialCapital.initialInventory + costs.initialCapital.miscellaneous],
                  [`Working Capital Reserve (${costs.workingCapitalMonths}m)`, costs.initialCapital.workingCapitalReserve],
                ].map(([lbl, amt]) => (
                  <div key={String(lbl)} className="py-1.5 flex justify-between">
                    <span className="text-slate-600">{lbl}</span>
                    <span className="font-mono font-semibold text-slate-900">{formatINR(Number(amt))}</span>
                  </div>
                ))}
                <div className="py-2 flex justify-between font-extrabold text-teal-900 border-t border-slate-200">
                  <span>Total Startup Capital</span>
                  <span className="font-mono">{formatINR(costs.totalInitialInvestment)}</span>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-50 px-3 py-2 font-bold text-slate-700 border-b border-slate-200">
                Monthly Operating Expenses (OpEx)
              </div>
              <div className="divide-y divide-slate-100 px-3">
                {[
                  ['Commercial Lease Rent', costs.monthlyExpenses.rent],
                  ['Clinical & Admin Payroll', costs.monthlyExpenses.salaries],
                  ['Medical Consumables', costs.monthlyExpenses.consumables],
                  ['Utilities (Power & Broadband)', costs.monthlyExpenses.electricity + costs.monthlyExpenses.internet],
                  ['Marketing & Local Outreach', costs.monthlyExpenses.marketing],
                  ['EMR, AMC & Overheads', costs.monthlyExpenses.software + costs.monthlyExpenses.maintenance + costs.monthlyExpenses.miscellaneous],
                ].map(([lbl, amt]) => (
                  <div key={String(lbl)} className="py-1.5 flex justify-between">
                    <span className="text-slate-600">{lbl}</span>
                    <span className="font-mono font-semibold text-slate-900">{formatINR(Number(amt))}</span>
                  </div>
                ))}
                <div className="py-2 flex justify-between font-extrabold text-slate-900 border-t border-slate-200">
                  <span>Total Monthly OpEx</span>
                  <span className="font-mono">{formatINR(costs.totalMonthlyOperatingCost)}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. 3-YEAR (36-MONTH) CUMULATIVE CASH FLOW PROJECTION */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
            4. 3-Year (36-Month) Ramp-Up Cash Flow Chart
          </h2>
          <div className="h-56 w-full border border-slate-200 rounded-xl p-3 bg-slate-50/40">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={projections36}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="monthName" tick={{ fontSize: 10, fill: '#64748b' }} interval={2} />
                <YAxis tickFormatter={v => `₹${(v / 100000).toFixed(0)}L`} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip formatter={(val: number) => [formatINR(val), '']} />
                <ReferenceLine y={0} stroke="#dc2626" strokeDasharray="3 3" />
                <Line type="monotone" dataKey="cumulativeCash" name="Cumulative Cash" stroke="#0f766e" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 5. EQUIPMENT & STAFFING SUMMARY */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
            5. Equipment Plan ({equipment.length} Devices) & Staffing Roster ({staff.reduce((s, r) => s + r.recommendedCount, 0)} Staff)
          </h2>
          <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-600">
                <tr>
                  <th className="py-2 px-3">Device</th>
                  <th className="py-2 px-3">Priority</th>
                  <th className="py-2 px-3">Condition</th>
                  <th className="py-2 px-3 text-center">Qty</th>
                  <th className="py-2 px-3 text-right">Est. Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {equipment.slice(0, 8).map(e => (
                  <tr key={e.id}>
                    <td className="py-1.5 px-3 font-semibold text-slate-800">{e.name}</td>
                    <td className="py-1.5 px-3 text-slate-500">{e.priority}</td>
                    <td className="py-1.5 px-3 capitalize text-slate-600">{e.condition || 'new'}</td>
                    <td className="py-1.5 px-3 text-center">{e.quantity}</td>
                    <td className="py-1.5 px-3 text-right font-mono font-semibold">{formatINR(e.estimatedTotalCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs pt-1">
            {staff.map(s => (
              <div key={s.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900">{s.roleTitle}</div>
                <div className="text-[11px] text-slate-500">{s.recommendedCount} × {formatINR(s.monthlySalaryEstimate)}/mo</div>
              </div>
            ))}
          </div>
        </section>

        {/* 6. STATE LEGAL TIMELINE SUMMARY */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
            6. {clinic.location.state} Regulatory & Legal Timeline
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {legalChecklist.map(l => (
              <div key={l.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200">
                <div>
                  <div className="font-semibold text-slate-900">{l.name}</div>
                  <div className="text-[10px] text-slate-500">
                    Start Week {l.startWeek || 1} • ~{l.estimatedDays}d • {l.estimatedGovtFee ? formatINR(l.estimatedGovtFee) : 'Nominal'}
                  </div>
                </div>
                <span className="text-[10px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 shrink-0">
                  {l.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 7. RISK ANALYSIS & MITIGATION */}
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-1">
            7. Risk Assessment & Mitigation Plan
          </h2>
          {aiPlanReview ? (
            <div className="space-y-2 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-semibold">
                AI Plan Viability Score: <strong>{aiPlanReview.overallRiskScore}/100 ({aiPlanReview.riskGrade})</strong> — {aiPlanReview.summary}
              </div>
              {aiPlanReview.risks.map(r => (
                <div key={r.id} className="p-2.5 rounded-xl border border-slate-200 bg-white">
                  <div className="font-bold text-slate-900">[{r.severity}] {r.title}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">Fix: {r.fix}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              {(realityRisks.length > 0 ? realityRisks : [
                { id: 'r1', title: 'Early Month 1–3 Ramp-Up Liquidity', message: `Mitigated by ${costs.workingCapitalMonths}-month working capital reserve of ${formatINR(costs.initialCapital.workingCapitalReserve)}.` },
                { id: 'r2', title: 'Regulatory Approval Delays', message: 'Mitigated by filing Bio-Medical Waste & Business Entity in Week 1 prior to CEA inspection.' },
              ]).map(r => (
                <div key={r.id} className="p-2.5 rounded-xl bg-amber-50/40 border border-amber-200">
                  <div className="font-bold text-amber-950">{r.title}</div>
                  <div className="text-[11px] text-amber-900 mt-0.5">{r.message}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 8. ASSUMPTIONS APPENDIX & DISCLAIMER */}
        <section className="space-y-3 pt-4 border-t-2 border-slate-900">
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
            8. Assumptions Appendix & Legal Disclaimer
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-200 font-mono">
            <div>Patients/Day: <strong>{revenue.patientsPerDay}</strong></div>
            <div>Consult Fee: <strong>{formatINR(revenue.consultationFee)}</strong></div>
            <div>Ancillary/Pt: <strong>{formatINR(revenue.otherServicesRevenuePerPatient)}</strong></div>
            <div>Working Days: <strong>{revenue.workingDaysPerMonth}/mo</strong></div>
            <div>Ramp Start: <strong>{revenue.rampStartPercent}% (M1)</strong></div>
            <div>100% Ramp: <strong>Month {revenue.rampFullMonth}</strong></div>
            <div>WC Reserve: <strong>{costs.workingCapitalMonths} months</strong></div>
            <div>Scenario: <strong>{scenCfg.label}</strong></div>
          </div>
          <p className="text-[11px] text-slate-600 bg-slate-100 p-3 rounded-xl border border-slate-200 leading-relaxed">
            <strong>Mandatory Disclaimer:</strong> Estimates only. Not legal, financial or medical advice. All projections, equipment prices, commercial lease benchmarks, and state licensing timelines are indicative planning models and must be independently verified with a Chartered Accountant, healthcare attorney, and respective State Health / Pollution Control authorities prior to financial commitment.
          </p>
        </section>
      </div>

      {/* Share View-Only Link Modal */}
      {shareModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Share2 className="w-4 h-4 text-teal-700" />
                <span>Create View-Only Share Link</span>
              </h3>
              <button onClick={() => setShareModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {!generatedShareUrl ? (
              <form onSubmit={handleCreateShareLink} className="space-y-4 mt-4 text-xs">
                <p className="text-slate-600">
                  Recipients can view your complete business plan and download it as PDF — without editing your workspace.
                </p>
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-teal-700" />
                    <span>Optional Password Protection</span>
                  </label>
                  <input
                    type="password"
                    value={sharePassword}
                    onChange={e => setSharePassword(e.target.value)}
                    placeholder="Leave blank for open view-only link"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Link Expiry</label>
                  <select
                    value={shareExpiryDays}
                    onChange={e => setShareExpiryDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                  >
                    <option value={7}>7 Days</option>
                    <option value={14}>14 Days</option>
                    <option value={30}>30 Days</option>
                    <option value={90}>90 Days</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShareModalOpen(false)} className="px-4 py-2 font-semibold text-slate-600">Cancel</button>
                  <button
                    type="submit"
                    disabled={isCreatingShare}
                    className="px-4 py-2 font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-xl disabled:opacity-50"
                  >
                    {isCreatingShare ? 'Creating...' : 'Generate Link'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4 mt-4 text-xs">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                  Your view-only share link is ready{sharePassword ? ' (password protected)' : ''}!
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={generatedShareUrl}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(generatedShareUrl);
                      setCopiedShare(true);
                      addToast('Share link copied!', 'success');
                      setTimeout(() => setCopiedShare(false), 2000);
                    }}
                    className="px-3 py-2 bg-teal-700 text-white font-bold rounded-xl flex items-center gap-1"
                  >
                    {copiedShare ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedShare ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </ModulePageShell>
  );
};
