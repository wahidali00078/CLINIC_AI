export type UserRole = 'user' | 'admin' | 'doctor' | 'consultant' | 'student';
export type SubscriptionPlan = 'free' | 'pro' | 'consultant';
export type FinancialScenario = 'conservative' | 'expected' | 'optimistic';
export type AppLanguage = 'en' | 'hi';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  profession?: string;
  city?: string;
  clinicType?: string;
  role: UserRole;
  subscriptionPlan?: SubscriptionPlan;
  createdAt: string;
}

export type ClinicType =
  | 'General Clinic'
  | 'Dental Clinic'
  | 'Pediatric Clinic'
  | 'Dermatology Clinic'
  | 'Eye Clinic'
  | 'Physiotherapy Clinic'
  | 'Gynecology Clinic'
  | 'Diagnostic Center'
  | 'Other';

export interface ClinicLocation {
  country: string;
  state: string;
  city: string;
  area: string;
  preferredLocation: string;
  approxAreaSqFt: number;
  latitude?: number;
  longitude?: number;
  rentPerSqFt?: number;
  localityBenchmarkRentSqFt?: number;
  populationEstimate?: string;
  incomeLevel?: 'High' | 'Upper-Middle' | 'Middle' | 'Mixed';
}

export interface ClinicCapacity {
  consultationRooms: number;
  expectedPatientsPerDay: number;
  workingHoursPerDay: number;
  workingDaysPerWeek: number;
}

export interface ClinicBudget {
  currency: string;
  totalBudget: number;
  monthlyRentBudget: number;
  equipmentBudget: number;
  interiorBudget: number;
  staffBudget: number;
  workingCapitalMonths?: number;
}

export interface SetupProgress {
  profile: boolean;
  location: boolean;
  equipment: boolean;
  staff: boolean;
  budget: boolean;
  legal: boolean;
  revenue: boolean;
  report: boolean;
}

export interface Clinic {
  id: string;
  userId: string;
  name: string;
  clinicType: ClinicType;
  location: ClinicLocation;
  capacity: ClinicCapacity;
  budget: ClinicBudget;
  services: string[];
  status: 'planning' | 'configured' | 'ready';
  setupProgress: SetupProgress;
  logoUrl?: string;
  clientName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocationZone {
  id: string;
  name: string;
  overallScore: number;
  estimatedRentRange: string;
  competitionLevel: 'Low' | 'Moderate' | 'High';
  demandLevel: 'High' | 'Very High' | 'Moderate' | 'Low';
  pros: string[];
  cons: string[];
  recommendation: string;
  lat?: number;
  lng?: number;
  address?: string;
  benchmarkRentPerSqFt?: number;
  populationEstimate?: string;
  incomeLevel?: string;
}

export interface NearbyPlaceItem {
  id: string;
  name: string;
  type: 'clinic' | 'pharmacy' | 'hospital' | 'diagnostic';
  address: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  rating?: number;
  userRatingCount?: number;
  source: 'verified' | 'benchmark';
}

export interface AvailableClinicSpace {
  id: string;
  title: string;
  buildingName: string;
  address: string;
  city: string;
  area: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  carpetAreaSqFt: number;
  monthlyRent: number;
  depositAmount: number;
  depositMonths: number;
  ratePerSqFt: number;
  floor: string;
  furnishing: 'Warm Shell' | 'Fully Furnished Clinic' | 'Semi-Furnished' | 'Bare Shell';
  medicalSuitability: string[];
  suitableFor: string[];
  contactPerson: string;
  contactPhone: string;
  badge?: string;
  parkingSpots: number;
  facing: string;
  waterSupply: string;
  powerBackup: string;
  status: 'Available' | 'Reserved' | 'In Discussion';
}

export interface LocationAnalysis {
  clinicId: string;
  overallScore: number;
  demandScore: number;
  competitionScore: number;
  accessibilityScore: number;
  affordabilityScore: number;
  zones: LocationZone[];
  nearbyPlaces?: NearbyPlaceItem[];
  nearbyCounts?: {
    clinics: number;
    pharmacies: number;
    hospitals: number;
    diagnostics?: number;
  };
  searchRadiusKm?: number;
  populationEstimate?: string;
  incomeLevel?: string;
  benchmarkRentPerSqFt?: number;
  dataSource?: 'verified' | 'benchmark' | 'estimate';
  lastUpdated: string;
  disclaimer: string;
}

export type EquipmentCategory =
  | 'Consultation'
  | 'Diagnostic'
  | 'Treatment'
  | 'Furniture'
  | 'IT'
  | 'Emergency'
  | 'Sterilization'
  | 'Other';

export type PriorityLevel = 'Essential' | 'Recommended' | 'Optional';
export type EquipmentPriority = PriorityLevel;

export interface EquipmentItem {
  id: string;
  clinicId: string;
  name: string;
  category: EquipmentCategory;
  priority: PriorityLevel;
  quantity: number;
  estimatedUnitCost: number;
  estimatedTotalCost: number;
  minPrice?: number;
  typicalPrice?: number;
  maxPrice?: number;
  refurbishedUnitCost?: number;
  condition?: 'new' | 'refurbished';
  vendorType?: 'OEM Direct' | 'Authorised Dealer' | 'Medical Distributor' | 'Local Fabricator';
  source?: 'input' | 'estimate' | 'benchmark' | 'verified';
  lastUpdated?: string;
  reasonRequired: string;
  isPurchased: boolean;
}

export interface StaffRoleItem {
  id: string;
  clinicId: string;
  roleTitle: string;
  recommendedCount: number;
  monthlySalaryEstimate: number;
  annualSalaryEstimate: number;
  responsibility: string;
  category: 'Clinical' | 'Administrative' | 'Support';
  qualifications?: string;
  shiftTiming?: string;
  source?: 'input' | 'estimate' | 'benchmark' | 'verified';
  lastUpdated?: string;
}

export interface InitialCostItems {
  securityDeposit: number;
  interiorSetup: number;
  furniture: number;
  medicalEquipment: number;
  itEquipment: number;
  registrationLegal: number;
  brandingSignage: number;
  initialInventory: number;
  workingCapitalReserve: number;
  miscellaneous: number;
  total?: number;
}

export interface MonthlyOperatingItems {
  rent: number;
  salaries: number;
  electricity: number;
  internet: number;
  maintenance: number;
  consumables: number;
  marketing: number;
  software: number;
  miscellaneous: number;
  total?: number;
}

export interface CostStructure {
  clinicId: string;
  currency: string;
  workingCapitalMonths: number;
  initialCapital: InitialCostItems;
  monthlyExpenses: MonthlyOperatingItems;
  totalInitialInvestment: number;
  totalMonthlyOperatingCost: number;
  totalAnnualOperatingCost: number;
  lastUpdated?: string;
}

export type LegalCategory =
  | 'Clinic registration'
  | 'Business registration'
  | 'Local permissions'
  | 'Healthcare-related registrations'
  | 'Waste management requirements'
  | 'Fire/safety requirements'
  | 'Tax-related requirements'
  | 'Medical council'
  | 'Tax and business'
  | 'Other applicable requirements';

export type LegalStatus = 'Not Started' | 'In Progress' | 'Completed';
export type LegalItemStatus = LegalStatus;

export interface LegalChecklistItem {
  id: string;
  clinicId: string;
  category: LegalCategory;
  requirement: string;
  name?: string;
  description: string;
  status: LegalStatus;
  priority: 'High' | 'Medium' | 'Low';
  isMandatory?: boolean;
  issuingAuthority?: string;
  whereToApply?: string;
  estimatedDays?: number;
  estimatedGovtFee?: number;
  startWeek?: number;
  durationWeeks?: number;
  notes: string;
  officialSourceUrl: string;
  lastUpdated?: string;
}

export interface CashflowMonthPoint {
  month: number;
  monthName: string;
  rampPercent: number;
  patientsPerDay: number;
  revenue: number;
  expenses: number;
  netProfit: number;
  cumulativeCash: number;
}

export interface RevenueForecast {
  clinicId: string;
  currency: string;
  patientsPerDay: number;
  consultationFee: number;
  workingDaysPerMonth: number;
  otherServicesRevenuePerPatient: number;
  averageRevenuePerPatient: number;
  dailyRevenue: number;
  monthlyRevenue: number;
  annualRevenue: number;
  monthlyOperatingExpenses: number;
  monthlyProfit: number;
  annualProfit: number;
  profitMarginPercent: number;
  rampStartPercent: number;
  rampFullMonth: number;
  scenario: FinancialScenario;
  estimatedBreakEvenMonths: number;
  operatingBreakEvenMonth: number;
  threeYearRevenue: number;
  threeYearProfit: number;
  threeYearRoiPercent: number;
  cumulativeCashflow: CashflowMonthPoint[];
  monthlyProjections36: CashflowMonthPoint[];
  lastUpdated?: string;
}

export interface CopilotAction {
  id: string;
  label: string;
  description: string;
  actionType:
    | 'switch_refurbished'
    | 'reduce_rent_15'
    | 'set_ramp_6'
    | 'adjust_fee_plus_100'
    | 'set_working_cap_6'
    | 'open_stage';
  payload?: Record<string, any>;
}

export interface AIMessage {
  id: string;
  sender: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  citations?: string[];
  actions?: CopilotAction[];
  suggestedAction?: string;
}

export interface AIPlanRisk {
  id: string;
  title: string;
  severity: 'High' | 'Medium' | 'Low';
  stage: string;
  detail: string;
  fix: string;
  actionType?: CopilotAction['actionType'];
  actionLabel?: string;
}

export interface AIPlanReview {
  riskScore: number; // 0-100 (higher = riskier, or displayed clearly)
  healthScore: number; // 0-100 (100 - riskScore)
  riskLevel: 'Low Risk' | 'Moderate Risk' | 'High Risk';
  summary: string;
  risks: AIPlanRisk[];
  generatedAt: string;
}

export interface AIRecommendation {
  id: string;
  category: 'Budget' | 'Equipment' | 'Location' | 'Staff' | 'Legal' | 'Strategy';
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'info';
  impact: string;
}

export interface PlanVersion {
  id: string;
  label: string;
  savedAt: string;
  scenario: FinancialScenario;
  totalInitialInvestment: number;
  breakEvenMonths: number;
  snapshot: {
    clinic: Clinic;
    equipment: EquipmentItem[];
    staff: StaffRoleItem[];
    costs: CostStructure;
    revenue: RevenueForecast;
    legalChecklist: LegalChecklistItem[];
  };
}

export interface LaunchTask {
  id: string;
  dayRange: string;
  phase: 'Days 1-30: Foundation & Permits' | 'Days 31-60: Fitout & Equipment' | 'Days 61-90: Hiring & Launch';
  title: string;
  owner: 'Doctor' | 'CA / Legal' | 'Contractor' | 'Clinic Manager';
  completed: boolean;
  priority: 'Critical' | 'Standard';
}

export interface MarketingChannel {
  id: string;
  name: string;
  category: 'Digital' | 'Local SEO' | 'Offline' | 'Referral';
  monthlyBudget: number;
  expectedLeadsPerMonth: number;
  checklist: { id: string; text: string; done: boolean }[];
}

export interface VendorListing {
  id: string;
  name: string;
  category: 'Medical Equipment' | 'CA & Legal Compliance' | 'Clinic Interiors & Turnkey' | 'EMR & Diagnostics';
  city: string;
  state: string;
  rating: number;
  priceTier: 'Budget' | 'Mid-Market' | 'Premium';
  specialities: string[];
  turnaround: string;
  verified: boolean;
  contactPhone: string;
  description: string;
}

export interface VendorQuoteLead {
  id: string;
  vendorId: string;
  vendorName: string;
  clinicName: string;
  city: string;
  doctorName: string;
  phone: string;
  email: string;
  estimatedBudget: number;
  notes: string;
  createdAt: string;
  status: 'New' | 'Contacted' | 'Quoted';
}

export interface ShareReportConfig {
  token: string;
  shareUrl: string;
  hasPassword: boolean;
  expiresAt: string;
  createdAt: string;
}

export interface ClinicReport {
  id: string;
  clinicId: string;
  title: string;
  generatedAt: string;
  executiveSummary: string;
  fiveYearVision?: string;
  keyMetrics: {
    totalInvestment: number;
    monthlyRevenue: number;
    monthlyOperatingCost: number;
    projectedMonthlyProfit: number;
    breakEvenPeriodMonths: number;
    locationScore: number;
  };
  recommendations: string[];
  disclaimer: string;
}

export interface AdminAnalytics {
  totalUsers: number;
  totalClinics: number;
  totalEquipmentCatalogItems: number;
  totalLegalTemplates: number;
  aiQueriesProcessed: number;
  reportDownloads: number;
  averageBreakEvenMonths: number;
  stageCompletionFunnel?: Array<{ stage: string; completed: number; dropOffPercent: number }>;
  recentActivity: Array<{
    id: string;
    action: string;
    user: string;
    clinic: string;
    time: string;
  }>;
}
