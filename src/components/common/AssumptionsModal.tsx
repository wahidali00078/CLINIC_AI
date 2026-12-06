import React, { useState, useEffect } from 'react';
import { X, Sliders, CheckCircle2, RotateCcw, Info } from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { formatINR } from '../../utils/formatters';
import { getLocalityBenchmark } from '../../utils/financialEngine';

interface AssumptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AssumptionsModal: React.FC<AssumptionsModalProps> = ({ isOpen, onClose }) => {
  const {
    clinic,
    costs,
    revenue,
    rampStartPercent,
    rampFullMonth,
    workingCapitalMonths,
    setWorkingCapitalMonths,
    updateClinic,
    updateRevenueAssumptions,
    updateCosts,
    addToast,
  } = useClinic();

  const [rentPerSqFt, setRentPerSqFt] = useState<number>(45);
  const [consultationFee, setConsultationFee] = useState<number>(revenue.consultationFee || 500);
  const [expectedPatientsPerDay, setExpectedPatientsPerDay] = useState<number>(revenue.patientsPerDay || 30);
  const [workingDaysPerMonth, setWorkingDaysPerMonth] = useState<number>(revenue.workingDaysPerMonth || 26);
  const [otherServicesFee, setOtherServicesFee] = useState<number>(revenue.otherServicesRevenuePerPatient || 180);
  const [electricityMonthly, setElectricityMonthly] = useState<number>(costs.monthlyExpenses.electricity || 9000);
  const [consumablesMonthly, setConsumablesMonthly] = useState<number>(costs.monthlyExpenses.consumables || 15000);
  const [localRampStart, setLocalRampStart] = useState<number>(rampStartPercent || 30);
  const [localRampFull, setLocalRampFull] = useState<number>(rampFullMonth || 6);
  const [localWcMonths, setLocalWcMonths] = useState<number>(workingCapitalMonths ?? 6);

  const bench = getLocalityBenchmark(clinic.location.city);

  useEffect(() => {
    if (isOpen) {
      const approxSqFt = clinic.location.approxAreaSqFt || 850;
      const currentRent = costs.monthlyExpenses.rent || 38000;
      setRentPerSqFt(Math.round(currentRent / approxSqFt) || 45);
      setConsultationFee(revenue.consultationFee || 500);
      setExpectedPatientsPerDay(revenue.patientsPerDay || 30);
      setWorkingDaysPerMonth(revenue.workingDaysPerMonth || 26);
      setOtherServicesFee(revenue.otherServicesRevenuePerPatient || 180);
      setElectricityMonthly(costs.monthlyExpenses.electricity || 9000);
      setConsumablesMonthly(costs.monthlyExpenses.consumables || 15000);
      setLocalRampStart(rampStartPercent || 30);
      setLocalRampFull(rampFullMonth || 6);
      setLocalWcMonths(workingCapitalMonths ?? 6);
    }
  }, [isOpen, clinic, costs, revenue, rampStartPercent, rampFullMonth, workingCapitalMonths]);

  if (!isOpen) return null;

  const handleSave = async () => {
    const approxSqFt = clinic.location.approxAreaSqFt || 850;
    const computedRent = rentPerSqFt * approxSqFt;

    setWorkingCapitalMonths(localWcMonths);

    await updateRevenueAssumptions({
      patientsPerDay: expectedPatientsPerDay,
      consultationFee,
      workingDaysPerMonth,
      otherServicesRevenuePerPatient: otherServicesFee,
      rampStartPercent: localRampStart,
      rampFullMonth: localRampFull,
    });

    await updateCosts(undefined, {
      rent: computedRent,
      electricity: electricityMonthly,
      consumables: consumablesMonthly,
    });

    await updateClinic({
      capacity: {
        ...clinic.capacity,
        expectedPatientsPerDay,
      },
      budget: {
        ...clinic.budget,
        monthlyRentBudget: computedRent,
        workingCapitalMonths: localWcMonths,
      },
    });

    addToast('All assumptions, ramp-up curve & working capital reserve recalculated', 'success');
    onClose();
  };

  const handleResetDefaults = () => {
    setRentPerSqFt(bench.benchmarkRentPerSqFt);
    setConsultationFee(500);
    setExpectedPatientsPerDay(30);
    setWorkingDaysPerMonth(26);
    setOtherServicesFee(180);
    setElectricityMonthly(9000);
    setConsumablesMonthly(15000);
    setLocalRampStart(30);
    setLocalRampFull(6);
    setLocalWcMonths(6);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-xl my-8 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-labelledby="assumptions-modal-title"
      >
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 id="assumptions-modal-title" className="text-base font-bold text-slate-900">
                Global Practice Assumptions & Ramp-Up
              </h3>
              <p className="text-xs text-slate-500">
                Centralized financial baselines feeding Startup Budget, 36-Month Cash Flow & Feasibility Report
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-teal-50/70 border-b border-teal-100 px-5 py-3 flex items-start gap-2.5 text-xs text-teal-900 shrink-0">
          <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
          <p>
            Every calculation updates instantaneously across all 8 stages, sensitivity panels, and PDF/Excel exports.
          </p>
        </div>

        <div className="p-5 overflow-y-auto space-y-6 text-slate-800 text-xs">
          {/* 1. Patient Flow & Fees */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              1. Patient Flow, Fees & Ramp-Up Curve
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">Consultation Fee (₹)</label>
                <input
                  type="number"
                  min={50}
                  step={50}
                  value={consultationFee}
                  onChange={e => setConsultationFee(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-hidden"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">Target Steady-State Patients / Day</label>
                <input
                  type="number"
                  min={1}
                  max={250}
                  value={expectedPatientsPerDay}
                  onChange={e => setExpectedPatientsPerDay(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-hidden"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">Month 1 Ramp-Up Start (% of target)</label>
                <p className="text-[11px] text-slate-500">Default 30% reflects realistic new-clinic footfall</p>
                <input
                  type="number"
                  min={10}
                  max={100}
                  step={5}
                  value={localRampStart}
                  onChange={e => setLocalRampStart(Math.max(10, Math.min(100, Number(e.target.value))))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-hidden"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">Full Capacity Reached By (Month #)</label>
                <p className="text-[11px] text-slate-500">Linear growth from Month 1 to 100% (default Month 6)</p>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={localRampFull}
                  onChange={e => setLocalRampFull(Math.max(1, Math.min(24, Number(e.target.value))))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-hidden"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">Working Days / Month</label>
                <input
                  type="number"
                  min={10}
                  max={31}
                  value={workingDaysPerMonth}
                  onChange={e => setWorkingDaysPerMonth(Math.min(31, Math.max(1, Number(e.target.value))))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-hidden"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">Ancillary / Procedure Revenue / Patient (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={20}
                  value={otherServicesFee}
                  onChange={e => setOtherServicesFee(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          {/* 2. Real Estate & Working Capital Reserve */}
          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              2. Rent Benchmark, Working Capital Reserve & Utilities
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">
                  Commercial Rent per sq.ft (₹/mo)
                </label>
                <p className="text-[11px] text-slate-500">
                  Total: {formatINR(rentPerSqFt * (clinic.location.approxAreaSqFt || 850))}/mo • {clinic.location.city} benchmark: ₹{bench.benchmarkRentPerSqFt}/sq.ft
                </p>
                <input
                  type="number"
                  min={10}
                  max={600}
                  value={rentPerSqFt}
                  onChange={e => setRentPerSqFt(Math.max(5, Number(e.target.value)))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">
                  Working Capital Reserve (Months of Fixed OpEx)
                </label>
                <p className="text-[11px] text-slate-500">
                  Reserve added to startup capital: {formatINR(costs.totalMonthlyOperatingCost * localWcMonths)}
                </p>
                <input
                  type="number"
                  min={0}
                  max={18}
                  value={localWcMonths}
                  onChange={e => setLocalWcMonths(Math.max(0, Math.min(18, Number(e.target.value))))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">Monthly Electricity & AC (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={electricityMonthly}
                  onChange={e => setElectricityMonthly(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-800 block">Monthly Medical Consumables (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={consumablesMonthly}
                  onChange={e => setConsumablesMonthly(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:outline-hidden"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 hover:bg-slate-100 px-3 py-2 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Benchmarks</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="w-full sm:w-auto px-5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg shadow-xs flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save & Recalculate</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
