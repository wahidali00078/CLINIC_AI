import React, { useEffect } from 'react';
import { X, ShieldAlert, CheckCircle2, Sparkles, ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';

interface AIPlanReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AIPlanReviewModal: React.FC<AIPlanReviewModalProps> = ({ isOpen, onClose }) => {
  const {
    aiPlanReview,
    isReviewLoading,
    runAIPlanReview,
    executeCopilotAction,
    setActiveView,
  } = useClinic();

  useEffect(() => {
    if (isOpen && !aiPlanReview && !isReviewLoading) {
      runAIPlanReview();
    }
  }, [isOpen, aiPlanReview, isReviewLoading, runAIPlanReview]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">AI Plan Review & Risk Audit</h3>
              <p className="text-xs text-slate-500">
                Automated stress-test across capital, rent ratio, ramp-up, and statutory permits
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => runAIPlanReview()}
              disabled={isReviewLoading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isReviewLoading ? 'animate-spin' : ''}`} />
              <span>Re-run</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {isReviewLoading || !aiPlanReview ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-teal-700 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">Auditing your clinic financials, ramp-up & licenses...</p>
            </div>
          ) : (
            <>
              {/* Score Header */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        aiPlanReview.riskLevel === 'Low Risk'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : aiPlanReview.riskLevel === 'Moderate Risk'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {aiPlanReview.riskLevel}
                    </span>
                    <span className="text-xs text-slate-400">
                      Risk Score: {aiPlanReview.riskScore}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed max-w-lg">
                    {aiPlanReview.summary}
                  </p>
                </div>
                <div className="shrink-0 text-right bg-white/10 rounded-xl px-4 py-2.5">
                  <div className="text-[10px] uppercase tracking-wider text-slate-300 font-semibold">Readiness</div>
                  <div className="text-2xl font-extrabold text-teal-300">{aiPlanReview.healthScore}<span className="text-sm text-slate-400">/100</span></div>
                </div>
              </div>

              {/* Top 5 Risks */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Top {aiPlanReview.risks.length} Identified Risks & Actionable Fixes
                </h4>
                {aiPlanReview.risks.map((risk, idx) => (
                  <div
                    key={risk.id}
                    className="p-4 rounded-xl border border-slate-200 bg-white space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <h5 className="text-sm font-bold text-slate-900">{risk.title}</h5>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                            risk.severity === 'High'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : risk.severity === 'Medium'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {risk.severity} Risk
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded shrink-0">
                        {risk.stage}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{risk.detail}</p>

                    <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-start gap-1.5 text-xs text-teal-900">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                        <span><strong>Fix:</strong> {risk.fix}</span>
                      </div>
                      {risk.actionType && risk.actionLabel && (
                        <button
                          onClick={() => {
                            if (risk.actionType === 'open_stage') {
                              setActiveView('legal');
                              onClose();
                            } else {
                              executeCopilotAction({
                                id: risk.id,
                                label: risk.actionLabel!,
                                description: risk.fix,
                                actionType: risk.actionType!,
                              });
                              setTimeout(() => runAIPlanReview(), 250);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-semibold rounded-lg transition-colors shrink-0"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>{risk.actionLabel}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 text-[11px] text-slate-500 flex items-center justify-between">
          <span>Estimates only. Not legal, financial or medical advice.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
