import React from 'react';
import { useClinic } from '../../context/ClinicContext';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  const { goBack, setActiveView } = useClinic();
  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-xs space-y-6 text-xs text-slate-700 leading-relaxed">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <button onClick={goBack} className="inline-flex items-center gap-1.5 font-bold text-teal-700 hover:underline">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <button onClick={() => setActiveView('dashboard')} className="text-slate-500 hover:text-slate-900 font-semibold">
            Workspace →
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-6 h-6 text-teal-700" />
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Privacy Policy (DPDP-Aligned)</h1>
            <p className="text-slate-500">Effective Date: {new Date().getFullYear()} • ClinicAI Data Protection Notice</p>
          </div>
        </div>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-slate-900">1. Data We Collect</h2>
          <p>We store account profile fields (name, email, role), clinic feasibility plans (financial assumptions, equipment lists, staffing rosters, legal statuses), and optional vendor quote requests submitted explicitly by you. We do not collect or process patient Protected Health Information (PHI).</p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-slate-900">2. Security Safeguards</h2>
          <p>Passwords and shared-report passcodes are hashed using salted cryptographic key derivation (scrypt). AI inference, Google Places queries, and Razorpay payment initialization are routed strictly server-side so third-party API keys are never exposed in client bundles.</p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-slate-900">3. Data Control, Export & Deletion</h2>
          <p>In alignment with India's Digital Personal Data Protection (DPDP) Act, you may export your complete feasibility plan at any time via Excel (.xlsx) or PDF, revoke shared report links, or request permanent account deletion.</p>
        </section>
      </div>
    </div>
  );
};
