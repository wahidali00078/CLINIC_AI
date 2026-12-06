import {
  Clinic,
  ClinicType,
  CostStructure,
  EquipmentItem,
  FinancialScenario,
  LegalChecklistItem,
  LocationAnalysis,
  RevenueForecast,
  StaffRoleItem,
} from '../types';
import {
  SPECIALITY_TEMPLATES,
  buildEquipmentFromTemplate,
  buildStaffFromTemplate,
} from './specialityTemplates';
import { generateStateLegalChecklist } from './stateLegalRules';
import {
  computeCostStructureWithReserve,
  computeRampUpRevenueForecast,
  getLocalityBenchmark,
} from './financialEngine';

export const CLINIC_TYPES: ClinicType[] = [
  'General Clinic',
  'Dental Clinic',
  'Pediatric Clinic',
  'Dermatology Clinic',
  'Eye Clinic',
  'Physiotherapy Clinic',
  'Gynecology Clinic',
  'Diagnostic Center',
  'Other',
];

export const CLINIC_SERVICES_PRESETS: Record<ClinicType, string[]> = {
  'General Clinic': SPECIALITY_TEMPLATES['General Clinic'].services,
  'Dental Clinic': SPECIALITY_TEMPLATES['Dental Clinic'].services,
  'Pediatric Clinic': SPECIALITY_TEMPLATES['Pediatric Clinic'].services,
  'Dermatology Clinic': SPECIALITY_TEMPLATES['Dermatology Clinic'].services,
  'Eye Clinic': SPECIALITY_TEMPLATES['Eye Clinic'].services,
  'Physiotherapy Clinic': SPECIALITY_TEMPLATES['Physiotherapy Clinic'].services,
  'Gynecology Clinic': SPECIALITY_TEMPLATES['Gynecology Clinic'].services,
  'Diagnostic Center': SPECIALITY_TEMPLATES['Diagnostic Center'].services,
  'Other': SPECIALITY_TEMPLATES['Other'].services,
};

// Generates equipment for a given clinic type with min/typical/max/refurbished pricing
export function generateInitialEquipment(
  clinicId: string,
  clinicType: ClinicType,
  _currency: string = '₹',
  condition: 'new' | 'refurbished' = 'new'
): EquipmentItem[] {
  return buildEquipmentFromTemplate(clinicId, clinicType, condition);
}
// Generates recommended staff roles based on clinic capacity & type
export function generateInitialStaff(
  clinicId: string,
  clinicType: ClinicType,
  patientsPerDay: number = 30
): StaffRoleItem[] {
  return buildStaffFromTemplate(clinicId, clinicType, patientsPerDay);
}

// Generates state-specific & speciality-specific legal checklist with Gantt timeline metadata
export function generateInitialLegalChecklist(
  clinicId: string,
  location: string = 'Jaipur, Rajasthan',
  clinicType: ClinicType = 'General Clinic'
): LegalChecklistItem[] {
  const parts = location.split(',').map(s => s.trim()).filter(Boolean);
  const city = parts[0] || 'Jaipur';
  const state = parts[1] || parts[0] || 'Rajasthan';
  return generateStateLegalChecklist(clinicId, state, city, clinicType);
}

export const CITY_COORDINATES: Record<string, { lat: number; lng: number; city?: string; area?: string; state?: string }> = {
  // Metro Cities & Capital Hubs
  jaipur: { lat: 26.8532, lng: 75.8052, city: 'Jaipur', state: 'Rajasthan' },
  mumbai: { lat: 19.076, lng: 72.8777, city: 'Mumbai', state: 'Maharashtra' },
  delhi: { lat: 28.6139, lng: 77.209, city: 'Delhi', state: 'Delhi NCR' },
  'delhi ncr': { lat: 28.6139, lng: 77.209, city: 'Delhi NCR', state: 'Delhi NCR' },
  'new delhi': { lat: 28.6139, lng: 77.209, city: 'New Delhi', state: 'Delhi NCR' },
  bengaluru: { lat: 12.9716, lng: 77.5946, city: 'Bengaluru', state: 'Karnataka' },
  bangalore: { lat: 12.9716, lng: 77.5946, city: 'Bengaluru', state: 'Karnataka' },
  hyderabad: { lat: 17.385, lng: 78.4867, city: 'Hyderabad', state: 'Telangana' },
  chennai: { lat: 13.0827, lng: 80.2707, city: 'Chennai', state: 'Tamil Nadu' },
  pune: { lat: 18.5204, lng: 73.8567, city: 'Pune', state: 'Maharashtra' },
  ahmedabad: { lat: 23.0225, lng: 72.5714, city: 'Ahmedabad', state: 'Gujarat' },
  kolkata: { lat: 22.5726, lng: 88.3639, city: 'Kolkata', state: 'West Bengal' },
  surat: { lat: 21.1702, lng: 72.8311, city: 'Surat', state: 'Gujarat' },
  indore: { lat: 22.7196, lng: 75.8577, city: 'Indore', state: 'Madhya Pradesh' },
  lucknow: { lat: 26.8467, lng: 80.9462, city: 'Lucknow', state: 'Uttar Pradesh' },
  chandigarh: { lat: 30.7333, lng: 76.7794, city: 'Chandigarh', state: 'Punjab / Haryana' },
  bhopal: { lat: 23.2599, lng: 77.4126, city: 'Bhopal', state: 'Madhya Pradesh' },
  patna: { lat: 25.6116, lng: 85.144, city: 'Patna', state: 'Bihar' },
  vadodara: { lat: 22.3072, lng: 73.1812, city: 'Vadodara', state: 'Gujarat' },
  nagpur: { lat: 21.1458, lng: 79.0882, city: 'Nagpur', state: 'Maharashtra' },
  kochi: { lat: 9.9312, lng: 76.2673, city: 'Kochi', state: 'Kerala' },
  cochin: { lat: 9.9312, lng: 76.2673, city: 'Kochi', state: 'Kerala' },
  thiruvananthapuram: { lat: 8.5241, lng: 76.9366, city: 'Thiruvananthapuram', state: 'Kerala' },
  trivandrum: { lat: 8.5241, lng: 76.9366, city: 'Thiruvananthapuram', state: 'Kerala' },
  coimbatore: { lat: 11.0168, lng: 76.9558, city: 'Coimbatore', state: 'Tamil Nadu' },
  visakhapatnam: { lat: 17.6868, lng: 83.2185, city: 'Visakhapatnam', state: 'Andhra Pradesh' },
  vizag: { lat: 17.6868, lng: 83.2185, city: 'Visakhapatnam', state: 'Andhra Pradesh' },
  dehradun: { lat: 30.3165, lng: 78.0322, city: 'Dehradun', state: 'Uttarakhand' },
  jodhpur: { lat: 26.2389, lng: 73.0243, city: 'Jodhpur', state: 'Rajasthan' },
  udaipur: { lat: 24.5854, lng: 73.7125, city: 'Udaipur', state: 'Rajasthan' },
  kota: { lat: 25.2138, lng: 75.8648, city: 'Kota', state: 'Rajasthan' },
  noida: { lat: 28.5355, lng: 77.391, city: 'Noida', state: 'Uttar Pradesh' },
  'greater noida': { lat: 28.4744, lng: 77.504, city: 'Greater Noida', state: 'Uttar Pradesh' },
  gurgaon: { lat: 28.4595, lng: 77.0266, city: 'Gurugram', state: 'Haryana' },
  gurugram: { lat: 28.4595, lng: 77.0266, city: 'Gurugram', state: 'Haryana' },
  faridabad: { lat: 28.4089, lng: 77.3178, city: 'Faridabad', state: 'Haryana' },
  ghaziabad: { lat: 28.6692, lng: 77.4538, city: 'Ghaziabad', state: 'Uttar Pradesh' },
  nashik: { lat: 19.9975, lng: 73.7898, city: 'Nashik', state: 'Maharashtra' },
  aurangabad: { lat: 19.8762, lng: 75.3433, city: 'Chhatrapati Sambhajinagar', state: 'Maharashtra' },
  thane: { lat: 19.2183, lng: 72.9781, city: 'Thane', state: 'Maharashtra' },
  'navi mumbai': { lat: 19.033, lng: 73.0297, city: 'Navi Mumbai', state: 'Maharashtra' },
  goa: { lat: 15.2993, lng: 74.124, city: 'Goa (Panaji)', state: 'Goa' },
  panaji: { lat: 15.4909, lng: 73.8278, city: 'Panaji', state: 'Goa' },
  varanasi: { lat: 25.3176, lng: 82.9739, city: 'Varanasi', state: 'Uttar Pradesh' },
  kanpur: { lat: 26.4499, lng: 80.3319, city: 'Kanpur', state: 'Uttar Pradesh' },
  amritsar: { lat: 31.634, lng: 74.8723, city: 'Amritsar', state: 'Punjab' },
  ludhiana: { lat: 30.901, lng: 75.8573, city: 'Ludhiana', state: 'Punjab' },
  guwahati: { lat: 26.1445, lng: 91.7362, city: 'Guwahati', state: 'Assam' },
  bhubaneswar: { lat: 20.2961, lng: 85.8245, city: 'Bhubaneswar', state: 'Odisha' },
  raipur: { lat: 21.2514, lng: 81.6296, city: 'Raipur', state: 'Chhattisgarh' },
  ranchi: { lat: 23.3441, lng: 85.3096, city: 'Ranchi', state: 'Jharkhand' },
  mysore: { lat: 12.2958, lng: 76.6394, city: 'Mysuru', state: 'Karnataka' },
  mangalore: { lat: 12.9141, lng: 74.856, city: 'Mangaluru', state: 'Karnataka' },

  // Key Micro-Markets - Mumbai
  andheri: { lat: 19.1136, lng: 72.8697, city: 'Mumbai', area: 'Andheri', state: 'Maharashtra' },
  'andheri east': { lat: 19.1177, lng: 72.8631, city: 'Mumbai', area: 'Andheri East', state: 'Maharashtra' },
  'andheri west': { lat: 19.1363, lng: 72.8277, city: 'Mumbai', area: 'Andheri West', state: 'Maharashtra' },
  bandra: { lat: 19.0596, lng: 72.8295, city: 'Mumbai', area: 'Bandra West', state: 'Maharashtra' },
  'bandra west': { lat: 19.0596, lng: 72.8295, city: 'Mumbai', area: 'Bandra West', state: 'Maharashtra' },
  juhu: { lat: 19.1075, lng: 72.8263, city: 'Mumbai', area: 'Juhu', state: 'Maharashtra' },
  powai: { lat: 19.1197, lng: 72.9051, city: 'Mumbai', area: 'Powai', state: 'Maharashtra' },
  borivali: { lat: 19.2307, lng: 72.8567, city: 'Mumbai', area: 'Borivali', state: 'Maharashtra' },
  dadar: { lat: 19.0178, lng: 72.8478, city: 'Mumbai', area: 'Dadar', state: 'Maharashtra' },
  goregaon: { lat: 19.1663, lng: 72.8526, city: 'Mumbai', area: 'Goregaon', state: 'Maharashtra' },
  malad: { lat: 19.1874, lng: 72.8484, city: 'Mumbai', area: 'Malad', state: 'Maharashtra' },
  colaba: { lat: 18.9067, lng: 72.8147, city: 'Mumbai', area: 'Colaba', state: 'Maharashtra' },
  worli: { lat: 19.0176, lng: 72.8194, city: 'Mumbai', area: 'Worli', state: 'Maharashtra' },
  ghatkopar: { lat: 19.086, lng: 72.909, city: 'Mumbai', area: 'Ghatkopar', state: 'Maharashtra' },
  chembur: { lat: 19.0622, lng: 72.8997, city: 'Mumbai', area: 'Chembur', state: 'Maharashtra' },
  vashi: { lat: 19.0771, lng: 72.9986, city: 'Navi Mumbai', area: 'Vashi', state: 'Maharashtra' },

  // Key Micro-Markets - Bengaluru
  indiranagar: { lat: 12.9784, lng: 73.6445, city: 'Bengaluru', area: 'Indiranagar', state: 'Karnataka' },
  koramangala: { lat: 12.9352, lng: 77.6245, city: 'Bengaluru', area: 'Koramangala', state: 'Karnataka' },
  whitefield: { lat: 12.9698, lng: 77.75, city: 'Bengaluru', area: 'Whitefield', state: 'Karnataka' },
  'hsr layout': { lat: 12.9121, lng: 77.6446, city: 'Bengaluru', area: 'HSR Layout', state: 'Karnataka' },
  jayanagar: { lat: 12.9308, lng: 77.5838, city: 'Bengaluru', area: 'Jayanagar', state: 'Karnataka' },
  'jp nagar': { lat: 12.9077, lng: 77.5855, city: 'Bengaluru', area: 'JP Nagar', state: 'Karnataka' },
  'electronic city': { lat: 12.8452, lng: 77.6602, city: 'Bengaluru', area: 'Electronic City', state: 'Karnataka' },
  marathahalli: { lat: 12.9591, lng: 77.6974, city: 'Bengaluru', area: 'Marathahalli', state: 'Karnataka' },
  hebbal: { lat: 13.0358, lng: 77.597, city: 'Bengaluru', area: 'Hebbal', state: 'Karnataka' },
  malleshwaram: { lat: 13.0031, lng: 77.5643, city: 'Bengaluru', area: 'Malleshwaram', state: 'Karnataka' },
  bellandur: { lat: 12.9304, lng: 77.6784, city: 'Bengaluru', area: 'Bellandur', state: 'Karnataka' },

  // Key Micro-Markets - Delhi NCR
  'connaught place': { lat: 28.6304, lng: 77.2177, city: 'New Delhi', area: 'Connaught Place', state: 'Delhi NCR' },
  'south extension': { lat: 28.5728, lng: 77.2215, city: 'New Delhi', area: 'South Extension', state: 'Delhi NCR' },
  rohini: { lat: 28.716, lng: 77.118, city: 'Delhi', area: 'Rohini', state: 'Delhi NCR' },
  dwarka: { lat: 28.5921, lng: 77.046, city: 'Delhi', area: 'Dwarka', state: 'Delhi NCR' },
  saket: { lat: 28.5245, lng: 77.2066, city: 'New Delhi', area: 'Saket', state: 'Delhi NCR' },
  'hauz khas': { lat: 28.5494, lng: 77.2001, city: 'New Delhi', area: 'Hauz Khas', state: 'Delhi NCR' },
  'lajpat nagar': { lat: 28.57, lng: 77.2434, city: 'New Delhi', area: 'Lajpat Nagar', state: 'Delhi NCR' },
  'karol bagh': { lat: 28.6514, lng: 77.1907, city: 'New Delhi', area: 'Karol Bagh', state: 'Delhi NCR' },
  'dlf cyber city': { lat: 28.4952, lng: 77.0895, city: 'Gurugram', area: 'DLF Cyber City', state: 'Haryana' },
  'sector 18 noida': { lat: 28.5708, lng: 77.3261, city: 'Noida', area: 'Sector 18', state: 'Uttar Pradesh' },
  'sector 62 noida': { lat: 28.6278, lng: 77.3625, city: 'Noida', area: 'Sector 62', state: 'Uttar Pradesh' },

  // Key Micro-Markets - Pune
  kothrud: { lat: 18.5074, lng: 73.8077, city: 'Pune', area: 'Kothrud', state: 'Maharashtra' },
  wakad: { lat: 18.5987, lng: 73.7667, city: 'Pune', area: 'Wakad', state: 'Maharashtra' },
  baner: { lat: 18.559, lng: 73.7868, city: 'Pune', area: 'Baner', state: 'Maharashtra' },
  hinjawadi: { lat: 18.5913, lng: 73.7389, city: 'Pune', area: 'Hinjawadi', state: 'Maharashtra' },
  'viman nagar': { lat: 18.5679, lng: 73.9143, city: 'Pune', area: 'Viman Nagar', state: 'Maharashtra' },
  'kalyani nagar': { lat: 18.5482, lng: 73.9025, city: 'Pune', area: 'Kalyani Nagar', state: 'Maharashtra' },
  aundh: { lat: 18.5626, lng: 73.8087, city: 'Pune', area: 'Aundh', state: 'Maharashtra' },
  hadapsar: { lat: 18.5089, lng: 73.926, city: 'Pune', area: 'Hadapsar', state: 'Maharashtra' },

  // Key Micro-Markets - Hyderabad
  'banjara hills': { lat: 17.4156, lng: 78.4357, city: 'Hyderabad', area: 'Banjara Hills', state: 'Telangana' },
  'jubilee hills': { lat: 17.4319, lng: 78.4074, city: 'Hyderabad', area: 'Jubilee Hills', state: 'Telangana' },
  gachibowli: { lat: 17.4401, lng: 78.3489, city: 'Hyderabad', area: 'Gachibowli', state: 'Telangana' },
  'hitec city': { lat: 17.4474, lng: 78.3762, city: 'Hyderabad', area: 'Hitec City', state: 'Telangana' },
  madhapur: { lat: 17.4483, lng: 78.3915, city: 'Hyderabad', area: 'Madhapur', state: 'Telangana' },
  kukatpally: { lat: 17.4849, lng: 78.4138, city: 'Hyderabad', area: 'Kukatpally', state: 'Telangana' },
  kondapur: { lat: 17.4699, lng: 78.3578, city: 'Hyderabad', area: 'Kondapur', state: 'Telangana' },

  // Key Micro-Markets - Jaipur
  'malviya nagar': { lat: 26.8532, lng: 75.8052, city: 'Jaipur', area: 'Malviya Nagar', state: 'Rajasthan' },
  'vaishali nagar': { lat: 26.906, lng: 75.7431, city: 'Jaipur', area: 'Vaishali Nagar', state: 'Rajasthan' },
  mansarovar: { lat: 26.8549, lng: 75.7663, city: 'Jaipur', area: 'Mansarovar', state: 'Rajasthan' },
  'c-scheme': { lat: 26.9084, lng: 75.7997, city: 'Jaipur', area: 'C-Scheme', state: 'Rajasthan' },
  'raja park': { lat: 26.8972, lng: 75.8267, city: 'Jaipur', area: 'Raja Park', state: 'Rajasthan' },
  jagatpura: { lat: 26.8229, lng: 75.8398, city: 'Jaipur', area: 'Jagatpura', state: 'Rajasthan' },
  'tonk road': { lat: 26.8617, lng: 75.795, city: 'Jaipur', area: 'Tonk Road', state: 'Rajasthan' },

  // Key Micro-Markets - Chennai
  'anna nagar': { lat: 13.085, lng: 80.2101, city: 'Chennai', area: 'Anna Nagar', state: 'Tamil Nadu' },
  't nagar': { lat: 13.0418, lng: 80.2341, city: 'Chennai', area: 'T. Nagar', state: 'Tamil Nadu' },
  adyar: { lat: 13.0012, lng: 80.2565, city: 'Chennai', area: 'Adyar', state: 'Tamil Nadu' },
  velachery: { lat: 12.9815, lng: 80.218, city: 'Chennai', area: 'Velachery', state: 'Tamil Nadu' },
  omr: { lat: 12.9249, lng: 80.2311, city: 'Chennai', area: 'Old Mahabalipuram Road', state: 'Tamil Nadu' },

  // Key Micro-Markets - Kolkata
  'salt lake': { lat: 22.5867, lng: 88.4178, city: 'Kolkata', area: 'Salt Lake Sector V', state: 'West Bengal' },
  'new town': { lat: 22.5857, lng: 88.4727, city: 'Kolkata', area: 'New Town Action Area I', state: 'West Bengal' },
  'park street': { lat: 22.5535, lng: 88.3524, city: 'Kolkata', area: 'Park Street', state: 'West Bengal' },
  ballygunge: { lat: 22.528, lng: 88.3653, city: 'Kolkata', area: 'Ballygunge', state: 'West Bengal' },

  // Key Micro-Markets - Ahmedabad
  satellite: { lat: 23.0305, lng: 72.5178, city: 'Ahmedabad', area: 'Satellite', state: 'Gujarat' },
  bodakdev: { lat: 23.0454, lng: 72.5108, city: 'Ahmedabad', area: 'Bodakdev', state: 'Gujarat' },
  'sg highway': { lat: 23.0754, lng: 72.5278, city: 'Ahmedabad', area: 'SG Highway', state: 'Gujarat' },
  vastrapur: { lat: 23.035, lng: 72.5293, city: 'Ahmedabad', area: 'Vastrapur', state: 'Gujarat' },
  'prahlad nagar': { lat: 23.0118, lng: 72.5113, city: 'Ahmedabad', area: 'Prahlad Nagar', state: 'Gujarat' },
};

export function getCoordinatesForCity(cityName: string): { lat: number; lng: number } {
  const resolved = resolveLocationCoordinates(cityName);
  return { lat: resolved.lat, lng: resolved.lng };
}

export interface ResolvedLocation {
  lat: number;
  lng: number;
  city: string;
  area: string;
  state?: string;
  matchedName: string;
}

/**
 * Intelligent location coordinate resolution across cities and micro-markets
 */
export function resolveLocationCoordinates(locationInput: string, fallbackCity?: string): ResolvedLocation {
  const raw = (locationInput || '').trim();
  const normalized = raw.toLowerCase().replace(/[,.-]/g, ' ');

  // 1. Exact or partial match in dictionary (prefer longest key match for micro-markets)
  const keys = Object.keys(CITY_COORDINATES).sort((a, b) => b.length - a.length);

  for (const k of keys) {
    // Check if input contains the key as a word or substring
    const regex = new RegExp(`\\b${k}\\b`, 'i');
    if (regex.test(normalized) || normalized.includes(k)) {
      const data = CITY_COORDINATES[k];
      return {
        lat: data.lat,
        lng: data.lng,
        city: data.city || (k.charAt(0).toUpperCase() + k.slice(1)),
        area: data.area || (k.charAt(0).toUpperCase() + k.slice(1)),
        state: data.state || 'India',
        matchedName: k,
      };
    }
  }

  // 2. Fallback to fallbackCity if provided
  if (fallbackCity && fallbackCity !== locationInput) {
    return resolveLocationCoordinates(fallbackCity);
  }

  // 3. Fallback default
  return {
    lat: 26.8532,
    lng: 75.8052,
    city: raw || 'Jaipur',
    area: raw || 'Central Market',
    state: 'Rajasthan',
    matchedName: 'default',
  };
}

// Generates location analysis & scoring with locality demographic & rent benchmarks
export function generateLocationAnalysis(
  clinicId: string,
  city: string = 'Jaipur',
  area: string = 'Malviya Nagar',
  _clinicType: ClinicType = 'General Clinic',
  _patientsPerDay: number = 30
): LocationAnalysis {
  const baseCoords = getCoordinatesForCity(city);
  const bench = getLocalityBenchmark(city);
  const lowRent = Math.round(bench.benchmarkRentPerSqFt * 800 * 0.85);
  const highRent = Math.round(bench.benchmarkRentPerSqFt * 950 * 1.15);

  return {
    clinicId,
    overallScore: 84,
    demandScore: 88,
    competitionScore: 76,
    accessibilityScore: 91,
    affordabilityScore: 82,
    searchRadiusKm: 2,
    populationEstimate: bench.populationEstimate,
    incomeLevel: bench.incomeLevel,
    benchmarkRentPerSqFt: bench.benchmarkRentPerSqFt,
    dataSource: 'benchmark',
    lastUpdated: new Date().toISOString(),
    disclaimer:
      'Estimates combine regional healthcare benchmarks with live Google Places nearby search where available. Verify on-site footfalls and zoning locally before signing leases.',
    zones: [
      {
        id: 'zone-1',
        name: `${area} Main Market / Commercial Hub (${city})`,
        overallScore: 88,
        estimatedRentRange: `₹${lowRent.toLocaleString('en-IN')} – ₹${highRent.toLocaleString('en-IN')} / mo`,
        competitionLevel: 'Moderate',
        demandLevel: 'Very High',
        lat: Number((baseCoords.lat + 0.0035).toFixed(6)),
        lng: Number((baseCoords.lng + 0.0042).toFixed(6)),
        address: `${area} Commercial Sector, ${city}`,
        benchmarkRentPerSqFt: Math.round(bench.benchmarkRentPerSqFt * 1.12),
        populationEstimate: bench.populationEstimate,
        incomeLevel: bench.incomeLevel,
        pros: [
          'High-density residential catchments within 1.5–2 km radius',
          'Strong main-road visibility and ground-floor accessibility for elderly patients',
          'Adjacent pharmacies and medical labs reinforce healthcare cluster footfall',
        ],
        cons: [
          'Higher commercial deposit requirement (typically 3–6 months)',
          'Evening rush hour parking constraints',
        ],
        recommendation: 'Top pick for walk-in visibility and faster patient ramp-up.',
      },
      {
        id: 'zone-2',
        name: `${area} Residential Sectors 3 & 4 (${city})`,
        overallScore: 81,
        estimatedRentRange: `₹${Math.round(lowRent * 0.72).toLocaleString('en-IN')} – ₹${Math.round(lowRent * 0.96).toLocaleString('en-IN')} / mo`,
        competitionLevel: 'Low',
        demandLevel: 'High',
        lat: Number((baseCoords.lat - 0.0045).toFixed(6)),
        lng: Number((baseCoords.lng - 0.0032).toFixed(6)),
        address: `${area} Residential Colony, ${city}`,
        benchmarkRentPerSqFt: Math.round(bench.benchmarkRentPerSqFt * 0.85),
        populationEstimate: bench.populationEstimate,
        incomeLevel: bench.incomeLevel,
        pros: [
          'Lower rent per sq.ft shortens operating break-even significantly',
          'Dedicated patient car and two-wheeler parking available',
          'Loyal neighborhood family practice retention',
        ],
        cons: [
          'Lower organic drive-by visibility; requires strong Google Business Profile & local SEO',
          'Confirm commercial/mixed-use clinic zoning approval before fit-out',
        ],
        recommendation: 'Best budget-conscious option for family medicine, dental, or pediatric clinics.',
      },
      {
        id: 'zone-3',
        name: `Arterial Ring Road & Transit Hub (${city})`,
        overallScore: 74,
        estimatedRentRange: `₹${Math.round(lowRent * 0.9).toLocaleString('en-IN')} – ₹${Math.round(highRent * 0.95).toLocaleString('en-IN')} / mo`,
        competitionLevel: 'High',
        demandLevel: 'Moderate',
        lat: Number((baseCoords.lat - 0.0125).toFixed(6)),
        lng: Number((baseCoords.lng + 0.0138).toFixed(6)),
        address: `Ring Road / Transit Approach, ${city}`,
        benchmarkRentPerSqFt: bench.benchmarkRentPerSqFt,
        populationEstimate: bench.populationEstimate,
        incomeLevel: 'Mixed',
        pros: [
          'Strong public transit and inter-locality ambulance approach roads',
          'Larger commercial floor plates suited for diagnostics or physiotherapy',
        ],
        cons: [
          'Higher competition from established multi-specialty nursing homes nearby',
          'Pedestrian road-crossing friction for elderly walk-ins',
        ],
        recommendation: 'Ideal when targeting multi-locality referrals or diagnostic imaging.',
      },
    ],
  };
}

// Computes full cost structure including Working Capital Reserve
export function calculateCostStructure(
  clinicId: string,
  clinic: Clinic,
  equipment: EquipmentItem[],
  staff: StaffRoleItem[],
  scenario: FinancialScenario = 'expected',
  workingCapitalMonths?: number
): CostStructure {
  return computeCostStructureWithReserve(clinicId, clinic, equipment, staff, scenario, {
    workingCapitalMonths: workingCapitalMonths ?? clinic.budget.workingCapitalMonths ?? 6,
  });
}

// Computes complete 12-month & 36-month ramp-up revenue forecast
export function calculateRevenueForecast(
  clinicId: string,
  patientsPerDay: number = 30,
  consultationFee: number = 500,
  workingDaysPerMonth: number = 26,
  otherServicesRevenuePerPatient: number = 180,
  monthlyOperatingExpenses: number = 215000,
  initialInvestment: number = 1500000,
  currency: string = '₹',
  options?: {
    rampStartPercent?: number;
    rampFullMonth?: number;
    scenario?: FinancialScenario;
    patientDeltaPercent?: number;
    rentDeltaPercent?: number;
    baseRent?: number;
  }
): RevenueForecast {
  return computeRampUpRevenueForecast(
    clinicId,
    patientsPerDay,
    consultationFee,
    workingDaysPerMonth,
    otherServicesRevenuePerPatient,
    monthlyOperatingExpenses,
    initialInvestment,
    currency,
    options
  );
}

// Primary Demo Clinic — Jaipur General Clinic
export function createDemoClinic(): Clinic {
  const clinicId = 'demo-jaipur-general-clinic';
  return {
    id: clinicId,
    userId: 'demo-user-1',
    name: 'Aarogya Family Health Clinic',
    clinicType: 'General Clinic',
    location: {
      country: 'India',
      state: 'Rajasthan',
      city: 'Jaipur',
      area: 'Malviya Nagar',
      preferredLocation: 'Calgiri Marg Main Market',
      approxAreaSqFt: 850,
      latitude: 26.8532,
      longitude: 75.8052,
      rentPerSqFt: 45,
      localityBenchmarkRentSqFt: 48,
      populationEstimate: '85K – 1.25L (3km catchment)',
      incomeLevel: 'Upper-Middle',
    },
    capacity: {
      consultationRooms: 2,
      expectedPatientsPerDay: 30,
      workingHoursPerDay: 9,
      workingDaysPerWeek: 6,
    },
    budget: {
      currency: '₹',
      totalBudget: 2400000,
      monthlyRentBudget: 38000,
      equipmentBudget: 380000,
      interiorBudget: 240000,
      staffBudget: 122000,
      workingCapitalMonths: 6,
    },
    services: SPECIALITY_TEMPLATES['General Clinic'].services,
    status: 'configured',
    setupProgress: {
      profile: true,
      location: true,
      equipment: true,
      staff: true,
      budget: true,
      legal: true,
      revenue: true,
      report: true,
    },
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// Secondary Demo Clinic for Multi-Clinic Switcher & Side-by-Side Comparison
export function createSecondaryDemoClinic(): Clinic {
  const clinicId = 'demo-pune-dental-studio';
  return {
    id: clinicId,
    userId: 'demo-user-1',
    name: 'SmileCraft Dental & Implant Studio',
    clinicType: 'Dental Clinic',
    clientName: 'Dr. Neha Kulkarni, MDS',
    location: {
      country: 'India',
      state: 'Maharashtra',
      city: 'Pune',
      area: 'Baner',
      preferredLocation: 'Baner High Street Commercial Complex',
      approxAreaSqFt: 750,
      latitude: 18.559,
      longitude: 73.7868,
      rentPerSqFt: 84,
      localityBenchmarkRentSqFt: 82,
      populationEstimate: '1.1L – 1.6L (3km catchment)',
      incomeLevel: 'Upper-Middle',
    },
    capacity: {
      consultationRooms: 2,
      expectedPatientsPerDay: 18,
      workingHoursPerDay: 9,
      workingDaysPerWeek: 6,
    },
    budget: {
      currency: '₹',
      totalBudget: 3200000,
      monthlyRentBudget: 63000,
      equipmentBudget: 950000,
      interiorBudget: 320000,
      staffBudget: 116000,
      workingCapitalMonths: 6,
    },
    services: SPECIALITY_TEMPLATES['Dental Clinic'].services,
    status: 'configured',
    setupProgress: {
      profile: true,
      location: true,
      equipment: true,
      staff: true,
      budget: true,
      legal: false,
      revenue: true,
      report: false,
    },
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export const CLINIC_TYPE_SERVICES = CLINIC_SERVICES_PRESETS;
export const DEFAULT_METRO_CITIES = [
  'Jaipur',
  'Mumbai',
  'Delhi NCR',
  'Bengaluru',
  'Hyderabad',
  'Chennai',
  'Pune',
  'Ahmedabad',
  'Kolkata',
  'Indore',
  'Lucknow',
  'Chandigarh',
];

