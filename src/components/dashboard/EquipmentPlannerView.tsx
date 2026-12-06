import React, { useState, useMemo } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { EquipmentCategory, EquipmentItem, EquipmentPriority } from '../../types';
import {
  Plus,
  Search,
  Trash2,
  Edit2,
  X,
  Check,
  Sparkles,
  Store,
} from 'lucide-react';
import { ModulePageShell } from './ModulePageShell';
import { DataBadge } from '../common/DataBadge';
import { FormulaHint } from '../common/FormulaHint';
import { formatINR } from '../../utils/formatters';

export const EquipmentPlannerView: React.FC = () => {
  const {
    equipment,
    clinic,
    addEquipmentItem,
    updateEquipmentItem,
    deleteEquipmentItem,
    toggleEquipmentPurchased,
    toggleEquipmentCondition,
    setAllEquipmentCondition,
    setActiveView,
  } = useClinic();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedPriority, setSelectedPriority] = useState<string>('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EquipmentItem | null>(null);

  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState<EquipmentCategory>('Consultation');
  const [itemPriority, setItemPriority] = useState<EquipmentPriority>('Essential');
  const [itemQuantity, setItemQuantity] = useState(1);
  const [itemUnitCost, setItemUnitCost] = useState(15000);
  const [itemVendorType, setItemVendorType] = useState('Regional Medical Dealer');
  const [itemReason, setItemReason] = useState('Standard clinical requirement');

  const categories: string[] = [
    'All', 'Consultation', 'Diagnostic', 'Treatment', 'Furniture', 'IT', 'Emergency', 'Sterilization', 'Other',
  ];
  const priorities: string[] = ['All', 'Essential', 'Recommended', 'Optional'];

  const filteredEquipment = equipment.filter(item => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.reasonRequired.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.vendorType || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesPriority = selectedPriority === 'All' || item.priority === selectedPriority;
    return matchesSearch && matchesCategory && matchesPriority;
  });

  const totalEquipmentCost = equipment.reduce((sum, it) => sum + it.estimatedTotalCost, 0);
  const purchasedCost = equipment.filter(it => it.isPurchased).reduce((sum, it) => sum + it.estimatedTotalCost, 0);
  const essentialCost = equipment.filter(it => it.priority === 'Essential').reduce((sum, it) => sum + it.estimatedTotalCost, 0);

  const { allNewTotal, allRefurbTotal, refurbCount } = useMemo(() => {
    let n = 0;
    let r = 0;
    let rc = 0;
    for (const it of equipment) {
      const typical = it.typicalPrice || it.estimatedUnitCost;
      const refurb = it.refurbishedUnitCost || Math.round(typical * 0.6);
      n += typical * it.quantity;
      r += refurb * it.quantity;
      if (it.condition === 'refurbished') rc++;
    }
    return { allNewTotal: n, allRefurbTotal: r, refurbCount: rc };
  }, [equipment]);

  const potentialRefurbSavings = Math.max(0, allNewTotal - allRefurbTotal);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setItemName('');
    setItemCategory('Consultation');
    setItemPriority('Essential');
    setItemQuantity(1);
    setItemUnitCost(15000);
    setItemVendorType('OEM Medical Dealer');
    setItemReason('Required for daily outpatient examination.');
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (item: EquipmentItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemCategory(item.category);
    setItemPriority(item.priority);
    setItemQuantity(item.quantity);
    setItemUnitCost(item.estimatedUnitCost);
    setItemVendorType(item.vendorType || 'OEM Medical Dealer');
    setItemReason(item.reasonRequired);
    setIsAddModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    if (editingItem) {
      await updateEquipmentItem(editingItem.id, {
        name: itemName.trim(),
        category: itemCategory,
        priority: itemPriority,
        quantity: itemQuantity,
        estimatedUnitCost: itemUnitCost,
        vendorType: itemVendorType.trim(),
        reasonRequired: itemReason.trim(),
        source: 'input',
      });
    } else {
      await addEquipmentItem({
        name: itemName.trim(),
        category: itemCategory,
        priority: itemPriority,
        quantity: itemQuantity,
        estimatedUnitCost: itemUnitCost,
        estimatedTotalCost: itemQuantity * itemUnitCost,
        minPrice: Math.round(itemUnitCost * 0.8),
        typicalPrice: itemUnitCost,
        maxPrice: Math.round(itemUnitCost * 1.35),
        refurbishedUnitCost: Math.round(itemUnitCost * 0.6),
        condition: 'new',
        vendorType: itemVendorType.trim(),
        source: 'input',
        reasonRequired: itemReason.trim(),
        isPurchased: false,
      });
    }
    setIsAddModalOpen(false);
  };

  return (
    <ModulePageShell
      stepNumber={3}
      totalSteps={8}
      title="Medical Equipment Catalog & Procurement"
      description={`Speciality catalog for ${clinic.clinicType} with min/typical/max vendor benchmarks and instant Brand-New vs Refurbished CapEx toggling.`}
      statusBadge="In Progress"
      primaryActionLabel="Save & Continue to Staffing"
      onPrimaryAction={() => setActiveView('staff')}
      secondaryActionLabel="Back to Location"
      onSecondaryAction={() => setActiveView('location')}
      summaryMetrics={[
        {
          label: 'Total Equipment CapEx',
          value: formatINR(totalEquipmentCost),
          subtext: `${equipment.length} items (${refurbCount} refurbished)`,
        },
        {
          label: 'Essential for Day 1',
          value: formatINR(essentialCost),
          subtext: `${equipment.filter(e => e.priority === 'Essential').length} must-have items`,
        },
        {
          label: 'Refurbished Savings Potential',
          value: formatINR(potentialRefurbSavings, { compact: true }),
          subtext: `All-refurb total: ${formatINR(allRefurbTotal, { compact: true })}`,
        },
        {
          label: 'Procurement Progress',
          value: `${Math.round((purchasedCost / (totalEquipmentCost || 1)) * 100)}%`,
          subtext: `${formatINR(purchasedCost, { compact: true })} acquired`,
        },
      ]}
    >
      {/* New vs Refurbished Global Toggle Banner */}
      <div className="mb-4 p-4 rounded-2xl bg-teal-50/70 border border-teal-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-teal-950">
          <Sparkles className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold flex items-center gap-1.5">
              <span>CapEx Optimizer: Brand-New vs OEM-Certified Refurbished</span>
              <FormulaHint
                title="Equipment CapEx Formula"
                formula={`Sum of (Unit Cost × Quantity) across ${equipment.length} items = ${formatINR(totalEquipmentCost)}. Refurbished devices average 40% lower CapEx with 1-yr dealer warranty.`}
              />
            </div>
            <p className="text-[11px] text-teal-800 mt-0.5">
              Switching the entire equipment list to certified refurbished saves <strong>{formatINR(potentialRefurbSavings)}</strong> upfront — or toggle individual devices below.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setAllEquipmentCondition('new')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              refurbCount === 0
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            All Brand-New ({formatINR(allNewTotal, { compact: true })})
          </button>
          <button
            type="button"
            onClick={() => setAllEquipmentCondition('refurbished')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              refurbCount === equipment.length && equipment.length > 0
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-50'
            }`}
          >
            All Refurbished ({formatINR(allRefurbTotal, { compact: true })})
          </button>
          <button
            type="button"
            onClick={() => setActiveView('vendors')}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:border-teal-300 flex items-center gap-1"
          >
            <Store className="w-3.5 h-3.5 text-teal-700" />
            <span>Get Quotes</span>
          </button>
        </div>
      </div>

      {/* Search, Priority Filter & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-1 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search device, clinical reason, or vendor..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-teal-700"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl">
            {priorities.map(p => (
              <button
                key={p}
                onClick={() => setSelectedPriority(p)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  selectedPriority === p ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-2xs shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Custom Item</span>
        </button>
      </div>

      {/* Category Pills */}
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

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-3 px-3 font-bold">Done</th>
              <th className="py-3 px-3 font-bold">Equipment & Vendor</th>
              <th className="py-3 px-3 font-bold">Priority</th>
              <th className="py-3 px-3 font-bold">Condition</th>
              <th className="py-3 px-3 font-bold">Min – Typical – Max</th>
              <th className="py-3 px-3 font-bold text-center">Qty</th>
              <th className="py-3 px-3 font-bold text-right">Total</th>
              <th className="py-3 px-3 font-bold">Source</th>
              <th className="py-3 px-3 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredEquipment.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-400">No equipment matched your filters.</td>
              </tr>
            ) : (
              filteredEquipment.map(item => {
                const isRefurb = item.condition === 'refurbished';
                return (
                  <tr key={item.id} className={`hover:bg-slate-50/70 ${item.isPurchased ? 'bg-emerald-50/20' : ''}`}>
                    <td className="py-2.5 px-3">
                      <button
                        onClick={() => toggleEquipmentPurchased(item.id)}
                        className={`w-4 h-4 rounded flex items-center justify-center border ${
                          item.isPurchased ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {item.isPurchased && <Check className="w-3 h-3" />}
                      </button>
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{item.name}</div>
                      <div className="text-[10px] text-slate-500">
                        {item.category} • {item.vendorType || 'Medical OEM'}
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        item.priority === 'Essential'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : item.priority === 'Recommended'
                          ? 'bg-teal-50 text-teal-700 border-teal-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {item.priority}
                      </span>
                    </td>

                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => toggleEquipmentCondition(item.id)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors ${
                          isRefurb
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-teal-50'
                        }`}
                        title="Click to switch between Brand-New and Certified Refurbished"
                      >
                        {isRefurb ? 'Refurbished' : 'Brand-New'}
                      </button>
                    </td>

                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {item.minPrice && item.maxPrice ? (
                        <span>
                          {formatINR(item.minPrice, { compact: true })} – <strong className="text-slate-900">{formatINR(item.typicalPrice || item.estimatedUnitCost, { compact: true })}</strong> – {formatINR(item.maxPrice, { compact: true })}
                        </span>
                      ) : (
                        <span>{formatINR(item.estimatedUnitCost)}</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-center font-bold text-slate-800">{item.quantity}</td>

                    <td className="py-2.5 px-3 text-right font-bold font-mono text-slate-900 whitespace-nowrap">
                      {formatINR(item.estimatedTotalCost)}
                    </td>

                    <td className="py-2.5 px-3">
                      <DataBadge type={item.source || 'benchmark'} size="xs" lastUpdated={item.lastUpdated} />
                    </td>

                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => handleOpenEdit(item)} className="p-1 text-slate-400 hover:text-teal-700 rounded hover:bg-slate-100">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => deleteEquipmentItem(item.id)} className="p-1 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {filteredEquipment.map(item => (
          <div key={item.id} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleEquipmentPurchased(item.id)}
                  className={`w-5 h-5 rounded flex items-center justify-center border ${
                    item.isPurchased ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                  }`}
                >
                  {item.isPurchased && <Check className="w-3.5 h-3.5" />}
                </button>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{item.name}</h4>
                  <span className="text-[10px] text-slate-400">{item.category} • {item.vendorType || 'Medical OEM'}</span>
                </div>
              </div>
              <button
                onClick={() => toggleEquipmentCondition(item.id)}
                className="px-2 py-0.5 rounded-lg text-[10px] font-bold border bg-slate-50 text-slate-700 border-slate-200"
              >
                {item.condition === 'refurbished' ? 'Refurb' : 'New'}
              </button>
            </div>
            <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
              <span className="text-slate-500">{item.quantity} × {formatINR(item.estimatedUnitCost)}</span>
              <span className="font-bold font-mono text-slate-900">{formatINR(item.estimatedTotalCost)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">{editingItem ? 'Edit Equipment' : 'Add Equipment'}</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveItem} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Equipment Name</label>
                <input type="text" required value={itemName} onChange={e => setItemName(e.target.value)} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select value={itemCategory} onChange={e => setItemCategory(e.target.value as EquipmentCategory)} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl">
                    {categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                  <select value={itemPriority} onChange={e => setItemPriority(e.target.value as EquipmentPriority)} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl">
                    <option value="Essential">Essential (Day-1)</option>
                    <option value="Recommended">Recommended</option>
                    <option value="Optional">Optional</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Qty</label>
                  <input type="number" min={1} max={50} value={itemQuantity} onChange={e => setItemQuantity(Number(e.target.value))} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unit Cost (₹)</label>
                  <input type="number" step={1000} value={itemUnitCost} onChange={e => setItemUnitCost(Number(e.target.value))} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vendor Type</label>
                  <input type="text" value={itemVendorType} onChange={e => setItemVendorType(e.target.value)} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Clinical Use</label>
                <textarea rows={2} value={itemReason} onChange={e => setItemReason(e.target.value)} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl">{editingItem ? 'Update' : 'Add'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ModulePageShell>
  );
};
