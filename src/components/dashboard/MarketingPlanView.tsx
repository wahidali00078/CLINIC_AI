import React from 'react';
import { useClinic } from '../../context/ClinicContext';
import { ModulePageShell } from './ModulePageShell';
import { formatINR } from '../../utils/formatters';
import { Check, Megaphone, RefreshCw } from 'lucide-react';

export const MarketingPlanView: React.FC = () => {
  const { marketingChannels, updateMarketingChannel, updateCosts, costs, clinic, addToast } = useClinic();

  const totalMonthlyBudget = marketingChannels.reduce((s, c) => s + (Number(c.monthlyBudget) || 0), 0);
  const totalExpectedLeads = marketingChannels.reduce((s, c) => s + (Number(c.expectedLeadsPerMonth) || 0), 0);
  const avgCostPerLead = totalExpectedLeads > 0 ? Math.round(totalMonthlyBudget / totalExpectedLeads) : 0;

  const toggleChecklistItem = (channelId: string, itemId: string) => {
    const ch = marketingChannels.find(c => c.id === channelId);
    if (!ch) return;
    const nextChecklist = ch.checklist.map(ci => (ci.id === itemId ? { ...ci, done: !ci.done } : ci));
    updateMarketingChannel(channelId, { checklist: nextChecklist });
  };

  const handleSyncToOpEx = async () => {
    await updateCosts(undefined, { marketing: totalMonthlyBudget });
    addToast(`Synced ₹${totalMonthlyBudget.toLocaleString('en-IN')}/mo marketing budget to Monthly OpEx`, 'success');
  };

  return (
    <ModulePageShell
      title="Local Clinic Marketing & Patient Acquisition Plan"
      description={`Hyperlocal launch playbook for ${clinic.name} in ${clinic.location.area}, ${clinic.location.city} covering Google Business Profile, signage, SEO, and doctor referrals.`}
      statusBadge="Active Playbook"
      primaryAction={{
        label: 'Sync Budget to Monthly OpEx',
        icon: <RefreshCw className="w-3.5 h-3.5" />,
        onClick: handleSyncToOpEx,
      }}
      helpTip="Allocate realistic monthly ₹ budgets across Google Business Profile, exterior signage, hyperlocal search ads, and pharmacy tie-ups. Sync directly to your financial model."
      summaryMetrics={[
        { label: 'Total Monthly Marketing', value: formatINR(totalMonthlyBudget), subtext: `Currently in OpEx: ${formatINR(costs.monthlyExpenses.marketing)}`, highlight: true },
        { label: 'Est. Monthly Enquiries', value: `~${totalExpectedLeads} Leads`, subtext: 'Calls, walk-ins & map clicks' },
        { label: 'Blended Cost / Lead', value: formatINR(avgCostPerLead), subtext: 'Healthy OPD benchmark: ₹40–₹120' },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {marketingChannels.map(ch => {
          const doneCount = ch.checklist.filter(i => i.done).length;
          return (
            <div key={ch.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                      {ch.category}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-1.5 flex items-center gap-1.5">
                      <Megaphone className="w-4 h-4 text-teal-700 shrink-0" />
                      <span>{ch.name}</span>
                    </h3>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Monthly Budget</div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="text-xs text-slate-400">₹</span>
                      <input
                        type="number"
                        step={500}
                        min={0}
                        value={ch.monthlyBudget}
                        onChange={e => updateMarketingChannel(ch.id, { monthlyBudget: Math.max(0, Number(e.target.value)) })}
                        className="w-24 px-2 py-1 text-right text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                  <div className="text-[11px] font-bold text-slate-500 flex items-center justify-between">
                    <span>Execution Checklist</span>
                    <span className="text-teal-700">{doneCount}/{ch.checklist.length} done</span>
                  </div>
                  {ch.checklist.map(item => (
                    <div
                      key={item.id}
                      onClick={() => toggleChecklistItem(ch.id, item.id)}
                      className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-50 cursor-pointer text-xs"
                    >
                      <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        item.done ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                      }`}>
                        {item.done && <Check className="w-3 h-3" />}
                      </div>
                      <span className={item.done ? 'line-through text-slate-400' : 'text-slate-700'}>{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>Est. Monthly Enquiries: <strong className="text-slate-800">{ch.expectedLeadsPerMonth}</strong></span>
                <span>Est. CPL: <strong className="font-mono text-teal-800">{formatINR(Math.round(ch.monthlyBudget / Math.max(1, ch.expectedLeadsPerMonth)))}</strong></span>
              </div>
            </div>
          );
        })}
      </div>
    </ModulePageShell>
  );
};
