import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import HelmetReveal from './Astro/Astro.tsx';
import GlassSurface from './GlassSurface';
import { useSurfaceTone } from './useSurfaceTone';


gsap.registerPlugin(ScrollTrigger);

// The preloader is rendered once, by App. (It used to be mounted here as
// well, so two identical preloaders ran on top of each other.)
const SimplePinnedScroll = () => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Same tone as the nav, so both glass controls always match the background.
  const tone = useSurfaceTone();

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    // Isolated GSAP context — won't bleed into StickyCards or any other trigger
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        // pinSpacing: false → no spacer added, so the NEXT section scrolls
        // directly on top of this pinned panel (layered-pinning pattern)
        pin: true,
        pinSpacing: false,
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    // This wrapper must be position:relative so it stacks correctly in the flow
    <div ref={wrapperRef} style={{ position: 'relative', zIndex: 0 }}>
      <HelmetReveal />

      {/* Download CV button — top-right corner, hidden on lg and below (lives in hamburger menu there) */}
      <div className="hidden lg:block" style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', zIndex: 20 }}>
        {/* position:relative so the overlay <a> can be inset:0 over the whole pill */}
        <div style={{ position: 'relative' }}>
          <GlassSurface
            width="auto"
            height={52}
            borderRadius={50}
            brightness={45}
            opacity={0.85}
            blur={15}
            displace={8}
            saturation={1.2}
            distortionScale={-120}
            redOffset={3}
            greenOffset={8}
            blueOffset={15}
            mixBlendMode="screen"
            tone={tone}
            className="rounded-full"
            style={{ padding: '0 14px' }}
          >
            {/* Visual content only — pointer-events:none so overlay link catches clicks */}
            <span className="nav-menu-text text-sm font-medium tracking-[0.01em] text-gray-200 whitespace-nowrap flex items-center gap-2 px-2" style={{ pointerEvents: 'none' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Download CV
            </span>
          </GlassSurface>

          {/* Transparent overlay — covers the entire pill, making every pixel clickable */}
          <a
            href="/CV.pdf"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Download CV"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 50,
              cursor: 'pointer',
              borderRadius: '50px',
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default SimplePinnedScroll;
