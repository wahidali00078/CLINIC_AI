import React, { useState } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { StaffRoleItem } from '../../types';
import {
  Users,
  Stethoscope,
  Briefcase,
  Edit2,
  Check,
  FileText,
  Clock,
  GraduationCap,
} from 'lucide-react';
import { ModulePageShell } from './ModulePageShell';
import { DataBadge } from '../common/DataBadge';
import { FormulaHint } from '../common/FormulaHint';
import { formatINR } from '../../utils/formatters';

export const StaffPlannerView: React.FC = () => {
  const { staff, clinic, updateStaffRole, setActiveView } = useClinic();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCount, setEditCount] = useState<number>(1);
  const [editSalary, setEditSalary] = useState<number>(25000);

  const totalHeadcount = staff.reduce((s, r) => s + r.recommendedCount, 0);
  const totalMonthlyPayroll = staff.reduce((s, r) => s + r.monthlySalaryEstimate * r.recommendedCount, 0);
  const totalAnnualPayroll = totalMonthlyPayroll * 12;

  const payrollFormula = staff
    .filter(s => s.recommendedCount > 0)
    .map(s => `${s.recommendedCount}× ${s.roleTitle.split(' ')[0]} (${formatINR(s.monthlySalaryEstimate)})`)
    .join(' + ') + ` = ${formatINR(totalMonthlyPayroll)}/mo`;

  const handleStartEdit = (role: StaffRoleItem) => {
    setEditingId(role.id);
    setEditCount(role.recommendedCount);
    setEditSalary(role.monthlySalaryEstimate);
  };

  const handleSaveEdit = async (roleId: string) => {
    await updateStaffRole(roleId, editCount, editSalary);
    setEditingId(null);
  };

  return (
    <ModulePageShell
      stepNumber={4}
      totalSteps={8}
      title="Clinical Staffing & Payroll Roster"
      description={`Calibrated for ${clinic.clinicType} (${clinic.capacity.expectedPatientsPerDay} patients/day). Edit roles to update OpEx or generate instant Job Descriptions.`}
      statusBadge="In Progress"
      primaryActionLabel="Save & Continue to Startup Budget"
      onPrimaryAction={() => setActiveView('costs')}
      secondaryActionLabel="Back to Equipment"
      onSecondaryAction={() => setActiveView('equipment')}
      summaryMetrics={[
        {
          label: 'Total Planned Team',
          value: `${totalHeadcount} Members`,
          subtext: `${staff.length} defined job roles`,
        },
        {
          label: 'Monthly Payroll',
          value: formatINR(totalMonthlyPayroll),
          subtext: `${formatINR(totalAnnualPayroll, { compact: true })} / year`,
        },
        {
          label: 'Staff Category Split',
          value: `${staff.filter(s => s.category === 'Clinical').length} Clinical`,
          subtext: `${staff.filter(s => s.category !== 'Clinical').length} Admin & Support`,
        },
      ]}
    >
      {/* Benchmarking & Formula Banner */}
      <div className="p-3.5 rounded-xl bg-teal-50/60 border border-teal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-teal-900 mb-5">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-teal-700 shrink-0" />
          <span>
            Salary estimates reflect outpatient compensation benchmarks in <strong>{clinic.location.city}</strong>.
          </span>
          <FormulaHint title="Monthly Payroll Formula" formula={payrollFormula} />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <DataBadge type="benchmark" size="xs" lastUpdated={staff[0]?.lastUpdated} />
          <button
            onClick={() => setActiveView('hiring')}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-lg font-bold transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Open Hiring JD Helper →</span>
          </button>
        </div>
      </div>

      {/* Staff Role Cards */}
      <div className="space-y-3">
        {staff.map(role => {
          const isEditing = editingId === role.id;
          const roleMonthlyTotal = isEditing ? editSalary * editCount : role.monthlySalaryEstimate * role.recommendedCount;

          return (
            <div
              key={role.id}
              className="p-4 rounded-xl bg-white border border-slate-200 hover:border-slate-300 transition-colors shadow-2xs"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    {role.category === 'Clinical' ? (
                      <Stethoscope className="w-4 h-4 text-teal-700" />
                    ) : (
                      <Briefcase className="w-4 h-4 text-slate-600" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900">{role.roleTitle}</h3>
                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {role.category}
                      </span>
                      <DataBadge type={role.source || 'benchmark'} size="xs" lastUpdated={role.lastUpdated} />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{role.responsibility}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-slate-500">
                      {role.qualifications && (
                        <span className="inline-flex items-center gap-1">
                          <GraduationCap className="w-3 h-3 text-teal-700" />
                          <span>{role.qualifications}</span>
                        </span>
                      )}
                      {role.shiftTiming && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{role.shiftTiming}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                  {isEditing ? (
                    <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase font-bold">Qty</span>
                        <input
                          type="number"
                          min={0}
                          max={15}
                          value={editCount}
                          onChange={e => setEditCount(Math.max(0, Number(e.target.value)))}
                          className="w-14 px-2 py-1 text-xs text-center font-bold bg-white border border-slate-200 rounded"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block uppercase font-bold">Monthly ₹</span>
                        <input
                          type="number"
                          step={1000}
                          value={editSalary}
                          onChange={e => setEditSalary(Math.max(0, Number(e.target.value)))}
                          className="w-24 px-2 py-1 text-xs text-right font-mono font-bold bg-white border border-slate-200 rounded"
                        />
                      </div>
                      <button
                        onClick={() => handleSaveEdit(role.id)}
                        className="p-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-lg self-end mb-0.5"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-900 block font-mono">
                          {role.recommendedCount} × {formatINR(role.monthlySalaryEstimate)}
                        </span>
                        <span className="text-[11px] text-teal-700 font-semibold font-mono">
                          {formatINR(roleMonthlyTotal)} / mo
                        </span>
                      </div>
                      <button
                        onClick={() => setActiveView('hiring')}
                        className="px-2 py-1 text-[11px] font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200"
                        title="Generate job description for this role"
                      >
                        JD
                      </button>
                      <button
                        onClick={() => handleStartEdit(role)}
                        className="p-1.5 text-slate-400 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors"
                        title="Edit Headcount or Salary"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ModulePageShell>
  );
};
