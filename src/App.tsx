import React, { useState, useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ClinicProvider, useClinic } from './context/ClinicContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { LandingPage } from './components/landing/LandingPage';
import { OnboardingWizard } from './components/onboarding/OnboardingWizard';
import { FeaturesPage } from './components/pages/FeaturesPage';
import { HowItWorksPage } from './components/pages/HowItWorksPage';
import { BenefitsPage } from './components/pages/BenefitsPage';
import { PricingPage } from './components/pages/PricingPage';
import { FAQPage } from './components/pages/FAQPage';
import { TermsPage } from './components/pages/TermsPage';
import { PrivacyPage } from './components/pages/PrivacyPage';
import { AuthModal } from './components/auth/AuthModal';
import { ToastContainer } from './components/common/ToastContainer';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { SharedReportViewer } from './components/common/SharedReportViewer';

// Dashboard Views
import { DashboardLayout } from './components/dashboard/DashboardLayout';
import { OverviewView } from './components/dashboard/OverviewView';
import { LocationAnalysisView } from './components/dashboard/LocationAnalysisView';
import { EquipmentPlannerView } from './components/dashboard/EquipmentPlannerView';
import { StaffPlannerView } from './components/dashboard/StaffPlannerView';
import { CostEstimatorView } from './components/dashboard/CostEstimatorView';
import { LegalChecklistView } from './components/dashboard/LegalChecklistView';
import { RevenueForecastView } from './components/dashboard/RevenueForecastView';
import { AIAssistantView } from './components/dashboard/AIAssistantView';
import { ReportGeneratorView } from './components/dashboard/ReportGeneratorView';
import { ClinicProfileView } from './components/dashboard/ClinicProfileView';
import { AdminPanelView } from './components/dashboard/AdminPanelView';
import { ComparePlansView } from './components/dashboard/ComparePlansView';
import { LaunchChecklistView } from './components/dashboard/LaunchChecklistView';
import { MarketingPlanView } from './components/dashboard/MarketingPlanView';
import { HiringHelperView } from './components/dashboard/HiringHelperView';
import { VendorDirectoryView } from './components/dashboard/VendorDirectoryView';
import { FloatingAIAssistant } from './components/dashboard/FloatingAIAssistant';

const MainApp: React.FC = () => {
  const { activeView, toasts, removeToast } = useClinic();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [sharedToken, setSharedToken] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tok = params.get('share');
    if (tok) setSharedToken(tok);
  }, []);

  if (sharedToken) {
    return (
      <SharedReportViewer
        token={sharedToken}
        onExit={() => {
          setSharedToken(null);
          const url = new URL(window.location.href);
          url.searchParams.delete('share');
          window.history.replaceState({}, '', url.toString());
        }}
      />
    );
  }

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
  };

  const renderContent = () => {
    if (activeView === 'landing') {
      return (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar onOpenAuth={handleOpenAuth} />
          <main className="flex-1"><LandingPage onOpenAuth={handleOpenAuth} /></main>
          <Footer />
        </div>
      );
    }
    if (activeView === 'features') {
      return (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar onOpenAuth={handleOpenAuth} />
          <main className="flex-1"><FeaturesPage /></main>
          <Footer />
        </div>
      );
    }
    if (activeView === 'how-it-works') {
      return (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar onOpenAuth={handleOpenAuth} />
          <main className="flex-1"><HowItWorksPage /></main>
          <Footer />
        </div>
      );
    }
    if (activeView === 'benefits') {
      return (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar onOpenAuth={handleOpenAuth} />
          <main className="flex-1"><BenefitsPage /></main>
          <Footer />
        </div>
      );
    }
    if (activeView === 'pricing') {
      return (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar onOpenAuth={handleOpenAuth} />
          <main className="flex-1"><PricingPage /></main>
          <Footer />
        </div>
      );
    }
    if (activeView === 'faq') {
      return (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar onOpenAuth={handleOpenAuth} />
          <main className="flex-1"><FAQPage /></main>
          <Footer />
        </div>
      );
    }
    if (activeView === 'terms') {
      return <TermsPage />;
    }
    if (activeView === 'privacy') {
      return <PrivacyPage />;
    }
    if (activeView === 'onboarding') {
      return (
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar onOpenAuth={handleOpenAuth} />
          <main className="flex-1 py-8 px-4"><OnboardingWizard /></main>
          <Footer />
        </div>
      );
    }

    return (
      <DashboardLayout>
        {activeView === 'dashboard' && <OverviewView />}
        {activeView === 'profile' && <ClinicProfileView />}
        {activeView === 'location' && <LocationAnalysisView />}
        {activeView === 'equipment' && <EquipmentPlannerView />}
        {activeView === 'staff' && <StaffPlannerView />}
        {activeView === 'costs' && <CostEstimatorView />}
        {activeView === 'legal' && <LegalChecklistView />}
        {activeView === 'revenue' && <RevenueForecastView />}
        {activeView === 'ai-assistant' && <AIAssistantView />}
        {activeView === 'reports' && <ReportGeneratorView />}
        {activeView === 'compare' && <ComparePlansView />}
        {activeView === 'launch-checklist' && <LaunchChecklistView />}
        {activeView === 'marketing' && <MarketingPlanView />}
        {activeView === 'hiring' && <HiringHelperView />}
        {activeView === 'vendors' && <VendorDirectoryView />}
        {activeView === 'admin' && <AdminPanelView />}
      </DashboardLayout>
    );
  };

  return (
    <>
      {renderContent()}
      <FloatingAIAssistant />
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} initialMode={authInitialMode} />
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ClinicProvider>
          <MainApp />
        </ClinicProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
