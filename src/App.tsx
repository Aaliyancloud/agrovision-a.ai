import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { SensorProvider } from './context/SensorContext';
import { MotionProvider } from './context/MotionContext';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { FloatingLeavesBackground } from './components/FloatingLeavesBackground';
import { AnimatedFavicon } from './components/AnimatedFavicon';
import { InitialSiteLoader } from './components/InitialSiteLoader';
import { DeferredSection } from './components/DeferredSection';
import type { DiagnosticExternalAction } from './components/DiagnosticStudio';
import { AdminPanel } from './components/AdminPanel';

const BotanicalMascot = lazy(() =>
  import('./components/BotanicalMascot').then((m) => ({ default: m.BotanicalMascot }))
);
const Footer = lazy(() =>
  import('./components/Footer').then((m) => ({ default: m.Footer }))
);
const ScrollToTopButton = lazy(() =>
  import('./components/ScrollToTopButton').then((m) => ({ default: m.ScrollToTopButton }))
);
const SmartSensorSection = lazy(() =>
  import('./components/SmartSensorSection').then((m) => ({ default: m.SmartSensorSection }))
);
const AgriculturalImpact = lazy(() =>
  import('./components/AgriculturalImpact').then((m) => ({ default: m.AgriculturalImpact }))
);
const WeatherAlertCard = lazy(() =>
  import('./components/WeatherAlertCard').then((m) => ({ default: m.WeatherAlertCard }))
);
const LeafAnatomySection = lazy(() =>
  import('./components/LeafAnatomySection').then((m) => ({ default: m.LeafAnatomySection }))
);
const DiseaseLibrary = lazy(() =>
  import('./components/DiseaseLibrary').then((m) => ({ default: m.DiseaseLibrary }))
);
const DiagnosticStudio = lazy(() =>
  import('./components/DiagnosticStudio').then((m) => ({ default: m.DiagnosticStudio }))
);
const NeuralPipelineSection = lazy(() =>
  import('./components/NeuralPipelineSection').then((m) => ({ default: m.NeuralPipelineSection }))
);
const ExhibitionHub = lazy(() =>
  import('./components/ExhibitionHub').then((m) => ({ default: m.ExhibitionHub }))
);
const ProjectCreditsSection = lazy(() =>
  import('./components/ProjectCreditsSection').then((m) => ({ default: m.ProjectCreditsSection }))
);
const InvestorsShowcaseSection = lazy(() =>
  import('./components/InvestorsShowcaseSection').then((m) => ({ default: m.InvestorsShowcaseSection }))
);

function SectionPlaceholder({ id, minHeightClass = 'py-16' }: { id?: string; minHeightClass?: string }) {
  return (
    <div id={id} className={`w-full ${minHeightClass} flex items-center justify-center bg-[#faf8f2]`}>
      <div className="w-7 h-7 rounded-full border-2 border-emerald-600/30 border-t-emerald-700 animate-spin" />
    </div>
  );
}

function MainAppContent() {
  const { isUrdu } = useLanguage();
  const [forceLoadDiagnostic, setForceLoadDiagnostic] = useState(false);
  const [forceLoadWhyLeaves, setForceLoadWhyLeaves] = useState(false);
  const [mountMascot, setMountMascot] = useState(false);
  const [mountScrollTop, setMountScrollTop] = useState(false);
  const [diagnosticAction, setDiagnosticAction] = useState<DiagnosticExternalAction | null>(null);
  const actionNonceRef = useRef(0);

  useEffect(() => {
    let activated = false;
    const activate = () => {
      if (activated) return;
      activated = true;
      setMountMascot(true);
      cleanupListeners();
    };

    const cleanupListeners = () => {
      window.removeEventListener('scroll', activate);
      window.removeEventListener('pointerdown', activate);
      window.removeEventListener('keydown', activate);
    };

    window.addEventListener('scroll', activate, { passive: true, once: true });
    window.addEventListener('pointerdown', activate, { passive: true, once: true });
    window.addEventListener('keydown', activate, { passive: true, once: true });

    const win = window as Window & {
      requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    let idleId: number | null = null;
    const timer = window.setTimeout(() => {
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(activate, { timeout: 2000 });
      } else {
        activate();
      }
    }, 4500);

    return () => {
      window.clearTimeout(timer);
      if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      cleanupListeners();
    };
  }, []);

  useEffect(() => {
    const checkScroll = () => {
      const y = window.scrollY || window.pageYOffset || document.documentElement?.scrollTop || 0;
      if (y > 120) {
        setMountScrollTop(true);
      }
    };
    checkScroll();
    window.addEventListener('scroll', checkScroll, { passive: true });
    return () => window.removeEventListener('scroll', checkScroll);
  }, []);

  const scrollToDiagnostic = () => {
    setForceLoadDiagnostic(true);
    requestAnimationFrame(() => {
      const el = document.getElementById('diagnostic');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    });
  };

  const scrollToWhyLeaves = () => {
    setForceLoadWhyLeaves(true);
    requestAnimationFrame(() => {
      const el = document.getElementById('why-leaves');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    });
  };

  const handleOpenCamera = () => {
    actionNonceRef.current += 1;
    setForceLoadDiagnostic(true);
    setDiagnosticAction({ type: 'camera', nonce: actionNonceRef.current });
    scrollToDiagnostic();
  };

  const handleDirectUploadFile = (file: File) => {
    actionNonceRef.current += 1;
    setForceLoadDiagnostic(true);
    setDiagnosticAction({ type: 'upload', file, nonce: actionNonceRef.current });
    scrollToDiagnostic();
  };

  return (
    <div
      id="top"
      className={`min-h-screen bg-[#faf8f2] text-[#13281c] flex flex-col font-sans selection:bg-emerald-200 selection:text-emerald-950 transition-colors relative overflow-x-clip ${
        isUrdu ? 'font-urdu' : ''
      }`}
    >
      <InitialSiteLoader />
      <AnimatedFavicon />

      {/* Autonomous Falling & Breezing Botanical Leaves */}
      <FloatingLeavesBackground />

      <Navbar onScanClick={scrollToDiagnostic} />

      <main className="relative z-0 flex-1 w-full max-w-full overflow-x-clip pt-16 sm:pt-18">
        {/* 1. Classic Botanical Hero with Full Interactive 3D Tomato Plant */}
        <Hero
          onOpenCameraClick={handleOpenCamera}
          onDirectUploadFile={handleDirectUploadFile}
          onScanClick={scrollToDiagnostic}
          onExploreTechClick={scrollToWhyLeaves}
        />

        {/* 2. Why Leaves Matter */}
        <DeferredSection id="why-leaves" forceLoad={forceLoadWhyLeaves} minHeightClass="min-h-[600px]" bgClass="bg-[#edf5ef]/45">
          <Suspense fallback={<SectionPlaceholder id="why-leaves" minHeightClass="min-h-[600px]" />}>
            <AgriculturalImpact />
          </Suspense>
        </DeferredSection>

        {/* 3. Tomato Garden Weather & Blight Microclimate Risk (placed up high) */}
        <DeferredSection id="weather" minHeightClass="min-h-[380px]" bgClass="bg-[#faf8f2]">
          <Suspense fallback={<SectionPlaceholder id="weather" minHeightClass="min-h-[380px]" />}>
            <section id="weather" className="w-full py-10 sm:py-14 bg-[#faf8f2] border-t border-[#cbdcd0]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6">
                <WeatherAlertCard />
              </div>
            </section>
          </Suspense>
        </DeferredSection>

        {/* 4. Inside the Tomato Leaf */}
        <DeferredSection id="inside-leaf" minHeightClass="min-h-[620px]" bgClass="bg-[#faf8f2]">
          <Suspense fallback={<SectionPlaceholder id="inside-leaf" minHeightClass="min-h-[620px]" />}>
            <LeafAnatomySection onScanClick={scrollToDiagnostic} />
          </Suspense>
        </DeferredSection>

        {/* 5. Smart Sensor Integration (Moisture & Soil pH Telemetry above Care Library & Scanner) */}
        <DeferredSection id="smart-sensors" minHeightClass="min-h-[540px]" bgClass="bg-[#faf8f2]">
          <Suspense fallback={<SectionPlaceholder id="smart-sensors" minHeightClass="min-h-[540px]" />}>
            <SmartSensorSection onScanClick={scrollToDiagnostic} />
          </Suspense>
        </DeferredSection>

        {/* 6. Tomato Care Library */}
        <DeferredSection id="care-library" minHeightClass="min-h-[760px]" bgClass="bg-[#edf5ef]/45">
          <Suspense fallback={<SectionPlaceholder id="care-library" minHeightClass="min-h-[760px]" />}>
            <DiseaseLibrary onSelectForDiagnosis={scrollToDiagnostic} />
          </Suspense>
        </DeferredSection>

        {/* 7. AI Leaf Scanner (Diagnostic Studio + PDF Download Report) — right after Care Library */}
        <DeferredSection
          id="diagnostic"
          forceLoad={forceLoadDiagnostic}
          minHeightClass="min-h-[720px]"
          bgClass="bg-[#f4f1e8]"
        >
          <Suspense fallback={<SectionPlaceholder id="diagnostic" minHeightClass="min-h-[720px]" />}>
            <DiagnosticStudio
              externalAction={diagnosticAction}
              onExternalActionHandled={() => setDiagnosticAction(null)}
            />
          </Suspense>
        </DeferredSection>

        {/* 8. Understanding Tomato Leaf Detection with Precision (Neural Pipeline) */}
        <DeferredSection id="how-ai-sees" minHeightClass="min-h-[640px]" bgClass="bg-[#faf8f2]">
          <Suspense fallback={<SectionPlaceholder id="how-ai-sees" minHeightClass="min-h-[640px]" />}>
            <NeuralPipelineSection />
          </Suspense>
        </DeferredSection>

        {/* 9. Plant Care & Questions */}
        <DeferredSection id="questions" minHeightClass="min-h-[560px]" bgClass="bg-[#faf8f2]">
          <Suspense fallback={<SectionPlaceholder id="questions" minHeightClass="min-h-[560px]" />}>
            <ExhibitionHub />
          </Suspense>
        </DeferredSection>

        {/* 10. Meet the Minds (Project Credits) & Investors Train-Loop */}
        <DeferredSection id="project-credits" minHeightClass="min-h-[780px]" bgClass="bg-[#edf5ef]/45">
          <Suspense fallback={<SectionPlaceholder id="project-credits" minHeightClass="min-h-[780px]" />}>
            <ProjectCreditsSection />
            <InvestorsShowcaseSection />
          </Suspense>
        </DeferredSection>
      </main>

      <DeferredSection id="site-footer" minHeightClass="min-h-[540px]" bgClass="bg-[#071e12]">
        <Suspense fallback={<div className="w-full min-h-[540px] bg-[#071e12]" />}>
          <Footer />
        </Suspense>
      </DeferredSection>

      {mountMascot && (
        <Suspense fallback={null}>
          <BotanicalMascot />
        </Suspense>
      )}
      {mountScrollTop && (
        <Suspense fallback={null}>
          <ScrollToTopButton />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  const [isAdminPath, setIsAdminPath] = useState(
    typeof window !== 'undefined' && window.location.pathname === '/admin'
  );

  useEffect(() => {
    const handlePopState = () => {
      setIsAdminPath(window.location.pathname === '/admin');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  if (isAdminPath) {
    return (
      <LanguageProvider>
        <AdminPanel />
      </LanguageProvider>
    );
  }

  return (
    <MotionProvider>
      <LanguageProvider>
        <SensorProvider>
          <MainAppContent />
        </SensorProvider>
      </LanguageProvider>
    </MotionProvider>
  );
}
