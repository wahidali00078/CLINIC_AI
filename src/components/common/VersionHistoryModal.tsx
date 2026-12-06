import React, { useState } from 'react';
import { X, History, RotateCcw, BookmarkPlus, Clock } from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { formatINR } from '../../utils/formatters';

interface VersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VersionHistoryModal: React.FC<VersionHistoryModalProps> = ({ isOpen, onClose }) => {
  const { versions, saveVersionSnapshot, restoreVersion, lastSavedAt, clinic } = useClinic();
  const [label, setLabel] = useState('');

  if (!isOpen) return null;

  const handleSave = () => {
    saveVersionSnapshot(label.trim() || undefined);
    setLabel('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Plan Version History</h3>
              <p className="text-xs text-slate-500">
                Last autosaved at {new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={label}
            onChange={e => setLabel(e.target.value)}
            placeholder={`Snapshot label (e.g. "${clinic.name} — Refurbished Option")`}
            className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-teal-600"
          />
          <button
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-xl transition-colors shrink-0"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Save Snapshot</span>
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
          {versions.length === 0 ? (
            <div className="text-center py-10 text-slate-400 space-y-2">
              <Clock className="w-8 h-8 mx-auto opacity-50" />
              <p className="text-xs font-medium text-slate-600">No saved snapshots yet</p>
              <p className="text-[11px]">
                Save a snapshot before testing major rent, equipment, or staffing changes so you can restore anytime.
              </p>
            </div>
          ) : (
            versions.map(v => (
              <div
                key={v.id}
                className="p-3.5 rounded-xl border border-slate-200 hover:border-teal-300 bg-slate-50/50 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">{v.label}</span>
                    <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                      {v.scenario}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap gap-3">
                    <span>Saved {new Date(v.savedAt).toLocaleString()}</span>
                    <span>Capital: <strong>{formatINR(v.totalInitialInvestment)}</strong></span>
                    <span>Break-even: <strong>{v.breakEvenMonths} mo</strong></span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    restoreVersion(v.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-white hover:bg-teal-50 border border-teal-200 rounded-lg transition-colors shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
