import React from 'react';
import { useClinic } from '../../context/ClinicContext';
import { ArrowLeft, Scale } from 'lucide-react';

export const TermsPage: React.FC = () => {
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
          <Scale className="w-6 h-6 text-teal-700" />
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Terms of Service</h1>
            <p className="text-slate-500">Effective Date: {new Date().getFullYear()} • ClinicAI Planning Platform</p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-semibold">
          Important Disclaimer: Estimates only. Not legal, financial or medical advice. All budget calculations, ramp-up cash flow forecasts, commercial rent benchmarks, and state licensing checklists are indicative planning tools.
        </div>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-slate-900">1. Scope of Planning Tools</h2>
          <p>ClinicAI provides financial calculators, healthcare speciality templates, Google Maps/Places catchment discovery, and AI-assisted planning workflows to help doctors, consultants, and medical students structure clinic feasibility models.</p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-slate-900">2. Independent Professional Verification</h2>
          <p>Users must independently verify statutory requirements (including State Clinical Establishments Act registration, Pollution Control Board Bio-Medical Waste authorization, Fire NOC, GST, and AERB/PCPNDT compliance where applicable) with relevant authorities and licensed legal or financial advisors prior to signing leases or purchasing equipment.</p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-bold text-slate-900">3. Subscriptions, Vendor Quotes & Acceptable Use</h2>
          <p>Paid Pro and Consultant plans are billed via Razorpay. Quote requests submitted through the Vendor Directory are shared solely with the selected vendor. Automated scraping or abuse of AI endpoints is prohibited and subject to rate limiting.</p>
        </section>
      </div>
    </div>
  );
};
