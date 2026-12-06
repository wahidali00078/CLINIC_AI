import React, { useState, useEffect } from 'react';
import { useClinic } from '../../context/ClinicContext';
import { useAuth } from '../../context/AuthContext';
import { ClinicType } from '../../types';
import {
  Building,
  MapPin,
  Coins,
  DoorOpen,
  Sparkles,
  Upload,
  AlertTriangle,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { ModulePageShell } from './ModulePageShell';
import { DataBadge } from '../common/DataBadge';
import { formatINR } from '../../utils/formatters';
import { RealClinicLocationMap } from '../maps/RealClinicLocationMap';
import { resolveLocationCoordinates, CLINIC_TYPES } from '../../utils/clinicDefaults';
import { SPECIALITY_TEMPLATES } from '../../utils/specialityTemplates';
import { getLocalityBenchmark } from '../../utils/financialEngine';
import {
  getAllStates,
  getCitiesForState,
  findCityDetails,
  getAllCities,
} from '../../utils/indiaGeography';

export const ClinicProfileView: React.FC = () => {
  const { clinic, updateClinic, applySpecialityTemplate, addToast, setActiveView } = useClinic();
  const { user } = useAuth();

  const [name, setName] = useState(clinic.name);
  const [clientName, setClientName] = useState(clinic.clientName || '');
  const [clinicType, setClinicType] = useState<ClinicType>(clinic.clinicType);
  const [city, setCity] = useState(clinic.location.city);
  const [area, setArea] = useState(clinic.location.area);
  const [state, setState] = useState(clinic.location.state || 'Rajasthan');
  const [preferredLocation, setPreferredLocation] = useState(clinic.location.preferredLocation || '');
  const [consultationRooms, setConsultationRooms] = useState(clinic.capacity.consultationRooms);
  const [expectedPatientsPerDay, setExpectedPatientsPerDay] = useState(clinic.capacity.expectedPatientsPerDay);
  const [approxAreaSqFt, setApproxAreaSqFt] = useState(clinic.location.approxAreaSqFt || 850);
  const [monthlyRentBudget, setMonthlyRentBudget] = useState(clinic.budget.monthlyRentBudget || 38000);
  const [totalBudget, setTotalBudget] = useState(clinic.budget.totalBudget);
  const [logoUrl, setLogoUrl] = useState<string | undefined>(clinic.logoUrl);

  useEffect(() => {
    setName(clinic.name);
    setClientName(clinic.clientName || '');
    setClinicType(clinic.clinicType);
    setCity(clinic.location.city);
    setArea(clinic.location.area);
    setApproxAreaSqFt(clinic.location.approxAreaSqFt || 850);
    setMonthlyRentBudget(clinic.budget.monthlyRentBudget || 38000);
    setTotalBudget(clinic.budget.totalBudget);
    setLogoUrl(clinic.logoUrl);
    if (clinic.location.state) {
      setState(clinic.location.state);
    } else {
      const details = findCityDetails(clinic.location.city);
      if (details) setState(details.state.name);
    }
    setPreferredLocation(clinic.location.preferredLocation || '');
  }, [clinic]);

  const citiesInState = getCitiesForState(state);
  const localityBench = getLocalityBenchmark(city);
  const rentPerSqFt = Math.round((monthlyRentBudget || 0) / Math.max(100, approxAreaSqFt || 850));
  const rentDiffPct = Math.round(((rentPerSqFt - localityBench.benchmarkRentPerSqFt) / localityBench.benchmarkRentPerSqFt) * 100);
  const selectedTemplate = SPECIALITY_TEMPLATES[clinicType];

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      addToast('Please upload a logo smaller than 1 MB.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setLogoUrl(dataUrl);
      updateClinic({ logoUrl: dataUrl });
      addToast('White-label clinic logo uploaded for PDF reports', 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleStateChange = (newState: string) => {
    setState(newState);
    const newCities = getCitiesForState(newState);
    if (newCities.length > 0) {
      const firstCity = newCities[0];
      const newArea = firstCity.popularAreas?.[0] || 'Central Area';
      setCity(firstCity.name);
      setArea(newArea);
      updateClinic({
        location: {
          ...clinic.location,
          city: firstCity.name,
          state: newState,
          area: newArea,
          latitude: firstCity.lat,
          longitude: firstCity.lng,
        },
      });
    }
  };

  const handleQuickCity = (targetCity: string) => {
    const details = findCityDetails(targetCity);
    if (details) {
      const newState = details.state.name;
      const newArea = details.city.popularAreas?.[0] || 'Central Hub';
      setCity(details.city.name);
      setArea(newArea);
      setState(newState);
      updateClinic({
        location: {
          ...clinic.location,
          city: details.city.name,
          area: newArea,
          state: newState,
          latitude: details.city.lat,
          longitude: details.city.lng,
        },
      });
      return;
    }
    const resolved = resolveLocationCoordinates(targetCity, targetCity);
    setCity(resolved.city);
    setArea(resolved.area);
    if (resolved.state) setState(resolved.state);
    updateClinic({
      location: {
        ...clinic.location,
        city: resolved.city,
        area: resolved.area,
        state: resolved.state || state,
        latitude: resolved.lat,
        longitude: resolved.lng,
      },
    });
  };

  const handleLocateCityOnMap = () => {
    const query = `${area} ${city}`.trim() || city;
    const resolved = resolveLocationCoordinates(query, city);
    setCity(resolved.city);
    setArea(resolved.area);
    if (resolved.state) setState(resolved.state);
    updateClinic({
      location: {
        ...clinic.location,
        city: resolved.city,
        area: resolved.area,
        state: resolved.state || state,
        latitude: resolved.lat,
        longitude: resolved.lng,
      },
    });
  };

  const handleApplyTemplate = () => {
    applySpecialityTemplate(clinicType);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const isLocationChanged =
      city.trim().toLowerCase() !== clinic.location.city.trim().toLowerCase() ||
      area.trim().toLowerCase() !== clinic.location.area.trim().toLowerCase();

    const resolved = isLocationChanged
      ? resolveLocationCoordinates(`${area} ${city}`.trim(), city)
      : {
          lat: clinic.location.latitude || 26.8532,
          lng: clinic.location.longitude || 75.8052,
          state,
        };

    updateClinic({
      name: name.trim() || clinic.name,
      clientName: clientName.trim() || undefined,
      clinicType,
      logoUrl,
      location: {
        ...clinic.location,
        city,
        area,
        state: resolved.state || state,
        preferredLocation,
        approxAreaSqFt: Number(approxAreaSqFt),
        rentPerSqFt,
        latitude: resolved.lat,
        longitude: resolved.lng,
      },
      capacity: {
        ...clinic.capacity,
        consultationRooms: Number(consultationRooms),
        expectedPatientsPerDay: Number(expectedPatientsPerDay),
      },
      budget: {
        ...clinic.budget,
        monthlyRentBudget: Number(monthlyRentBudget),
        totalBudget: Number(totalBudget),
      },
      setupProgress: {
        ...clinic.setupProgress,
        profile: true,
      },
    });
  };

  const handleContinue = () => {
    handleSubmit();
    setActiveView('location');
  };

  return (
    <ModulePageShell
      stepNumber={1}
      totalSteps={8}
      title="Clinic Concept & Practice Profile"
      description="Choose from 8 medical speciality templates, configure your premises footprint & state, and upload your white-label clinic logo for bank reports."
      statusBadge="Completed"
      primaryActionLabel="Save & Continue to Location"
      onPrimaryAction={handleContinue}
      summaryMetrics={[
        {
          label: 'Speciality Template',
          value: clinicType.replace(' Clinic', ''),
          subtext: `${consultationRooms} consultation rooms`,
        },
        {
          label: 'Target Daily Volume',
          value: `${expectedPatientsPerDay} Patients`,
          subtext: 'Steady-state target (M6)',
        },
        {
          label: 'Rent / Sq.Ft vs City',
          value: `₹${rentPerSqFt}/sq.ft`,
          subtext: `City benchmark: ₹${localityBench.benchmarkRentPerSqFt}/sq.ft`,
        },
        {
          label: 'Target Setup Budget',
          value: formatINR(totalBudget, { compact: true }),
          subtext: `${approxAreaSqFt} sq.ft planned area`,
        },
      ]}
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-6 text-xs">
        {/* Practice Identity & Speciality Template */}
        <div>
          <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building className="w-4 h-4 text-teal-700" />
              <span>Practice Identity & Speciality Template</span>
            </h3>
            <DataBadge type="input" size="xs" lastUpdated={clinic.updatedAt} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Practice / Clinic Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-xl focus:ring-1 focus:ring-teal-700 text-xs text-slate-900 font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Clinical Speciality (8 Templates)</label>
              <div className="flex gap-2">
                <select
                  value={clinicType}
                  onChange={e => setClinicType(e.target.value as ClinicType)}
                  className="flex-1 px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs text-slate-900 font-semibold"
                >
                  {CLINIC_TYPES.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleApplyTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-bold shrink-0 transition-colors"
                  title="Auto-fill equipment, staff, consultation fees & state licenses for this speciality"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Apply Template</span>
                </button>
              </div>
              {selectedTemplate && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Template defaults: ₹{selectedTemplate.defaultConsultationFee} fee • {selectedTemplate.defaultPatientsPerDay} pts/day • {selectedTemplate.recommendedSqFt} sq.ft • {selectedTemplate.equipment?.length ?? 0} devices
                </p>
              )}
            </div>
          </div>

          {/* White-label Logo Upload + Optional Consultant Client Name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-100">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                White-Label Clinic Logo (Appears on PDF Business Plan)
              </label>
              <div className="flex items-center gap-3">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Clinic logo preview"
                    className="w-12 h-12 rounded-xl object-contain border border-slate-200 bg-white p-1"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400">
                    <Building className="w-5 h-5" />
                  </div>
                )}
                <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-semibold cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-teal-700" />
                  <span>{logoUrl ? 'Replace Logo' : 'Upload PNG / JPG'}</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setLogoUrl(undefined);
                      updateClinic({ logoUrl: undefined });
                    }}
                    className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
                    title="Remove logo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-teal-700" />
                <span>Client / Doctor Name {user?.role === 'consultant' ? '(Consultant Workspace)' : '(Optional)'}</span>
              </label>
              <input
                type="text"
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                placeholder="e.g. Dr. Ananya Kulkarni, MDS"
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs font-semibold text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Location & Catchment */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-700" />
              <span>State, City & Physical Premises (Auto-updates State Legal Permits)</span>
            </h3>
            <span className="text-[11px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
              Google Maps Enabled
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">State / Union Territory</label>
              <select
                value={state}
                onChange={e => handleStateChange(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs font-bold text-slate-800 focus:ring-1 focus:ring-teal-700 cursor-pointer"
              >
                {getAllStates().map(st => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-bold text-slate-700">City in {state}</label>
                <button
                  type="button"
                  onClick={handleLocateCityOnMap}
                  className="text-[10px] text-teal-700 hover:text-teal-900 font-bold hover:underline"
                >
                  Locate on Map →
                </button>
              </div>
              <select
                value={city}
                onChange={e => handleQuickCity(e.target.value)}
                className="w-full px-3 py-2 border border-teal-200 bg-teal-50/50 rounded-xl text-xs font-bold text-teal-900 focus:ring-1 focus:ring-teal-700 cursor-pointer"
              >
                <optgroup label={`${state} Cities`}>
                  {citiesInState.map(c => (
                    <option key={c.name} value={c.name}>
                      {c.name} {c.demand === 'Very High' ? '★' : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Other Major Cities">
                  {getAllCities()
                    .filter(c => c.state !== state && c.tier === 1)
                    .map(c => (
                      <option key={c.name} value={c.name}>
                        {c.name} ({c.state})
                      </option>
                    ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Neighborhood / Micro-Market</label>
              <input
                type="text"
                required
                value={area}
                onChange={e => setArea(e.target.value)}
                onBlur={handleLocateCityOnMap}
                placeholder="e.g. Andheri West, Indiranagar, Malviya Nagar"
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs font-semibold"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto py-1 text-xs scrollbar-none">
            <span className="text-[11px] font-bold text-slate-600 mr-1 flex items-center gap-1 shrink-0 whitespace-nowrap">
              <MapPin className="w-3 h-3 text-teal-700" />
              <span>Cities in {state} ({citiesInState.length}):</span>
            </span>
            {citiesInState.map(c => {
              const isActive = city.toLowerCase() === c.name.toLowerCase();
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => handleQuickCity(c.name)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-teal-700 text-white shadow-2xs font-bold'
                      : 'bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 border border-slate-200'
                  }`}
                >
                  {isActive ? `★ ${c.name}` : c.name}
                </button>
              );
            })}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Commercial Street Address / Landmark</label>
            <input
              type="text"
              placeholder="e.g. Ground Floor, Commercial Complex, Sector 4 Main Road"
              value={preferredLocation}
              onChange={e => setPreferredLocation(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs"
            />
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Pinpoint Exact Clinic Location on Google Map:</span>
              <span className="font-mono text-[11px] text-teal-800">
                {clinic.location.latitude?.toFixed(4) || '26.8532'}° N, {clinic.location.longitude?.toFixed(4) || '75.8052'}° E
              </span>
            </div>
            <RealClinicLocationMap height="260px" showMicroMarkets={false} allowPinRelocation={true} />
          </div>
        </div>

        {/* Physical Layout Capacity & Rent Benchmark */}
        <div className="pt-4 border-t border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
            <DoorOpen className="w-4 h-4 text-teal-700" />
            <span>Facility Capacity & Rent Per Sq.Ft Benchmark</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Consultation Rooms</label>
              <input
                type="number"
                min={1}
                max={10}
                value={consultationRooms}
                onChange={e => setConsultationRooms(Math.max(1, Number(e.target.value)))}
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Carpet Area (sq. ft.)</label>
              <input
                type="number"
                min={200}
                max={5000}
                step={50}
                value={approxAreaSqFt}
                onChange={e => setApproxAreaSqFt(Math.max(150, Number(e.target.value)))}
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Target Steady-State Patients / Day</label>
              <input
                type="number"
                min={5}
                max={150}
                value={expectedPatientsPerDay}
                onChange={e => setExpectedPatientsPerDay(Math.max(1, Number(e.target.value)))}
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs font-semibold"
              />
              {expectedPatientsPerDay >= 25 && (
                <p className="text-[10px] text-amber-700 mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>High for Month 1 — ramp-up model starts at 30% capacity.</span>
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Monthly Commercial Rent (₹)</label>
              <input
                type="number"
                step={2000}
                min={5000}
                value={monthlyRentBudget}
                onChange={e => setMonthlyRentBudget(Math.max(0, Number(e.target.value)))}
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs font-mono font-bold text-slate-900"
              />
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className="text-slate-600">
                  Your rate: <strong className="font-mono text-slate-900">₹{rentPerSqFt}/sq.ft</strong>
                </span>
                <span className={`font-bold ${rentDiffPct > 15 ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {rentDiffPct > 0 ? `+${rentDiffPct}%` : `${rentDiffPct}%`} vs {city} benchmark (₹{localityBench.benchmarkRentPerSqFt}/sq.ft)
                </span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-teal-700" />
                <span>Planned Setup Capital Budget (₹)</span>
              </label>
              <input
                type="number"
                step={50000}
                value={totalBudget}
                onChange={e => setTotalBudget(Math.max(100000, Number(e.target.value)))}
                className="w-full px-3.5 py-2 border border-slate-200 bg-slate-50 rounded-xl text-xs font-mono font-bold text-slate-900"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Formatted: {formatINR(totalBudget)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </ModulePageShell>
  );
};
