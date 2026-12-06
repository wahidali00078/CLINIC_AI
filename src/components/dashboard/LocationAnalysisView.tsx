import React, { useState, useMemo } from 'react';
import { useClinic } from '../../context/ClinicContext';
import {
  MapPin,
  Building2,
  CheckCircle2,
  Check,
  Info,
  Navigation,
  Calendar,
  ShieldCheck,
  Eye,
  X,
  ChevronDown,
  Radar,
  RefreshCw,
  Users,
  IndianRupee,
  Star,
} from 'lucide-react';
import { ModulePageShell } from './ModulePageShell';
import { DataBadge } from '../common/DataBadge';
import { RealClinicLocationMap } from '../maps/RealClinicLocationMap';
import { LocationZone, AvailableClinicSpace, NearbyPlaceItem } from '../../types';
import { getAvailableSpacesForLocation } from '../../utils/spacesData';
import { getCoordinatesForCity, resolveLocationCoordinates } from '../../utils/clinicDefaults';
import { getLocalityBenchmark } from '../../utils/financialEngine';
import { formatINR } from '../../utils/formatters';
import {
  getAllStates,
  getCitiesForState,
  findCityDetails,
  getAllCities,
} from '../../utils/indiaGeography';

export const LocationAnalysisView: React.FC = () => {
  const { locationAnalysis, clinic, costs, updateClinic, updateLocationAnalysis, addToast, setActiveView } = useClinic();
  const [selectedAreaIndex, setSelectedAreaIndex] = useState(0);
  const [focusedSpaceId, setFocusedSpaceId] = useState<string | null>(null);
  const [spaceFilter, setSpaceFilter] = useState<'all' | 'ground' | 'budget' | 'large'>('all');

  // Google Places Competitor Scanner state
  const [scanRadiusKm, setScanRadiusKm] = useState<1 | 2 | 3>(2);
  const [isScanningPlaces, setIsScanningPlaces] = useState(false);
  const [placesSource, setPlacesSource] = useState<'verified' | 'benchmark'>('benchmark');
  const [placesCategoryFilter, setPlacesCategoryFilter] = useState<'all' | 'clinic' | 'pharmacy' | 'hospital' | 'diagnostic'>('all');

  // Site Visit Booking Modal State
  const [visitingSpace, setVisitingSpace] = useState<AvailableClinicSpace | null>(null);
  const [visitDate, setVisitDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [visitSlot, setVisitSlot] = useState<'10:00 AM' | '02:30 PM' | '05:00 PM'>('10:00 AM');
  const [visitorName, setVisitorName] = useState('Dr. Siddharth Sharma');
  const [visitorPhone, setVisitorPhone] = useState('+91 98290 12345');
  const [visitConfirmedPass, setVisitConfirmedPass] = useState<{
    passId: string;
    spaceTitle: string;
    buildingName: string;
    address: string;
    date: string;
    slot: string;
    contactPerson: string;
    contactPhone: string;
  } | null>(null);

  const currentCoords = useMemo(() => {
    if (clinic.location.latitude && clinic.location.longitude) {
      return { lat: clinic.location.latitude, lng: clinic.location.longitude };
    }
    return getCoordinatesForCity(clinic.location.city);
  }, [clinic.location.latitude, clinic.location.longitude, clinic.location.city]);

  const localityBench = useMemo(() => getLocalityBenchmark(clinic.location.city), [clinic.location.city]);
  const sqFt = Math.max(100, clinic.location.approxAreaSqFt || 850);
  const rentPerSqFt = Math.round((costs.monthlyExpenses.rent || clinic.budget.monthlyRentBudget || 38000) / sqFt);
  const rentRatioVsBench = Math.round(((rentPerSqFt - localityBench.benchmarkRentPerSqFt) / localityBench.benchmarkRentPerSqFt) * 100);

  const handleScanNearbyPlaces = async (radius: 1 | 2 | 3 = scanRadiusKm) => {
    setIsScanningPlaces(true);
    setScanRadiusKm(radius);
    try {
      const res = await fetch('/api/places/nearby', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: currentCoords.lat,
          lng: currentCoords.lng,
          radiusMeters: radius * 1000,
          city: clinic.location.city,
          area: clinic.location.area,
        }),
      });
      if (!res.ok) throw new Error('Scan failed');
      const data = await res.json();
      setPlacesSource(data.source === 'verified' ? 'verified' : 'benchmark');
      const newOverall = Math.round(
        ((locationAnalysis.demandScore || 86) +
          (data.competitionScore || 78) +
          (locationAnalysis.accessibilityScore || 88) +
          (locationAnalysis.affordabilityScore || 82)) / 4
      );
      updateLocationAnalysis({
        nearbyPlaces: data.places || [],
        nearbyCounts: data.counts,
        competitionScore: data.competitionScore ?? locationAnalysis.competitionScore,
        overallScore: newOverall,
        populationEstimate: data.localityBenchmark?.populationEstimate || localityBench.populationEstimate,
        incomeLevel: data.localityBenchmark?.incomeLevel || localityBench.incomeLevel,
        benchmarkRentPerSqFt: data.localityBenchmark?.benchmarkRentPerSqFt || localityBench.benchmarkRentPerSqFt,
      });
      addToast(
        `Scanned ${data.places?.length || 0} nearby healthcare facilities within ${radius} km (${data.source === 'verified' ? 'Google Places live' : 'calibrated benchmark'})`,
        'success'
      );
    } catch {
      addToast('Unable to reach Places scanner — using cached locality estimates', 'warning');
    } finally {
      setIsScanningPlaces(false);
    }
  };

  const nearbyPlaces: NearbyPlaceItem[] = locationAnalysis.nearbyPlaces || [];
  const filteredPlaces = useMemo(() => {
    if (placesCategoryFilter === 'all') return nearbyPlaces;
    return nearbyPlaces.filter(p => p.type === placesCategoryFilter);
  }, [nearbyPlaces, placesCategoryFilter]);

  const zones: LocationZone[] = (locationAnalysis.zones || []).map((item: any, idx: number) => ({
    id: item.id || `zone-${idx + 1}`,
    name: item.name || item.areaName || `Micro-Market ${idx + 1}`,
    overallScore: item.overallScore || item.score || 80,
    estimatedRentRange: item.estimatedRentRange || item.rentRange || '₹35,000 - ₹50,000 / mo',
    competitionLevel: item.competitionLevel || 'Moderate',
    demandLevel: item.demandLevel || 'High',
    pros: item.pros || ['High residential density in 2km radius', 'Good road visibility'],
    cons: item.cons || ['Peak hour traffic congestion'],
    recommendation: item.recommendation || 'Favorable location for outpatient footfall.',
    lat: item.lat || currentCoords.lat + (idx === 0 ? 0.003 : idx === 1 ? -0.004 : -0.01),
    lng: item.lng || currentCoords.lng + (idx === 0 ? 0.004 : idx === 1 ? -0.003 : 0.012),
  }));

  const allSpaces = useMemo<AvailableClinicSpace[]>(() => {
    return getAvailableSpacesForLocation(
      clinic.location.city,
      clinic.location.area,
      currentCoords.lat,
      currentCoords.lng
    );
  }, [clinic.location.city, clinic.location.area, currentCoords.lat, currentCoords.lng]);

  const filteredSpaces = useMemo(() => {
    if (spaceFilter === 'ground') return allSpaces.filter(s => s.floor.toLowerCase().includes('ground'));
    if (spaceFilter === 'budget') return allSpaces.filter(s => s.monthlyRent <= 40000);
    if (spaceFilter === 'large') return allSpaces.filter(s => s.carpetAreaSqFt >= 1000);
    return allSpaces;
  }, [allSpaces, spaceFilter]);

  const demandScore = locationAnalysis.demandScore ?? 88;
  const competitionScore = locationAnalysis.competitionScore ?? 76;
  const accessibilityScore = locationAnalysis.accessibilityScore ?? 91;
  const affordabilityScore = locationAnalysis.affordabilityScore ?? 82;
  const overallScore = locationAnalysis.overallScore || 84;

  const handleSelectArea = (idx: number) => {
    setSelectedAreaIndex(idx);
    const rec = zones[idx];
    if (rec) {
      const areaClean = rec.name.split(' ')[0];
      updateClinic({
        location: {
          ...clinic.location,
          area: areaClean,
          latitude: rec.lat || clinic.location.latitude,
          longitude: rec.lng || clinic.location.longitude,
        },
      });
      addToast(`Selected ${rec.name} as target clinic location`, 'success');
    }
  };

  const handleAdoptSpace = (space: AvailableClinicSpace) => {
    updateClinic({
      location: {
        ...clinic.location,
        preferredLocation: `${space.buildingName}, ${space.address}`,
        approxAreaSqFt: space.carpetAreaSqFt,
        rentPerSqFt: space.ratePerSqFt,
        latitude: space.lat,
        longitude: space.lng,
      },
      budget: {
        ...clinic.budget,
        monthlyRentBudget: space.monthlyRent,
      },
    });
    setFocusedSpaceId(space.id);
    addToast(`Clinic premises updated to ${space.buildingName} (${formatINR(space.monthlyRent)}/mo)`, 'success');
  };

  const handleFocusOnMap = (space: AvailableClinicSpace) => {
    setFocusedSpaceId(space.id);
    const mapEl = document.getElementById('clinic-google-map-container');
    if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleConfirmVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitingSpace) return;
    setVisitConfirmedPass({
      passId: `VISIT-${Math.floor(100000 + Math.random() * 900000)}`,
      spaceTitle: visitingSpace.title,
      buildingName: visitingSpace.buildingName,
      address: visitingSpace.address,
      date: visitDate,
      slot: visitSlot,
      contactPerson: visitingSpace.contactPerson,
      contactPhone: visitingSpace.contactPhone,
    });
    addToast(`Site visit confirmed for ${visitingSpace.buildingName}!`, 'success');
  };

  const [showLocationSelector, setShowLocationSelector] = useState(false);
  const [analysisState, setAnalysisState] = useState(() => {
    const details = findCityDetails(clinic.location.city);
    return details?.state.name || clinic.location.state || 'Rajasthan';
  });
  const stateCitiesList = useMemo(() => getCitiesForState(analysisState), [analysisState]);

  const handleSwitchState = (newState: string) => {
    setAnalysisState(newState);
    const cities = getCitiesForState(newState);
    if (cities.length > 0) {
      const target = cities[0];
      updateClinic({
        location: {
          ...clinic.location,
          city: target.name,
          area: target.popularAreas?.[0] || 'Central Area',
          state: newState,
          latitude: target.lat,
          longitude: target.lng,
        },
      });
    }
  };

  const handleSwitchCity = (targetCity: string) => {
    setShowLocationSelector(false);
    const details = findCityDetails(targetCity);
    if (details) {
      if (details.state.name !== analysisState) setAnalysisState(details.state.name);
      updateClinic({
        location: {
          ...clinic.location,
          city: details.city.name,
          area: details.city.popularAreas?.[0] || 'Central Area',
          state: details.state.name,
          latitude: details.city.lat,
          longitude: details.city.lng,
        },
      });
      return;
    }
    const resolved = resolveLocationCoordinates(targetCity, targetCity);
    updateClinic({
      location: {
        ...clinic.location,
        city: resolved.city,
        area: resolved.area,
        state: resolved.state || clinic.location.state,
        latitude: resolved.lat,
        longitude: resolved.lng,
      },
    });
  };

  return (
    <ModulePageShell
      stepNumber={2}
      totalSteps={8}
      title={`Location & Market Intelligence: ${clinic.location.city}`}
      description={`Google Maps + Google Places competitor radar (1–3 km), locality demographics, and rent/sq.ft benchmarking for ${clinic.clinicType}.`}
      statusBadge="In Progress"
      primaryActionLabel="Save & Continue to Equipment"
      onPrimaryAction={() => setActiveView('equipment')}
      secondaryActionLabel="Back to Profile"
      onSecondaryAction={() => setActiveView('profile')}
      summaryMetrics={[
        {
          label: 'Location Viability',
          value: `${overallScore}/100`,
          subtext: `Competition score: ${competitionScore}/100`,
        },
        {
          label: 'Rent / Sq.Ft vs Benchmark',
          value: `₹${rentPerSqFt}/sq.ft`,
          subtext: `City ref: ₹${localityBench.benchmarkRentPerSqFt}/sq.ft (${rentRatioVsBench >= 0 ? '+' : ''}${rentRatioVsBench}%)`,
        },
        {
          label: '3km Catchment Population',
          value: locationAnalysis.populationEstimate || localityBench.populationEstimate,
          subtext: `${locationAnalysis.incomeLevel || localityBench.incomeLevel} income profile`,
        },
        {
          label: 'Available Spaces',
          value: `${allSpaces.length} Units`,
          subtext: 'Medical-ready leases nearby',
        },
      ]}
    >
      {/* 1. REAL GOOGLE MAPS INTERACTIVE CATCHMENT & SPACES EXPLORER */}
      <div id="clinic-google-map-container" className="mb-6 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-700" />
              <span>Interactive Google Map & Available Spaces</span>
            </h3>
            <p className="text-xs text-slate-500">
              Drag, zoom, inspect commercial leases, or relocate your planned clinic pin.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <DataBadge type="verified" size="xs" lastUpdated={locationAnalysis.lastUpdated} />
          </div>
        </div>

        {/* Collapsible State & City Switcher */}
        {!showLocationSelector ? (
          <div className="flex items-center justify-between p-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-teal-700" />
              <span className="font-bold text-slate-700">Catchment:</span>
              <span className="font-extrabold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-md">
                {clinic.location.city}, {analysisState}
              </span>
              <span className="text-slate-500 hidden sm:inline text-[11px]">({clinic.location.area || 'Central Area'})</span>
            </div>
            <button
              type="button"
              onClick={() => setShowLocationSelector(true)}
              className="px-2.5 py-1 bg-white hover:bg-teal-50 text-teal-700 border border-slate-300 hover:border-teal-300 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>Change State / City</span>
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-700">State:</span>
              <select
                value={analysisState}
                onChange={e => handleSwitchState(e.target.value)}
                className="bg-white text-slate-900 font-bold text-xs py-1 px-2 rounded-lg border border-slate-300"
              >
                {getAllStates().map(st => <option key={st} value={st}>{st}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-2">
              <span className="text-[11px] font-bold text-slate-700">City:</span>
              <select
                value={clinic.location.city}
                onChange={e => handleSwitchCity(e.target.value)}
                className="bg-teal-50 text-teal-900 font-bold text-xs py-1 px-2 rounded-lg border border-teal-300"
              >
                <optgroup label={`${analysisState} Cities`}>
                  {stateCitiesList.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                </optgroup>
                <optgroup label="Other Metros">
                  {getAllCities().filter(c => c.state !== analysisState && c.tier === 1).map(c => (
                    <option key={c.name} value={c.name}>{c.name} ({c.state})</option>
                  ))}
                </optgroup>
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowLocationSelector(false)}
              className="ml-auto px-2 py-1 bg-white hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-bold flex items-center gap-1 border border-slate-200"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close</span>
            </button>
          </div>
        )}

        <RealClinicLocationMap
          height="460px"
          showMicroMarkets={true}
          showAvailableSpaces={true}
          allowPinRelocation={true}
          focusedSpaceId={focusedSpaceId}
          onZoneSelected={(zone) => {
            const idx = zones.findIndex(z => z.id === zone.id || z.name === zone.name);
            if (idx >= 0) setSelectedAreaIndex(idx);
          }}
          onSpaceSelected={(space) => setFocusedSpaceId(space.id)}
          onBookSiteVisit={(space) => {
            setVisitingSpace(space);
            setVisitConfirmedPass(null);
          }}
        />
      </div>

      {/* 2. GOOGLE PLACES COMPETITOR RADAR & LOCALITY BENCHMARKS */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs mb-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Radar className="w-4 h-4 text-teal-700" />
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Nearby Clinics, Pharmacies & Hospitals ({scanRadiusKm} km Radius)
              </h3>
              <DataBadge type={placesSource} size="xs" lastUpdated={locationAnalysis.lastUpdated} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Queries Google Places API around your clinic coordinates to calculate real competition density & pharmacy synergy.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex bg-slate-100 p-0.5 rounded-xl border border-slate-200">
              {([1, 2, 3] as const).map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleScanNearbyPlaces(r)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                    scanRadiusKm === r ? 'bg-teal-700 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {r} km
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={isScanningPlaces}
              onClick={() => handleScanNearbyPlaces(scanRadiusKm)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanningPlaces ? 'animate-spin' : ''}`} />
              <span>{isScanningPlaces ? 'Scanning Places...' : 'Scan Competitors'}</span>
            </button>
          </div>
        </div>

        {/* Locality Demographics + Rent Benchmark Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-teal-700" /> Catchment Demographics
              </span>
              <DataBadge type="benchmark" size="xs" />
            </div>
            <div className="text-sm font-extrabold text-slate-900">
              {locationAnalysis.populationEstimate || localityBench.populationEstimate}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Income Tier: <strong className="text-slate-800">{locationAnalysis.incomeLevel || localityBench.incomeLevel}</strong> ({localityBench.tier})
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5 text-teal-700" /> Rent / Sq.Ft Comparison
              </span>
              <DataBadge type="input" size="xs" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-extrabold text-slate-900 font-mono">₹{rentPerSqFt}/sq.ft</span>
              <span className={`text-[11px] font-bold ${rentRatioVsBench > 15 ? 'text-amber-700' : 'text-emerald-700'}`}>
                ({rentRatioVsBench >= 0 ? `+${rentRatioVsBench}%` : `${rentRatioVsBench}%`} vs ₹{localityBench.benchmarkRentPerSqFt} avg)
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-2">
              <div
                className={`h-full rounded-full ${rentRatioVsBench > 15 ? 'bg-amber-500' : 'bg-emerald-600'}`}
                style={{ width: `${Math.min(100, Math.max(15, Math.round((rentPerSqFt / (localityBench.benchmarkRentPerSqFt * 1.5)) * 100)))}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-teal-50/60 border border-teal-200 text-xs">
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-teal-900">Competition Balance Score</span>
              <span className="text-sm font-extrabold text-teal-800">{competitionScore}/100</span>
            </div>
            <div className="text-[11px] text-teal-900">
              {locationAnalysis.nearbyCounts ? (
                <span>
                  <strong>{locationAnalysis.nearbyCounts.clinics}</strong> Clinics •{' '}
                  <strong>{locationAnalysis.nearbyCounts.pharmacies}</strong> Pharmacies •{' '}
                  <strong>{locationAnalysis.nearbyCounts.hospitals}</strong> Hospitals
                </span>
              ) : (
                <span>Click "Scan Competitors" to fetch live counts within {scanRadiusKm} km.</span>
              )}
            </div>
          </div>
        </div>

        {/* Scanned Places Results */}
        {nearbyPlaces.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(['all', 'clinic', 'pharmacy', 'hospital', 'diagnostic'] as const).map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPlacesCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-colors ${
                    placesCategoryFilter === cat
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat === 'all' ? `All (${nearbyPlaces.length})` : `${cat}s`}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredPlaces.slice(0, 9).map(place => (
                <div key={place.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        place.type === 'clinic' ? 'bg-rose-100 text-rose-800'
                        : place.type === 'pharmacy' ? 'bg-emerald-100 text-emerald-800'
                        : place.type === 'hospital' ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-amber-100 text-amber-800'
                      }`}>
                        {place.type}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {(place.distanceMeters / 1000).toFixed(1)} km
                      </span>
                    </div>
                    <div className="font-bold text-slate-900 mt-1 line-clamp-1">{place.name}</div>
                    <div className="text-[11px] text-slate-500 line-clamp-1">{place.address}</div>
                  </div>
                  {place.rating && (
                    <div className="mt-2 flex items-center gap-1 text-[11px] text-slate-700">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      <span className="font-bold">{place.rating}</span>
                      {place.userRatingCount ? <span className="text-slate-400">({place.userRatingCount})</span> : null}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3. AVAILABLE COMMERCIAL & MEDICAL SPACES FOR LEASE */}
      <div className="mb-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-700" />
              <h3 className="text-base font-bold text-slate-900">
                Available Spaces for Rent Near {clinic.location.area}, {clinic.location.city}
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              Medical-ready spaces with 3-phase power, plumbing, and ground-floor patient access
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
            {([
              { id: 'all', label: `All (${allSpaces.length})` },
              { id: 'ground', label: 'Ground Floor' },
              { id: 'budget', label: 'Under ₹40k/mo' },
              { id: 'large', label: '1000+ Sq.Ft' },
            ] as const).map(f => (
              <button
                key={f.id}
                onClick={() => setSpaceFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl font-semibold text-xs whitespace-nowrap transition-colors ${
                  spaceFilter === f.id
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSpaces.map((space) => {
            const isCurrentlySelected =
              clinic.location.preferredLocation.includes(space.buildingName) ||
              (Math.abs((clinic.location.latitude || 0) - space.lat) < 0.0001 &&
                Math.abs((clinic.location.longitude || 0) - space.lng) < 0.0001);
            const isMapFocused = focusedSpaceId === space.id;

            return (
              <div
                key={space.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between bg-white ${
                  isCurrentlySelected
                    ? 'border-emerald-600 ring-2 ring-emerald-600/30 shadow-md bg-emerald-50/20'
                    : isMapFocused
                    ? 'border-teal-600 ring-1 ring-teal-600 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 shadow-2xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                      {space.badge || 'Commercial Lease'}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                      <Navigation className="w-3 h-3 text-teal-600" />
                      <span>~{space.distanceMeters}m</span>
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 line-clamp-1">{space.buildingName}</h4>
                  <p className="text-xs text-slate-600 font-medium mb-1 line-clamp-1">{space.title}</p>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{space.address}</p>

                  <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-slate-500 font-semibold uppercase">Monthly Rent</div>
                      <div className="text-base font-extrabold text-slate-900">
                        {formatINR(space.monthlyRent)}<span className="text-[11px] font-normal text-slate-500">/mo</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-500 font-semibold uppercase">Carpet Area</div>
                      <div className="text-xs font-bold text-slate-800">
                        {space.carpetAreaSqFt} sq.ft
                        <span className="block text-[10px] font-normal text-slate-400">₹{space.ratePerSqFt}/sq.ft</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1">
                    {space.medicalSuitability.slice(0, 3).map((item, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-[11px] text-slate-600">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleFocusOnMap(space)}
                      className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Pinpoint</span>
                    </button>
                    <button
                      onClick={() => {
                        setVisitingSpace(space);
                        setVisitConfirmedPass(null);
                      }}
                      className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Book Visit</span>
                    </button>
                  </div>
                  {isCurrentlySelected ? (
                    <div className="w-full py-2 bg-emerald-100/80 text-emerald-900 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border border-emerald-300">
                      <Check className="w-4 h-4 text-emerald-700" />
                      <span>Active Clinic Premises</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleAdoptSpace(space)}
                      className="w-full py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Building2 className="w-4 h-4" />
                      <span>Select as Clinic Location</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. 4 Factor Breakdown Progress Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Demographic Demand', score: demandScore, note: 'Strong residential outpatient footfall potential.' },
          { label: 'Competition Balance', score: competitionScore, note: 'Calibrated from nearby clinic & pharmacy density.' },
          { label: 'Transit Accessibility', score: accessibilityScore, note: 'Main arterial access with public transit nearby.' },
          { label: 'Rental Affordability', score: affordabilityScore, note: 'Aligned against local commercial lease benchmarks.' },
        ].map(f => (
          <div key={f.label} className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-bold text-slate-700 uppercase tracking-wider">{f.label}</span>
              <span className="font-extrabold text-teal-700 text-sm">{f.score}/100</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-2">
              <div className="bg-teal-700 h-full rounded-full" style={{ width: `${f.score}%` }} />
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">{f.note}</p>
          </div>
        ))}
      </div>

      {/* 5. Candidate Micro-Market Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Evaluated Micro-Markets in {clinic.location.city}</h3>
            <p className="text-xs text-slate-500">Click a zone to calibrate estimates and center the map</p>
          </div>
          <DataBadge type="benchmark" size="xs" lastUpdated={locationAnalysis.lastUpdated} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {zones.map((rec, idx) => {
            const isSelected = selectedAreaIndex === idx;
            return (
              <div
                key={rec.id || rec.name}
                onClick={() => handleSelectArea(idx)}
                className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'border-teal-700 bg-teal-50/40 shadow-xs ring-1 ring-teal-700'
                    : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h4 className="text-sm font-bold text-slate-900">{rec.name}</h4>
                    <span className="text-xs font-bold text-teal-800 bg-teal-100/70 px-2 py-0.5 rounded-full">{rec.overallScore}/100</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{rec.recommendation}</p>
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs">
                    <div className="flex justify-between"><span className="text-slate-500">Est. Rent:</span><span className="font-semibold text-slate-800">{rec.estimatedRentRange}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Competition:</span><span className="font-semibold text-slate-800">{rec.competitionLevel}</span></div>
                  </div>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100 text-xs font-semibold text-teal-700">
                  {isSelected ? '✓ Active Selection' : 'Click to Center Map'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Site Visit Booking Modal */}
      {visitingSpace && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 bg-gradient-to-r from-teal-800 to-teal-700 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-teal-200 tracking-wider">Site Walkthrough</span>
                <h3 className="text-base font-bold text-white mt-0.5">Schedule Visit: {visitingSpace.buildingName}</h3>
              </div>
              <button onClick={() => { setVisitingSpace(null); setVisitConfirmedPass(null); }} className="p-1 rounded-full text-teal-200 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {!visitConfirmedPass ? (
                <form onSubmit={handleConfirmVisit} className="space-y-4">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                    <div className="font-semibold text-slate-800">{visitingSpace.address}</div>
                    <div className="font-bold text-teal-800 shrink-0 ml-2">{formatINR(visitingSpace.monthlyRent)}/mo</div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Date</label>
                      <input type="date" value={visitDate} onChange={e => setVisitDate(e.target.value)} className="w-full text-xs p-2.5 rounded-xl border border-slate-200" required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Time Slot</label>
                      <select value={visitSlot} onChange={e => setVisitSlot(e.target.value as any)} className="w-full text-xs p-2.5 rounded-xl border border-slate-200">
                        <option value="10:00 AM">Morning (10:00 AM)</option>
                        <option value="02:30 PM">Afternoon (02:30 PM)</option>
                        <option value="05:00 PM">Evening (05:00 PM)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input type="text" value={visitorName} onChange={e => setVisitorName(e.target.value)} placeholder="Doctor Name" className="w-full text-xs p-2.5 rounded-xl border border-slate-200" required />
                    <input type="tel" value={visitorPhone} onChange={e => setVisitorPhone(e.target.value)} placeholder="Phone" className="w-full text-xs p-2.5 rounded-xl border border-slate-200" required />
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-[11px] text-emerald-900 flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>Includes electrical load check, plumbing verification, and commercial zoning review.</span>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setVisitingSpace(null)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600">Cancel</button>
                    <button type="submit" className="px-5 py-2 rounded-xl text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white">Confirm Pass</button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-1.5">
                    <div className="font-mono font-bold text-emerald-900">PASS ID: {visitConfirmedPass.passId}</div>
                    <div>Property: <strong>{visitConfirmedPass.buildingName}</strong></div>
                    <div>Slot: <strong>{visitConfirmedPass.date} at {visitConfirmedPass.slot}</strong></div>
                    <div>Contact: <strong>{visitConfirmedPass.contactPerson}</strong> ({visitConfirmedPass.contactPhone})</div>
                  </div>
                  <div className="flex justify-between">
                    <button onClick={() => handleAdoptSpace(visitingSpace)} className="px-4 py-2 bg-teal-700 text-white rounded-xl text-xs font-bold">Adopt as Premises</button>
                    <button onClick={() => { setVisitingSpace(null); setVisitConfirmedPass(null); }} className="px-4 py-2 bg-slate-100 text-slate-800 rounded-xl text-xs font-semibold">Close</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ModulePageShell>
  );
};
