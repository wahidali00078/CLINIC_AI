import React, { useState, useRef, useEffect } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { CopilotAction } from '../../types';
import {
  Sparkles,
  Bot,
  User,
  Send,
  RotateCcw,
  Minus,
  X,
  Copy,
  Check,
  Zap,
  BookOpen,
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

export const FloatingAIAssistant: React.FC = () => {
  const {
    clinic,
    costs,
    revenue,
    staff,
    equipment,
    legalChecklist,
    locationAnalysis,
    scenario,
    executeCopilotAction,
    isFloatingAIAssistantOpen,
    setIsFloatingAIAssistantOpen,
  } = useClinic();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'ai',
      text: `Hello Doctor! I am your RAG **Clinic Copilot** grounded in **${clinic.name}** (${clinic.location.city}, ${clinic.location.state}).

Live plan numbers loaded:
• Speciality: ${clinic.clinicType} (${scenario} scenario)
• Total Capital (incl. ${costs.workingCapitalMonths}m reserve): ${formatINR(costs.totalInitialInvestment, { compact: true })}
• Ramp Break-Even: ~${revenue.estimatedBreakEvenMonths >= 99 ? '36+' : revenue.estimatedBreakEvenMonths} months

Ask me anything — I will cite your stages and suggest 1-click plan optimizations.`,
      citations: ['Clinic Profile', 'Startup Budget', 'Revenue Forecast'],
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [appliedActionIds, setAppliedActionIds] = useState<Record<string, boolean>>({});
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestedChips = [
    'How can I reduce startup capital?',
    'Is my break-even realistic?',
    `${clinic.location.state} permits timeline`,
    'Review my rent vs revenue ratio',
  ];

  useEffect(() => {
    if (isFloatingAIAssistantOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isFloatingAIAssistantOpen, messages, isTyping]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || isTyping) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setIsTyping(true);

    try {
      const res = await fetch(`/api/clinics/${clinic.id}/ai/assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          context: {
            clinic,
            costs,
            revenue,
            equipment,
            staff,
            legalChecklist,
            locationAnalysis,
            scenario,
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages(prev => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: 'ai',
            text: data.reply || 'Unable to generate response.',
            citations: Array.isArray(data.citations) ? data.citations : [],
            actions: Array.isArray(data.actions) ? data.actions : [],
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else {
        throw new Error('Assistant API error');
      }
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: `Grounded in ${clinic.name}: Startup capital is ${formatINR(costs.totalInitialInvestment)} (including ${costs.workingCapitalMonths}m working capital) with ramp-adjusted break-even in ~${revenue.estimatedBreakEvenMonths} months. Switching equipment to certified refurbished immediately trims upfront CapEx by ~35–40%.`,
          citations: ['Startup Budget', 'Equipment Planner', 'Revenue Forecast'],
          actions: [
            {
              id: `fallback-refurb-${Date.now()}`,
              label: 'Switch equipment to Refurbished',
              description: 'Save ~40% on Day-1 medical equipment CapEx',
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

  const handleResetChat = () => {
    setMessages([
      {
        id: `init-${Date.now()}`,
        sender: 'ai',
        text: `Chat reset for ${clinic.name}. Ask about capital savings, ${clinic.location.state} permits, ramp-up cashflow, or staffing.`,
        citations: ['Clinic Profile'],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const [isMini, setIsMini] = useState(false);

  if (!isFloatingAIAssistantOpen) {
    return (
      <div className="fixed bottom-16 md:bottom-5 right-3 md:right-5 z-40 print:hidden">
        <button
          onClick={() => setIsFloatingAIAssistantOpen(true)}
          className="flex items-center gap-2 px-3 py-2 bg-slate-900/95 hover:bg-slate-800 text-white rounded-full shadow-md border border-slate-700/60 hover:scale-105 active:scale-95 transition-all duration-150 cursor-pointer group"
          id="floating-ai-launcher"
          aria-label="Open AI Copilot"
        >
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-teal-500"></span>
          </span>
          <div className="w-5 h-5 rounded-md bg-teal-700 flex items-center justify-center text-white shrink-0">
            <Sparkles className="w-3 h-3" />
          </div>
          <span className="text-xs font-semibold text-slate-100 tracking-tight">Clinic Copilot</span>
          <span className="text-[9px] font-bold uppercase tracking-wider bg-teal-500/20 text-teal-300 px-1.5 py-0.5 rounded border border-teal-400/30">
            RAG
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`fixed bottom-16 md:bottom-5 right-3 md:right-5 z-50 w-[340px] sm:w-[375px] max-w-[calc(100vw-1.5rem)] ${
        isMini ? 'h-[280px]' : 'h-[470px]'
      } max-h-[calc(100vh-4rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col transition-all duration-150 print:hidden`}
      id="floating-ai-window"
    >
      {/* Header */}
      <div className="bg-slate-900 text-white px-3.5 py-2.5 flex items-center justify-between border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-teal-700 flex items-center justify-center text-white">
            <Bot className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 leading-none">
              <h3 className="text-xs font-bold text-white">Clinic Copilot (RAG)</h3>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            </div>
            <p className="text-[9px] text-slate-400 truncate max-w-[190px] mt-0.5">
              {clinic.name} • {scenario.toUpperCase()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-0.5">
          <button onClick={() => setIsMini(!isMini)} className="p-1 text-slate-400 hover:text-white rounded" title="Resize">
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button onClick={handleResetChat} className="p-1 text-slate-400 hover:text-white rounded" title="Reset">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => setIsFloatingAIAssistantOpen(false)} className="p-1 text-slate-400 hover:text-white rounded" title="Close">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Context Strip */}
      <div className="px-3 py-1 bg-teal-50 border-b border-teal-100 flex items-center justify-between text-[10px] text-teal-900 shrink-0">
        <span className="truncate">
          CapEx: <strong>{formatINR(costs.totalInitialInvestment, { compact: true })}</strong> • BE:{' '}
          <strong>~{revenue.estimatedBreakEvenMonths >= 99 ? '36+' : revenue.estimatedBreakEvenMonths}m</strong>
        </span>
        <span className="text-[9px] font-bold text-teal-800 bg-white px-1.5 py-0.5 rounded border border-teal-200">
          Live Plan Data
        </span>
      </div>

      {/* Messages */}
      <div className="flex-1 p-3 overflow-y-auto space-y-3 bg-slate-50/40 text-xs">
        {messages.map(msg => {
          const isAi = msg.sender === 'ai';
          return (
            <div key={msg.id} className={`flex items-start gap-2 ${isAi ? '' : 'flex-row-reverse'}`}>
              <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${isAi ? 'bg-teal-100 text-teal-800' : 'bg-slate-800 text-white'}`}>
                {isAi ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
              </div>

              <div className={`max-w-[85%] rounded-2xl px-3 py-2.5 shadow-2xs group ${isAi ? 'bg-white text-slate-800 border border-slate-200 rounded-tl-xs' : 'bg-teal-700 text-white rounded-tr-xs'}`}>
                <div className="text-xs leading-relaxed whitespace-pre-wrap">{msg.text}</div>

                {/* Citations */}
                {isAi && msg.citations && msg.citations.length > 0 && (
                  <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center gap-1 flex-wrap">
                    <BookOpen className="w-3 h-3 text-teal-700 shrink-0" />
                    {msg.citations.map((c, idx) => (
                      <span key={idx} className="text-[9px] font-bold text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                        {c}
                      </span>
                    ))}
                  </div>
                )}

                {/* One-Click Plan Actions */}
                {isAi && msg.actions && msg.actions.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {msg.actions.map(act => {
                      const applied = appliedActionIds[act.id];
                      return (
                        <button
                          key={act.id}
                          type="button"
                          disabled={applied}
                          onClick={() => handleApplyAction(act)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center justify-between gap-2 transition-colors ${
                            applied
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-teal-700 hover:bg-teal-800 text-white border-teal-700'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            {applied ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Zap className="w-3.5 h-3.5 shrink-0" />}
                            <span className="truncate">{applied ? 'Applied to Plan' : act.label}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between mt-1.5 text-[9px] opacity-60">
                  <span>{msg.timestamp}</span>
                  {isAi && (
                    <button onClick={() => handleCopy(msg.id, msg.text)} className="flex items-center gap-0.5 hover:opacity-100">
                      {copiedId === msg.id ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <Copy className="w-2.5 h-2.5" />}
                      <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-start gap-2">
            <div className="w-6 h-6 rounded-md bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="bg-white border border-slate-200 px-3 py-2 rounded-2xl text-[11px] text-slate-500">
              Analyzing your plan numbers...
            </div>
          </div>
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Quick Prompts */}
      <div className="p-2 border-t border-slate-100 bg-white overflow-x-auto whitespace-nowrap flex gap-1.5 shrink-0 scrollbar-none">
        {suggestedChips.map((chip, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(chip)}
            disabled={isTyping}
            className="text-[11px] px-2.5 py-1 bg-slate-50 hover:bg-teal-50 text-slate-700 hover:text-teal-800 rounded-lg border border-slate-200 shrink-0 disabled:opacity-50"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Composer */}
      <div className="p-2.5 bg-white border-t border-slate-200 shrink-0">
        <form
          onSubmit={e => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-1.5"
        >
          <input
            ref={inputRef}
            type="text"
            value={inputMessage}
            onChange={e => setInputMessage(e.target.value)}
            placeholder="Ask about CapEx, permits, rent, or ROI..."
            disabled={isTyping}
            className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-teal-700"
          />
          <button
            type="submit"
            disabled={!inputMessage.trim() || isTyping}
            className="p-2 bg-teal-700 hover:bg-teal-800 disabled:opacity-40 text-white rounded-xl shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
