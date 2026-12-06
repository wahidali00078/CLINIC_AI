import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  calculateCostStructure,
  calculateRevenueForecast,
  createDemoClinic,
  createSecondaryDemoClinic,
  generateInitialEquipment,
  generateInitialLegalChecklist,
  generateInitialStaff,
  generateLocationAnalysis,
} from './src/utils/clinicDefaults';
import { getLocalityBenchmark } from './src/utils/financialEngine';
import {
  AIPlanReview,
  AIPlanRisk,
  Clinic,
  CopilotAction,
  CostStructure,
  EquipmentItem,
  LegalChecklistItem,
  LocationAnalysis,
  NearbyPlaceItem,
  RevenueForecast,
  StaffRoleItem,
  User,
  VendorListing,
  VendorQuoteLead,
} from './src/types';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '5mb' }));

// Security headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ----------------------------------------------------
// PASSWORD HASHING (crypto.scryptSync + constant-time verify)
// ----------------------------------------------------
function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(plain: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, key] = parts;
  const derived = crypto.scryptSync(plain, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

// ----------------------------------------------------
// IN-MEMORY SLIDING WINDOW RATE LIMITER
// ----------------------------------------------------
function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const recent = (hits.get(key) || []).filter(ts => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

const authRateLimiter = createRateLimiter(25, 60_000);
const aiRateLimiter = createRateLimiter(18, 60_000);

// ----------------------------------------------------
// ZOD VALIDATION SCHEMAS
// ----------------------------------------------------
const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email().max(160),
  password: z.string().min(6).max(128),
  phone: z.string().max(30).optional(),
  profession: z.string().max(100).optional(),
  city: z.string().max(80).optional(),
  clinicType: z.string().max(80).optional(),
  role: z.enum(['doctor', 'consultant', 'student', 'user']).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const aiQuerySchema = z.object({
  message: z.string().min(1).max(2000),
  context: z.record(z.string(), z.any()).optional(),
});

const placesQuerySchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusMeters: z.number().min(500).max(5000).default(2000),
  city: z.string().max(100).optional(),
  area: z.string().max(120).optional(),
  clinicType: z.string().max(80).optional(),
});

const shareReportSchema = z.object({
  password: z.string().max(64).optional(),
  expiresInDays: z.number().min(1).max(90).default(14),
  snapshot: z.record(z.string(), z.any()),
});

const vendorLeadSchema = z.object({
  vendorId: z.string().min(1),
  vendorName: z.string().min(1),
  clinicName: z.string().min(1),
  city: z.string().min(1),
  doctorName: z.string().min(1),
  phone: z.string().min(6).max(25),
  email: z.string().email(),
  estimatedBudget: z.number().nonnegative().default(0),
  notes: z.string().max(1000).default(''),
});

const razorpayOrderSchema = z.object({
  planId: z.enum(['pro', 'consultant']),
  billingCycle: z.enum(['monthly', 'annual']).default('monthly'),
});

// ----------------------------------------------------
// IN-MEMORY DATABASE
// ----------------------------------------------------
interface SharedReportRecord {
  token: string;
  passwordHash: string | null;
  expiresAt: string;
  createdAt: string;
  snapshot: Record<string, any>;
}

interface Database {
  users: Map<string, User & { passwordHash: string }>;
  clinics: Map<string, Clinic>;
  equipment: Map<string, EquipmentItem[]>;
  staff: Map<string, StaffRoleItem[]>;
  costs: Map<string, CostStructure>;
  legal: Map<string, LegalChecklistItem[]>;
  locationAnalyses: Map<string, LocationAnalysis>;
  revenueForecasts: Map<string, RevenueForecast>;
  sharedReports: Map<string, SharedReportRecord>;
  vendors: VendorListing[];
  vendorLeads: VendorQuoteLead[];
  aiQueryCount: number;
  reportDownloads: number;
}

const DEFAULT_VENDORS: VendorListing[] = [
  {
    id: 'v-1',
    name: 'MedTech India Turnkey Equipment',
    category: 'Medical Equipment',
    city: 'Jaipur',
    state: 'Rajasthan',
    rating: 4.8,
    priceTier: 'Mid-Market',
    specialities: ['General Clinic', 'Pediatric Clinic', 'Gynecology Clinic'],
    turnaround: '7–10 days delivery + AMC',
    verified: true,
    contactPhone: '+91 98290 55110',
    description: 'Authorised distributor for Mindray, BPL, and Schiller ECG, monitors, and Class-B autoclaves (new & certified refurbished).',
  },
  {
    id: 'v-2',
    name: 'Apex Dental Solutions & Operatories',
    category: 'Medical Equipment',
    city: 'Pune',
    state: 'Maharashtra',
    rating: 4.9,
    priceTier: 'Mid-Market',
    specialities: ['Dental Clinic'],
    turnaround: '5–8 days installation',
    verified: true,
    contactPhone: '+91 98220 77881',
    description: 'Complete dental chair operatories, RVG sensors, OPG units, and AERB eLORA layout certification support.',
  },
  {
    id: 'v-3',
    name: 'ClinicLegal India — CA & Healthcare Licensing',
    category: 'CA & Legal Compliance',
    city: 'Jaipur',
    state: 'Rajasthan',
    rating: 4.7,
    priceTier: 'Budget',
    specialities: ['General Clinic', 'Dental Clinic', 'Diagnostic Center', 'Gynecology Clinic'],
    turnaround: '20–30 days end-to-end filing',
    verified: true,
    contactPhone: '+91 98291 33442',
    description: 'Specialized healthcare CA & legal desk handling RajCEA, RSPCB BMW tie-ups, PCPNDT Form-F setup, and bank loan CMA dossiers.',
  },
  {
    id: 'v-4',
    name: 'CureSpace Healthcare Interiors',
    category: 'Clinic Interiors & Turnkey',
    city: 'Bengaluru',
    state: 'Karnataka',
    rating: 4.8,
    priceTier: 'Premium',
    specialities: ['Dermatology Clinic', 'Dental Clinic', 'Eye Clinic', 'General Clinic'],
    turnaround: '30–40 days turnkey fit-out',
    verified: true,
    contactPhone: '+91 98450 22991',
    description: 'NABH-compliant clinic interior design with anti-bacterial vinyl flooring, concealed dental plumbing, and acoustic consultation cabins.',
  },
  {
    id: 'v-5',
    name: 'DiagnoPro Pathology & Radiology Systems',
    category: 'Medical Equipment',
    city: 'Delhi NCR',
    state: 'Delhi',
    rating: 4.6,
    priceTier: 'Mid-Market',
    specialities: ['Diagnostic Center', 'Eye Clinic', 'Physiotherapy Clinic'],
    turnaround: '10–14 days installation',
    verified: true,
    contactPhone: '+91 98110 44882',
    description: '3-part hematology analyzers, biochemistry units, DR X-ray flat panels, and physiotherapy Class-IV lasers with reagent tie-ups.',
  },
  {
    id: 'v-6',
    name: 'HealthStack EMR & ABDM Cloud',
    category: 'EMR & Diagnostics',
    city: 'Mumbai',
    state: 'Maharashtra',
    rating: 4.7,
    priceTier: 'Budget',
    specialities: ['General Clinic', 'Pediatric Clinic', 'Dermatology Clinic', 'Physiotherapy Clinic'],
    turnaround: '48 hours onboarding',
    verified: true,
    contactPhone: '+91 98200 66114',
    description: 'Cloud clinic management, WhatsApp automated vaccine/follow-up reminders, GST billing, and ABHA/ABDM integration.',
  },
];

const db: Database = {
  users: new Map(),
  clinics: new Map(),
  equipment: new Map(),
  staff: new Map(),
  costs: new Map(),
  legal: new Map(),
  locationAnalyses: new Map(),
  revenueForecasts: new Map(),
  sharedReports: new Map(),
  vendors: [...DEFAULT_VENDORS],
  vendorLeads: [
    {
      id: 'lead-seed-1',
      vendorId: 'v-1',
      vendorName: 'MedTech India Turnkey Equipment',
      clinicName: 'Aarogya Family Health Clinic',
      city: 'Jaipur',
      doctorName: 'Dr. Aarav Sharma, MD',
      phone: '+91 98290 12345',
      email: 'doctor@clinicai.com',
      estimatedBudget: 360000,
      notes: 'Looking for quote on 12-lead ECG, multi-para monitor, and Class-B autoclave.',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      status: 'Quoted',
    },
  ],
  aiQueryCount: 184,
  reportDownloads: 47,
};

// Seed users with scrypt-hashed passwords
const demoUsers: Array<User & { passwordHash: string }> = [
  {
    id: 'demo-user-1',
    fullName: 'Dr. Aarav Sharma, MD',
    email: 'doctor@clinicai.com',
    passwordHash: hashPassword('password123'),
    phone: '+91 98290 12345',
    profession: 'Consultant Physician',
    city: 'Jaipur',
    clinicType: 'General Clinic',
    role: 'doctor',
    subscriptionPlan: 'pro',
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'consultant-user-1',
    fullName: 'Rohan Deshmukh, MHA',
    email: 'consultant@clinicai.com',
    passwordHash: hashPassword('consultant123'),
    phone: '+91 98201 44556',
    profession: 'Healthcare Setup Consultant',
    city: 'Pune',
    clinicType: 'Dental Clinic',
    role: 'consultant',
    subscriptionPlan: 'consultant',
    createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'admin-user-1',
    fullName: 'Administrator',
    email: 'admin@clinicai.com',
    passwordHash: hashPassword('admin123'),
    phone: '+91 98000 00000',
    profession: 'Healthcare Systems Director',
    city: 'National Operations',
    clinicType: 'General Clinic',
    role: 'admin',
    subscriptionPlan: 'consultant',
    createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

demoUsers.forEach(u => db.users.set(u.id, u));

function seedClinicIntoDb(c: Clinic) {
  db.clinics.set(c.id, c);
  const eq = generateInitialEquipment(c.id, c.clinicType);
  db.equipment.set(c.id, eq);
  const st = generateInitialStaff(c.id, c.clinicType, c.capacity.expectedPatientsPerDay);
  db.staff.set(c.id, st);
  const leg = generateInitialLegalChecklist(c.id, `${c.location.city}, ${c.location.state}`, c.clinicType);
  db.legal.set(c.id, leg);
  const loc = generateLocationAnalysis(c.id, c.location.city, c.location.area, c.clinicType, c.capacity.expectedPatientsPerDay);
  db.locationAnalyses.set(c.id, loc);
  const costs = calculateCostStructure(c.id, c, eq, st, 'expected', c.budget.workingCapitalMonths ?? 6);
  db.costs.set(c.id, costs);
  const rev = calculateRevenueForecast(
    c.id,
    c.capacity.expectedPatientsPerDay,
    c.clinicType === 'Dental Clinic' ? 400 : 500,
    26,
    c.clinicType === 'Dental Clinic' ? 1450 : 180,
    costs.totalMonthlyOperatingCost,
    costs.totalInitialInvestment,
    c.budget.currency,
    { rampStartPercent: 30, rampFullMonth: 6, scenario: 'expected' }
  );
  db.revenueForecasts.set(c.id, rev);
}

const demoClinic = createDemoClinic();
const secondaryClinic = createSecondaryDemoClinic();
seedClinicIntoDb(demoClinic);
seedClinicIntoDb(secondaryClinic);

// Initialize Gemini Client safely (server-side only)
let genAI: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    genAI = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  } catch (err) {
    console.error('Failed to initialize Gemini API Client:', err);
  }
}

// ----------------------------------------------------
// HEALTH & MAPS CONFIG
// ----------------------------------------------------
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'ClinicAI Platform API',
    version: '2.0.0',
    geminiEnabled: !!process.env.GEMINI_API_KEY,
    placesEnabled: !!(process.env.MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY),
    razorpayEnabled: !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/config/maps', (_req: Request, res: Response) => {
  res.json({
    apiKey: process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.MAPS_API_KEY || '',
  });
});

// ----------------------------------------------------
// AUTH API (Rate-Limited + Zod + scrypt)
// ----------------------------------------------------
app.post('/api/auth/register', authRateLimiter, (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
  }
  const { fullName, email, password, phone, profession, city, clinicType, role } = parsed.data;
  const existing = Array.from(db.users.values()).find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const newUser: User & { passwordHash: string } = {
    id: `user-${Date.now()}`,
    fullName,
    email: email.toLowerCase(),
    passwordHash: hashPassword(password),
    phone: phone || '',
    profession: profession || 'Physician',
    city: city || 'Jaipur',
    clinicType: clinicType || 'General Clinic',
    role: role || 'doctor',
    subscriptionPlan: role === 'consultant' ? 'consultant' : 'free',
    createdAt: new Date().toISOString(),
  };

  db.users.set(newUser.id, newUser);
  const { passwordHash: _ph, ...safeUser } = newUser;
  res.status(201).json({ user: safeUser, token: `session-${crypto.randomBytes(16).toString('hex')}` });
});

app.post('/api/auth/login', authRateLimiter, (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Valid email and password are required.' });
  }
  const { email, password } = parsed.data;
  const user = Array.from(db.users.values()).find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const { passwordHash: _ph, ...safeUser } = user;
  res.json({ user: safeUser, token: `session-${crypto.randomBytes(16).toString('hex')}` });
});

app.post('/api/auth/google', authRateLimiter, (req: Request, res: Response) => {
  const email = typeof req.body.email === 'string' ? req.body.email : 'doctor.google@example.com';
  const name = typeof req.body.name === 'string' ? req.body.name : 'Dr. S. K. Verma';
  let user = Array.from(db.users.values()).find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    user = {
      id: `google-user-${Date.now()}`,
      fullName: name,
      email: email.toLowerCase(),
      passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
      role: 'doctor',
      subscriptionPlan: 'free',
      profession: 'Medical Specialist',
      city: 'Delhi',
      clinicType: 'General Clinic',
      createdAt: new Date().toISOString(),
    };
    db.users.set(user.id, user);
  }

  const { passwordHash: _ph, ...safeUser } = user;
  res.json({ user: safeUser, token: `session-${crypto.randomBytes(16).toString('hex')}` });
});

app.post('/api/auth/forgot-password', authRateLimiter, (req: Request, res: Response) => {
  const email = typeof req.body.email === 'string' ? req.body.email : 'your email';
  res.json({ success: true, message: `If an account with ${email} exists, a password reset link has been sent.` });
});

// ----------------------------------------------------
// GOOGLE PLACES NEARBY COMPETITOR SCANNER (1–3 KM)
// ----------------------------------------------------
function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

app.post('/api/places/nearby', async (req: Request, res: Response) => {
  const parsed = placesQuerySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Valid coordinates (lat, lng) and radiusMeters (500–5000) required.' });
  }

  const { lat, lng, radiusMeters, city = 'Jaipur', area = 'Central Market', clinicType = 'General Clinic' } = parsed.data;
  const mapsKey = process.env.MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const bench = getLocalityBenchmark(city);

  let places: NearbyPlaceItem[] = [];
  let source: 'verified' | 'benchmark' = 'benchmark';

  // Try live Google Places API (New) server-side
  if (mapsKey) {
    try {
      const response = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': mapsKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.location,places.types,places.rating,places.userRatingCount',
        },
        body: JSON.stringify({
          includedTypes: ['hospital', 'pharmacy', 'doctor', 'dentist', 'medical_lab'],
          maxResultCount: 20,
          locationRestriction: {
            circle: {
              center: { latitude: lat, longitude: lng },
              radius: radiusMeters,
            },
          },
        }),
      });

      if (response.ok) {
        const json: any = await response.json();
        if (Array.isArray(json.places) && json.places.length > 0) {
          source = 'verified';
          places = json.places.map((p: any, idx: number) => {
            const pLat = p.location?.latitude ?? lat;
            const pLng = p.location?.longitude ?? lng;
            const types: string[] = p.types || [];
            let type: NearbyPlaceItem['type'] = 'clinic';
            if (types.includes('hospital')) type = 'hospital';
            else if (types.includes('pharmacy')) type = 'pharmacy';
            else if (types.includes('medical_lab')) type = 'diagnostic';

            return {
              id: p.id || `gp-${idx}`,
              name: p.displayName?.text || 'Healthcare Facility',
              type,
              address: p.formattedAddress || `${area}, ${city}`,
              lat: pLat,
              lng: pLng,
              distanceMeters: haversineMeters(lat, lng, pLat, pLng),
              rating: p.rating,
              userRatingCount: p.userRatingCount,
              source: 'verified',
            };
          });
        }
      }
    } catch (err) {
      console.error('Google Places Nearby error, falling back to calibrated local model:', err);
    }
  }

  // Calibrated geographic fallback when Places API (New) is not enabled on the key
  if (places.length === 0) {
    const scale = radiusMeters / 2000;
    const offsets = [
      { dLat: 0.0042 * scale, dLng: 0.0031 * scale, name: `${area} Polyclinic & Diagnostics`, type: 'clinic' as const, rating: 4.3, count: 94 },
      { dLat: -0.0038 * scale, dLng: 0.0052 * scale, name: `Apollo Pharmacy — ${area}`, type: 'pharmacy' as const, rating: 4.5, count: 162 },
      { dLat: 0.0068 * scale, dLng: -0.0044 * scale, name: `${city} Multispecialty Hospital`, type: 'hospital' as const, rating: 4.4, count: 412 },
      { dLat: -0.0051 * scale, dLng: -0.0035 * scale, name: `MedPlus 24x7 Chemist (${area})`, type: 'pharmacy' as const, rating: 4.2, count: 78 },
      { dLat: 0.0024 * scale, dLng: -0.0061 * scale, name: `CareFirst ${clinicType.replace('Clinic', '')} Centre`, type: 'clinic' as const, rating: 4.6, count: 65 },
      { dLat: -0.0079 * scale, dLng: 0.0022 * scale, name: `Dr. Lal PathLabs Collection — ${area}`, type: 'diagnostic' as const, rating: 4.5, count: 128 },
      { dLat: 0.0085 * scale, dLng: 0.0064 * scale, name: `City Heart & General Hospital`, type: 'hospital' as const, rating: 4.1, count: 290 },
      { dLat: -0.0019 * scale, dLng: 0.0026 * scale, name: `Wellness Family Clinic`, type: 'clinic' as const, rating: 4.0, count: 41 },
    ];

    places = offsets.map((o, i) => {
      const pLat = Number((lat + o.dLat).toFixed(6));
      const pLng = Number((lng + o.dLng).toFixed(6));
      return {
        id: `bench-place-${i + 1}`,
        name: o.name,
        type: o.type,
        address: `${area}, ${city}`,
        lat: pLat,
        lng: pLng,
        distanceMeters: haversineMeters(lat, lng, pLat, pLng),
        rating: o.rating,
        userRatingCount: o.count,
        source: 'benchmark',
      };
    });
  }

  const clinicsCount = places.filter(p => p.type === 'clinic').length;
  const pharmaciesCount = places.filter(p => p.type === 'pharmacy').length;
  const hospitalsCount = places.filter(p => p.type === 'hospital').length;
  const diagnosticsCount = places.filter(p => p.type === 'diagnostic').length;

  // Competition score: higher score = healthier balance (moderate competition + strong pharmacy/lab ecosystem)
  const competitionScore = Math.max(
    42,
    Math.min(95, Math.round(92 - clinicsCount * 5 - hospitalsCount * 3 + Math.min(pharmaciesCount, 4) * 3))
  );

  res.json({
    source,
    radiusKm: Number((radiusMeters / 1000).toFixed(1)),
    competitionScore,
    counts: {
      clinics: clinicsCount,
      pharmacies: pharmaciesCount,
      hospitals: hospitalsCount,
      diagnostics: diagnosticsCount,
    },
    localityBenchmark: bench,
    places: places.sort((a, b) => a.distanceMeters - b.distanceMeters),
    lastUpdated: new Date().toISOString(),
  });
});

// ----------------------------------------------------
// CLINIC CRUD API
// ----------------------------------------------------
app.get('/api/clinics', (req: Request, res: Response) => {
  const userId = req.headers['x-user-id'] as string;
  let clinics = Array.from(db.clinics.values());
  if (userId) {
    const userClinics = clinics.filter(c => c.userId === userId);
    clinics = userClinics.length > 0 ? userClinics : [demoClinic, secondaryClinic];
  }
  res.json(clinics);
});

app.post('/api/clinics', (req: Request, res: Response) => {
  const body = req.body || {};
  const clinicId = body.id || `clinic-${Date.now()}`;
  const newClinic: Clinic = {
    id: clinicId,
    userId: body.userId || 'demo-user-1',
    name: body.name || `${body.location?.city || 'City'} ${body.clinicType || 'Health'} Clinic`,
    clinicType: body.clinicType || 'General Clinic',
    location: {
      country: body.location?.country || 'India',
      state: body.location?.state || 'Rajasthan',
      city: body.location?.city || 'Jaipur',
      area: body.location?.area || 'Central',
      preferredLocation: body.location?.preferredLocation || 'Main Road',
      approxAreaSqFt: Number(body.location?.approxAreaSqFt) || 850,
      latitude: body.location?.latitude,
      longitude: body.location?.longitude,
    },
    capacity: {
      consultationRooms: Number(body.capacity?.consultationRooms) || 2,
      expectedPatientsPerDay: Number(body.capacity?.expectedPatientsPerDay) || 25,
      workingHoursPerDay: Number(body.capacity?.workingHoursPerDay) || 9,
      workingDaysPerWeek: Number(body.capacity?.workingDaysPerWeek) || 6,
    },
    budget: {
      currency: body.budget?.currency || '₹',
      totalBudget: Number(body.budget?.totalBudget) || 2400000,
      monthlyRentBudget: Number(body.budget?.monthlyRentBudget) || 38000,
      equipmentBudget: Number(body.budget?.equipmentBudget) || 380000,
      interiorBudget: Number(body.budget?.interiorBudget) || 240000,
      staffBudget: Number(body.budget?.staffBudget) || 120000,
      workingCapitalMonths: Number(body.budget?.workingCapitalMonths) || 6,
    },
    services: Array.isArray(body.services) && body.services.length > 0 ? body.services : ['Outpatient Consultations'],
    status: 'configured',
    setupProgress: body.setupProgress || {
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

  seedClinicIntoDb(newClinic);
  res.status(201).json(newClinic);
});

app.get('/api/clinics/:id', (req: Request, res: Response) => {
  res.json(db.clinics.get(req.params.id) || demoClinic);
});

app.put('/api/clinics/:id', (req: Request, res: Response) => {
  const existing = db.clinics.get(req.params.id) || demoClinic;
  const updated: Clinic = { ...existing, ...req.body, updatedAt: new Date().toISOString() };
  db.clinics.set(req.params.id, updated);
  res.json(updated);
});

app.get('/api/clinics/:id/location', (req: Request, res: Response) => {
  res.json(db.locationAnalyses.get(req.params.id) || db.locationAnalyses.get(demoClinic.id));
});

app.get('/api/clinics/:id/equipment', (req: Request, res: Response) => {
  res.json(db.equipment.get(req.params.id) || db.equipment.get(demoClinic.id) || []);
});

app.get('/api/clinics/:id/staff', (req: Request, res: Response) => {
  res.json(db.staff.get(req.params.id) || db.staff.get(demoClinic.id) || []);
});

app.get('/api/clinics/:id/costs', (req: Request, res: Response) => {
  res.json(db.costs.get(req.params.id) || db.costs.get(demoClinic.id));
});

app.get('/api/clinics/:id/legal', (req: Request, res: Response) => {
  res.json(db.legal.get(req.params.id) || db.legal.get(demoClinic.id) || []);
});

app.get('/api/clinics/:id/revenue', (req: Request, res: Response) => {
  res.json(db.revenueForecasts.get(req.params.id) || db.revenueForecasts.get(demoClinic.id));
});

// ----------------------------------------------------
// AI COPILOT (RAG OVER LIVE PLAN + CITATIONS + 1-CLICK ACTIONS)
// ----------------------------------------------------
function buildSuggestedActions(clinic: Clinic, costs: CostStructure, revenue: RevenueForecast, equipment: EquipmentItem[]): CopilotAction[] {
  const actions: CopilotAction[] = [];
  const hasNewEquip = equipment.some(e => e.condition !== 'refurbished');
  if (hasNewEquip) {
    actions.push({
      id: 'act-refurb',
      label: 'Switch equipment to Refurbished',
      description: 'Cuts upfront equipment CapEx by ~38% using OEM-certified refurbished units',
      actionType: 'switch_refurbished',
    });
  }
  const rentRatio = revenue.monthlyRevenue > 0 ? (costs.monthlyExpenses.rent / revenue.monthlyRevenue) * 100 : 0;
  if (rentRatio > 10 || costs.monthlyExpenses.rent > 30000) {
    actions.push({
      id: 'act-rent',
      label: 'Model 15% lower negotiated rent',
      description: 'Reduces monthly lease rent and 3-month security deposit immediately',
      actionType: 'reduce_rent_15',
    });
  }
  if ((costs.workingCapitalMonths ?? 6) < 6) {
    actions.push({
      id: 'act-wc',
      label: 'Restore 6-Month Working Capital Reserve',
      description: 'Adds standard 6 months fixed operating cash buffer to startup capital',
      actionType: 'set_working_cap_6',
    });
  }
  actions.push({
    id: 'act-fee',
    label: `Raise consultation fee to ₹${(revenue.consultationFee || 500) + 100}`,
    description: 'Tests +₹100 fee uplift on monthly profit & break-even month',
    actionType: 'adjust_fee_plus_100',
  });
  return actions.slice(0, 3);
}

app.post('/api/clinics/:id/ai/assistant', aiRateLimiter, async (req: Request, res: Response) => {
  const parsed = aiQuerySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Message is required (1–2000 characters).' });
  }

  db.aiQueryCount++;
  const clinicId = req.params.id;
  const userMessage = parsed.data.message;
  const live = parsed.data.context || {};

  const clinic: Clinic = live.clinic || db.clinics.get(clinicId) || demoClinic;
  const costs: CostStructure = live.costs || db.costs.get(clinicId) || db.costs.get(demoClinic.id)!;
  const revenue: RevenueForecast = live.revenue || db.revenueForecasts.get(clinicId) || db.revenueForecasts.get(demoClinic.id)!;
  const location: LocationAnalysis = live.locationAnalysis || db.locationAnalyses.get(clinicId) || db.locationAnalyses.get(demoClinic.id)!;
  const equipment: EquipmentItem[] = live.equipment || db.equipment.get(clinicId) || [];
  const staff: StaffRoleItem[] = live.staff || db.staff.get(clinicId) || [];
  const legal: LegalChecklistItem[] = live.legalChecklist || db.legal.get(clinicId) || [];
  const scenario: string = live.scenario || revenue.scenario || 'expected';

  const pendingMandatoryLegal = legal.filter(l => l.isMandatory !== false && l.status !== 'Completed');
  const citations = [
    `Stage 1: ${clinic.clinicType} (${clinic.location.area}, ${clinic.location.city})`,
    `Stage 5: Startup Capital ₹${costs.totalInitialInvestment.toLocaleString('en-IN')} (${costs.workingCapitalMonths ?? 6}m reserve)`,
    `Stage 7: ${scenario.toUpperCase()} Scenario — ${revenue.patientsPerDay} pts/day, Ramp ${revenue.rampStartPercent ?? 30}%→100% by M${revenue.rampFullMonth ?? 6}`,
  ];
  const actions = buildSuggestedActions(clinic, costs, revenue, equipment);

  const contextData = `
LIVE CLINIC PLAN DATA (Scenario: ${scenario}):
- Clinic: ${clinic.name} (${clinic.clinicType}) in ${clinic.location.area}, ${clinic.location.city}, ${clinic.location.state}
- Space & Rent: ${clinic.location.approxAreaSqFt} sq.ft, Rent ₹${costs.monthlyExpenses.rent.toLocaleString('en-IN')}/mo (₹${Math.round(costs.monthlyExpenses.rent / Math.max(100, clinic.location.approxAreaSqFt))}/sq.ft)
- Target Budget: ₹${clinic.budget.totalBudget.toLocaleString('en-IN')} | Estimated Startup Capital (incl. ${costs.workingCapitalMonths ?? 6}m working capital reserve of ₹${(costs.initialCapital.workingCapitalReserve || 0).toLocaleString('en-IN')}): ₹${costs.totalInitialInvestment.toLocaleString('en-IN')}
- Equipment (${equipment.length} items): ₹${costs.initialCapital.medicalEquipment.toLocaleString('en-IN')}
- Staffing (${staff.reduce((s, r) => s + r.recommendedCount, 0)} headcount): ₹${costs.monthlyExpenses.salaries.toLocaleString('en-IN')}/mo
- Monthly OpEx: ₹${costs.totalMonthlyOperatingCost.toLocaleString('en-IN')}/mo
- Revenue Forecast: ${revenue.patientsPerDay} pts/day @ ₹${revenue.consultationFee} fee + ₹${revenue.otherServicesRevenuePerPatient} ancillary, ${revenue.workingDaysPerMonth} days/mo → Steady-state Monthly Revenue ₹${revenue.monthlyRevenue.toLocaleString('en-IN')}, Monthly Profit ₹${revenue.monthlyProfit.toLocaleString('en-IN')} (${revenue.profitMarginPercent}% margin)
- Ramp-up: Month 1 at ${revenue.rampStartPercent ?? 30}% reaching 100% in Month ${revenue.rampFullMonth ?? 6} → Ramp-adjusted Break-even: ${revenue.estimatedBreakEvenMonths} months, 3-Year Net Profit: ₹${(revenue.threeYearProfit || 0).toLocaleString('en-IN')}
- Location Score: ${location.overallScore}/100 (Competition Score: ${location.competitionScore}/100)
- Pending Mandatory Licenses (${pendingMandatoryLegal.length}): ${pendingMandatoryLegal.map(l => l.requirement).slice(0, 4).join('; ')}
`;

  if (genAI && process.env.GEMINI_API_KEY) {
    try {
      const response = await genAI.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `User Question: "${userMessage}"\n\n${contextData}`,
        config: {
          systemInstruction: `You are ClinicAI Copilot, an expert Indian healthcare practice-setup advisor.
Rules:
1. Answer strictly from the user's LIVE CLINIC PLAN DATA provided above. Cite exact INR numbers and explicitly name the Stage (e.g., "Stage 5 Budget", "Stage 7 Revenue Forecast", "Stage 6 Legal").
2. Keep replies crisp with bullet points and bold figures.
3. For legal topics, remind: "Estimates only. Verify with local authorities or qualified counsel."
4. Never provide medical diagnosis or clinical treatment advice.`,
        },
      });
      const reply = response.text || 'I reviewed your clinic plan metrics.';
      return res.json({ reply, citations, actions });
    } catch (err: any) {
      console.error('Gemini API call failed, using calibrated RAG fallback:', err?.message || err);
    }
  }

  // Deterministic RAG fallback referencing exact live numbers
  const lower = userMessage.toLowerCase();
  let reply = '';

  if (lower.includes('budget') || lower.includes('cost') || lower.includes('capital') || lower.includes('afford')) {
    const gap = costs.totalInitialInvestment - clinic.budget.totalBudget;
    reply = `Based on **Stage 5 (Startup Budget)** for **${clinic.name}** (${scenario} scenario):\n- **Total Startup Capital**: **₹${costs.totalInitialInvestment.toLocaleString('en-IN')}** (includes **₹${(costs.initialCapital.workingCapitalReserve || 0).toLocaleString('en-IN')}** for ${costs.workingCapitalMonths ?? 6} months working capital reserve).\n- **Planned Budget**: **₹${clinic.budget.totalBudget.toLocaleString('en-IN')}** — ${gap > 0 ? `⚠️ **Shortfall of ₹${gap.toLocaleString('en-IN')}**.` : `✅ **Within budget** with ₹${Math.abs(gap).toLocaleString('en-IN')} buffer.`}\n- **Fastest Reduction**: Switching equipment (**₹${costs.initialCapital.medicalEquipment.toLocaleString('en-IN')}**) to refurbished saves ~38% on Day-1 CapEx. Use the one-click action below to test it live.`;
  } else if (lower.includes('break') || lower.includes('profit') || lower.includes('revenue') || lower.includes('ramp')) {
    reply = `From **Stage 7 (Revenue & 36-Month Cash Flow)** under the **${scenario}** scenario:\n- **Ramp-Up Schedule**: Starts at **${revenue.rampStartPercent ?? 30}%** capacity in Month 1 and reaches **100%** in **Month ${revenue.rampFullMonth ?? 6}**.\n- **Steady-State Monthly Revenue**: **₹${revenue.monthlyRevenue.toLocaleString('en-IN')}** (${revenue.patientsPerDay} pts/day × ₹${revenue.averageRevenuePerPatient} avg realization × ${revenue.workingDaysPerMonth} days).\n- **Monthly Surplus**: **₹${revenue.monthlyProfit.toLocaleString('en-IN')}** (${revenue.profitMarginPercent}% margin) after ₹${costs.totalMonthlyOperatingCost.toLocaleString('en-IN')} OpEx.\n- **Ramp-Adjusted Break-Even**: **${revenue.estimatedBreakEvenMonths} months** | **3-Year Net Profit**: **₹${(revenue.threeYearProfit || 0).toLocaleString('en-IN')}**.`;
  } else if (lower.includes('legal') || lower.includes('license') || lower.includes('permit')) {
    reply = `From **Stage 6 (Legal Compliance — ${clinic.location.state})**:\n- You have **${pendingMandatoryLegal.length} mandatory approvals pending**: ${pendingMandatoryLegal.slice(0, 3).map(l => `**${l.requirement}**`).join(', ')}.\n- **Critical Path**: File Business Entity + Bio-Medical Waste (CBWTF) tie-up in **Weeks 1–2** before lodging Clinical Establishments Act registration in Week 3.\n- *Estimates only. Verify current state statutory rules with your local CMHO or qualified counsel.*`;
  } else {
    reply = `Live summary for **${clinic.name}** (${clinic.clinicType} in **${clinic.location.area}, ${clinic.location.city}**):\n- **Stage 2 Location Score**: **${location.overallScore}/100** (Competition Score: ${location.competitionScore}/100).\n- **Stage 5 Capital & Reserve**: **₹${costs.totalInitialInvestment.toLocaleString('en-IN')}** total startup capital with ₹${costs.totalMonthlyOperatingCost.toLocaleString('en-IN')}/mo operating cost.\n- **Stage 7 Ramp-Adjusted Payback**: **${revenue.estimatedBreakEvenMonths} months** with **₹${(revenue.threeYearProfit || 0).toLocaleString('en-IN')}** projected 3-year net cumulative cash.\n- Try one of the quick optimization actions below to simulate savings immediately.`;
  }

  res.json({ reply, citations, actions });
});

// ----------------------------------------------------
// AI PLAN REVIEW (RISK SCORE + TOP 5 RISKS & FIXES)
// ----------------------------------------------------
app.post('/api/clinics/:id/ai/review', aiRateLimiter, async (req: Request, res: Response) => {
  db.aiQueryCount++;
  const live = req.body || {};
  const clinic: Clinic = live.clinic || db.clinics.get(req.params.id) || demoClinic;
  const costs: CostStructure = live.costs || db.costs.get(req.params.id) || db.costs.get(demoClinic.id)!;
  const revenue: RevenueForecast = live.revenue || db.revenueForecasts.get(req.params.id) || db.revenueForecasts.get(demoClinic.id)!;
  const legal: LegalChecklistItem[] = live.legalChecklist || db.legal.get(req.params.id) || [];
  const location: LocationAnalysis = live.locationAnalysis || db.locationAnalyses.get(req.params.id) || db.locationAnalyses.get(demoClinic.id)!;

  const risks: AIPlanRisk[] = [];
  let riskScore = 18; // baseline startup risk

  const rentRatio = revenue.monthlyRevenue > 0 ? (costs.monthlyExpenses.rent / revenue.monthlyRevenue) * 100 : 100;
  const bench = getLocalityBenchmark(clinic.location.city);
  const rentSqFt = Math.round(costs.monthlyExpenses.rent / Math.max(100, clinic.location.approxAreaSqFt || 850));

  // Risk 1: Budget Gap
  if (costs.totalInitialInvestment > clinic.budget.totalBudget) {
    riskScore += 22;
    risks.push({
      id: 'risk-budget',
      title: 'Startup Capital Exceeds Target Budget',
      severity: 'High',
      stage: 'Stage 5: Budget',
      detail: `Required capital (₹${costs.totalInitialInvestment.toLocaleString('en-IN')}, including working capital reserve) exceeds your ₹${clinic.budget.totalBudget.toLocaleString('en-IN')} target by ₹${(costs.totalInitialInvestment - clinic.budget.totalBudget).toLocaleString('en-IN')}.`,
      fix: 'Switch secondary medical equipment to OEM-certified refurbished or arrange a Mudra/CGTMSE clinic equipment term loan.',
      actionType: 'switch_refurbished',
      actionLabel: 'Switch to Refurbished',
    });
  } else {
    risks.push({
      id: 'risk-capex-opt',
      title: 'Equipment CapEx Concentration',
      severity: 'Low',
      stage: 'Stage 3: Equipment',
      detail: `Medical equipment accounts for ${Math.round((costs.initialCapital.medicalEquipment / Math.max(1, costs.totalInitialInvestment)) * 100)}% of total startup outlay.`,
      fix: 'Phase Optional equipment into Month 6–9 after operating cash flow turns positive.',
      actionType: 'switch_refurbished',
      actionLabel: 'Test Refurbished Savings',
    });
  }

  // Risk 2: Patient Ramp-up Ambition
  if (revenue.patientsPerDay >= 25) {
    riskScore += 16;
    risks.push({
      id: 'risk-patients',
      title: 'Ambitious Day-1 Patient Volume Assumption',
      severity: 'Medium',
      stage: 'Stage 7: Revenue Forecast',
      detail: `Steady-state ${revenue.patientsPerDay} patients/day is strong, but new clinics in ${clinic.location.city} rarely achieve full capacity before Month 6.`,
      fix: 'Ensure your 6-month ramp-up curve (30%→100%) and 6-month working capital reserve stay funded through early deficit months.',
      actionType: 'set_ramp_6',
      actionLabel: 'Lock 6-Month Ramp-Up',
    });
  }

  // Risk 3: Rent Ratio / Locality Benchmark
  if (rentRatio > 14 || rentSqFt > bench.benchmarkRentPerSqFt * 1.15) {
    riskScore += 18;
    risks.push({
      id: 'risk-rent',
      title: 'Elevated Lease Rent Pressure',
      severity: 'High',
      stage: 'Stage 2: Location & Rent',
      detail: `Rent is ₹${rentSqFt}/sq.ft (${rentRatio.toFixed(1)}% of revenue) vs ${clinic.location.city} reference benchmark of ₹${bench.benchmarkRentPerSqFt}/sq.ft.`,
      fix: 'Negotiate 10–15% lower base rent or a 45-day fit-out rent waiver before executing the commercial lease.',
      actionType: 'reduce_rent_15',
      actionLabel: 'Simulate -15% Rent',
    });
  } else {
    risks.push({
      id: 'risk-lease-lockin',
      title: 'Lease Tenure & Escalation Clause Risk',
      severity: 'Low',
      stage: 'Stage 2: Location',
      detail: `Your rent (₹${rentSqFt}/sq.ft) is competitive vs ${clinic.location.city} benchmark (₹${bench.benchmarkRentPerSqFt}/sq.ft).`,
      fix: 'Lock a 3–5 year lease with capped 5% annual escalation so clinical goodwill is protected.',
    });
  }

  // Risk 4: Pending Mandatory Legal Approvals
  const pendingMandatory = legal.filter(l => l.isMandatory !== false && l.status !== 'Completed');
  if (pendingMandatory.length > 0) {
    riskScore += Math.min(20, pendingMandatory.length * 4);
    risks.push({
      id: 'risk-legal',
      title: `${pendingMandatory.length} Mandatory ${clinic.location.state} Licenses Pending`,
      severity: pendingMandatory.length >= 4 ? 'High' : 'Medium',
      stage: 'Stage 6: Legal Compliance',
      detail: `Critical permits like ${pendingMandatory[0]?.requirement} typically require ${pendingMandatory[0]?.estimatedDays || 30} days and can delay launch.`,
      fix: 'Start Bio-Medical Waste (CBWTF) agreement and Clinical Establishments Act filings in Weeks 1–3 in parallel with interior fit-out.',
      actionType: 'open_stage',
      actionLabel: 'Open Legal Gantt',
    });
  }

  // Risk 5: Working Capital Reserve or Payback Horizon
  if ((costs.workingCapitalMonths ?? 6) < 6) {
    riskScore += 15;
    risks.push({
      id: 'risk-wc',
      title: 'Thin Working Capital Runway',
      severity: 'High',
      stage: 'Stage 5: Budget',
      detail: `Current reserve covers only ${costs.workingCapitalMonths} months of fixed expenses, creating cash crunch risk during ramp-up.`,
      fix: 'Hold at least 6 months of fixed OpEx in liquid reserve before opening day.',
      actionType: 'set_working_cap_6',
      actionLabel: 'Set 6-Month Reserve',
    });
  } else {
    risks.push({
      id: 'risk-competition',
      title: 'Local Competition & Patient Acquisition Dependency',
      severity: location.competitionScore < 70 ? 'Medium' : 'Low',
      stage: 'Stage 2 & Marketing',
      detail: `Location competition score is ${location.competitionScore}/100 in ${clinic.location.area}. Reliance on walk-ins alone slows early ramp-up.`,
      fix: 'Activate Google Business Profile SEO, pharmacy tie-ups, and an inaugural screening camp 30 days prior to launch.',
    });
  }

  const finalRiskScore = Math.max(10, Math.min(92, riskScore));
  const healthScore = 100 - finalRiskScore;
  const riskLevel: AIPlanReview['riskLevel'] =
    finalRiskScore >= 60 ? 'High Risk' : finalRiskScore >= 35 ? 'Moderate Risk' : 'Low Risk';

  const review: AIPlanReview = {
    riskScore: finalRiskScore,
    healthScore,
    riskLevel,
    summary: `${clinic.name} scores ${healthScore}/100 on Setup Readiness (${riskLevel}). Addressing the top risks below protects cash runway during the ${revenue.rampFullMonth ?? 6}-month ramp-up and targets break-even in ${revenue.estimatedBreakEvenMonths} months.`,
    risks: risks.slice(0, 5),
    generatedAt: new Date().toISOString(),
  };

  res.json(review);
});

// ----------------------------------------------------
// AI EXECUTIVE SUMMARY & 5-YEAR VISION FOR REPORT
// ----------------------------------------------------
app.post('/api/clinics/:id/ai/executive-summary', aiRateLimiter, async (req: Request, res: Response) => {
  db.aiQueryCount++;
  const { clinic: c, costs: cs, revenue: rev, locationAnalysis: loc, scenario = 'expected' } = req.body || {};
  const clinic: Clinic = c || db.clinics.get(req.params.id) || demoClinic;
  const costs: CostStructure = cs || db.costs.get(req.params.id) || db.costs.get(demoClinic.id)!;
  const revenue: RevenueForecast = rev || db.revenueForecasts.get(req.params.id) || db.revenueForecasts.get(demoClinic.id)!;
  const location: LocationAnalysis = loc || db.locationAnalyses.get(req.params.id) || db.locationAnalyses.get(demoClinic.id)!;

  if (genAI && process.env.GEMINI_API_KEY) {
    try {
      const prompt = `Write two concise, bank-ready business plan paragraphs in JSON format {"executiveSummary": "...", "fiveYearVision": "..."} for:
Clinic: ${clinic.name} (${clinic.clinicType}) in ${clinic.location.area}, ${clinic.location.city}, ${clinic.location.state}.
Scenario: ${scenario}. Startup Capital (with ${costs.workingCapitalMonths ?? 6}-month working capital reserve): ₹${costs.totalInitialInvestment.toLocaleString('en-IN')}.
Steady-State Monthly Revenue: ₹${revenue.monthlyRevenue.toLocaleString('en-IN')} (${revenue.patientsPerDay} pts/day @ ₹${revenue.consultationFee} fee).
Ramp-up: Month 1 at ${revenue.rampStartPercent ?? 30}% reaching 100% by Month ${revenue.rampFullMonth ?? 6}.
Ramp-adjusted Break-even: ${revenue.estimatedBreakEvenMonths} months. 3-Year Net Profit: ₹${(revenue.threeYearProfit || 0).toLocaleString('en-IN')}. Location Score: ${location.overallScore}/100.
Keep tone formal, realistic, and bank-lender ready. Return ONLY valid JSON.`;

      const response = await genAI.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });
      const parsed = JSON.parse(response.text || '{}');
      if (parsed.executiveSummary && parsed.fiveYearVision) {
        return res.json(parsed);
      }
    } catch (err) {
      console.error('Gemini executive summary fallback:', err);
    }
  }

  res.json({
    executiveSummary: `${clinic.name} is a proposed ${clinic.clinicType} located in ${clinic.location.area}, ${clinic.location.city} (${clinic.location.state}), designed to deliver high-trust outpatient care across a ${clinic.location.approxAreaSqFt} sq.ft clinical footprint. Under the ${scenario} financial model, total startup capital is estimated at ₹${costs.totalInitialInvestment.toLocaleString('en-IN')}—conservatively incorporating a ${costs.workingCapitalMonths ?? 6}-month working capital reserve of ₹${(costs.initialCapital.workingCapitalReserve || 0).toLocaleString('en-IN')}. Modeling a realistic patient ramp-up from ${revenue.rampStartPercent ?? 30}% in Month 1 to full utilization (${revenue.patientsPerDay} patients/day) by Month ${revenue.rampFullMonth ?? 6}, the practice achieves steady-state monthly revenue of ₹${revenue.monthlyRevenue.toLocaleString('en-IN')}, operating surplus of ₹${revenue.monthlyProfit.toLocaleString('en-IN')}/month (${revenue.profitMarginPercent}% margin), and full capital break-even in ${revenue.estimatedBreakEvenMonths} months.`,
    fiveYearVision: `Over a 5-year horizon, ${clinic.name} aims to become the preferred neighborhood ${clinic.clinicType.toLowerCase()} in ${clinic.location.area} by pairing ABDM-ready digital health records with preventive care memberships and diagnostic tie-ups. Years 1–2 focus on reaching 85%+ appointment utilization, NABH entry-level quality standards, and generating ₹${(revenue.threeYearProfit || 0).toLocaleString('en-IN')} in cumulative 3-year net surplus. By Years 3–5, the clinic is positioned to add a second specialist cabin, introduce high-margin day-care procedures or pharmacy services, and expand to a second satellite hub in ${clinic.location.city} funded through internal accruals.`,
  });
});

// ----------------------------------------------------
// SHAREABLE REPORT LINKS (VIEW-ONLY + OPTIONAL PASSWORD)
// ----------------------------------------------------
app.post('/api/reports/share', (req: Request, res: Response) => {
  const parsed = shareReportSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid share report payload.' });
  }
  const token = crypto.randomBytes(12).toString('hex');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + parsed.data.expiresInDays * 86400000).toISOString();
  const hasPassword = !!(parsed.data.password && parsed.data.password.trim().length > 0);

  db.sharedReports.set(token, {
    token,
    passwordHash: hasPassword ? hashPassword(parsed.data.password!.trim()) : null,
    expiresAt,
    createdAt: now.toISOString(),
    snapshot: parsed.data.snapshot,
  });

  res.status(201).json({
    token,
    hasPassword,
    expiresAt,
    createdAt: now.toISOString(),
  });
});

app.post('/api/reports/share/:token', (req: Request, res: Response) => {
  const record = db.sharedReports.get(req.params.token);
  if (!record) {
    return res.status(404).json({ error: 'Shared report link not found or expired.' });
  }
  if (new Date(record.expiresAt).getTime() < Date.now()) {
    return res.status(410).json({ error: 'This shared report link has expired.' });
  }
  if (record.passwordHash) {
    const supplied = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (!supplied) {
      return res.status(401).json({ requiresPassword: true, error: 'Password required to view this dossier.' });
    }
    if (!verifyPassword(supplied, record.passwordHash)) {
      return res.status(403).json({ requiresPassword: true, error: 'Incorrect password.' });
    }
  }
  res.json({
    token: record.token,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt,
    snapshot: record.snapshot,
  });
});

// ----------------------------------------------------
// VENDOR DIRECTORY & QUOTE LEADS API
// ----------------------------------------------------
app.get('/api/vendors', (req: Request, res: Response) => {
  const city = typeof req.query.city === 'string' ? req.query.city.toLowerCase() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.toLowerCase() : '';
  let list = [...db.vendors];
  if (city && city !== 'all') {
    list = list.filter(v => v.city.toLowerCase().includes(city) || v.state.toLowerCase().includes(city));
  }
  if (category && category !== 'all') {
    list = list.filter(v => v.category.toLowerCase().includes(category));
  }
  res.json(list);
});

app.post('/api/vendors', (req: Request, res: Response) => {
  const body = req.body || {};
  const newVendor: VendorListing = {
    id: `v-${Date.now()}`,
    name: body.name || 'New Healthcare Vendor',
    category: body.category || 'Medical Equipment',
    city: body.city || 'Jaipur',
    state: body.state || 'Rajasthan',
    rating: Number(body.rating) || 4.6,
    priceTier: body.priceTier || 'Mid-Market',
    specialities: Array.isArray(body.specialities) ? body.specialities : ['General Clinic'],
    turnaround: body.turnaround || '7–10 days',
    verified: true,
    contactPhone: body.contactPhone || '+91 98000 00000',
    description: body.description || 'Verified clinic setup partner.',
  };
  db.vendors.unshift(newVendor);
  res.status(201).json(newVendor);
});

app.post('/api/vendors/leads', (req: Request, res: Response) => {
  const parsed = vendorLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please complete all required quote fields.' });
  }
  const lead: VendorQuoteLead = {
    id: `lead-${Date.now()}`,
    ...parsed.data,
    createdAt: new Date().toISOString(),
    status: 'New',
  };
  db.vendorLeads.unshift(lead);
  res.status(201).json(lead);
});

app.get('/api/admin/leads', (_req: Request, res: Response) => {
  res.json(db.vendorLeads);
});

app.patch('/api/admin/leads/:id', (req: Request, res: Response) => {
  const lead = db.vendorLeads.find(l => l.id === req.params.id);
  if (!lead) return res.status(404).json({ error: 'Lead not found.' });
  if (req.body.status && ['New', 'Contacted', 'Quoted'].includes(req.body.status)) {
    lead.status = req.body.status;
  }
  res.json(lead);
});

// ----------------------------------------------------
// RAZORPAY CHECKOUT ORDER API (Free / Pro / Consultant)
// ----------------------------------------------------
const PLAN_PRICES_INR: Record<'pro' | 'consultant', { monthly: number; annual: number; name: string }> = {
  pro: { monthly: 1499, annual: 14990, name: 'ClinicAI Pro (Doctor)' },
  consultant: { monthly: 4999, annual: 49990, name: 'ClinicAI Consultant Suite' },
};

app.post('/api/payments/razorpay/order', async (req: Request, res: Response) => {
  const parsed = razorpayOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid subscription plan selection.' });
  }
  const plan = PLAN_PRICES_INR[parsed.data.planId];
  const amountInr = parsed.data.billingCycle === 'annual' ? plan.annual : plan.monthly;
  const amountPaise = amountInr * 100;

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (keyId && keySecret) {
    try {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${authHeader}`,
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: `clinicai_${parsed.data.planId}_${Date.now()}`,
        }),
      });
      if (rzpRes.ok) {
        const order = await rzpRes.json();
        return res.json({ mode: 'live', keyId, order, planName: plan.name, amountInr });
      }
    } catch (err) {
      console.error('Razorpay order error:', err);
    }
  }

  // Safe sandbox preview order when Razorpay credentials aren't configured yet
  res.json({
    mode: 'sandbox',
    keyId: 'rzp_test_clinicai_preview',
    planName: plan.name,
    amountInr,
    order: {
      id: `order_preview_${Date.now()}`,
      amount: amountPaise,
      currency: 'INR',
      status: 'created',
    },
  });
});

// ----------------------------------------------------
// ANALYTICS & ADMIN API
// ----------------------------------------------------
app.post('/api/analytics/report-download', (_req: Request, res: Response) => {
  db.reportDownloads++;
  res.json({ success: true, reportDownloads: db.reportDownloads });
});

app.get('/api/admin/overview', (_req: Request, res: Response) => {
  const totalClinics = Math.max(db.clinics.size, 2);
  res.json({
    totalUsers: db.users.size,
    totalClinics,
    totalEquipmentCatalogItems: 64,
    totalLegalTemplates: 40,
    aiQueriesProcessed: db.aiQueryCount,
    reportDownloads: db.reportDownloads,
    averageBreakEvenMonths: 11.4,
    stageCompletionFunnel: [
      { stage: '1. Profile', completed: 100, dropOffPercent: 0 },
      { stage: '2. Location', completed: 88, dropOffPercent: 12 },
      { stage: '3. Equipment', completed: 79, dropOffPercent: 9 },
      { stage: '4. Staffing', completed: 72, dropOffPercent: 7 },
      { stage: '5. Budget', completed: 66, dropOffPercent: 6 },
      { stage: '6. Legal', completed: 54, dropOffPercent: 12 },
      { stage: '7. Revenue', completed: 49, dropOffPercent: 5 },
      { stage: '8. Report', completed: 41, dropOffPercent: 8 },
    ],
    recentActivity: [
      { id: 'act-1', action: '36-Month Ramp-Up Forecast run', user: 'Dr. Aarav Sharma', clinic: 'Aarogya Family Health Clinic', time: '6m ago' },
      { id: 'act-2', action: 'Google Places Competitor Scan (2 km)', user: 'Rohan Deshmukh', clinic: 'SmileCraft Dental Studio', time: '22m ago' },
      { id: 'act-3', action: 'Excel Financial Model downloaded', user: 'Dr. Priya Mehta', clinic: 'GlowDerm Clinic', time: '48m ago' },
      { id: 'act-4', action: 'Vendor quote requested (Equipment)', user: 'Dr. Aarav Sharma', clinic: 'Aarogya Family Health Clinic', time: '1h ago' },
    ],
  });
});

app.get('/api/admin/users', (_req: Request, res: Response) => {
  const users = Array.from(db.users.values()).map(({ passwordHash: _ph, ...u }) => u);
  res.json(users);
});

app.get('/api/admin/clinics', (_req: Request, res: Response) => {
  res.json(Array.from(db.clinics.values()));
});

app.post('/api/demo/seed', (_req: Request, res: Response) => {
  seedClinicIntoDb(createDemoClinic());
  seedClinicIntoDb(createSecondaryDemoClinic());
  res.json({ success: true });
});

// ----------------------------------------------------
// VITE DEV SERVER & PRODUCTION STATIC SERVING
// ----------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClinicAI Full-Stack Server running on port ${PORT}`);
  });
}

startServer();
