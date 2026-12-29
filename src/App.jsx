import { Suspense, lazy, useLayoutEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from '@/components/home/Navbar';
import HeroSection from '@/components/home/HeroSection';
import MarqueeStrip from '@/components/home/MarqueeStrip';
import EcosystemSection from '@/components/home/EcosystemSection';
import AboutSection from '@/components/home/AboutSection';
import Footer from '@/components/home/Footer';
import Seo from '@/components/Seo';

// Static pages — bundled normally
import WhoWeArePage from '@/pages/WhoWeArePage';
import ContactPage from '@/pages/ContactPage';
import PhotoStudioServicesPage from '@/pages/PhotoStudioServicesPage';
import PhotoStudioPackagesPage from '@/pages/PhotoStudioPackagesPage';
import WebStudioServicesPage from '@/pages/web-studio/WebStudioServicesPage';
import WebStudioPackagesPage from '@/pages/web-studio/WebStudioPackagesPage';
import CorePage from '@/pages/CorePage';
import SpringsPage from '@/pages/SpringsPage';
import HaulagePage from '@/pages/HaulagePage';
import LegalPage from '@/pages/LegalPage';
import NotFoundPage from '@/pages/NotFoundPage';

// 3D pages — lazy loaded so Three.js/R3F never blocks initial render
const FarmPage  = lazy(() => import('@/pages/FarmPage'));
const BuildPage = lazy(() => import('@/pages/BuildPage'));

// Simple fallback while 3D chunks load
function Page3DFallback() {
  return (
    <div style={{
      minHeight: '100vh',
      background: '#080604',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'Roboto Mono, monospace',
      fontSize: '0.72rem',
      letterSpacing: '0.22em',
      color: 'rgba(204,187,135,0.6)',
      textTransform: 'uppercase',
    }}>
      Loading…
    </div>
  );
}

function Home() {
  return (
    <div className="bg-background min-h-screen">
      <Navbar />
      <HeroSection />
      <MarqueeStrip text="TECHNOLOGY · INNOVATION · DESIGN · FARM · BUILD · HAULAGE · SPRINGS · KINGSTON, JA ·" />
      <EcosystemSection />
      <AboutSection />
      <Footer />
    </div>
  );
}

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname, search, hash]);

  return null;
}

export default function App() {
  return (
    <Router>
      <ScrollToTop />
      <Seo />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/studios" element={<Navigate replace to="/#studios" />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/ecosystem" element={<Navigate replace to="/#ecosystem" />} />

        {/* 3D pages — lazy + suspense */}
        <Route path="/farm"  element={<Suspense fallback={<Page3DFallback />}><FarmPage /></Suspense>} />
        <Route path="/build" element={<Suspense fallback={<Page3DFallback />}><BuildPage /></Suspense>} />

        <Route path="/spring"  element={<SpringsPage />} />
        <Route path="/springs" element={<SpringsPage />} />
        <Route path="/haulage" element={<HaulagePage />} />
        <Route path="/haulage.html" element={<Navigate replace to="/haulage" />} />
        <Route path="/studios/photo-studio/services"  element={<PhotoStudioServicesPage />} />
        <Route path="/studios/photo-studio/packages"  element={<PhotoStudioPackagesPage />} />
        <Route path="/about/who-we-are" element={<WhoWeArePage />} />
        <Route path="/about/careers"    element={<WhoWeArePage />} />
        <Route path="/about"            element={<WhoWeArePage />} />
        <Route path="/portfolio/photography"          element={<Navigate replace to="/studios/photo-studio/services" />} />
        <Route path="/portfolio/web"                  element={<Navigate replace to="/studios/web-studio/services" />} />
        <Route path="/studios/web-studio"             element={<Navigate replace to="/studios/web-studio/services" />} />
        <Route path="/web-studio"                     element={<Navigate replace to="/studios/web-studio/services" />} />
        <Route path="/studios/web-studio/services"    element={<WebStudioServicesPage />} />
        <Route path="/studios/web-studio/packages"    element={<WebStudioPackagesPage />} />
        <Route path="/studios/web-studio/portfolio"   element={<Navigate replace to="/studios/web-studio/services" />} />
        <Route path="/core" element={<CorePage />} />
        <Route path="/privacy" element={<LegalPage type="privacy" />} />
        <Route path="/terms" element={<LegalPage type="terms" />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Router>
  );
}
