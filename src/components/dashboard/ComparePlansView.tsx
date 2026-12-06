import React, { useState, useMemo } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { ClinicType } from '../../types';
import { CLINIC_TYPES } from '../../utils/clinicDefaults';
import { formatINR } from '../../utils/formatters';
import { ModulePageShell } from './ModulePageShell';
import { GitCompare, Plus, CheckCircle2, Trophy, X } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export const ComparePlansView: React.FC = () => {
  const { clinics, clinicBundles, clinic, createNewClinicPlan, switchClinic, setActiveView } = useClinic();
  const [planAId, setPlanAId] = useState<string>(clinics[0]?.id || clinic.id);
  const [planBId, setPlanBId] = useState<string>(clinics[1]?.id || clinics[0]?.id || clinic.id);

  // Quick Add Plan Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<ClinicType>('Dental Clinic');
  const [newCity, setNewCity] = useState('Bengaluru');
  const [newState, setNewState] = useState('Karnataka');
  const [newArea, setNewArea] = useState('Indiranagar');

  const bundleA = clinicBundles[planAId] || Object.values(clinicBundles)[0];
  const bundleB = clinicBundles[planBId] || Object.values(clinicBundles)[1] || bundleA;

  const comparisonChartData = useMemo(() => {
    if (!bundleA || !bundleB) return [];
    return [
      {
        metric: 'Startup Capital',
        [bundleA.clinic.name.slice(0, 18)]: bundleA.costs.totalInitialInvestment,
        [bundleB.clinic.name.slice(0, 18)]: bundleB.costs.totalInitialInvestment,
      },
      {
        metric: 'Annual Revenue',
        [bundleA.clinic.name.slice(0, 18)]: bundleA.revenue.annualRevenue,
        [bundleB.clinic.name.slice(0, 18)]: bundleB.revenue.annualRevenue,
      },
      {
        metric: '3-Yr Net Profit',
        [bundleA.clinic.name.slice(0, 18)]: Math.max(0, bundleA.revenue.threeYearProfit),
        [bundleB.clinic.name.slice(0, 18)]: Math.max(0, bundleB.revenue.threeYearProfit),
      },
    ];
  }, [bundleA, bundleB]);

  const handleCreateComparisonPlan = (e: React.FormEvent) => {
    e.preventDefault();
    createNewClinicPlan({
      name: newName.trim() || `${newCity} ${newType}`,
      clinicType: newType,
      location: {
        ...clinic.location,
        city: newCity,
        state: newState,
        area: newArea,
      },
    });
    setShowAddModal(false);
    setNewName('');
  };

  if (!bundleA || !bundleB) return null;

  const keyA = bundleA.clinic.name.slice(0, 18);
  const keyB = bundleB.clinic.name.slice(0, 18);

  const rows = [
    {
      label: 'Speciality & City',
      valA: `${bundleA.clinic.clinicType} • ${bundleA.clinic.location.city}`,
      valB: `${bundleB.clinic.clinicType} • ${bundleB.clinic.location.city}`,
      winner: null,
    },
    {
      label: 'Total Startup Capital (incl. Reserve)',
      valA: formatINR(bundleA.costs.totalInitialInvestment),
      valB: formatINR(bundleB.costs.totalInitialInvestment),
      winner: bundleA.costs.totalInitialInvestment < bundleB.costs.totalInitialInvestment ? 'A' : bundleB.costs.totalInitialInvestment < bundleA.costs.totalInitialInvestment ? 'B' : null,
    },
    {
      label: 'Monthly Operating Cost (OpEx)',
      valA: `${formatINR(bundleA.costs.totalMonthlyOperatingCost)}/mo`,
      valB: `${formatINR(bundleB.costs.totalMonthlyOperatingCost)}/mo`,
      winner: bundleA.costs.totalMonthlyOperatingCost < bundleB.costs.totalMonthlyOperatingCost ? 'A' : bundleB.costs.totalMonthlyOperatingCost < bundleA.costs.totalMonthlyOperatingCost ? 'B' : null,
    },
    {
      label: 'Steady Monthly Revenue',
      valA: `${formatINR(bundleA.revenue.monthlyRevenue)}/mo`,
      valB: `${formatINR(bundleB.revenue.monthlyRevenue)}/mo`,
      winner: bundleA.revenue.monthlyRevenue > bundleB.revenue.monthlyRevenue ? 'A' : bundleB.revenue.monthlyRevenue > bundleA.revenue.monthlyRevenue ? 'B' : null,
    },
    {
      label: 'Ramp-Adjusted Break-Even',
      valA: `~${bundleA.revenue.estimatedBreakEvenMonths >= 99 ? '36+' : bundleA.revenue.estimatedBreakEvenMonths} Months`,
      valB: `~${bundleB.revenue.estimatedBreakEvenMonths >= 99 ? '36+' : bundleB.revenue.estimatedBreakEvenMonths} Months`,
      winner: bundleA.revenue.estimatedBreakEvenMonths < bundleB.revenue.estimatedBreakEvenMonths ? 'A' : bundleB.revenue.estimatedBreakEvenMonths < bundleA.revenue.estimatedBreakEvenMonths ? 'B' : null,
    },
    {
      label: '3-Year Cumulative Net Profit',
      valA: formatINR(bundleA.revenue.threeYearProfit),
      valB: formatINR(bundleB.revenue.threeYearProfit),
      winner: bundleA.revenue.threeYearProfit > bundleB.revenue.threeYearProfit ? 'A' : bundleB.revenue.threeYearProfit > bundleA.revenue.threeYearProfit ? 'B' : null,
    },
    {
      label: '3-Year Capital ROI %',
      valA: `${bundleA.revenue.threeYearRoiPercent}%`,
      valB: `${bundleB.revenue.threeYearRoiPercent}%`,
      winner: bundleA.revenue.threeYearRoiPercent > bundleB.revenue.threeYearRoiPercent ? 'A' : bundleB.revenue.threeYearRoiPercent > bundleA.revenue.threeYearRoiPercent ? 'B' : null,
    },
    {
      label: 'Location Viability Score',
      valA: `${bundleA.locationAnalysis.overallScore}/100`,
      valB: `${bundleB.locationAnalysis.overallScore}/100`,
      winner: bundleA.locationAnalysis.overallScore > bundleB.locationAnalysis.overallScore ? 'A' : bundleB.locationAnalysis.overallScore > bundleA.locationAnalysis.overallScore ? 'B' : null,
    },
  ];

  return (
    <ModulePageShell
      title="Compare Clinic Plans & Locations Side by Side"
      description="Evaluate two clinic concepts, specialities, or cities across total startup capital, ramp-adjusted break-even, and 3-year cumulative profit."
      statusBadge={`${clinics.length} Plans Saved`}
      primaryAction={{
        label: 'New Clinic Plan',
        icon: <Plus className="w-3.5 h-3.5" />,
        onClick: () => setShowAddModal(true),
      }}
      helpTip="Compare two saved clinic blueprints side by side. Ideal for doctors weighing two cities/localities or consultants comparing multiple client proposals."
    >
      {/* Plan Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-2xl border-2 border-teal-600/40 p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-teal-800 uppercase tracking-wider">Plan A (Baseline)</span>
            <button
              onClick={() => { switchClinic(bundleA.clinic.id); setActiveView('dashboard'); }}
              className="text-[11px] font-bold text-teal-700 hover:underline"
            >
              Open Plan A →
            </button>
          </div>
          <select
            value={bundleA.clinic.id}
            onChange={e => setPlanAId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900"
          >
            {clinics.map(c => (
              <option key={c.id} value={c.id}>{c.name} ({c.clinicType} — {c.location.city})</option>
            ))}
          </select>
        </div>

        <div className="bg-white rounded-2xl border-2 border-slate-300 p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 uppercase tracking-wider">Plan B (Challenger)</span>
            <button
              onClick={() => { switchClinic(bundleB.clinic.id); setActiveView('dashboard'); }}
              className="text-[11px] font-bold text-teal-700 hover:underline"
            >
              Open Plan B →
            </button>
          </div>
          <select
            value={bundleB.clinic.id}
            onChange={e => setPlanBId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900"
          >
            {clinics.map(c => (
              <option key={c.id} value={c.id}>{c.name} ({c.clinicType} — {c.location.city})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Side-by-Side Comparison Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto mb-6">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
            <tr>
              <th className="py-3.5 px-4">Evaluation Metric</th>
              <th className="py-3.5 px-4 text-teal-900">{bundleA.clinic.name}</th>
              <th className="py-3.5 px-4 text-slate-900">{bundleB.clinic.name}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(r => (
              <tr key={r.label} className="hover:bg-slate-50/60">
                <td className="py-3 px-4 font-semibold text-slate-700">{r.label}</td>
                <td className={`py-3 px-4 font-mono font-bold ${r.winner === 'A' ? 'text-emerald-700 bg-emerald-50/40' : 'text-slate-900'}`}>
                  <span className="inline-flex items-center gap-1.5">
                    <span>{r.valA}</span>
                    {r.winner === 'A' && <Trophy className="w-3.5 h-3.5 text-emerald-600" />}
                  </span>
                </td>
                <td className={`py-3 px-4 font-mono font-bold ${r.winner === 'B' ? 'text-emerald-700 bg-emerald-50/40' : 'text-slate-900'}`}>
                  <span className="inline-flex items-center gap-1.5">
                    <span>{r.valB}</span>
                    {r.winner === 'B' && <Trophy className="w-3.5 h-3.5 text-emerald-600" />}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Visual Bar Chart Comparison */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <GitCompare className="w-4 h-4 text-teal-700" />
          <h3 className="text-sm font-bold text-slate-900">Capital vs Revenue vs 3-Year Profit Comparison</h3>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonChartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tickFormatter={v => `₹${(v / 100000).toFixed(0)}L`} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip formatter={(val: number) => [formatINR(val), '']} />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey={keyA} fill="#0f766e" radius={[6, 6, 0, 0]} />
              {keyA !== keyB && <Bar dataKey={keyB} fill="#475569" radius={[6, 6, 0, 0]} />}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Add Plan Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Create Comparison Clinic Plan</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleCreateComparisonPlan} className="space-y-3.5 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Clinic Name</label>
                <input type="text" required value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. HealthPulse Bengaluru Clinic" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Speciality Template</label>
                <select value={newType} onChange={e => setNewType(e.target.value as ClinicType)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold">
                  {CLINIC_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">City</label>
                  <input type="text" required value={newCity} onChange={e => setNewCity(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">State</label>
                  <input type="text" required value={newState} onChange={e => setNewState(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Locality / Area</label>
                <input type="text" required value={newArea} onChange={e => setNewArea(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 font-semibold text-slate-600">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl">Create Plan</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ModulePageShell>
  );
};
