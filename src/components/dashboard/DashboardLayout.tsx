import React, { useState, useEffect } from 'react';
import { useClinic, ActiveView } from '../../context/ClinicContext';
import { useAuth } from '../../context/AuthContext';
import {
  Stethoscope,
  LayoutDashboard,
  MapPin,
  Package,
  Users,
  Calculator,
  Scale,
  TrendingUp,
  FileText,
  Building,
  RotateCcw,
  Menu,
  X,
  LogOut,
  Sparkles,
  ChevronDown,
  ArrowLeft,
  Home,
  CheckCircle2,
  Sliders,
  HelpCircle,
  Compass,
  GitCompare,
  ListChecks,
  Megaphone,
  UserPlus,
  Store,
  ShieldAlert,
  History,
  Plus,
  Languages,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';
import { AssumptionsModal } from '../common/AssumptionsModal';
import { ProductTour } from '../common/ProductTour';
import { VersionHistoryModal } from '../common/VersionHistoryModal';
import { AIPlanReviewModal } from '../common/AIPlanReviewModal';
import { FinancialScenario } from '../../types';
import { t } from '../../utils/i18n';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const {
    activeView,
    setActiveView,
    goBack,
    clinic,
    clinics,
    switchClinic,
    createNewClinicPlan,
    scenario,
    setScenario,
    language,
    setLanguage,
    lastSavedAt,
    resetToDemoClinic,
    setIsFloatingAIAssistantOpen,
  } = useClinic();
  const { user, logout, loginAsDemoAdmin, loginAsDemoDoctor, loginAsDemoConsultant } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [clinicSwitcherOpen, setClinicSwitcherOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [assumptionsModalOpen, setAssumptionsModalOpen] = useState(false);
  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    try {
      const dismissed = localStorage.getItem(`clinicai_tour_dismissed_${user?.id || 'guest'}`);
      if (!dismissed) {
        setTourOpen(true);
      }
    } catch {}
  }, [user?.id]);

  const setupStages: {
    id: ActiveView;
    stepNum: number;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    isDone: boolean;
  }[] = [
    { id: 'profile', stepNum: 1, label: t(language, 'stage_profile'), icon: Building, isDone: !!clinic.setupProgress.profile },
    { id: 'location', stepNum: 2, label: t(language, 'stage_location'), icon: MapPin, isDone: !!clinic.setupProgress.location },
    { id: 'equipment', stepNum: 3, label: t(language, 'stage_equipment'), icon: Package, isDone: !!clinic.setupProgress.equipment },
    { id: 'staff', stepNum: 4, label: t(language, 'stage_staff'), icon: Users, isDone: !!clinic.setupProgress.staff },
    { id: 'costs', stepNum: 5, label: t(language, 'stage_budget'), icon: Calculator, isDone: !!clinic.setupProgress.budget },
    { id: 'legal', stepNum: 6, label: t(language, 'stage_legal'), icon: Scale, isDone: !!clinic.setupProgress.legal },
    { id: 'revenue', stepNum: 7, label: t(language, 'stage_revenue'), icon: TrendingUp, isDone: !!clinic.setupProgress.revenue },
    { id: 'reports', stepNum: 8, label: t(language, 'stage_report'), icon: FileText, isDone: !!clinic.setupProgress.report },
  ];

  const opsModules: {
    id: ActiveView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[] = [
    { id: 'compare', label: t(language, 'nav_compare'), icon: GitCompare, badge: `${clinics.length}` },
    { id: 'launch-checklist', label: t(language, 'nav_launch'), icon: ListChecks },
    { id: 'marketing', label: t(language, 'nav_marketing'), icon: Megaphone },
    { id: 'hiring', label: t(language, 'nav_hiring'), icon: UserPlus },
    { id: 'vendors', label: t(language, 'nav_vendors'), icon: Store },
  ];

  const totalSteps = setupStages.length;
  const completedSteps = setupStages.filter(s => s.isDone).length;
  const progressPercent = Math.round((completedSteps / totalSteps) * 100);
  const nextIncomplete = setupStages.find(s => !s.isDone) || setupStages[setupStages.length - 1];

  const getViewTitle = () => {
    switch (activeView) {
      case 'dashboard': return t(language, 'nav_dashboard');
      case 'profile': return 'Step 1: Clinic Profile & Template';
      case 'location': return 'Step 2: Location & Google Places Market Scan';
      case 'equipment': return 'Step 3: Medical Equipment (New / Refurbished)';
      case 'staff': return 'Step 4: Staffing Roster & Payroll';
      case 'costs': return 'Step 5: Startup Capital & Working Reserve';
      case 'legal': return 'Step 6: State Permits & Legal Gantt';
      case 'revenue': return 'Step 7: 36-Month Ramp-Up & Sensitivity';
      case 'reports': return 'Step 8: Bank-Ready PDF & Excel Report';
      case 'compare': return 'Compare Clinic Plans Side-by-Side';
      case 'launch-checklist': return '90-Day Pre-Launch Checklist';
      case 'marketing': return 'Marketing & Local SEO Playbook';
      case 'hiring': return 'Hiring & Job Description Generator';
      case 'vendors': return 'Verified Vendor Directory & Quotes';
      case 'ai-assistant': return 'ClinicAI RAG Copilot';
      case 'admin': return 'Admin Console & Usage Analytics';
      case 'pricing': return 'Plans & Razorpay Billing';
      default: return 'ClinicAI Setup Workspace';
    }
  };

  const scenarioOptions: Array<{ id: FinancialScenario; label: string }> = [
    { id: 'conservative', label: t(language, 'scenario_conservative') },
    { id: 'expected', label: t(language, 'scenario_expected') },
    { id: 'optimistic', label: t(language, 'scenario_optimistic') },
  ];

  const savedTimeText = new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-900 pb-16 md:pb-0">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white text-slate-700 border-r border-slate-200 shrink-0 select-none">
        {/* Brand */}
        <div className="p-4 flex items-center justify-between border-b border-slate-100">
          <button
            onClick={() => setActiveView('landing')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-8 h-8 bg-teal-700 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-xs group-hover:bg-teal-800 transition-colors">
              <Stethoscope className="w-4 h-4" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                Clinic<span className="text-teal-700">AI</span>
              </span>
              <p className="text-[10px] text-slate-400 font-medium">Clinic Setup Assistant</p>
            </div>
          </button>

          <button
            onClick={() => setTourOpen(true)}
            className="p-1.5 text-slate-400 hover:text-teal-700 rounded-lg hover:bg-teal-50 transition-colors"
            title="Product Tour"
            aria-label="Take Product Tour"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>

        {/* Multi-Clinic Switcher Card */}
        <div className="p-3 mx-3 mt-3 rounded-xl bg-slate-50 border border-slate-200 relative">
          <button
            type="button"
            onClick={() => setClinicSwitcherOpen(prev => !prev)}
            className="w-full text-left"
          >
            <div className="flex items-center justify-between text-slate-400 mb-1">
              <span className="font-semibold uppercase tracking-wider text-[10px]">
                {user?.role === 'consultant' ? 'Client Clinic Plan' : 'Active Clinic'} ({clinics.length})
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform ${clinicSwitcherOpen ? 'rotate-180' : ''}`} />
            </div>
            <div className="font-bold text-slate-900 text-xs truncate">{clinic.name}</div>
            <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-teal-700 shrink-0" />
              <span className="truncate">{clinic.location.area}, {clinic.location.city}</span>
            </div>
          </button>

          {/* Switcher Dropdown */}
          {clinicSwitcherOpen && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl border border-slate-200 shadow-lg z-50 p-1.5 space-y-1">
              {clinics.map(c => (
                <button
                  key={c.id}
                  onClick={() => {
                    switchClinic(c.id);
                    setClinicSwitcherOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors ${
                    c.id === clinic.id
                      ? 'bg-teal-50 text-teal-900 font-bold border border-teal-200'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="truncate">{c.name}</div>
                  <div className="text-[10px] text-slate-500 truncate">
                    {c.clinicType} • {c.location.city}
                  </div>
                </button>
              ))}
              <button
                onClick={() => {
                  createNewClinicPlan();
                  setClinicSwitcherOpen(false);
                  setActiveView('profile');
                }}
                className="w-full flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-teal-800 hover:bg-teal-50 border-t border-slate-100 mt-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create New Clinic Plan</span>
              </button>
            </div>
          )}

          {/* Setup Progress */}
          <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px]">
            <span className="text-slate-500 font-medium">Roadmap Progress</span>
            <span className="font-bold text-teal-800">{progressPercent}%</span>
          </div>
          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
            <div
              className="bg-teal-700 h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-3 space-y-4 overflow-y-auto">
          <div>
            <button
              onClick={() => setActiveView('dashboard')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                activeView === 'dashboard'
                  ? 'bg-teal-50 text-teal-800 font-semibold border border-teal-200/60'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className={`w-4 h-4 ${activeView === 'dashboard' ? 'text-teal-700' : 'text-slate-400'}`} />
                <span>{t(language, 'nav_dashboard')}</span>
              </div>
            </button>
          </div>

          {/* 8-Stage Setup Roadmap */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-1 flex items-center justify-between">
              <span>{t(language, 'nav_stages')}</span>
              <span className="text-[10px] text-slate-400 font-normal">{completedSteps}/{totalSteps}</span>
            </div>
            <div className="space-y-0.5">
              {setupStages.map(step => {
                const Icon = step.icon;
                const isActive = activeView === step.id;
                return (
                  <button
                    key={step.id}
                    onClick={() => setActiveView(step.id)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-teal-50 text-teal-800 font-semibold border border-teal-200/60'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} />
                      <span className="truncate">{step.stepNum}. {step.label}</span>
                    </div>
                    {step.isDone ? (
                      <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 text-[10px] flex items-center justify-center shrink-0 font-bold">
                        ✓
                      </span>
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-200 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Operations & Launch Modules */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-1">
              {t(language, 'nav_operations')}
            </div>
            <div className="space-y-0.5">
              {opsModules.map(mod => {
                const Icon = mod.icon;
                const isActive = activeView === mod.id;
                return (
                  <button
                    key={mod.id}
                    onClick={() => setActiveView(mod.id)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-teal-50 text-teal-800 font-semibold border border-teal-200/60'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-400'}`} />
                      <span className="truncate">{mod.label}</span>
                    </div>
                    {mod.badge && (
                      <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">
                        {mod.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Governance & Billing */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-1">
              Workspace
            </div>
            <button
              onClick={() => setAssumptionsModalOpen(true)}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              <div className="flex items-center gap-2.5">
                <Sliders className="w-3.5 h-3.5 text-teal-700" />
                <span>{t(language, 'btn_assumptions')}</span>
              </div>
              <span className="text-[10px] text-teal-700 font-bold bg-teal-50 px-1.5 py-0.5 rounded">Edit</span>
            </button>
            <button
              onClick={() => setActiveView('admin')}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium ${
                activeView === 'admin'
                  ? 'bg-teal-50 text-teal-800 font-semibold border border-teal-200/60'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                <span>{t(language, 'nav_admin')}</span>
              </div>
            </button>
            <button
              onClick={() => setActiveView('pricing')}
              className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium ${
                activeView === 'pricing'
                  ? 'bg-teal-50 text-teal-800 font-semibold border border-teal-200/60'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                <span>{t(language, 'nav_pricing')}</span>
              </div>
              <span className="text-[10px] uppercase font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                {user?.subscriptionPlan || 'pro'}
              </span>
            </button>
          </div>
        </nav>

        {/* User Card */}
        <div className="p-3 border-t border-slate-100">
          <div className="flex items-center gap-2.5 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors relative">
            <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center text-teal-800 font-bold text-xs">
              {user?.fullName ? user.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'DR'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">{user?.fullName || 'Dr. Aarav Sharma'}</p>
              <p className="text-[10px] text-slate-500 capitalize">
                {user?.role || 'doctor'} • {user?.subscriptionPlan || 'pro'}
              </p>
            </div>
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="p-1 rounded-lg hover:bg-slate-200 text-slate-500"
              title="Switch Role or Account"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {profileDropdownOpen && (
              <div className="absolute bottom-full left-0 mb-2 w-60 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50">
                <div className="px-3 py-1.5 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-900">{user?.fullName}</p>
                  <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                </div>
                <div className="p-1 space-y-0.5">
                  <button
                    onClick={() => { loginAsDemoDoctor(); setProfileDropdownOpen(false); }}
                    className="w-full text-left px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 rounded-lg flex items-center justify-between"
                  >
                    <span>Switch to Doctor Role</span>
                    <Stethoscope className="w-3.5 h-3.5 text-teal-700" />
                  </button>
                  <button
                    onClick={() => { loginAsDemoConsultant(); setProfileDropdownOpen(false); }}
                    className="w-full text-left px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 rounded-lg flex items-center justify-between"
                  >
                    <span>Switch to Consultant Role</span>
                    <Users className="w-3.5 h-3.5 text-teal-700" />
                  </button>
                  <button
                    onClick={() => { loginAsDemoAdmin(); setActiveView('admin'); setProfileDropdownOpen(false); }}
                    className="w-full text-left px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 rounded-lg flex items-center justify-between"
                  >
                    <span>Admin Console</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
                  </button>
                  <button
                    onClick={() => { resetToDemoClinic(); setProfileDropdownOpen(false); }}
                    className="w-full text-left px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 rounded-lg flex items-center justify-between"
                  >
                    <span>Reset Demo Data</span>
                    <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <button
                    onClick={() => { logout(); setActiveView('landing'); setProfileDropdownOpen(false); }}
                    className="w-full text-left px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-lg flex items-center gap-2 mt-1 border-t border-slate-100 pt-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Header Bar */}
        <header className="bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between z-30 sticky top-0 gap-2 shadow-2xs">
          {/* Left: Back + Mobile Menu + Title */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={goBack}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:text-teal-800 bg-slate-100 hover:bg-teal-50 border border-slate-200 transition-colors shrink-0"
              title="Back"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Back</span>
            </button>

            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm font-bold text-slate-900 truncate">{getViewTitle()}</h1>
              <div className="flex items-center gap-2 text-[10px] text-slate-500">
                <span className="truncate max-w-[160px] sm:max-w-[220px]">{clinic.name}</span>
                <button
                  onClick={() => setVersionModalOpen(true)}
                  className="hidden sm:inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-medium bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/70"
                  title="Open Version History"
                >
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  <span>{t(language, 'autosaved')} {savedTimeText}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Center: Global Scenario Switcher (Conservative / Expected / Optimistic) */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 order-3 xl:order-2">
            {scenarioOptions.map(opt => (
              <button
                key={opt.id}
                onClick={() => setScenario(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  scenario === opt.id
                    ? opt.id === 'conservative'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : opt.id === 'optimistic'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Right: Language, Versions, AI Review, Ask AI, Report */}
          <div className="flex items-center gap-1.5 shrink-0 order-2 xl:order-3">
            {/* Hindi / English Toggle */}
            <button
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200"
              title="Toggle English / Hindi"
            >
              <Languages className="w-3.5 h-3.5 text-teal-700" />
              <span>{language === 'en' ? 'EN' : 'हिं'}</span>
            </button>

            {/* Versions */}
            <button
              onClick={() => setVersionModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200"
              title="Version History & Snapshots"
            >
              <History className="w-3.5 h-3.5 text-teal-700" />
            </button>

            {/* AI Plan Review */}
            <button
              onClick={() => setReviewModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors"
              title="AI Plan Risk Review"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
              <span className="hidden lg:inline">{t(language, 'btn_ai_review')}</span>
            </button>

            {/* Ask AI Copilot */}
            <button
              onClick={() => setIsFloatingAIAssistantOpen(true)}
              className="inline-flex items-center gap-1 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-colors"
              id="dashboard-header-ai-btn"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-700" />
              <span>{t(language, 'btn_ask_ai')}</span>
            </button>

            {/* Report CTA */}
            <button
              onClick={() => setActiveView('reports')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-semibold text-white bg-teal-700 hover:bg-teal-800 transition-colors shadow-xs"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t(language, 'btn_report')}</span>
            </button>

            <button
              onClick={() => setActiveView('landing')}
              className="hidden 2xl:inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
              title="Public Website"
            >
              <Home className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 md:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <div
              className="w-72 bg-white h-full p-4 flex flex-col justify-between overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-teal-700 rounded-lg flex items-center justify-center text-white">
                      <Stethoscope className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-slate-900">ClinicAI</span>
                  </div>
                  <button onClick={() => setSidebarOpen(false)} className="p-1.5 text-slate-400">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Mobile Clinic Switcher */}
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-slate-400 px-2">Switch Clinic Plan</p>
                  {clinics.map(c => (
                    <button
                      key={c.id}
                      onClick={() => { switchClinic(c.id); setSidebarOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs ${
                        c.id === clinic.id ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {c.name} ({c.location.city})
                    </button>
                  ))}
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400 px-2 mb-1">8 Setup Stages</p>
                  {setupStages.map(step => (
                    <button
                      key={step.id}
                      onClick={() => { setActiveView(step.id); setSidebarOpen(false); }}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-xl ${
                        activeView === step.id ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-700'
                      }`}
                    >
                      <span>{step.stepNum}. {step.label}</span>
                      {step.isDone && <span className="text-emerald-600 font-bold">✓</span>}
                    </button>
                  ))}
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400 px-2 mb-1">Operations & Launch</p>
                  {opsModules.map(mod => (
                    <button
                      key={mod.id}
                      onClick={() => { setActiveView(mod.id); setSidebarOpen(false); }}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-xl ${
                        activeView === mod.id ? 'bg-teal-50 text-teal-800 font-bold' : 'text-slate-700'
                      }`}
                    >
                      <mod.icon className="w-3.5 h-3.5 text-teal-700" />
                      <span>{mod.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
                <button
                  onClick={() => { setAssumptionsModalOpen(true); setSidebarOpen(false); }}
                  className="w-full py-2 bg-slate-100 text-slate-800 text-xs font-semibold rounded-xl"
                >
                  Assumptions Panel
                </button>
                <button
                  onClick={() => { setActiveView('admin'); setSidebarOpen(false); }}
                  className="w-full py-2 bg-slate-100 text-slate-800 text-xs font-semibold rounded-xl"
                >
                  Admin & Analytics
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Persistent Global Disclaimer Footer */}
        <footer className="border-t border-slate-200 bg-white/80 px-4 sm:px-8 py-3 text-[11px] text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            <strong className="text-slate-700">Disclaimer:</strong> {t(language, 'disclaimer_banner')}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <button onClick={() => setActiveView('terms')} className="hover:text-teal-700 underline">
              Terms of Service
            </button>
            <button onClick={() => setActiveView('privacy')} className="hover:text-teal-700 underline">
              Privacy Policy
            </button>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 px-2 py-1.5 shadow-lg flex items-center justify-around">
        <button
          onClick={() => setActiveView('dashboard')}
          className={`flex flex-col items-center justify-center min-h-[44px] px-2 rounded-xl ${
            activeView === 'dashboard' ? 'text-teal-700 font-bold' : 'text-slate-500'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
          <span className="text-[10px]">Overview</span>
        </button>
        <button
          onClick={() => setActiveView(nextIncomplete.id)}
          className={`flex flex-col items-center justify-center min-h-[44px] px-2 rounded-xl ${
            activeView === nextIncomplete.id ? 'text-teal-700 font-bold' : 'text-slate-500'
          }`}
        >
          <Compass className="w-4 h-4 mb-0.5" />
          <span className="text-[10px]">Step {nextIncomplete.stepNum}</span>
        </button>
        <button
          onClick={() => setIsFloatingAIAssistantOpen(true)}
          className="flex flex-col items-center justify-center min-h-[44px] px-2 rounded-xl text-teal-800 font-bold"
        >
          <Sparkles className="w-4 h-4 mb-0.5 text-teal-700" />
          <span className="text-[10px]">Ask AI</span>
        </button>
        <button
          onClick={() => setActiveView('reports')}
          className={`flex flex-col items-center justify-center min-h-[44px] px-2 rounded-xl ${
            activeView === 'reports' ? 'text-teal-700 font-bold' : 'text-slate-500'
          }`}
        >
          <FileText className="w-4 h-4 mb-0.5" />
          <span className="text-[10px]">Report</span>
        </button>
        <button
          onClick={() => setSidebarOpen(true)}
          className="flex flex-col items-center justify-center min-h-[44px] px-2 rounded-xl text-slate-500"
        >
          <Menu className="w-4 h-4 mb-0.5" />
          <span className="text-[10px]">More</span>
        </button>
      </div>

      {/* Global Modals */}
      <AssumptionsModal isOpen={assumptionsModalOpen} onClose={() => setAssumptionsModalOpen(false)} />
      <VersionHistoryModal isOpen={versionModalOpen} onClose={() => setVersionModalOpen(false)} />
      <AIPlanReviewModal isOpen={reviewModalOpen} onClose={() => setReviewModalOpen(false)} />
      <ProductTour userId={user?.id || 'guest'} isOpen={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
};
