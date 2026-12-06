import React, { useState, useMemo } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { ModulePageShell } from './ModulePageShell';
import { formatINR } from '../../utils/formatters';
import { Copy, Check, Download, Briefcase, Users } from 'lucide-react';

export const HiringHelperView: React.FC = () => {
  const { staff, clinic, addToast } = useClinic();
  const [selectedRoleId, setSelectedRoleId] = useState<string>(staff[0]?.id || '');
  const [copied, setCopied] = useState(false);

  const selectedRole = useMemo(
    () => staff.find(s => s.id === selectedRoleId) || staff[0],
    [staff, selectedRoleId]
  );

  const generatedJD = useMemo(() => {
    if (!selectedRole) return '';
    const minSal = Math.round(selectedRole.monthlySalaryEstimate * 0.9);
    const maxSal = Math.round(selectedRole.monthlySalaryEstimate * 1.15);
    return `JOB DESCRIPTION — ${selectedRole.roleTitle.toUpperCase()}
Clinic: ${clinic.name} (${clinic.clinicType})
Location: ${clinic.location.area}, ${clinic.location.city}, ${clinic.location.state}
Openings: ${selectedRole.recommendedCount} Position(s) | Department: ${selectedRole.category}
Compensation Band: ${formatINR(minSal)} – ${formatINR(maxSal)} per month (commensurate with experience)
Shift Timing: ${selectedRole.shiftTiming || '9:30 AM – 6:30 PM (6 days/week)'}

ABOUT THE CLINIC
${clinic.name} is an upcoming modern ${clinic.clinicType.toLowerCase()} in ${clinic.location.area}, ${clinic.location.city}, focused on ethical, patient-first outpatient care and streamlined digital clinical workflows.

KEY RESPONSIBILITIES
• ${selectedRole.responsibility}
• Maintain strict clinical hygiene, infection control, and Bio-Medical Waste segregation protocols.
• Coordinate seamlessly with doctors, reception, and diagnostic partners to keep patient wait times under 15 minutes.
• Maintain accurate entries in the clinic EMR / billing system and uphold patient confidentiality.

REQUIRED QUALIFICATIONS & SKILLS
• ${selectedRole.qualifications || 'Relevant diploma/degree with 1–3 years outpatient clinic experience'}
• Strong interpersonal communication in English and regional language.
• Punctual, empathetic attitude toward patients and elderly visitors.

HOW TO APPLY
Send your updated CV via WhatsApp or email mentioning "${selectedRole.roleTitle} – ${clinic.location.city}" in the subject line. Shortlisted candidates will be invited for an in-person interview at ${clinic.location.area}, ${clinic.location.city}.`;
  }, [selectedRole, clinic]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(generatedJD);
    setCopied(true);
    addToast('Job Description copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([generatedJD], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(selectedRole?.roleTitle || 'clinic_role').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_JD.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    addToast('Downloaded Job Description (.txt)', 'success');
  };

  return (
    <ModulePageShell
      title="Clinic Hiring Helper & Job Description Generator"
      description="Instantly generate ready-to-post Job Descriptions customized with your clinic name, locality, salary band, and shift timings."
      statusBadge={`${staff.length} Roles Synced`}
      helpTip="Select any role from your Step 4 Staff Planner to generate a customized Job Description ready to share on Naukri, Indeed, LinkedIn, or local WhatsApp doctor groups."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Role List */}
        <div className="lg:col-span-4 space-y-2.5">
          <div className="text-xs font-bold text-slate-600 uppercase tracking-wider px-1 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-teal-700" />
            <span>Select Role from Staff Plan</span>
          </div>
          {staff.map(role => {
            const active = selectedRole?.id === role.id;
            return (
              <button
                key={role.id}
                onClick={() => setSelectedRoleId(role.id)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                  active
                    ? 'bg-teal-50 border-teal-700 ring-1 ring-teal-700'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{role.roleTitle}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    ×{role.recommendedCount}
                  </span>
                </div>
                <div className="text-[11px] text-teal-800 font-mono font-semibold mt-1">
                  {formatINR(role.monthlySalaryEstimate)}/mo • {role.category}
                </div>
              </button>
            );
          })}
        </div>

        {/* JD Preview & Export */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Briefcase className="w-4 h-4 text-teal-700" />
              <span>Ready-to-Post JD: {selectedRole?.roleTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy JD'}</span>
              </button>
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .txt</span>
              </button>
            </div>
          </div>

          <pre className="p-5 text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed bg-white flex-1">
            {generatedJD}
          </pre>
        </div>
      </div>
    </ModulePageShell>
  );
};
