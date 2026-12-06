import React, { useState } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { LaunchTask } from '../../types';
import { ModulePageShell } from './ModulePageShell';
import { Check, Plus, CalendarCheck, User } from 'lucide-react';

export const LaunchChecklistView: React.FC = () => {
  const { launchTasks, toggleLaunchTask, addLaunchTask, clinic } = useClinic();
  const [ownerFilter, setOwnerFilter] = useState<string>('All');
  const [newTitle, setNewTitle] = useState('');
  const [newPhase, setNewPhase] = useState<LaunchTask['phase']>('Days 1-30: Foundation & Permits');
  const [newOwner, setNewOwner] = useState<LaunchTask['owner']>('Doctor');

  const phases: LaunchTask['phase'][] = [
    'Days 1-30: Foundation & Permits',
    'Days 31-60: Fitout & Equipment',
    'Days 61-90: Hiring & Launch',
  ];

  const owners = ['All', 'Doctor', 'CA / Legal', 'Contractor', 'Clinic Manager'];

  const completed = launchTasks.filter(t => t.completed).length;
  const pct = Math.round((completed / (launchTasks.length || 1)) * 100);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addLaunchTask({
      dayRange: newPhase.startsWith('Days 1') ? 'Days 1–30' : newPhase.startsWith('Days 31') ? 'Days 31–60' : 'Days 61–90',
      phase: newPhase,
      title: newTitle.trim(),
      owner: newOwner,
      completed: false,
      priority: 'Standard',
    });
    setNewTitle('');
  };

  return (
    <ModulePageShell
      title="90-Day Pre-Launch Execution Checklist"
      description={`Step-by-step opening roadmap for ${clinic.name} in ${clinic.location.city} covering lease, permits, interior fit-out, hiring, and launch day.`}
      statusBadge={`${pct}% Ready`}
      helpTip="Track every operational task needed to open your clinic within 90 days. Filter by responsible owner (Doctor, CA/Legal, Contractor, Clinic Manager)."
      summaryMetrics={[
        { label: 'Overall Readiness', value: `${pct}%`, subtext: `${completed} of ${launchTasks.length} tasks done`, highlight: true },
        { label: 'Critical Tasks Remaining', value: `${launchTasks.filter(t => !t.completed && t.priority === 'Critical').length}`, subtext: 'Must finish before opening' },
        { label: 'Target Launch Window', value: '90 Days', subtext: '3 structured execution phases' },
      ]}
    >
      {/* Progress Bar & Owner Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs mb-5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-800 flex items-center gap-1.5">
            <CalendarCheck className="w-4 h-4 text-teal-700" />
            <span>Pre-Launch Countdown Progress</span>
          </span>
          <span className="font-mono font-bold text-teal-800">{completed}/{launchTasks.length} ({pct}%)</span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-teal-700 rounded-full transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          <span className="text-[11px] font-bold text-slate-500 mr-1">Filter by Owner:</span>
          {owners.map(o => (
            <button
              key={o}
              onClick={() => setOwnerFilter(o)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                ownerFilter === o ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {o}
            </button>
          ))}
        </div>
      </div>

      {/* Add Custom Task */}
      <form onSubmit={handleAddTask} className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs mb-6 flex flex-col sm:flex-row gap-2 text-xs">
        <input
          type="text"
          value={newTitle}
          onChange={e => setNewTitle(e.target.value)}
          placeholder="Add custom pre-launch milestone (e.g. Install CCTV & waiting room TV)..."
          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
        />
        <select value={newPhase} onChange={e => setNewPhase(e.target.value as LaunchTask['phase'])} className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold">
          {phases.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={newOwner} onChange={e => setNewOwner(e.target.value as LaunchTask['owner'])} className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold">
          {owners.filter(o => o !== 'All').map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <button type="submit" className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl inline-flex items-center justify-center gap-1 shrink-0">
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </form>

      {/* Phases */}
      <div className="space-y-5">
        {phases.map(phase => {
          const items = launchTasks.filter(t => t.phase === phase && (ownerFilter === 'All' || t.owner === ownerFilter));
          const phaseDone = items.filter(t => t.completed).length;
          return (
            <div key={phase} className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">{phase}</h3>
                <span className="text-xs font-bold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
                  {phaseDone}/{items.length} done
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {items.length === 0 ? (
                  <div className="p-4 text-xs text-slate-400 text-center">No tasks for this owner in this phase.</div>
                ) : (
                  items.map(task => (
                    <div
                      key={task.id}
                      onClick={() => toggleLaunchTask(task.id)}
                      className={`p-3.5 flex items-start justify-between gap-3 cursor-pointer hover:bg-slate-50/70 transition-colors ${
                        task.completed ? 'bg-emerald-50/20' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          task.completed ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                        }`}>
                          {task.completed && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <div>
                          <div className={`text-xs font-bold ${task.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                            {task.title}
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                            <span className="font-mono font-semibold text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded">{task.dayRange}</span>
                            <span className="inline-flex items-center gap-1"><User className="w-3 h-3" /> {task.owner}</span>
                          </div>
                        </div>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        task.priority === 'Critical' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {task.priority}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ModulePageShell>
  );
};
