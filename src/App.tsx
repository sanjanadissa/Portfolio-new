import CaseStudyCard from "./components/CaseStudyCard.jsx";
import SimplePinnedScroll from './components/SimplePinnedScroll';
import PeriodicSkills from './components/Skills/PeriodicSkills';
import StickyCards from './components/StickyCards/StickyCards';
import TestimonialCards from './components/TestimonialCards/TestimonialCards';
import SpectralGhost from './components/SpectralGhost/SpectralGhost';
import About from './components/About/About';
import { useState, useEffect, useCallback } from 'react';
import Preloader from './components/Preloader.jsx';
import ChatAssistant from "./components/ChatAssistant/ChatAssistant.js";
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

function App() {
  const [preloaderDone, setPreloaderDone] = useState(false);
  // Stable callback so the preloader's timeline is never restarted by a re-render.
  const handlePreloaderDone = useCallback(() => setPreloaderDone(true), []);

  // Web fonts change text heights (About story, headings); re-measure all
  // ScrollTrigger start/end positions once they have finished loading.
  useEffect(() => {
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) ScrollTrigger.refresh();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Apple Device Detection ──────────────────────────────────────────────────
  useEffect(() => {
    const ua = window.navigator.userAgent;
    const isAppleDevice = /iPad|iPhone|iPod/.test(ua) || 
      (ua.includes('Mac') && 'ontouchend' in document) ||
      /Macintosh/.test(ua);
    
    if (isAppleDevice) {
      document.documentElement.classList.add('is-apple');
    }
  }, []);

  // ── Lenis smooth scrolling ──────────────────────────────────────────────────
  // Creates a Lenis instance and syncs it with GSAP's ticker so that all
  // existing ScrollTrigger animations update correctly during smooth scrolling.
  useEffect(() => {
    const isMobile = window.innerWidth <= 768;

    const lenis = new Lenis({
      duration: isMobile ? 1 : 1.2,
      smoothWheel: true,
      syncTouch: false,
      touchMultiplier: 1,
      lerp: isMobile ? 0.08 : 0.1,
    });

    // Sync Lenis scroll events with GSAP ScrollTrigger
    lenis.on('scroll', ScrollTrigger.update);

    // Single shared RAF callback — prevents duplicate loops
    const rafCallback = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(rafCallback);

    // Disable GSAP's built-in lag smoothing so Lenis handles all timing
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(rafCallback);
      lenis.destroy();
    };
  }, []);


  return (
    <div className="min-h-screen bg-projects-bg">
      {!preloaderDone && <Preloader onComplete={handlePreloaderDone} />}

      {/* Navigation overlay is always mounted; its own CSS handles visibility.
          This avoids any extra delay after the preloader finishes. */}
      <CaseStudyCard />

      {/* ── HOME section – pinned panel (pinSpacing:false) ── */}
      <section id="home">
        <SimplePinnedScroll />
      </section>

      {/* ── SCROLL-OVER WRAPPER ── */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          visibility: preloaderDone ? 'visible' : 'hidden',
          pointerEvents: preloaderDone ? 'auto' : 'none',
        }}
      >

        {/* ── ABOUT section – image-reveal story + ticker ── */}
        <About />

        {/* ── SKILLS section – periodic table (renders id="skills") ── */}
        <PeriodicSkills />

        {/* ── PROJECTS section – Stacking Cards ───── */}
        {/* StickyCards renders its own id="projects" outer wrapper */}
        <StickyCards />

        {/* ── EVENTS section – Testimonial fan cards ──────── */}
        {/* margin-top offset is controlled via .events-offset so we can tweak
            it per-breakpoint without touching GSAP logic. */}
        <div className="events-offset" style={{ position: 'relative', zIndex: 10 }}>
          <TestimonialCards />
        </div>

        {/* ── SPECTRAL GHOST section ────────────────── */}
        <SpectralGhost />
        <ChatAssistant />

      </div>

    </div>
  );
}

export default App;
