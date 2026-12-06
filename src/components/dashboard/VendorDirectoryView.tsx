import React, { useState, useEffect } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { useAuth } from '../../context/AuthContext';
import { VendorListing } from '../../types';
import { ModulePageShell } from './ModulePageShell';
import { DataBadge } from '../common/DataBadge';
import { Store, Star, ShieldCheck, Send, X, MapPin, Search } from 'lucide-react';

export const VendorDirectoryView: React.FC = () => {
  const { clinic, addToast } = useClinic();
  const { user } = useAuth();
  const [vendors, setVendors] = useState<VendorListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [cityFilter, setCityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Request Quote Modal
  const [quoteVendor, setQuoteVendor] = useState<VendorListing | null>(null);
  const [requesterName, setRequesterName] = useState(user?.fullName || 'Dr. Aarav Sharma');
  const [requesterEmail, setRequesterEmail] = useState(user?.email || 'doctor@clinicai.demo');
  const [requesterPhone, setRequesterPhone] = useState(user?.phone || '+91 98290 12345');
  const [requirementNote, setRequirementNote] = useState('');
  const [submittingLead, setSubmittingLead] = useState(false);

  useEffect(() => {
    const loadVendors = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/vendors');
        if (res.ok) {
          const data = await res.json();
          setVendors(data.vendors || []);
        }
      } catch {
        setVendors([]);
      } finally {
        setLoading(false);
      }
    };
    loadVendors();
  }, []);

  const cities = ['All', ...Array.from(new Set(vendors.map(v => v.city)))];
  const categories = ['All', 'Equipment', 'Interior', 'EMR Software', 'Bio-Medical Waste', 'Consumables'];

  const filtered = vendors.filter(v => {
    const matchCity = cityFilter === 'All' || v.city === cityFilter || v.city === 'Pan-India';
    const matchCat = categoryFilter === 'All' || v.category === categoryFilter;
    const matchQ =
      !searchQuery.trim() ||
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.specialities.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchCity && matchCat && matchQ;
  });

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteVendor) return;
    setSubmittingLead(true);
    try {
      const res = await fetch('/api/vendors/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vendorId: quoteVendor.id,
          vendorName: quoteVendor.name,
          clinicId: clinic.id,
          clinicName: clinic.name,
          requesterName,
          requesterEmail,
          requesterPhone,
          requirementNote: requirementNote.trim() || `Quote request for ${clinic.clinicType} setup in ${clinic.location.city}`,
        }),
      });
      if (!res.ok) throw new Error('Lead submission failed');
      addToast(`Quote request sent to ${quoteVendor.name}! Stored in vendor leads database.`, 'success');
      setQuoteVendor(null);
      setRequirementNote('');
    } catch {
      addToast('Could not submit quote request. Please check your phone/email.', 'error');
    } finally {
      setSubmittingLead(false);
    }
  };

  return (
    <ModulePageShell
      title="Medical Equipment, Interior & Compliance Vendor Directory"
      description={`Browse verified healthcare vendors serving ${clinic.location.city} & Pan-India. Submit direct quote requests tracked in the database.`}
      statusBadge={`${vendors.length} Vendors`}
      helpTip="Filter vendors by city and category (Equipment, Interior Fitout, EMR Software, Bio-Medical Waste). Quote requests are logged in the backend for vendor follow-up."
    >
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs mb-5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search vendor name or speciality..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select value={cityFilter} onChange={e => setCityFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold">
            {cities.map(c => <option key={c} value={c}>{c === 'All' ? 'All Cities' : c}</option>)}
          </select>
          <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold">
            {categories.map(c => <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-48 rounded-2xl bg-slate-100 animate-pulse border border-slate-200" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
          No vendors matched your filters. Try selecting "All Cities".
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(v => (
            <div key={v.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                    {v.category}
                  </span>
                  {v.verified && <DataBadge type="verified" size="xs" />}
                </div>

                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-teal-700 shrink-0" />
                  <span>{v.name}</span>
                </h3>
                <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3 text-teal-600" /> {v.city}, {v.state}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold"><Star className="w-3 h-3 fill-amber-400" /> {v.rating}</span>
                </div>

                <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px]">
                  <span className="text-slate-500 block">Typical Pricing Range</span>
                  <span className="font-bold text-slate-900">{v.typicalPriceRange}</span>
                </div>

                <div className="flex flex-wrap gap-1 mt-2.5">
                  {v.specialities.map(sp => (
                    <span key={sp} className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {sp}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setQuoteVendor(v);
                  setRequirementNote(`Requesting quotation for ${clinic.name} (${clinic.clinicType}, ${clinic.location.approxAreaSqFt} sq.ft) in ${clinic.location.city}.`);
                }}
                className="w-full py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Request Quote</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Request Quote Modal */}
      {quoteVendor && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Request Quote</h3>
                <p className="text-xs text-teal-700 font-semibold">{quoteVendor.name} ({quoteVendor.city})</p>
              </div>
              <button onClick={() => setQuoteVendor(null)} className="p-1 text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmitQuote} className="space-y-3 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Your Name</label>
                <input type="text" required value={requesterName} onChange={e => setRequesterName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email</label>
                  <input type="email" required value={requesterEmail} onChange={e => setRequesterEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone</label>
                  <input type="tel" required value={requesterPhone} onChange={e => setRequesterPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Requirement Details</label>
                <textarea rows={3} required value={requirementNote} onChange={e => setRequirementNote(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-800 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Your enquiry is logged securely and shared only with this verified vendor.</span>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setQuoteVendor(null)} className="px-4 py-2 font-semibold text-slate-600">Cancel</button>
                <button type="submit" disabled={submittingLead} className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl disabled:opacity-50">
                  {submittingLead ? 'Sending...' : 'Submit Quote Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ModulePageShell>
  );
};
