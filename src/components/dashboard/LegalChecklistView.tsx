import React, { useState, useMemo } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { LegalChecklistItem, LegalItemStatus } from '../../types';
import {
  AlertCircle,
  ExternalLink,
  Check,
  CalendarRange,
  ListChecks,
  MapPin,
} from 'lucide-react';
import { ModulePageShell } from './ModulePageShell';
import { DataBadge } from '../common/DataBadge';
import { formatINR } from '../../utils/formatters';
import { getAllStates, getCitiesForState } from '../../utils/indiaGeography';

export const LegalChecklistView: React.FC = () => {
  const { legalChecklist, clinic, updateLegalItem, regenerateLegalForState, setActiveView } = useClinic();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'checklist' | 'gantt'>('checklist');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [tempNotes, setTempNotes] = useState<string>('');

  const [selectedState, setSelectedState] = useState<string>(clinic.location.state || 'Rajasthan');
  const [selectedCity, setSelectedCity] = useState<string>(clinic.location.city || 'Jaipur');

  const citiesInSelectedState = useMemo(() => getCitiesForState(selectedState), [selectedState]);

  const completedCount = legalChecklist.filter(item => item.status === 'Completed').length;
  const inProgressCount = legalChecklist.filter(item => item.status === 'In Progress').length;
  const totalItems = legalChecklist.length || 1;
  const compliancePercent = Math.round((completedCount / totalItems) * 100);
  const totalGovtFees = legalChecklist.reduce((s, item) => s + (item.estimatedGovtFee || 0), 0);
  const maxTimelineWeeks = Math.max(
    10,
    ...legalChecklist.map(i => (i.startWeek || 1) + (i.durationWeeks || 2) - 1)
  );

  const categories = [
    'All',
    'Clinic registration',
    'Local permissions',
    'Medical council',
    'Tax and business',
    'Bio-medical & Fire',
  ];

  const filteredItems = legalChecklist.filter(item => {
    return selectedCategory === 'All' || item.category === selectedCategory;
  });

  const handleStateChange = (st: string) => {
    setSelectedState(st);
    const list = getCitiesForState(st);
    const nextCity = list[0]?.name || selectedCity;
    setSelectedCity(nextCity);
    regenerateLegalForState(st, nextCity);
  };

  const handleCityChange = (ct: string) => {
    setSelectedCity(ct);
    regenerateLegalForState(selectedState, ct);
  };

  const handleStatusChange = async (id: string, status: LegalItemStatus) => {
    await updateLegalItem(id, { status });
  };

  const handleStartEditNotes = (item: LegalChecklistItem) => {
    setEditingNotesId(item.id);
    setTempNotes(item.notes || '');
  };

  const handleSaveNotes = async (id: string) => {
    await updateLegalItem(id, { notes: tempNotes });
    setEditingNotesId(null);
  };

  const sortedForGantt = useMemo(
    () => [...legalChecklist].sort((a, b) => (a.startWeek || 1) - (b.startWeek || 1)),
    [legalChecklist]
  );

  return (
    <ModulePageShell
      stepNumber={6}
      totalSteps={8}
      title={`State Permits & Healthcare Compliance (${clinic.location.state})`}
      description={`State-specific approvals for ${clinic.clinicType} in ${clinic.location.city}, ${clinic.location.state} with government fee estimates, portals, and Gantt sequencing.`}
      statusBadge={compliancePercent === 100 ? 'Completed' : 'In Progress'}
      primaryActionLabel="Save & Continue to Revenue Forecast"
      onPrimaryAction={() => setActiveView('revenue')}
      secondaryActionLabel="Back to Startup Budget"
      onSecondaryAction={() => setActiveView('costs')}
      summaryMetrics={[
        {
          label: 'Compliance Progress',
          value: `${compliancePercent}%`,
          subtext: `${completedCount} of ${legalChecklist.length} approvals secured`,
        },
        {
          label: 'Est. Govt Filing Fees',
          value: formatINR(totalGovtFees),
          subtext: 'Excludes optional consultant fees',
        },
        {
          label: 'Approval Sequencing',
          value: `~${maxTimelineWeeks} Weeks`,
          subtext: 'Parallel critical path to opening',
        },
        {
          label: 'In-Flight Applications',
          value: `${inProgressCount}`,
          subtext: `${legalChecklist.length - completedCount - inProgressCount} not started`,
        },
      ]}
    >
      {/* State & City Selector + Checklist/Gantt View Toggle */}
      <div className="mb-5 p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <MapPin className="w-4 h-4 text-teal-700 shrink-0" />
          <span className="font-bold text-slate-700">Regulatory Jurisdiction:</span>
          <select
            value={selectedState}
            onChange={e => handleStateChange(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 font-bold text-slate-900 text-xs cursor-pointer"
          >
            {getAllStates().map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          <select
            value={selectedCity}
            onChange={e => handleCityChange(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-teal-200 bg-teal-50/50 font-bold text-teal-900 text-xs cursor-pointer"
          >
            {citiesInSelectedState.map(c => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </select>
          <DataBadge type="benchmark" size="xs" lastUpdated={legalChecklist[0]?.lastUpdated} />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start md:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('checklist')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              viewMode === 'checklist' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5 text-teal-700" />
            <span>Checklist View</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('gantt')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              viewMode === 'gantt' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5 text-teal-700" />
            <span>Gantt Timeline</span>
          </button>
        </div>
      </div>

      {/* Statutory Advisory Banner */}
      <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 flex items-start gap-3 mb-5">
        <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-bold block text-sm mb-0.5 text-amber-900">
            Statutory Advisory ({clinic.location.city}, {clinic.location.state}):
          </span>
          Estimates only. Not legal advice. Clinical Establishment Act, Pollution Control Board (BMW), and Fire NOC rules vary by municipal zone — verify directly with local authorities before finalizing lease deposits.
        </div>
      </div>

      {/* GANTT TIMELINE VIEW */}
      {viewMode === 'gantt' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Approval Sequencing Gantt Chart (Weeks 1 – {maxTimelineWeeks})</h3>
              <p className="text-xs text-slate-500">
                Start Week 1 approvals (Business Entity, CBWTF Bio-Medical Waste tie-up, Medical Council verification) first — CEA & Fire NOC depend on them.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" /> Completed</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> In Progress</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-teal-700" /> Start First / Planned</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[680px] space-y-2.5">
              {/* Week Header */}
              <div className="grid grid-cols-12 gap-1 text-[10px] font-bold text-slate-400 uppercase pb-1 border-b border-slate-100">
                <div className="col-span-4">Permit / Registration</div>
                <div className="col-span-8 grid" style={{ gridTemplateColumns: `repeat(${maxTimelineWeeks}, minmax(0, 1fr))` }}>
                  {Array.from({ length: maxTimelineWeeks }, (_, i) => (
                    <div key={i} className="text-center border-l border-slate-100">W{i + 1}</div>
                  ))}
                </div>
              </div>

              {sortedForGantt.map(item => {
                const start = Math.max(1, item.startWeek || 1);
                const dur = Math.max(1, item.durationWeeks || 2);
                const barColor =
                  item.status === 'Completed'
                    ? 'bg-emerald-600'
                    : item.status === 'In Progress'
                    ? 'bg-amber-500'
                    : start === 1
                    ? 'bg-teal-700'
                    : 'bg-slate-600';

                return (
                  <div key={item.id} className="grid grid-cols-12 gap-1 items-center text-xs py-1">
                    <div className="col-span-4 pr-2">
                      <div className="font-bold text-slate-900 truncate" title={item.name}>{item.name}</div>
                      <div className="text-[10px] text-slate-500">
                        W{start}–W{start + dur - 1} • {item.estimatedDays}d • {item.estimatedGovtFee ? formatINR(item.estimatedGovtFee) : 'Nominal'}
                      </div>
                    </div>
                    <div
                      className="col-span-8 grid relative h-7 bg-slate-50 rounded-lg border border-slate-100 items-center"
                      style={{ gridTemplateColumns: `repeat(${maxTimelineWeeks}, minmax(0, 1fr))` }}
                    >
                      <div
                        className={`h-5 rounded-md ${barColor} text-white text-[10px] font-bold flex items-center justify-center px-1.5 shadow-2xs truncate mx-0.5`}
                        style={{ gridColumn: `${start} / span ${Math.min(dur, maxTimelineWeeks - start + 1)}` }}
                        title={`${item.name}: Start Week ${start}, ~${item.estimatedDays} days`}
                      >
                        {start === 1 ? 'Start First' : `${item.estimatedDays}d`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* CHECKLIST VIEW */}
      {viewMode === 'checklist' && (
        <>
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-4">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-teal-700 text-white'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredItems.map(item => {
              const isDone = item.status === 'Completed';
              const isInProgress = item.status === 'In Progress';

              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border transition-all ${
                    isDone
                      ? 'bg-emerald-50/30 border-emerald-200'
                      : isInProgress
                      ? 'bg-amber-50/30 border-amber-200'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <button
                        onClick={() => handleStatusChange(item.id, isDone ? 'Not Started' : 'Completed')}
                        className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                          isDone ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isDone && <Check className="w-3.5 h-3.5" />}
                      </button>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900">{item.name}</h3>
                          <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                            {item.category}
                          </span>
                          {item.isMandatory && (
                            <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                              Mandatory
                            </span>
                          )}
                          {(item.startWeek || 1) === 1 && (
                            <span className="text-[10px] font-bold text-teal-800 bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded">
                              Start Week 1
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.description}</p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px] text-slate-600">
                          <span><strong>Authority:</strong> {item.issuingAuthority}</span>
                          <span>•</span>
                          <span><strong>Timeline:</strong> ~{item.estimatedDays} days (W{item.startWeek || 1}–W{(item.startWeek || 1) + (item.durationWeeks || 2) - 1})</span>
                          <span>•</span>
                          <span><strong>Est. Fee:</strong> {item.estimatedGovtFee ? formatINR(item.estimatedGovtFee) : 'Nominal / Nil'}</span>
                        </div>

                        {item.whereToApply && (
                          <div className="mt-1.5 flex items-center gap-2 flex-wrap text-[11px]">
                            <span className="text-slate-600">
                              <strong>Where to apply:</strong> {item.whereToApply}
                            </span>
                            {item.officialSourceUrl && (
                              <a
                                href={item.officialSourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-teal-700 hover:underline font-bold"
                              >
                                <span>Official Portal</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-start lg:self-center">
                      {(['Not Started', 'In Progress', 'Completed'] as LegalItemStatus[]).map(status => (
                        <button
                          key={status}
                          onClick={() => handleStatusChange(item.id, status)}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-all ${
                            item.status === status
                              ? status === 'Completed'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : status === 'In Progress'
                                ? 'bg-amber-500 text-white border-amber-500'
                                : 'bg-slate-700 text-white border-slate-700'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  {editingNotesId === item.id ? (
                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2">
                      <input
                        type="text"
                        value={tempNotes}
                        onChange={e => setTempNotes(e.target.value)}
                        placeholder="Add application number or officer remarks..."
                        className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                      <button onClick={() => handleSaveNotes(item.id)} className="px-3 py-1.5 bg-teal-700 text-white text-xs font-semibold rounded-lg">Save</button>
                      <button onClick={() => setEditingNotesId(null)} className="px-3 py-1.5 text-slate-500 text-xs">Cancel</button>
                    </div>
                  ) : (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="truncate">{item.notes ? `Note: ${item.notes}` : 'No filing reference added yet'}</span>
                      <button onClick={() => handleStartEditNotes(item)} className="text-teal-700 hover:underline font-medium shrink-0 ml-2">
                        {item.notes ? 'Edit note' : '+ Add note'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </ModulePageShell>
  );
};
