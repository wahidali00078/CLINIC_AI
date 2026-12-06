import React, { useState } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { ChevronRight, Sliders, Sparkles, HelpCircle } from 'lucide-react';

export interface SummaryMetricItem {
  label: string;
  value: string;
  sublabel?: string;
  subtext?: string;
  highlight?: boolean;
}

interface ModulePageShellProps {
  stepNumber?: number;
  stepTotal?: number;
  totalSteps?: number;
  title: string;
  subtitle?: string;
  description?: string;
  helpTip?: string;
  statusBadge?: string;
  primaryAction?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
    disabled?: boolean;
  };
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActions?: Array<{
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  }>;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  summaryMetrics?: SummaryMetricItem[];
  onOpenAssumptions?: () => void;
  children: React.ReactNode;
}

const DEFAULT_STAGE_HELP: Record<number, string> = {
  1: 'Define your clinic speciality, footprint, and services. Selecting a speciality template auto-fills realistic equipment, staff, consultation fees, and statutory permits.',
  2: 'Evaluate neighbourhood demand, scan competing clinics, pharmacies & hospitals within 1–3 km via Google Places, and compare rent per sq.ft against city benchmarks.',
  3: 'Plan Day-1 essential medical devices vs optional Phase-2 gear. Toggle between Brand-New and Certified Refurbished pricing to see instant CapEx savings.',
  4: 'Estimate realistic headcount and monthly payroll for doctors, nurses, technicians, and front-desk staff. Payroll automatically updates monthly operating cost.',
  5: 'Combine one-time setup investments with a 6-month Working Capital Reserve so your clinic stays cash-positive during the early patient ramp-up.',
  6: 'Track state-specific healthcare permits (CEA, Bio-Medical Waste, Fire NOC, Shop Act, and speciality licenses) in checklist or Gantt timeline order.',
  7: 'Model realistic patient growth starting at 30% in Month 1 up to 100% by Month 6, inspect 12/36-month cash flows, and stress-test drops in patient volume or rent hikes.',
  8: 'Export a bank-ready PDF feasibility dossier with your clinic logo, download the full 6-sheet Excel (.xlsx) financial model, or generate a password-protected share link.',
};

export const ModulePageShell: React.FC<ModulePageShellProps> = ({
  stepNumber,
  stepTotal,
  totalSteps = 8,
  title,
  subtitle,
  description,
  helpTip,
  statusBadge,
  primaryAction,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActions,
  secondaryActionLabel,
  onSecondaryAction,
  summaryMetrics,
  onOpenAssumptions,
  children,
}) => {
  const { setActiveView, setIsFloatingAIAssistantOpen } = useClinic();
  const [showHelp, setShowHelp] = useState(false);

  const effectiveTotal = stepTotal ?? totalSteps;
  const effectiveSubtitle = subtitle || description || '';
  const effectiveHelp = helpTip || (stepNumber ? DEFAULT_STAGE_HELP[stepNumber] : undefined);

  const resolvedPrimary =
    primaryAction ||
    (primaryActionLabel && onPrimaryAction
      ? { label: primaryActionLabel, onClick: onPrimaryAction }
      : undefined);

  const resolvedSecondaries = [
    ...(secondaryActions || []),
    ...(secondaryActionLabel && onSecondaryAction
      ? [{ label: secondaryActionLabel, onClick: onSecondaryAction }]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
        {/* Breadcrumb row */}
        <div className="flex items-center justify-between text-xs text-slate-500 mb-2.5 gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setActiveView('dashboard')}
              className="hover:text-teal-700 transition-colors font-medium"
            >
              Dashboard
            </button>
            <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
            {stepNumber ? (
              <span className="text-teal-800 font-semibold bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                Step {stepNumber} of {effectiveTotal}
              </span>
            ) : null}
            {statusBadge && (
              <span className="text-slate-700 font-semibold bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                {statusBadge}
              </span>
            )}
            <span className="text-slate-800 font-bold truncate">{title}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {effectiveHelp && (
              <button
                type="button"
                onClick={() => setShowHelp(prev => !prev)}
                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-md border transition-colors ${
                  showHelp
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'text-slate-600 hover:text-teal-800 bg-slate-50 hover:bg-teal-50 border-slate-200'
                }`}
                title="What does this stage mean?"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Stage Guide</span>
              </button>
            )}
            {onOpenAssumptions && (
              <button
                onClick={onOpenAssumptions}
                className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-md transition-colors"
                title="Edit central cost & revenue assumptions"
              >
                <Sliders className="w-3 h-3 text-teal-700" />
                <span>Assumptions</span>
              </button>
            )}
            <button
              onClick={() => setIsFloatingAIAssistantOpen(true)}
              className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800 hover:text-teal-900 bg-teal-50 hover:bg-teal-100 px-2.5 py-1 rounded-md border border-teal-200 transition-colors"
              title="Ask AI Copilot for advice on this step"
            >
              <Sparkles className="w-3 h-3 text-teal-600" />
              <span>Ask AI</span>
            </button>
          </div>
        </div>

        {/* Persistent Stage Help Tooltip Box */}
        {effectiveHelp && showHelp && (
          <div className="mb-3 p-3 rounded-xl bg-teal-50/80 border border-teal-200 text-xs text-teal-950 flex items-start gap-2.5">
            <HelpCircle className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
            <div className="flex-1 leading-relaxed">
              <strong className="font-bold">Simple Guide: </strong>
              {effectiveHelp}
            </div>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="text-[11px] font-semibold text-teal-700 hover:underline shrink-0"
            >
              Hide
            </button>
          </div>
        )}

        {/* Title + Subtitle + Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {title}
            </h1>
            {effectiveSubtitle && (
              <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-normal max-w-3xl">
                {effectiveSubtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {resolvedSecondaries.map((sec, i) => (
              <button
                key={i}
                onClick={sec.onClick}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors"
              >
                {sec.icon}
                <span>{sec.label}</span>
              </button>
            ))}

            {resolvedPrimary && (
              <button
                onClick={resolvedPrimary.onClick}
                disabled={resolvedPrimary.disabled}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-xs transition-colors"
              >
                {resolvedPrimary.icon}
                <span>{resolvedPrimary.label}</span>
              </button>
            )}
          </div>
        </div>

        {/* Optional Summary Metrics Strip */}
        {summaryMetrics && summaryMetrics.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100">
            {summaryMetrics.map((m, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border ${
                  m.highlight
                    ? 'bg-teal-50/70 border-teal-200'
                    : 'bg-slate-50/70 border-slate-200/80'
                }`}
              >
                <div className="text-[11px] font-medium text-slate-500">{m.label}</div>
                <div className={`text-base sm:text-lg font-extrabold mt-0.5 ${m.highlight ? 'text-teal-800' : 'text-slate-900'}`}>
                  {m.value}
                </div>
                {(m.sublabel || m.subtext) && <div className="text-[10px] text-slate-500 mt-0.5">{m.sublabel || m.subtext}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div>{children}</div>
    </div>
  );
};
