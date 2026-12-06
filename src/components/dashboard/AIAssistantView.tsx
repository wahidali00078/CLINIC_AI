import React, { useState, useRef, useEffect } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { CopilotAction } from '../../types';
import {
  Sparkles,
  Send,
  Bot,
  User,
  AlertCircle,
  RotateCcw,
  BookOpen,
  Zap,
  Check,
  ShieldAlert,
} from 'lucide-react';
import { formatINR } from '../../utils/formatters';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  citations?: string[];
  actions?: CopilotAction[];
  timestamp: string;
}

export const AIAssistantView: React.FC = () => {
  const {
    clinic,
    costs,
    revenue,
    equipment,
    staff,
    legalChecklist,
    locationAnalysis,
    scenario,
    executeCopilotAction,
    runAIPlanReview,
    setIsFloatingAIAssistantOpen,
  } = useClinic();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'ai',
      text: `Hello Doctor! I am your RAG **Clinic Copilot** grounded in **${clinic.name}** (${clinic.location.area}, ${clinic.location.city}, ${clinic.location.state}).

Live plan parameters synced:
• Speciality & Scenario: ${clinic.clinicType} (${scenario.toUpperCase()})
• Total Startup Capital (incl. ${costs.workingCapitalMonths}m Working Capital Reserve): ${formatINR(costs.totalInitialInvestment)}
• Monthly OpEx: ${formatINR(costs.totalMonthlyOperatingCost)} | Steady Revenue: ${formatINR(revenue.monthlyRevenue)}
• Ramp-Adjusted Break-Even: ~${revenue.estimatedBreakEvenMonths >= 99 ? '36+' : revenue.estimatedBreakEvenMonths} months (3-Yr Net Profit: ${formatINR(revenue.threeYearProfit)})

Ask any question about reducing CapEx, checking rent ratios, sequencing ${clinic.location.state} permits, or stress-testing patient ramp-up!`,
      citations: ['Clinic Profile', 'Startup Budget', 'Revenue Forecast'],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [appliedActionIds, setAppliedActionIds] = useState<Record<string, boolean>>({});
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const suggestedChips = [
    `How can I bring my ${formatINR(costs.totalInitialInvestment, { compact: true })} startup capital down?`,
    'Review my rent-to-revenue ratio and suggest improvements',
    `Which ${clinic.location.state} permits should I file first?`,
    'What happens if my Month 1 ramp-up is slower than expected?',
    'Evaluate my staffing roster & consultation fee',
  ];

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || isTyping) return;

    setMessages(prev => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        sender: 'user',
        text: query,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setInputMessage('');
    setIsTyping(true);

    try {
      const res = await fetch(`/api/clinics/${clinic.id}/ai/assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          context: { clinic, costs, revenue, equipment, staff, legalChecklist, locationAnalysis, scenario },
        }),
      });
      if (!res.ok) throw new Error('API failed');
      const data = await res.json();
      setMessages(prev => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: data.reply || 'Plan analysis complete.',
          citations: Array.isArray(data.citations) ? data.citations : [],
          actions: Array.isArray(data.actions) ? data.actions : [],
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: `Grounded in ${clinic.name}: Your startup capital of ${formatINR(costs.totalInitialInvestment)} includes ${formatINR(costs.initialCapital.workingCapitalReserve)} working capital. Consider switching non-critical equipment to OEM-certified refurbished to save ~35–40% on Day-1 medical equipment.`,
          citations: ['Startup Budget', 'Equipment Planner'],
          actions: [
            {
              id: `act-${Date.now()}`,
              label: 'Switch equipment to Refurbished',
              description: 'Reduces upfront medical equipment CapEx by ~40%',
              actionType: 'switch_refurbished_equipment',
            },
          ],
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleApplyAction = (act: CopilotAction) => {
    executeCopilotAction(act);
    setAppliedActionIds(prev => ({ ...prev, [act.id]: true }));
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
              RAG Copilot
            </span>
            <span className="text-xs text-slate-500 font-medium">Grounded in your live {clinic.name} numbers</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">AI Clinic Setup Copilot</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Answers strictly from your saved plan data, cites assumptions used, and offers 1-click optimizations.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => runAIPlanReview()}
            className="px-3 py-1.5 text-xs text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl flex items-center gap-1.5 font-bold"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
            <span>AI Plan Risk Review</span>
          </button>
          <button
            onClick={() => setIsFloatingAIAssistantOpen(true)}
            className="px-3 py-1.5 text-xs text-white bg-teal-700 hover:bg-teal-800 rounded-xl flex items-center gap-1.5 font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Floating Mode</span>
          </button>
          <button
            onClick={() => setMessages(messages.slice(0, 1))}
            className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 border border-slate-200 rounded-xl hover:bg-slate-50 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col h-[580px] overflow-hidden">
        <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-slate-50/50">
          {messages.map(msg => {
            const isAI = msg.sender === 'ai';
            return (
              <div key={msg.id} className={`flex gap-3 max-w-3xl ${isAI ? 'mr-auto' : 'ml-auto flex-row-reverse'}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isAI ? 'bg-teal-700 text-white' : 'bg-slate-900 text-white'}`}>
                  {isAI ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                </div>
                <div className={`p-4 rounded-2xl text-xs leading-relaxed ${isAI ? 'bg-white border border-slate-200 text-slate-800 shadow-2xs' : 'bg-teal-700 text-white'}`}>
                  <div className="whitespace-pre-line">{msg.text}</div>

                  {isAI && msg.citations && msg.citations.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-100 flex items-center gap-1.5 flex-wrap">
                      <BookOpen className="w-3.5 h-3.5 text-teal-700" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Sources cited:</span>
                      {msg.citations.map((c, i) => (
                        <span key={i} className="text-[10px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                          {c}
                        </span>
                      ))}
                    </div>
                  )}

                  {isAI && msg.actions && msg.actions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {msg.actions.map(act => {
                        const applied = appliedActionIds[act.id];
                        return (
                          <button
                            key={act.id}
                            type="button"
                            disabled={applied}
                            onClick={() => handleApplyAction(act)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                              applied
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-teal-700 hover:bg-teal-800 text-white border-teal-700'
                            }`}
                          >
                            {applied ? <Check className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
                            <span>{applied ? `Applied: ${act.label}` : act.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className={`text-[10px] mt-2 ${isAI ? 'text-slate-400' : 'text-teal-100'}`}>{msg.timestamp}</div>
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="flex gap-3 max-w-lg mr-auto">
              <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-xs text-slate-500">
                Analyzing your live clinic data...
              </div>
            </div>
          )}
          <div ref={chatBottomRef} />
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-bold text-slate-400 uppercase shrink-0 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-teal-700" /> Quick:
          </span>
          {suggestedChips.map((chip, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(chip)}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white hover:bg-teal-50 border border-slate-200 rounded-lg whitespace-nowrap hover:border-teal-300 shrink-0"
            >
              {chip}
            </button>
          ))}
        </div>

        <div className="p-3 bg-white border-t border-slate-200">
          <form onSubmit={e => { e.preventDefault(); handleSendMessage(); }} className="flex items-center gap-2">
            <input
              type="text"
              value={inputMessage}
              onChange={e => setInputMessage(e.target.value)}
              placeholder="Ask about CapEx savings, break-even, staffing, or state licenses..."
              className="flex-1 px-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:ring-1 focus:ring-teal-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isTyping || !inputMessage.trim()}
              className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-semibold text-xs rounded-xl flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Ask Copilot</span>
            </button>
          </form>
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <span>Estimates only. Not legal, financial or medical advice. Verify regulatory filings and loan terms with qualified professionals.</span>
      </div>
    </div>
  );
};
