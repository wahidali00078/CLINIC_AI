import React, { useState, useEffect } from 'react';
import { Lock, Printer, Stethoscope, AlertCircle, ArrowLeft } from 'lucide-react';
import { formatINR } from '../../utils/formatters';

interface SharedReportViewerProps {
  token: string;
  onExit: () => void;
}

export const SharedReportViewer: React.FC<SharedReportViewerProps> = ({ token, onExit }) => {
  const [loading, setLoading] = useState(true);
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<any | null>(null);

  const fetchShared = async (pwd?: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/reports/share/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pwd || undefined }),
      });
      const data = await res.json();
      if (res.status === 401 && data.requiresPassword) {
        setRequiresPassword(true);
        if (pwd) setError('Incorrect password. Please try again.');
      } else if (!res.ok) {
        setError(data.error || 'This share link is invalid or has expired.');
      } else {
        setRequiresPassword(false);
        setReport(data.payload);
      }
    } catch {
      setError('Unable to reach server to load shared report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShared();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-teal-700 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">Loading shared feasibility dossier...</p>
        </div>
      </div>
    );
  }

  if (requiresPassword) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 max-w-sm w-full space-y-4">
          <div className="flex items-center gap-2 text-teal-800 font-bold text-sm">
            <Lock className="w-4 h-4" />
            <span>Password-Protected Business Plan</span>
          </div>
          <p className="text-xs text-slate-600">Enter the passcode shared by the clinic planner to view this dossier.</p>
          {error && <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold">{error}</div>}
          <form
            onSubmit={e => {
              e.preventDefault();
              fetchShared(password);
            }}
            className="space-y-3"
          >
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password..."
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50"
            />
            <button type="submit" className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl">
              Unlock View-Only Report
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-md w-full text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">Report Unavailable</h2>
          <p className="text-xs text-slate-600">{error || 'This link may have expired.'}</p>
          <button onClick={onExit} className="px-4 py-2 bg-teal-700 text-white text-xs font-bold rounded-xl">
            Open ClinicAI Home
          </button>
        </div>
      </div>
    );
  }

  const { clinic, costs, revenue, equipment = [], staff = [], legalChecklist = [], narrative } = report;

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 print:bg-white print:p-0">
      <div className="max-w-4xl mx-auto mb-4 flex items-center justify-between gap-3 print:hidden">
        <button onClick={onExit} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-teal-800 bg-white px-3 py-1.5 rounded-xl border border-slate-200">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to ClinicAI</span>
        </button>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
            View-Only Shared Plan
          </span>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold rounded-xl">
            <Printer className="w-3.5 h-3.5" />
            <span>Download as PDF</span>
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 space-y-6 shadow-xs print:border-none print:shadow-none">
        <div className="border-b-2 border-teal-800 pb-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {clinic?.logoUrl ? (
              <img src={clinic.logoUrl} alt={clinic.name} className="w-12 h-12 rounded-xl object-contain border border-slate-200 p-1" />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-teal-700 text-white flex items-center justify-center">
                <Stethoscope className="w-6 h-6" />
              </div>
            )}
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">{clinic?.name}</h1>
              <p className="text-xs text-slate-600">{clinic?.clinicType} • {clinic?.location?.area}, {clinic?.location?.city}, {clinic?.location?.state}</p>
            </div>
          </div>
          <div className="text-right text-[11px] text-slate-500 font-mono">
            <div>Shared Dossier</div>
            <div>{new Date(report.generatedAt || Date.now()).toLocaleDateString('en-IN')}</div>
          </div>
        </div>

        {narrative?.executiveSummary && (
          <p className="text-xs text-slate-700 leading-relaxed">{narrative.executiveSummary}</p>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 font-bold uppercase block">Startup Capital</span>
            <span className="font-bold text-slate-900 font-mono">{formatINR(costs?.totalInitialInvestment || 0)}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 font-bold uppercase block">Monthly OpEx</span>
            <span className="font-bold text-slate-900 font-mono">{formatINR(costs?.totalMonthlyOperatingCost || 0)}</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 font-bold uppercase block">Ramp Break-Even</span>
            <span className="font-bold text-teal-800 font-mono">~{revenue?.estimatedBreakEvenMonths} Months</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-[10px] text-slate-500 font-bold uppercase block">3-Year Net Profit</span>
            <span className="font-bold text-emerald-700 font-mono">{formatINR(revenue?.threeYearProfit || 0, { compact: true })}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <h3 className="font-bold text-slate-900 mb-2">Essential Equipment ({equipment.length})</h3>
            <div className="space-y-1">
              {equipment.slice(0, 6).map((e: any) => (
                <div key={e.id} className="flex justify-between p-2 bg-slate-50 rounded-lg border border-slate-100">
                  <span>{e.name} ({e.quantity})</span>
                  <span className="font-mono font-bold">{formatINR(e.estimatedTotalCost)}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="font-bold text-slate-900 mb-2">Staffing ({staff.length} roles) & Permits ({legalChecklist.length})</h3>
            <div className="space-y-1">
              {staff.map((s: any) => (
                <div key={s.id} className="flex justify-between p-2 bg-slate-50 rounded-lg border border-slate-100">
                  <span>{s.roleTitle} (×{s.recommendedCount})</span>
                  <span className="font-mono font-bold">{formatINR(s.monthlySalaryEstimate * s.recommendedCount)}/mo</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-[11px] text-slate-600">
          <strong>Disclaimer:</strong> Estimates only. Not legal, financial or medical advice.
        </div>
      </div>
    </div>
  );
};
