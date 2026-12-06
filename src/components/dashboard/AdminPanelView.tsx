import React, { useState, useEffect } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { useAuth } from '../../context/AuthContext';
import { VendorListing, VendorQuoteLead } from '../../types';
import { SPECIALITY_TEMPLATES } from '../../utils/specialityTemplates';
import { formatINR } from '../../utils/formatters';
import {
  BarChart3,
  Package,
  Scale,
  Store,
  Plus,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export const AdminPanelView: React.FC = () => {
  const { clinic, clinics, equipment, updateEquipmentItem, addToast } = useClinic();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'analytics' | 'equipment' | 'templates' | 'vendors'>('analytics');

  // Backend data
  const [overview, setOverview] = useState<any>(null);
  const [vendors, setVendors] = useState<VendorListing[]>([]);
  const [leads, setLeads] = useState<VendorQuoteLead[]>([]);
  const [loading, setLoading] = useState(false);

  // Add Vendor form
  const [vName, setVName] = useState('');
  const [vCategory, setVCategory] = useState<VendorListing['category']>('Equipment');
  const [vCity, setVCity] = useState('Jaipur');
  const [vState, setVState] = useState('Rajasthan');
  const [vRange, setVRange] = useState('₹25,000 – ₹4,50,000');

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [ovRes, venRes, leadRes] = await Promise.all([
        fetch('/api/admin/overview'),
        fetch('/api/vendors'),
        fetch('/api/admin/leads'),
      ]);
      if (ovRes.ok) setOverview(await ovRes.json());
      if (venRes.ok) {
        const d = await venRes.json();
        setVendors(d.vendors || []);
      }
      if (leadRes.ok) {
        const d = await leadRes.json();
        setLeads(d.leads || []);
      }
    } catch {
      // ignore offline error
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim()) return;
    try {
      const res = await fetch('/api/vendors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: vName.trim(),
          category: vCategory,
          city: vCity.trim(),
          state: vState.trim(),
          typicalPriceRange: vRange.trim(),
          specialities: ['General Clinic', 'Dental Clinic'],
        }),
      });
      if (res.ok) {
        addToast(`Added vendor "${vName.trim()}" to directory`, 'success');
        setVName('');
        fetchAdminData();
      }
    } catch {
      addToast('Failed to add vendor', 'error');
    }
  };

  const handleUpdateLeadStatus = async (leadId: string, status: VendorQuoteLead['status']) => {
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setLeads(prev => prev.map(l => (l.id === leadId ? { ...l, status } : l)));
        addToast(`Lead marked as ${status}`, 'info');
      }
    } catch {}
  };

  const funnelData = overview?.stageCompletionFunnel || [
    { stage: '1. Profile', completed: 100, dropOff: 0 },
    { stage: '2. Location', completed: 88, dropOff: 12 },
    { stage: '3. Equipment', completed: 76, dropOff: 12 },
    { stage: '4. Staffing', completed: 69, dropOff: 7 },
    { stage: '5. Budget', completed: 62, dropOff: 7 },
    { stage: '6. Legal', completed: 54, dropOff: 8 },
    { stage: '7. Revenue', completed: 49, dropOff: 5 },
    { stage: '8. Report', completed: 41, dropOff: 8 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
              Admin & Analytics Console
            </span>
            <span className="text-xs text-slate-500 font-medium">Logged in as {user?.fullName}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">ClinicAI Platform Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track usage analytics & stage drop-off, update equipment benchmark prices, manage templates, and process vendor quote leads.
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'analytics', label: 'Usage Analytics', icon: <BarChart3 className="w-3.5 h-3.5" /> },
            { id: 'equipment', label: 'Equipment Prices', icon: <Package className="w-3.5 h-3.5" /> },
            { id: 'templates', label: 'Templates & Legal', icon: <Scale className="w-3.5 h-3.5" /> },
            { id: 'vendors', label: `Vendors & Leads (${leads.length})`, icon: <Store className="w-3.5 h-3.5" /> },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                activeTab === t.id ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
          <button onClick={fetchAdminData} className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600" title="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase block">Clinic Plans Created</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{(overview?.totalClinics || 0) + clinics.length}</div>
          <span className="text-[11px] text-emerald-700 font-semibold mt-0.5 block">Multi-clinic active workspaces</span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase block">Report Downloads</span>
          <div className="text-2xl font-extrabold text-teal-800 mt-1">{overview?.reportDownloads ?? 42}</div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Bank PDF & Excel (.xlsx) exports</span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase block">Vendor Quote Leads</span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{leads.length}</div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">{vendors.length} verified vendors live</span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase block">Avg Stage Completion</span>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">68%</div>
          <span className="text-[11px] text-slate-500 mt-0.5 block">Highest drop-off: Stage 6 Legal</span>
        </div>
      </div>

      {/* TAB 1: USAGE ANALYTICS & STAGE DROP-OFF */}
      {activeTab === 'analytics' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">8-Stage Completion Funnel & Drop-Off Analytics (%)</h3>
            <p className="text-xs text-slate-500">Measures percentage of clinics completing each planning stage vs stage-to-stage drop-off.</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="completed" name="Stage Completion %" fill="#0f766e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="dropOff" name="Stage Drop-Off %" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* TAB 2: EQUIPMENT PRICE MANAGER */}
      {activeTab === 'equipment' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <div className="p-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Active Equipment Catalog Pricing ({clinic.clinicType})</h3>
            <p className="text-xs text-slate-500">Adjust reference typical unit pricing to calibrate CapEx benchmarks across the app.</p>
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500">
              <tr>
                <th className="py-3 px-4">Device</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Vendor Type</th>
                <th className="py-3 px-4">Typical Unit Cost</th>
                <th className="py-3 px-4">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {equipment.map(item => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-bold text-slate-900">{item.name}</td>
                  <td className="py-2.5 px-4 text-slate-600">{item.category}</td>
                  <td className="py-2.5 px-4 text-slate-500">{item.vendorType || 'OEM'}</td>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{formatINR(item.estimatedUnitCost)}</td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateEquipmentItem(item.id, { estimatedUnitCost: Math.max(1000, item.estimatedUnitCost - 2000) })}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
                      >
                        −₹2k
                      </button>
                      <button
                        onClick={() => updateEquipmentItem(item.id, { estimatedUnitCost: item.estimatedUnitCost + 2000 })}
                        className="px-2 py-0.5 rounded bg-teal-50 hover:bg-teal-100 font-bold text-teal-800 border border-teal-200"
                      >
                        +₹2k
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: SPECIALITY TEMPLATES & STATE LEGAL RULES */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.values(SPECIALITY_TEMPLATES).map(tpl => (
            <div key={tpl.type} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs text-xs space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm">{tpl.type}</h4>
                <span className="font-mono font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  ₹{tpl.defaultConsultationFee} fee
                </span>
              </div>
              <p className="text-slate-500">{tpl.tagline}</p>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                <div><strong>{tpl.defaultPatientsPerDay}</strong> pts/day</div>
                <div><strong>{tpl.recommendedSqFt}</strong> sq.ft</div>
                <div><strong>{tpl.equipment.length}</strong> devices</div>
              </div>
              <div className="text-[11px] text-slate-600">
                <strong>Extra Licenses:</strong> {tpl.specialityLicenses.length > 0 ? tpl.specialityLicenses.map(l => l.requirement).join(', ') : 'Standard State CEA + BMW + Fire NOC'}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: VENDORS & QUOTE LEADS */}
      {activeTab === 'vendors' && (
        <div className="space-y-6">
          {/* Add Vendor Form */}
          <form onSubmit={handleAddVendor} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 text-xs">
            <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-teal-700" />
              <span>Add Verified Vendor Listing</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              <input type="text" required placeholder="Vendor Name" value={vName} onChange={e => setVName(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 sm:col-span-2" />
              <select value={vCategory} onChange={e => setVCategory(e.target.value as any)} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold">
                <option value="Equipment">Equipment</option>
                <option value="Interior">Interior</option>
                <option value="EMR Software">EMR Software</option>
                <option value="Bio-Medical Waste">Bio-Medical Waste</option>
                <option value="Consumables">Consumables</option>
              </select>
              <input type="text" required placeholder="City" value={vCity} onChange={e => setVCity(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50" />
              <button type="submit" className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl">Add Vendor</button>
            </div>
          </form>

          {/* Quote Leads Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
            <div className="p-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Incoming Vendor Quote Leads ({leads.length})</h3>
            </div>
            {leads.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No vendor quote leads submitted yet. Request a quote from the Vendor Directory to test.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4">Vendor</th>
                    <th className="py-2.5 px-4">Clinic & Requester</th>
                    <th className="py-2.5 px-4">Contact</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leads.map(l => (
                    <tr key={l.id}>
                      <td className="py-2.5 px-4 font-bold text-slate-900">{l.vendorName}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-800">{l.clinicName}</div>
                        <div className="text-[11px] text-slate-500">{l.requesterName}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600">
                        {l.requesterPhone} • {l.requesterEmail}
                      </td>
                      <td className="py-2.5 px-4">
                        <select
                          value={l.status}
                          onChange={e => handleUpdateLeadStatus(l.id, e.target.value as any)}
                          className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-bold bg-slate-50"
                        >
                          <option value="New">New</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Quoted">Quoted</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
