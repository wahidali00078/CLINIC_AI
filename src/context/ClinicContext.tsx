import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  Clinic,
  ClinicType,
  CostStructure,
  EquipmentItem,
  FinancialScenario,
  AppLanguage,
  LegalChecklistItem,
  LocationAnalysis,
  RevenueForecast,
  StaffRoleItem,
  AIRecommendation,
  AIPlanReview,
  CopilotAction,
  PlanVersion,
  LaunchTask,
  MarketingChannel,
} from '../types';
import {
  calculateCostStructure,
  calculateRevenueForecast,
  createDemoClinic,
  createSecondaryDemoClinic,
  generateInitialEquipment,
  generateInitialLegalChecklist,
  generateInitialStaff,
  generateLocationAnalysis,
  resolveLocationCoordinates,
} from '../utils/clinicDefaults';
import { SPECIALITY_TEMPLATES } from '../utils/specialityTemplates';
import { getLocalityBenchmark } from '../utils/financialEngine';
import { useAuth } from './AuthContext';

export type ActiveView =
  | 'landing'
  | 'features'
  | 'how-it-works'
  | 'benefits'
  | 'pricing'
  | 'faq'
  | 'onboarding'
  | 'dashboard'
  | 'profile'
  | 'location'
  | 'equipment'
  | 'staff'
  | 'costs'
  | 'legal'
  | 'revenue'
  | 'ai-assistant'
  | 'reports'
  | 'compare'
  | 'launch-checklist'
  | 'marketing'
  | 'hiring'
  | 'vendors'
  | 'admin'
  | 'settings'
  | 'terms'
  | 'privacy';

export interface Toast {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
  onUndo?: () => void;
  undoLabel?: string;
}

export interface ClinicBundle {
  clinic: Clinic;
  equipment: EquipmentItem[];
  staff: StaffRoleItem[];
  legalChecklist: LegalChecklistItem[];
  locationAnalysis: LocationAnalysis;
  costs: CostStructure;
  revenue: RevenueForecast;
  launchTasks: LaunchTask[];
  marketingChannels: MarketingChannel[];
}

function buildDefaultLaunchTasks(city: string): LaunchTask[] {
  return [
    { id: 'lt-1', dayRange: 'Days 1–7', phase: 'Days 1-30: Foundation & Permits', title: 'Finalize commercial lease & negotiate 30–45 day rent-free fit-out grace period', owner: 'Doctor', completed: true, priority: 'Critical' },
    { id: 'lt-2', dayRange: 'Days 5–12', phase: 'Days 1-30: Foundation & Permits', title: 'Register business entity (Proprietorship/LLP), Udyam MSME & current bank account', owner: 'CA / Legal', completed: true, priority: 'Critical' },
    { id: 'lt-3', dayRange: 'Days 10–20', phase: 'Days 1-30: Foundation & Permits', title: 'Sign Bio-Medical Waste (CBWTF) pickup contract & apply for State PCB authorization', owner: 'CA / Legal', completed: false, priority: 'Critical' },
    { id: 'lt-4', dayRange: 'Days 15–30', phase: 'Days 1-30: Foundation & Permits', title: `File Clinical Establishments Act (CEA) registration with ${city} CMHO`, owner: 'CA / Legal', completed: false, priority: 'Critical' },
    { id: 'lt-5', dayRange: 'Days 31–42', phase: 'Days 31-60: Fitout & Equipment', title: 'Complete consultation cabin partitions, anti-skid flooring, washbasin & LED lighting', owner: 'Contractor', completed: false, priority: 'Critical' },
    { id: 'lt-6', dayRange: 'Days 40–50', phase: 'Days 31-60: Fitout & Equipment', title: 'Install Fire Extinguishers (ABC/CO2), emergency exit map & apply for Fire NOC', owner: 'Contractor', completed: false, priority: 'Standard' },
    { id: 'lt-7', dayRange: 'Days 45–58', phase: 'Days 31-60: Fitout & Equipment', title: 'Receive, calibrate & test essential medical equipment and sterilization autoclave', owner: 'Doctor', completed: false, priority: 'Critical' },
    { id: 'lt-8', dayRange: 'Days 55–65', phase: 'Days 31-60: Fitout & Equipment', title: 'Configure clinic EMR, billing templates, WhatsApp appointment bot & UPI QR', owner: 'Clinic Manager', completed: false, priority: 'Standard' },
    { id: 'lt-9', dayRange: 'Days 61–75', phase: 'Days 61-90: Hiring & Launch', title: 'Hire & onboard Staff Nurse, Front-Desk Executive & Housekeeping with SOP training', owner: 'Doctor', completed: false, priority: 'Critical' },
    { id: 'lt-10', dayRange: 'Days 70–82', phase: 'Days 61-90: Hiring & Launch', title: 'Verify Google Business Profile, mount backlit signboard & partner with nearby pharmacies', owner: 'Clinic Manager', completed: false, priority: 'Critical' },
    { id: 'lt-11', dayRange: 'Days 82–88', phase: 'Days 61-90: Hiring & Launch', title: 'Conduct 5-day dry run (mock patient flow, billing, BMW disposal, emergency drill)', owner: 'Doctor', completed: false, priority: 'Standard' },
    { id: 'lt-12', dayRange: 'Day 90', phase: 'Days 61-90: Hiring & Launch', title: 'Inaugural Free Health / Screening Camp & Grand Clinic Opening', owner: 'Doctor', completed: false, priority: 'Critical' },
  ];
}

function buildDefaultMarketingChannels(): MarketingChannel[] {
  return [
    {
      id: 'mk-gbp',
      name: 'Google Business Profile & Local Maps SEO',
      category: 'Local SEO',
      monthlyBudget: 2500,
      expectedLeadsPerMonth: 85,
      checklist: [
        { id: 'c1', text: 'Verify pin location, clinic hours, phone & speciality categories', done: true },
        { id: 'c2', text: 'Upload 15+ high-resolution photos (exterior signage, reception, consultation room)', done: false },
        { id: 'c3', text: 'Place WhatsApp QR standee at reception to collect 50+ genuine patient reviews', done: false },
      ],
    },
    {
      id: 'mk-signage',
      name: 'Exterior Signage, Pole Kiosks & Pharmacy Tie-Ups',
      category: 'Offline',
      monthlyBudget: 3500,
      expectedLeadsPerMonth: 70,
      checklist: [
        { id: 'c4', text: 'Install illuminated ACP/LED clinic signboard visible from 50m on main road', done: true },
        { id: 'c5', text: 'Introduce clinic to 15 nearby retail chemists & RWA society committees', done: false },
        { id: 'c6', text: 'Print bilingual appointment cards & preventive health checkup leaflets', done: false },
      ],
    },
    {
      id: 'mk-digital',
      name: 'Hyperlocal Meta / Google Search Ads (3 km Radius)',
      category: 'Digital',
      monthlyBudget: 4000,
      expectedLeadsPerMonth: 60,
      checklist: [
        { id: 'c7', text: 'Run "near me" Google Search ads within 3 km catchment during OPD hours', done: false },
        { id: 'c8', text: 'Publish 2 educational health reels/week by the lead doctor in local language', done: false },
      ],
    },
    {
      id: 'mk-ref',
      name: 'Doctor & Diagnostic Lab Referral Network',
      category: 'Referral',
      monthlyBudget: 1500,
      expectedLeadsPerMonth: 40,
      checklist: [
        { id: 'c9', text: 'Tie up with NABL diagnostic lab for in-clinic sample collection', done: false },
        { id: 'c10', text: 'Host monthly Sunday senior-citizen BP & Sugar camp in adjacent apartment societies', done: false },
      ],
    },
  ];
}

function buildBundleForClinic(
  clinicData: Clinic,
  scenario: FinancialScenario = 'expected',
  rampStartPercent: number = 30,
  rampFullMonth: number = 6
): ClinicBundle {
  const tpl = SPECIALITY_TEMPLATES[clinicData.clinicType] || SPECIALITY_TEMPLATES['General Clinic'];
  const eq = generateInitialEquipment(clinicData.id, clinicData.clinicType);
  const st = generateInitialStaff(clinicData.id, clinicData.clinicType, clinicData.capacity.expectedPatientsPerDay);
  const leg = generateInitialLegalChecklist(
    clinicData.id,
    `${clinicData.location.city}, ${clinicData.location.state}`,
    clinicData.clinicType
  );
  const loc = generateLocationAnalysis(
    clinicData.id,
    clinicData.location.city,
    clinicData.location.area,
    clinicData.clinicType,
    clinicData.capacity.expectedPatientsPerDay
  );
  const costStruct = calculateCostStructure(
    clinicData.id,
    clinicData,
    eq,
    st,
    scenario,
    clinicData.budget.workingCapitalMonths ?? 6
  );
  const rev = calculateRevenueForecast(
    clinicData.id,
    clinicData.capacity.expectedPatientsPerDay,
    tpl.defaultConsultationFee,
    Math.min(30, clinicData.capacity.workingDaysPerWeek * 4 + 2),
    tpl.defaultAncillaryPerPatient,
    costStruct.totalMonthlyOperatingCost,
    costStruct.totalInitialInvestment,
    clinicData.budget.currency,
    { rampStartPercent, rampFullMonth, scenario }
  );
  return {
    clinic: clinicData,
    equipment: eq,
    staff: st,
    legalChecklist: leg,
    locationAnalysis: loc,
    costs: costStruct,
    revenue: rev,
    launchTasks: buildDefaultLaunchTasks(clinicData.location.city),
    marketingChannels: buildDefaultMarketingChannels(),
  };
}

interface ClinicContextType {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  goBack: () => void;
  canGoBack: boolean;
  previousView: ActiveView | null;
  // Multi-clinic management
  clinics: Clinic[];
  clinicBundles: Record<string, ClinicBundle>;
  switchClinic: (clinicId: string) => void;
  createNewClinicPlan: (partial?: Partial<Clinic>) => void;
  deleteClinicPlan: (clinicId: string) => void;
  // Active clinic data
  clinic: Clinic;
  locationAnalysis: LocationAnalysis;
  equipment: EquipmentItem[];
  staff: StaffRoleItem[];
  costs: CostStructure;
  revenue: RevenueForecast;
  legalChecklist: LegalChecklistItem[];
  aiRecommendations: AIRecommendation[];
  launchTasks: LaunchTask[];
  marketingChannels: MarketingChannel[];
  // Global financial & UX settings
  scenario: FinancialScenario;
  setScenario: (scenario: FinancialScenario) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  workingCapitalMonths: number;
  setWorkingCapitalMonths: (months: number) => void;
  rampStartPercent: number;
  rampFullMonth: number;
  setRampUpConfig: (startPercent: number, fullMonth: number) => void;
  // Autosave & Version History
  lastSavedAt: string;
  versions: PlanVersion[];
  saveVersionSnapshot: (label?: string) => void;
  restoreVersion: (versionId: string) => void;
  // AI Plan Review & Report Narrative
  aiPlanReview: AIPlanReview | null;
  isReviewLoading: boolean;
  runAIPlanReview: () => Promise<AIPlanReview | null>;
  reportNarrative: { executiveSummary: string; fiveYearVision: string } | null;
  isNarrativeLoading: boolean;
  generateAIReportSummary: () => Promise<void>;
  executeCopilotAction: (action: CopilotAction) => void;
  // Toasts & UI
  toasts: Toast[];
  addToast: (message: string, type?: Toast['type'], onUndo?: () => void, undoLabel?: string) => void;
  removeToast: (id: string) => void;
  isLoading: boolean;
  isFloatingAIAssistantOpen: boolean;
  setIsFloatingAIAssistantOpen: (open: boolean) => void;
  toggleFloatingAIAssistant: () => void;
  // Mutations
  updateClinic: (updated: Partial<Clinic>) => Promise<void>;
  applySpecialityTemplate: (clinicType: ClinicType) => void;
  updateLocationAnalysis: (updated: Partial<LocationAnalysis>) => void;
  createClinicFromWizard: (data: any) => Promise<void>;
  addEquipmentItem: (item: Omit<EquipmentItem, 'id' | 'clinicId'>) => Promise<void>;
  updateEquipmentItem: (id: string, updates: Partial<EquipmentItem>) => Promise<void>;
  deleteEquipmentItem: (id: string) => Promise<void>;
  toggleEquipmentPurchased: (id: string) => Promise<void>;
  toggleEquipmentCondition: (id: string) => void;
  setAllEquipmentCondition: (condition: 'new' | 'refurbished') => void;
  updateStaffRole: (id: string, count: number, monthlySalary: number) => Promise<void>;
  updateCosts: (initialUpdates?: any, monthlyUpdates?: any) => Promise<void>;
  updateLegalItem: (id: string, updates: Partial<LegalChecklistItem>) => Promise<void>;
  regenerateLegalForState: (state: string, city: string) => void;
  updateRevenueAssumptions: (assumptions: {
    patientsPerDay?: number;
    consultationFee?: number;
    workingDaysPerMonth?: number;
    otherServicesRevenuePerPatient?: number;
    rampStartPercent?: number;
    rampFullMonth?: number;
  }) => Promise<void>;
  toggleLaunchTask: (id: string) => void;
  addLaunchTask: (task: Omit<LaunchTask, 'id'>) => void;
  updateMarketingChannel: (id: string, updates: Partial<MarketingChannel>) => void;
  trackReportDownload: () => void;
  resetToDemoClinic: () => Promise<void>;
}

const ClinicContext = createContext<ClinicContextType | undefined>(undefined);

const BUNDLES_STORAGE_KEY = 'clinicai_multi_bundles_v2';
const VERSIONS_STORAGE_KEY = 'clinicai_versions_v2';

export const ClinicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [activeView, setActiveViewState] = useState<ActiveView>('dashboard');
  const [history, setHistory] = useState<ActiveView[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFloatingAIAssistantOpen, setIsFloatingAIAssistantOpen] = useState(false);

  const [scenario, setScenarioState] = useState<FinancialScenario>('expected');
  const [language, setLanguage] = useState<AppLanguage>('en');
  const [workingCapitalMonths, setWorkingCapitalMonthsState] = useState<number>(6);
  const [rampStartPercent, setRampStartPercent] = useState<number>(30);
  const [rampFullMonth, setRampFullMonth] = useState<number>(6);
  const [lastSavedAt, setLastSavedAt] = useState<string>(new Date().toISOString());

  // Initialize multi-clinic bundle store (Jaipur General Clinic + Pune Dental Studio)
  const [clinicBundles, setClinicBundles] = useState<Record<string, ClinicBundle>>(() => {
    try {
      const saved = localStorage.getItem(BUNDLES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Object.keys(parsed).length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupt storage
    }
    const primary = createDemoClinic();
    const secondary = createSecondaryDemoClinic();
    return {
      [primary.id]: buildBundleForClinic(primary),
      [secondary.id]: buildBundleForClinic(secondary),
    };
  });

  const [activeClinicId, setActiveClinicId] = useState<string>(() => {
    const keys = Object.keys(clinicBundles);
    return keys[0] || 'demo-jaipur-general-clinic';
  });

  const [versions, setVersions] = useState<PlanVersion[]>(() => {
    try {
      const saved = localStorage.getItem(VERSIONS_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const [aiPlanReview, setAiPlanReview] = useState<AIPlanReview | null>(null);
  const [isReviewLoading, setIsReviewLoading] = useState(false);
  const [reportNarrative, setReportNarrative] = useState<{ executiveSummary: string; fiveYearVision: string } | null>(null);
  const [isNarrativeLoading, setIsNarrativeLoading] = useState(false);

  const activeBundle = clinicBundles[activeClinicId] || Object.values(clinicBundles)[0];
  const {
    clinic,
    equipment,
    staff,
    legalChecklist,
    locationAnalysis,
    costs,
    revenue,
    launchTasks,
    marketingChannels,
  } = activeBundle;

  const clinics = (Object.values(clinicBundles) as ClinicBundle[]).map(b => b.clinic);

  const [aiRecommendations] = useState<AIRecommendation[]>([
    {
      id: 'rec-1',
      category: 'Equipment',
      title: 'Switch Secondary Equipment to Refurbished',
      description: 'Save 35–42% on Day-1 medical equipment CapEx by choosing OEM-certified refurbished autoclaves and monitors while buying primary diagnostics new.',
      priority: 'high',
      impact: 'Reduces upfront CapEx by up to 28%',
    },
    {
      id: 'rec-2',
      category: 'Budget',
      title: 'Negotiate 45-Day Rent-Free Fit-Out Waiver',
      description: 'Commercial landlords typically grant 30–45 days rent-free interior renovation grace period when signing a 3-year medical lease.',
      priority: 'high',
      impact: 'Preserves 1.5 months of working capital reserve',
    },
    {
      id: 'rec-3',
      category: 'Strategy',
      title: 'Add In-Clinic Sample Collection Synergy',
      description: 'Partner with an NABL-accredited pathology lab for blood collection to add ₹150–₹250 ancillary revenue per patient without analyzer CapEx.',
      priority: 'medium',
      impact: 'Shortens ramp-adjusted break-even by ~2 months',
    },
  ]);

  // Persist bundles to localStorage (Autosave)
  useEffect(() => {
    try {
      localStorage.setItem(BUNDLES_STORAGE_KEY, JSON.stringify(clinicBundles));
      setLastSavedAt(new Date().toISOString());
    } catch {
      // ignore quota error
    }
  }, [clinicBundles]);

  useEffect(() => {
    try {
      localStorage.setItem(VERSIONS_STORAGE_KEY, JSON.stringify(versions));
    } catch {}
  }, [versions]);

  const setActiveView = useCallback((newView: ActiveView) => {
    setActiveViewState(current => {
      if (current !== newView) {
        setHistory(prev => [...prev, current]);
      }
      return newView;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goBack = useCallback(() => {
    setHistory(prev => {
      if (prev.length > 0) {
        const nextHistory = [...prev];
        const prevView = nextHistory.pop()!;
        setActiveViewState(prevView);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return nextHistory;
      }
      setActiveViewState(current => {
        if (['features', 'how-it-works', 'benefits', 'pricing', 'faq', 'onboarding', 'terms', 'privacy'].includes(current)) {
          return 'landing';
        }
        return 'dashboard';
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return [];
    });
  }, []);

  const canGoBack = history.length > 0 || activeView !== 'landing';
  const previousView = history.length > 0 ? history[history.length - 1] : null;

  const toggleFloatingAIAssistant = useCallback(() => {
    setIsFloatingAIAssistantOpen(prev => !prev);
  }, []);

  const addToast = useCallback(
    (message: string, type: Toast['type'] = 'info', onUndo?: () => void, undoLabel: string = 'Undo') => {
      const id = `toast-${Date.now()}-${Math.random()}`;
      setToasts(prev => [...prev, { id, message, type, onUndo, undoLabel }]);
      const duration = onUndo ? 7000 : 4000;
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, duration);
    },
    []
  );

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Helper to mutate active bundle cleanly & recompute financials
  const mutateActiveBundle = useCallback(
    (
      updater: (b: ClinicBundle) => Partial<ClinicBundle>,
      options?: {
        recomputeFinancials?: boolean;
        scenarioOverride?: FinancialScenario;
        wcMonthsOverride?: number;
        rampStartOverride?: number;
        rampFullOverride?: number;
      }
    ) => {
      setClinicBundles(prev => {
        const current = prev[activeClinicId] || Object.values(prev)[0];
        if (!current) return prev;
        const patch = updater(current);
        let next: ClinicBundle = { ...current, ...patch };

        if (options?.recomputeFinancials !== false) {
          const effScenario = options?.scenarioOverride ?? scenario;
          const effWcMonths = options?.wcMonthsOverride ?? workingCapitalMonths;
          const effRampStart = options?.rampStartOverride ?? rampStartPercent;
          const effRampFull = options?.rampFullOverride ?? rampFullMonth;

          const nextCosts = calculateCostStructure(
            next.clinic.id,
            next.clinic,
            next.equipment,
            next.staff,
            effScenario,
            effWcMonths
          );
          const nextRev = calculateRevenueForecast(
            next.clinic.id,
            next.revenue.patientsPerDay,
            next.revenue.consultationFee,
            next.revenue.workingDaysPerMonth,
            next.revenue.otherServicesRevenuePerPatient,
            nextCosts.totalMonthlyOperatingCost,
            nextCosts.totalInitialInvestment,
            next.clinic.budget.currency,
            {
              rampStartPercent: effRampStart,
              rampFullMonth: effRampFull,
              scenario: effScenario,
            }
          );
          next = { ...next, costs: nextCosts, revenue: nextRev };
        }

        return { ...prev, [current.clinic.id]: next };
      });
    },
    [activeClinicId, scenario, workingCapitalMonths, rampStartPercent, rampFullMonth]
  );

  // Switch scenario globally across active clinic
  const setScenario = useCallback(
    (newScenario: FinancialScenario) => {
      setScenarioState(newScenario);
      mutateActiveBundle(() => ({}), { recomputeFinancials: true, scenarioOverride: newScenario });
      addToast(`Switched financial model to ${newScenario.charAt(0).toUpperCase() + newScenario.slice(1)} scenario`, 'info');
    },
    [mutateActiveBundle, addToast]
  );

  const setWorkingCapitalMonths = useCallback(
    (months: number) => {
      const clamped = Math.max(0, Math.min(18, Math.round(months)));
      setWorkingCapitalMonthsState(clamped);
      mutateActiveBundle(
        b => ({
          clinic: {
            ...b.clinic,
            budget: { ...b.clinic.budget, workingCapitalMonths: clamped },
          },
        }),
        { recomputeFinancials: true, wcMonthsOverride: clamped }
      );
      addToast(`Working capital reserve updated to ${clamped} months of fixed OpEx`, 'success');
    },
    [mutateActiveBundle, addToast]
  );

  const setRampUpConfig = useCallback(
    (startPercent: number, fullMonth: number) => {
      const s = Math.max(10, Math.min(100, Math.round(startPercent)));
      const fm = Math.max(1, Math.min(24, Math.round(fullMonth)));
      setRampStartPercent(s);
      setRampFullMonth(fm);
      mutateActiveBundle(() => ({}), {
        recomputeFinancials: true,
        rampStartOverride: s,
        rampFullOverride: fm,
      });
    },
    [mutateActiveBundle]
  );

  // Multi-clinic actions
  const switchClinic = useCallback(
    (clinicId: string) => {
      if (!clinicBundles[clinicId]) return;
      setActiveClinicId(clinicId);
      const target = clinicBundles[clinicId];
      setWorkingCapitalMonthsState(target.costs.workingCapitalMonths ?? 6);
      setRampStartPercent(target.revenue.rampStartPercent ?? 30);
      setRampFullMonth(target.revenue.rampFullMonth ?? 6);
      setAiPlanReview(null);
      setReportNarrative(null);
      addToast(`Switched workspace to ${target.clinic.name}`, 'info');
    },
    [clinicBundles, addToast]
  );

  const createNewClinicPlan = useCallback(
    (partial?: Partial<Clinic>) => {
      const id = `clinic-${Date.now()}`;
      const clinicType = partial?.clinicType || 'General Clinic';
      const tpl = SPECIALITY_TEMPLATES[clinicType] || SPECIALITY_TEMPLATES['General Clinic'];
      const city = partial?.location?.city || 'Bengaluru';
      const state = partial?.location?.state || 'Karnataka';
      const area = partial?.location?.area || 'Indiranagar';
      const resolved = resolveLocationCoordinates(`${area} ${city}`, city);
      const bench = getLocalityBenchmark(city);
      const sqFt = partial?.location?.approxAreaSqFt || tpl.recommendedSqFt;
      const monthlyRent = partial?.budget?.monthlyRentBudget || Math.round(sqFt * bench.benchmarkRentPerSqFt);

      const newClinic: Clinic = {
        id,
        userId: user?.id || 'demo-user-1',
        name: partial?.name || `${city} ${clinicType}`,
        clinicType,
        clientName: partial?.clientName,
        location: {
          country: 'India',
          state: resolved.state || state,
          city,
          area,
          preferredLocation: partial?.location?.preferredLocation || `${area} Main Road`,
          approxAreaSqFt: sqFt,
          latitude: resolved.lat,
          longitude: resolved.lng,
          rentPerSqFt: Math.round(monthlyRent / sqFt),
          localityBenchmarkRentSqFt: bench.benchmarkRentPerSqFt,
          populationEstimate: bench.populationEstimate,
          incomeLevel: bench.incomeLevel,
        },
        capacity: {
          consultationRooms: partial?.capacity?.consultationRooms || 2,
          expectedPatientsPerDay: partial?.capacity?.expectedPatientsPerDay || tpl.defaultPatientsPerDay,
          workingHoursPerDay: 9,
          workingDaysPerWeek: 6,
        },
        budget: {
          currency: '₹',
          totalBudget: partial?.budget?.totalBudget || 2500000,
          monthlyRentBudget: monthlyRent,
          equipmentBudget: 450000,
          interiorBudget: tpl.defaultInteriorBudget,
          staffBudget: 130000,
          workingCapitalMonths: 6,
        },
        services: tpl.services,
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
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const bundle = buildBundleForClinic(newClinic, scenario, rampStartPercent, rampFullMonth);
      setClinicBundles(prev => ({ ...prev, [id]: bundle }));
      setActiveClinicId(id);
      setAiPlanReview(null);
      setReportNarrative(null);
      addToast(`Created new clinic plan: ${newClinic.name}`, 'success');
    },
    [user, scenario, rampStartPercent, rampFullMonth, addToast]
  );

  const deleteClinicPlan = useCallback(
    (clinicId: string) => {
      const keys = Object.keys(clinicBundles);
      if (keys.length <= 1) {
        addToast('You must keep at least one active clinic plan.', 'warning');
        return;
      }
      const removed = clinicBundles[clinicId];
      const nextBundles = { ...clinicBundles };
      delete nextBundles[clinicId];
      setClinicBundles(nextBundles);
      if (activeClinicId === clinicId) {
        setActiveClinicId(Object.keys(nextBundles)[0]);
      }
      addToast(`Deleted plan "${removed?.clinic.name}"`, 'warning');
    },
    [clinicBundles, activeClinicId, addToast]
  );

  // Version History
  const saveVersionSnapshot = useCallback(
    (label?: string) => {
      const version: PlanVersion = {
        id: `ver-${Date.now()}`,
        label: label || `${clinic.name} — ${scenario.toUpperCase()} (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        savedAt: new Date().toISOString(),
        scenario,
        totalInitialInvestment: costs.totalInitialInvestment,
        breakEvenMonths: revenue.estimatedBreakEvenMonths,
        snapshot: {
          clinic: JSON.parse(JSON.stringify(clinic)),
          equipment: JSON.parse(JSON.stringify(equipment)),
          staff: JSON.parse(JSON.stringify(staff)),
          costs: JSON.parse(JSON.stringify(costs)),
          revenue: JSON.parse(JSON.stringify(revenue)),
          legalChecklist: JSON.parse(JSON.stringify(legalChecklist)),
        },
      };
      setVersions(prev => [version, ...prev].slice(0, 15));
      addToast('Saved plan snapshot to version history', 'success');
    },
    [clinic, equipment, staff, costs, revenue, legalChecklist, scenario, addToast]
  );

  const restoreVersion = useCallback(
    (versionId: string) => {
      const target = versions.find(v => v.id === versionId);
      if (!target) return;
      setScenarioState(target.scenario);
      setWorkingCapitalMonthsState(target.snapshot.costs.workingCapitalMonths ?? 6);
      setRampStartPercent(target.snapshot.revenue.rampStartPercent ?? 30);
      setRampFullMonth(target.snapshot.revenue.rampFullMonth ?? 6);
      mutateActiveBundle(
        () => ({
          clinic: target.snapshot.clinic,
          equipment: target.snapshot.equipment,
          staff: target.snapshot.staff,
          costs: target.snapshot.costs,
          revenue: target.snapshot.revenue,
          legalChecklist: target.snapshot.legalChecklist,
        }),
        { recomputeFinancials: false }
      );
      addToast(`Restored snapshot "${target.label}"`, 'success');
    },
    [versions, mutateActiveBundle, addToast]
  );

  // Update Clinic Profile
  const updateClinic = async (updated: Partial<Clinic>) => {
    let mergedLocation = updated.location ? { ...clinic.location, ...updated.location } : { ...clinic.location };
    const mergedBudget = updated.budget ? { ...clinic.budget, ...updated.budget } : { ...clinic.budget };

    if (updated.location) {
      const cityChanged =
        updated.location.city &&
        updated.location.city.trim().toLowerCase() !== clinic.location.city.trim().toLowerCase();
      const areaChanged =
        updated.location.area &&
        updated.location.area.trim().toLowerCase() !== clinic.location.area.trim().toLowerCase();

      const hasExplicitNewCoords =
        updated.location.latitude !== undefined &&
        updated.location.longitude !== undefined &&
        (updated.location.latitude !== clinic.location.latitude ||
          updated.location.longitude !== clinic.location.longitude);

      if ((cityChanged || areaChanged) && !hasExplicitNewCoords) {
        const resolved = resolveLocationCoordinates(
          `${updated.location.area || ''} ${updated.location.city || ''}`.trim(),
          updated.location.city || clinic.location.city
        );
        mergedLocation.latitude = resolved.lat;
        mergedLocation.longitude = resolved.lng;
        if (resolved.state && !updated.location.state) {
          mergedLocation.state = resolved.state;
        }
      }

      const bench = getLocalityBenchmark(mergedLocation.city);
      mergedLocation.localityBenchmarkRentSqFt = bench.benchmarkRentPerSqFt;
      mergedLocation.populationEstimate = bench.populationEstimate;
      mergedLocation.incomeLevel = bench.incomeLevel;
    }

    // Keep rentPerSqFt synced
    const sqFt = Math.max(100, mergedLocation.approxAreaSqFt || 850);
    mergedLocation.rentPerSqFt = Math.round((mergedBudget.monthlyRentBudget || 38000) / sqFt);

    const merged: Clinic = {
      ...clinic,
      ...updated,
      location: mergedLocation,
      budget: mergedBudget,
      updatedAt: new Date().toISOString(),
    };

    const cityOrStateChanged =
      merged.location.city !== clinic.location.city ||
      merged.location.state !== clinic.location.state ||
      merged.location.area !== clinic.location.area;

    mutateActiveBundle(b => {
      const patch: Partial<ClinicBundle> = { clinic: merged };
      if (updated.capacity?.expectedPatientsPerDay) {
        patch.revenue = {
          ...b.revenue,
          patientsPerDay: updated.capacity.expectedPatientsPerDay,
        };
      }
      if (cityOrStateChanged) {
        patch.locationAnalysis = generateLocationAnalysis(
          merged.id,
          merged.location.city,
          merged.location.area,
          merged.clinicType,
          merged.capacity.expectedPatientsPerDay
        );
        patch.legalChecklist = generateInitialLegalChecklist(
          merged.id,
          `${merged.location.city}, ${merged.location.state}`,
          merged.clinicType
        );
      }
      return patch;
    });

    addToast('Clinic profile updated & financial model recalculated', 'success');

    try {
      await fetch(`/api/clinics/${clinic.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(merged),
      });
    } catch {}
  };

  // Apply Speciality Template (swaps equipment, staff, fees, patients, licenses cleanly)
  const applySpecialityTemplate = useCallback(
    (clinicType: ClinicType) => {
      const tpl = SPECIALITY_TEMPLATES[clinicType] || SPECIALITY_TEMPLATES['General Clinic'];
      const newEq = generateInitialEquipment(clinic.id, clinicType);
      const newStaff = generateInitialStaff(clinic.id, clinicType, tpl.defaultPatientsPerDay);
      const newLegal = generateInitialLegalChecklist(
        clinic.id,
        `${clinic.location.city}, ${clinic.location.state}`,
        clinicType
      );
      const updatedClinic: Clinic = {
        ...clinic,
        clinicType,
        services: tpl.services,
        location: { ...clinic.location, approxAreaSqFt: tpl.recommendedSqFt },
        capacity: { ...clinic.capacity, expectedPatientsPerDay: tpl.defaultPatientsPerDay },
        budget: { ...clinic.budget, interiorBudget: tpl.defaultInteriorBudget },
        updatedAt: new Date().toISOString(),
      };

      mutateActiveBundle(b => ({
        clinic: updatedClinic,
        equipment: newEq,
        staff: newStaff,
        legalChecklist: newLegal,
        revenue: {
          ...b.revenue,
          patientsPerDay: tpl.defaultPatientsPerDay,
          consultationFee: tpl.defaultConsultationFee,
          otherServicesRevenuePerPatient: tpl.defaultAncillaryPerPatient,
        },
      }));
      addToast(`Applied ${clinicType} speciality template (equipment, staff, fees & licenses)`, 'success');
    },
    [clinic, mutateActiveBundle, addToast]
  );

  const updateLocationAnalysis = useCallback(
    (updated: Partial<LocationAnalysis>) => {
      mutateActiveBundle(
        b => ({ locationAnalysis: { ...b.locationAnalysis, ...updated, lastUpdated: new Date().toISOString() } }),
        { recomputeFinancials: false }
      );
    },
    [mutateActiveBundle]
  );

  const createClinicFromWizard = async (wizardData: any) => {
    setIsLoading(true);
    try {
      const id = `clinic-${Date.now()}`;
      const clinicType: ClinicType = wizardData.clinicType || 'General Clinic';
      const tpl = SPECIALITY_TEMPLATES[clinicType] || SPECIALITY_TEMPLATES['General Clinic'];
      const rawLoc = wizardData.location || clinic.location;
      const resolved = resolveLocationCoordinates(`${rawLoc.area || ''} ${rawLoc.city || ''}`.trim(), rawLoc.city);
      const bench = getLocalityBenchmark(rawLoc.city || resolved.city);
      const sqFt = Number(rawLoc.approxAreaSqFt) || tpl.recommendedSqFt;
      const monthlyRent = Number(wizardData.budget?.monthlyRentBudget) || Math.round(sqFt * bench.benchmarkRentPerSqFt);

      const newClinic: Clinic = {
        id,
        userId: user?.id || 'demo-user-1',
        name: wizardData.name || `${rawLoc.city || 'New'} ${clinicType}`,
        clinicType,
        location: {
          country: rawLoc.country || 'India',
          state: rawLoc.state || resolved.state || 'Rajasthan',
          city: rawLoc.city || resolved.city,
          area: rawLoc.area || resolved.area,
          preferredLocation: rawLoc.preferredLocation || 'Main Road',
          approxAreaSqFt: sqFt,
          latitude: rawLoc.latitude || resolved.lat,
          longitude: rawLoc.longitude || resolved.lng,
          rentPerSqFt: Math.round(monthlyRent / sqFt),
          localityBenchmarkRentSqFt: bench.benchmarkRentPerSqFt,
          populationEstimate: bench.populationEstimate,
          incomeLevel: bench.incomeLevel,
        },
        capacity: wizardData.capacity || {
          consultationRooms: 2,
          expectedPatientsPerDay: tpl.defaultPatientsPerDay,
          workingHoursPerDay: 9,
          workingDaysPerWeek: 6,
        },
        budget: {
          currency: wizardData.budget?.currency || '₹',
          totalBudget: Number(wizardData.budget?.totalBudget) || 2400000,
          monthlyRentBudget: monthlyRent,
          equipmentBudget: Number(wizardData.budget?.equipmentBudget) || 400000,
          interiorBudget: Number(wizardData.budget?.interiorBudget) || tpl.defaultInteriorBudget,
          staffBudget: Number(wizardData.budget?.staffBudget) || 130000,
          workingCapitalMonths: 6,
        },
        services: wizardData.services?.length ? wizardData.services : tpl.services,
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
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const bundle = buildBundleForClinic(newClinic, scenario, rampStartPercent, rampFullMonth);
      setClinicBundles(prev => ({ ...prev, [id]: bundle }));
      setActiveClinicId(id);

      try {
        await fetch('/api/clinics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newClinic),
        });
      } catch {}

      addToast(`Created clinic setup blueprint for ${newClinic.name}`, 'success');
      setActiveView('dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  // Equipment CRUD & New/Refurbished toggles
  const addEquipmentItem = async (item: Omit<EquipmentItem, 'id' | 'clinicId'>) => {
    const newItem: EquipmentItem = {
      ...item,
      id: `eq-${clinic.id}-${Date.now()}`,
      clinicId: clinic.id,
      condition: item.condition || 'new',
      source: item.source || 'input',
      lastUpdated: new Date().toISOString().split('T')[0],
    };
    mutateActiveBundle(b => ({ equipment: [...b.equipment, newItem] }));
    addToast(`Added "${item.name}" to equipment plan`, 'success');
  };

  const updateEquipmentItem = async (id: string, updates: Partial<EquipmentItem>) => {
    mutateActiveBundle(b => ({
      equipment: b.equipment.map(item => {
        if (item.id !== id) return item;
        const merged = { ...item, ...updates, lastUpdated: new Date().toISOString().split('T')[0] };
        merged.estimatedTotalCost = merged.quantity * merged.estimatedUnitCost;
        return merged;
      }),
    }));
    addToast('Equipment details updated', 'info');
  };

  const deleteEquipmentItem = async (id: string) => {
    const target = equipment.find(i => i.id === id);
    if (!target) return;
    mutateActiveBundle(b => ({ equipment: b.equipment.filter(i => i.id !== id) }));
    addToast(
      `Removed "${target.name}"`,
      'warning',
      () => {
        mutateActiveBundle(b => ({ equipment: [...b.equipment, target] }));
        addToast(`Restored "${target.name}"`, 'success');
      },
      'Undo'
    );
  };

  const toggleEquipmentPurchased = async (id: string) => {
    const item = equipment.find(i => i.id === id);
    if (!item) return;
    await updateEquipmentItem(id, { isPurchased: !item.isPurchased });
  };

  const toggleEquipmentCondition = useCallback(
    (id: string) => {
      mutateActiveBundle(b => ({
        equipment: b.equipment.map(item => {
          if (item.id !== id) return item;
          const nextCond: 'new' | 'refurbished' = item.condition === 'refurbished' ? 'new' : 'refurbished';
          const unitCost =
            nextCond === 'refurbished'
              ? item.refurbishedUnitCost || Math.round((item.typicalPrice || item.estimatedUnitCost) * 0.6)
              : item.typicalPrice || Math.round(item.estimatedUnitCost / 0.6);
          return {
            ...item,
            condition: nextCond,
            estimatedUnitCost: unitCost,
            estimatedTotalCost: unitCost * item.quantity,
            lastUpdated: new Date().toISOString().split('T')[0],
          };
        }),
      }));
    },
    [mutateActiveBundle]
  );

  const setAllEquipmentCondition = useCallback(
    (condition: 'new' | 'refurbished') => {
      mutateActiveBundle(b => ({
        equipment: b.equipment.map(item => {
          const baseTypical = item.typicalPrice || item.estimatedUnitCost;
          const refurb = item.refurbishedUnitCost || Math.round(baseTypical * 0.6);
          const unitCost = condition === 'refurbished' ? refurb : baseTypical;
          return {
            ...item,
            condition,
            estimatedUnitCost: unitCost,
            estimatedTotalCost: unitCost * item.quantity,
            lastUpdated: new Date().toISOString().split('T')[0],
          };
        }),
      }));
      addToast(
        condition === 'refurbished'
          ? 'Switched equipment list to OEM-certified Refurbished pricing'
          : 'Switched equipment list to Brand-New pricing',
        'success'
      );
    },
    [mutateActiveBundle, addToast]
  );

  // Staff updates
  const updateStaffRole = async (id: string, count: number, monthlySalary: number) => {
    mutateActiveBundle(b => ({
      staff: b.staff.map(s =>
        s.id === id
          ? {
              ...s,
              recommendedCount: Math.max(0, count),
              monthlySalaryEstimate: monthlySalary,
              annualSalaryEstimate: monthlySalary * 12,
              source: 'input',
              lastUpdated: new Date().toISOString().split('T')[0],
            }
          : s
      ),
    }));
    addToast('Staff role updated & OpEx recalculated', 'success');
  };

  // Manual cost edits
  const updateCosts = async (initialUpdates?: any, monthlyUpdates?: any) => {
    mutateActiveBundle(
      b => {
        const updatedInitial = { ...b.costs.initialCapital, ...initialUpdates };
        const updatedMonthly = { ...b.costs.monthlyExpenses, ...monthlyUpdates };

        const monthlyTotal =
          (Number(updatedMonthly.rent) || 0) +
          (Number(updatedMonthly.salaries) || 0) +
          (Number(updatedMonthly.electricity) || 0) +
          (Number(updatedMonthly.internet) || 0) +
          (Number(updatedMonthly.maintenance) || 0) +
          (Number(updatedMonthly.consumables) || 0) +
          (Number(updatedMonthly.marketing) || 0) +
          (Number(updatedMonthly.software) || 0) +
          (Number(updatedMonthly.miscellaneous) || 0);
        updatedMonthly.total = monthlyTotal;

        // Auto-sync working capital reserve unless explicitly passed
        if (initialUpdates?.workingCapitalReserve === undefined) {
          updatedInitial.workingCapitalReserve = Math.round(monthlyTotal * (b.costs.workingCapitalMonths ?? 6));
        }

        const initialTotal =
          (Number(updatedInitial.securityDeposit) || 0) +
          (Number(updatedInitial.interiorSetup) || 0) +
          (Number(updatedInitial.furniture) || 0) +
          (Number(updatedInitial.medicalEquipment) || 0) +
          (Number(updatedInitial.itEquipment) || 0) +
          (Number(updatedInitial.registrationLegal) || 0) +
          (Number(updatedInitial.brandingSignage) || 0) +
          (Number(updatedInitial.initialInventory) || 0) +
          (Number(updatedInitial.workingCapitalReserve) || 0) +
          (Number(updatedInitial.miscellaneous) || 0);
        updatedInitial.total = initialTotal;

        const nextCosts: CostStructure = {
          ...b.costs,
          initialCapital: updatedInitial,
          monthlyExpenses: updatedMonthly,
          totalInitialInvestment: initialTotal,
          totalMonthlyOperatingCost: monthlyTotal,
          totalAnnualOperatingCost: monthlyTotal * 12,
          lastUpdated: new Date().toISOString(),
        };

        const nextRev = calculateRevenueForecast(
          b.clinic.id,
          b.revenue.patientsPerDay,
          b.revenue.consultationFee,
          b.revenue.workingDaysPerMonth,
          b.revenue.otherServicesRevenuePerPatient,
          nextCosts.totalMonthlyOperatingCost,
          nextCosts.totalInitialInvestment,
          b.clinic.budget.currency,
          { rampStartPercent, rampFullMonth, scenario }
        );

        const nextClinic: Clinic = {
          ...b.clinic,
          budget: {
            ...b.clinic.budget,
            monthlyRentBudget: updatedMonthly.rent,
            interiorBudget: updatedInitial.interiorSetup,
          },
        };

        return { clinic: nextClinic, costs: nextCosts, revenue: nextRev };
      },
      { recomputeFinancials: false }
    );
    addToast('Financial cost model & 36-month cash flow recalculated', 'success');
  };

  // Legal updates
  const updateLegalItem = async (id: string, updates: Partial<LegalChecklistItem>) => {
    mutateActiveBundle(
      b => ({
        legalChecklist: b.legalChecklist.map(l =>
          l.id === id ? { ...l, ...updates, lastUpdated: new Date().toISOString().split('T')[0] } : l
        ),
      }),
      { recomputeFinancials: false }
    );
    addToast('Compliance status updated', 'info');
  };

  const regenerateLegalForState = useCallback(
    (state: string, city: string) => {
      const nextLegal = generateInitialLegalChecklist(clinic.id, `${city}, ${state}`, clinic.clinicType);
      mutateActiveBundle(
        b => ({
          clinic: {
            ...b.clinic,
            location: { ...b.clinic.location, state, city },
          },
          legalChecklist: nextLegal,
        }),
        { recomputeFinancials: false }
      );
      addToast(`Loaded ${state} statutory compliance checklist (${nextLegal.length} approvals)`, 'success');
    },
    [clinic.id, clinic.clinicType, mutateActiveBundle, addToast]
  );

  // Revenue assumptions + ramp-up
  const updateRevenueAssumptions = async (assumptions: {
    patientsPerDay?: number;
    consultationFee?: number;
    workingDaysPerMonth?: number;
    otherServicesRevenuePerPatient?: number;
    rampStartPercent?: number;
    rampFullMonth?: number;
  }) => {
    const nextStart = assumptions.rampStartPercent ?? rampStartPercent;
    const nextFull = assumptions.rampFullMonth ?? rampFullMonth;
    if (assumptions.rampStartPercent !== undefined) setRampStartPercent(nextStart);
    if (assumptions.rampFullMonth !== undefined) setRampFullMonth(nextFull);

    mutateActiveBundle(
      b => {
        const nextRev = calculateRevenueForecast(
          b.clinic.id,
          assumptions.patientsPerDay ?? b.revenue.patientsPerDay,
          assumptions.consultationFee ?? b.revenue.consultationFee,
          assumptions.workingDaysPerMonth ?? b.revenue.workingDaysPerMonth,
          assumptions.otherServicesRevenuePerPatient ?? b.revenue.otherServicesRevenuePerPatient,
          b.costs.totalMonthlyOperatingCost,
          b.costs.totalInitialInvestment,
          b.clinic.budget.currency,
          { rampStartPercent: nextStart, rampFullMonth: nextFull, scenario }
        );
        return { revenue: nextRev };
      },
      { recomputeFinancials: false }
    );
    addToast('Revenue & 36-month ramp-up cash flow updated', 'success');
  };

  // Launch Checklist & Marketing
  const toggleLaunchTask = useCallback(
    (id: string) => {
      mutateActiveBundle(
        b => ({
          launchTasks: b.launchTasks.map(t => (t.id === id ? { ...t, completed: !t.completed } : t)),
        }),
        { recomputeFinancials: false }
      );
    },
    [mutateActiveBundle]
  );

  const addLaunchTask = useCallback(
    (task: Omit<LaunchTask, 'id'>) => {
      mutateActiveBundle(
        b => ({
          launchTasks: [...b.launchTasks, { ...task, id: `lt-${Date.now()}` }],
        }),
        { recomputeFinancials: false }
      );
      addToast('Added task to 90-Day Launch Checklist', 'success');
    },
    [mutateActiveBundle, addToast]
  );

  const updateMarketingChannel = useCallback(
    (id: string, updates: Partial<MarketingChannel>) => {
      mutateActiveBundle(
        b => {
          const nextChannels = b.marketingChannels.map(ch => (ch.id === id ? { ...ch, ...updates } : ch));
          const totalMkt = nextChannels.reduce((s, c) => s + (Number(c.monthlyBudget) || 0), 0);
          return {
            marketingChannels: nextChannels,
            costs: {
              ...b.costs,
              monthlyExpenses: {
                ...b.costs.monthlyExpenses,
                marketing: totalMkt,
              },
            },
          };
        },
        { recomputeFinancials: false }
      );
    },
    [mutateActiveBundle]
  );

  // AI Plan Review (calls server-side Gemini / rules engine)
  const runAIPlanReview = useCallback(async (): Promise<AIPlanReview | null> => {
    setIsReviewLoading(true);
    try {
      const res = await fetch(`/api/clinics/${clinic.id}/ai/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clinic,
          costs,
          revenue,
          equipment,
          staff,
          legalChecklist,
          locationAnalysis,
          scenario,
        }),
      });
      if (res.ok) {
        const data: AIPlanReview = await res.json();
        setAiPlanReview(data);
        return data;
      }
      throw new Error('Review failed');
    } catch {
      addToast('Unable to run AI review right now.', 'error');
      return null;
    } finally {
      setIsReviewLoading(false);
    }
  }, [clinic, costs, revenue, equipment, staff, legalChecklist, locationAnalysis, scenario, addToast]);

  // AI Executive Summary & 5-Year Vision for Report
  const generateAIReportSummary = useCallback(async () => {
    setIsNarrativeLoading(true);
    try {
      const res = await fetch(`/api/clinics/${clinic.id}/ai/executive-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clinic, costs, revenue, locationAnalysis, scenario }),
      });
      if (res.ok) {
        const data = await res.json();
        setReportNarrative(data);
        addToast('AI Executive Summary & 5-Year Vision generated', 'success');
      }
    } catch {
      addToast('Generated standard summary locally', 'info');
    } finally {
      setIsNarrativeLoading(false);
    }
  }, [clinic, costs, revenue, locationAnalysis, scenario, addToast]);

  // 1-Click Copilot Actions that mutate live plan
  const executeCopilotAction = useCallback(
    (action: CopilotAction) => {
      switch (action.actionType) {
        case 'switch_refurbished':
          setAllEquipmentCondition('refurbished');
          break;
        case 'reduce_rent_15': {
          const reducedRent = Math.round(costs.monthlyExpenses.rent * 0.85);
          updateCosts(undefined, { rent: reducedRent });
          addToast(`Negotiated rent reduced by 15% to ₹${reducedRent.toLocaleString('en-IN')}/mo`, 'success');
          break;
        }
        case 'set_ramp_6':
          setRampUpConfig(30, 6);
          addToast('Set conservative 6-month patient ramp-up (30% → 100%)', 'success');
          break;
        case 'adjust_fee_plus_100':
          updateRevenueAssumptions({ consultationFee: revenue.consultationFee + 100 });
          addToast(`Updated consultation fee to ₹${revenue.consultationFee + 100}`, 'success');
          break;
        case 'set_working_cap_6':
          setWorkingCapitalMonths(6);
          break;
        case 'open_stage':
          if (action.payload?.view) {
            setActiveView(action.payload.view as ActiveView);
          }
          break;
      }
    },
    [
      setAllEquipmentCondition,
      costs.monthlyExpenses.rent,
      setRampUpConfig,
      revenue.consultationFee,
      setWorkingCapitalMonths,
      setActiveView,
      addToast,
    ]
  );

  const trackReportDownload = useCallback(() => {
    fetch('/api/analytics/report-download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clinicId: clinic.id, clinicName: clinic.name }),
    }).catch(() => {});
  }, [clinic.id, clinic.name]);

  const resetToDemoClinic = async () => {
    setIsLoading(true);
    try {
      await fetch('/api/demo/seed', { method: 'POST' }).catch(() => {});
      const primary = createDemoClinic();
      const secondary = createSecondaryDemoClinic();
      setClinicBundles({
        [primary.id]: buildBundleForClinic(primary),
        [secondary.id]: buildBundleForClinic(secondary),
      });
      setActiveClinicId(primary.id);
      setScenarioState('expected');
      setWorkingCapitalMonthsState(6);
      setRampStartPercent(30);
      setRampFullMonth(6);
      addToast('Loaded Jaipur General Clinic & Pune Dental Demo models', 'info');
      setActiveView('dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ClinicContext.Provider
      value={{
        activeView,
        setActiveView,
        goBack,
        canGoBack,
        previousView,
        clinics,
        clinicBundles,
        switchClinic,
        createNewClinicPlan,
        deleteClinicPlan,
        clinic,
        locationAnalysis,
        equipment,
        staff,
        costs,
        revenue,
        legalChecklist,
        aiRecommendations,
        launchTasks,
        marketingChannels,
        scenario,
        setScenario,
        language,
        setLanguage,
        workingCapitalMonths,
        setWorkingCapitalMonths,
        rampStartPercent,
        rampFullMonth,
        setRampUpConfig,
        lastSavedAt,
        versions,
        saveVersionSnapshot,
        restoreVersion,
        aiPlanReview,
        isReviewLoading,
        runAIPlanReview,
        reportNarrative,
        isNarrativeLoading,
        generateAIReportSummary,
        executeCopilotAction,
        toasts,
        addToast,
        removeToast,
        isLoading,
        isFloatingAIAssistantOpen,
        setIsFloatingAIAssistantOpen,
        toggleFloatingAIAssistant,
        updateClinic,
        applySpecialityTemplate,
        updateLocationAnalysis,
        createClinicFromWizard,
        addEquipmentItem,
        updateEquipmentItem,
        deleteEquipmentItem,
        toggleEquipmentPurchased,
        toggleEquipmentCondition,
        setAllEquipmentCondition,
        updateStaffRole,
        updateCosts,
        updateLegalItem,
        regenerateLegalForState,
        updateRevenueAssumptions,
        toggleLaunchTask,
        addLaunchTask,
        updateMarketingChannel,
        trackReportDownload,
        resetToDemoClinic,
      }}
    >
      {children}
    </ClinicContext.Provider>
  );
};

export const useClinic = () => {
  const context = useContext(ClinicContext);
  if (!context) {
    throw new Error('useClinic must be used within a ClinicProvider');
  }
  return context;
};
