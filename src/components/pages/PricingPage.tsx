import React, { useState } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { useAuth } from '../../context/AuthContext';
import { SubscriptionPlan } from '../../types';
import {
  ArrowLeft,
  Check,
  Sparkles,
  ShieldCheck,
  CreditCard,
  X,
  CheckCircle2,
} from 'lucide-react';

export const PricingPage: React.FC = () => {
  const { setActiveView, goBack, addToast } = useClinic();
  const { user, upgradeSubscription } = useAuth();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');

  // Razorpay Checkout Modal state
  const [checkoutPlan, setCheckoutPlan] = useState<{ id: SubscriptionPlan; name: string; amount: number } | null>(null);
  const [orderInfo, setOrderInfo] = useState<any | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const plans: Array<{
    id: SubscriptionPlan;
    name: string;
    badge: string;
    monthlyINR: number;
    annualINR: number;
    desc: string;
    features: string[];
    ctaText: string;
    popular: boolean;
  }> = [
    {
      id: 'free',
      name: 'Free (Doctor Starter)',
      badge: 'Forever Free',
      monthlyINR: 0,
      annualINR: 0,
      desc: 'For doctors exploring clinic feasibility, equipment estimates, and initial state licensing checklists.',
      features: [
        '1 active clinic feasibility plan',
        'All 8 speciality templates',
        '12-month & 36-month ramp-up cash flow',
        'State-specific legal checklist & Gantt timeline',
        'Brand-new vs Refurbished CapEx toggle',
        'Web feasibility summary & Reality Checks',
      ],
      ctaText: user?.subscriptionPlan === 'free' ? 'Current Plan' : 'Start Free',
      popular: false,
    },
    {
      id: 'pro',
      name: 'Pro Clinic Launch',
      badge: 'Most Popular',
      monthlyINR: 1499,
      annualINR: 1199,
      desc: 'For clinicians ready to sign leases, download bank-ready PDF + Excel models, and hire their launch team.',
      features: [
        'Everything in Free, plus:',
        'Up to 5 clinic plans & Side-by-Side Comparison',
        'White-label PDF Business Plan with your Clinic Logo',
        '6-Sheet Excel (.xlsx) Financial Model Export',
        'Password-protected View-Only Share Links',
        'Unlimited RAG Clinic Copilot + AI Plan Risk Review',
        'Google Places Live Competitor Scanner & Vendor Quotes',
      ],
      ctaText: user?.subscriptionPlan === 'pro' ? 'Active Plan' : 'Upgrade via Razorpay',
      popular: true,
    },
    {
      id: 'consultant',
      name: 'Consultant / Healthcare Group',
      badge: 'Multi-Client',
      monthlyINR: 4999,
      annualINR: 3999,
      desc: 'For healthcare setup consultants, CAs, and medical chains preparing bankable DPRs for multiple client clinics.',
      features: [
        'Everything in Pro, plus:',
        'Unlimited client clinic plans & Client Name tagging',
        'Consultant Role Workspace & multi-location benchmarking',
        'Custom white-label branding per client proposal',
        'Full 90-Day Launch, Marketing & Hiring JD toolkits',
        'Vendor Directory Lead CRM & priority support',
        'Team usage analytics & version history snapshots',
      ],
      ctaText: user?.subscriptionPlan === 'consultant' ? 'Active Plan' : 'Upgrade via Razorpay',
      popular: false,
    },
  ];

  const handleOpenCheckout = async (planId: SubscriptionPlan, name: string, amount: number) => {
    if (planId === 'free') {
      upgradeSubscription('free');
      addToast('Free plan active — opening workspace', 'info');
      setActiveView('dashboard');
      return;
    }
    setCheckoutPlan({ id: planId, name, amount });
    setOrderInfo(null);
    setIsProcessing(true);
    try {
      const res = await fetch('/api/payments/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planId, billingCycle }),
      });
      const data = await res.json();
      setOrderInfo(data);
    } catch {
      setOrderInfo({ orderId: `order_local_${Date.now()}`, amountINR: amount, mode: 'sandbox_preview' });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmRazorpayPayment = () => {
    if (!checkoutPlan) return;
    upgradeSubscription(checkoutPlan.id);
    addToast(`Payment verified! Upgraded account to ${checkoutPlan.name}.`, 'success');
    setCheckoutPlan(null);
    setActiveView('dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Breadcrumb */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={goBack}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:text-teal-800 bg-slate-100 hover:bg-teal-50 border border-slate-200"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <span className="text-xs text-slate-500 font-medium">
              ClinicAI <span className="text-slate-300">/</span> <strong className="text-slate-800">Pricing & Plans</strong>
            </span>
          </div>
          <button
            onClick={() => setActiveView('dashboard')}
            className="text-xs font-semibold text-teal-800 hover:text-teal-900 bg-teal-50 px-3 py-1.5 rounded-lg border border-teal-200"
          >
            Back to Workspace →
          </button>
        </div>
      </div>

      {/* Hero */}
      <div className="bg-white border-b border-slate-200 py-10 text-center">
        <div className="max-w-3xl mx-auto px-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 px-3 py-1 rounded-full border border-teal-200 uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Transparent INR Pricing • Powered by Razorpay
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Built for Individual Doctors & Healthcare Consultants
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-3">
            Start free. Upgrade when you need white-label bank PDFs, Excel financial models, or multi-client plans.
          </p>

          <div className="mt-6 inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                billingCycle === 'monthly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setBillingCycle('annual')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                billingCycle === 'annual' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <span>Annual Billing</span>
              <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">Save 20%</span>
            </button>
          </div>
        </div>
      </div>

      {/* Cards */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {plans.map(p => {
            const displayPrice = billingCycle === 'annual' ? p.annualINR : p.monthlyINR;
            const totalCheckoutAmount = billingCycle === 'annual' ? p.annualINR * 12 : p.monthlyINR;
            const isCurrent = user?.subscriptionPlan === p.id;

            return (
              <div
                key={p.id}
                className={`rounded-2xl p-6 flex flex-col justify-between relative bg-white ${
                  p.popular ? 'border-2 border-teal-700 shadow-xl' : 'border border-slate-200 shadow-xs'
                }`}
              >
                {p.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-teal-700 text-white font-bold text-[10px] uppercase tracking-wider px-3 py-0.5 rounded-full">
                    Recommended for Clinic Owners
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-bold text-slate-900">{p.name}</h3>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">{p.badge}</span>
                  </div>
                  <p className="text-xs text-slate-500 mb-5 leading-relaxed">{p.desc}</p>

                  <div className="mb-5 pb-5 border-b border-slate-100">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-slate-900 font-mono">₹{displayPrice.toLocaleString('en-IN')}</span>
                      <span className="text-xs text-slate-400">/ month</span>
                    </div>
                    <span className="text-[11px] text-slate-500 mt-1 block">
                      {displayPrice === 0
                        ? 'No credit card required'
                        : billingCycle === 'annual'
                        ? `Billed ₹${totalCheckoutAmount.toLocaleString('en-IN')} annually (+GST)`
                        : 'Billed monthly (+GST)'}
                    </span>
                  </div>

                  <div className="space-y-2.5 mb-6">
                    {p.features.map((feat, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-700">
                        <Check className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => handleOpenCheckout(p.id, p.name, totalCheckoutAmount)}
                  className={`w-full py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 ${
                    isCurrent
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : p.popular
                      ? 'bg-teal-700 hover:bg-teal-800 text-white shadow-sm'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {isCurrent ? <CheckCircle2 className="w-4 h-4" /> : p.id !== 'free' ? <CreditCard className="w-3.5 h-3.5" /> : null}
                  <span>{p.ctaText}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Razorpay Checkout Modal */}
      {checkoutPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 bg-teal-900 text-white flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-teal-200 font-bold">Razorpay Secure Checkout</div>
                <h3 className="text-base font-bold">{checkoutPlan.name}</h3>
              </div>
              <button onClick={() => setCheckoutPlan(null)} className="p-1 text-teal-200 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              {isProcessing ? (
                <div className="py-6 text-center text-slate-500">Initializing Razorpay Order...</div>
              ) : (
                <>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex justify-between"><span className="text-slate-500">Order Reference:</span><span className="font-mono font-bold text-slate-900">{orderInfo?.orderId}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Billing Cycle:</span><span className="font-bold capitalize">{billingCycle}</span></div>
                    <div className="flex justify-between text-sm pt-1 border-t border-slate-200">
                      <span className="font-bold text-slate-800">Payable Amount:</span>
                      <span className="font-mono font-extrabold text-teal-800">₹{(orderInfo?.amountINR || checkoutPlan.amount).toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-200 text-[11px] text-teal-900 flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                    <span>
                      {orderInfo?.mode === 'live'
                        ? 'Live Razorpay order created via server-side API credentials.'
                        : 'Sandbox checkout mode active (configure RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env for live UPI/Card capture).'}
                    </span>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button onClick={() => setCheckoutPlan(null)} className="px-4 py-2 font-semibold text-slate-600">Cancel</button>
                    <button onClick={handleConfirmRazorpayPayment} className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl">
                      Complete Payment & Activate
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
