import { useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { GlassTone } from './GlassSurface';

gsap.registerPlugin(ScrollTrigger);

// ─────────────────────────────────────────────────────────────────────────────
//  Which background is behind the fixed glass controls (nav, Download CV).
//
//  The page fades black → cream while Projects scrolls in (StickyCards:
//  'top 85%' → 'top top') and cream → black while the ghost section scrolls
//  in (SpectralGhost: 'top 60%' → 'top top', colour done by ~35%). The tone
//  flips when each fade is about halfway done behind the top of the screen.
//
//  Measured on the neighbours' edges (Skills' bottom = Projects' top, Events'
//  bottom = the ghost section's top) because Projects and the ghost section
//  are pinned, and ScrollTrigger un-pins a trigger element while measuring it.
// ─────────────────────────────────────────────────────────────────────────────
export function useSurfaceTone(): GlassTone {
  const [tone, setTone] = useState<GlassTone>('dark');

  useEffect(() => {
    const skills = document.getElementById('skills');
    const events = document.getElementById('events');
    if (!skills || !events) return;

    const st = ScrollTrigger.create({
      trigger: skills,
      start: 'bottom 42%',
      endTrigger: events,
      end: 'bottom 47%',
      // Created before the Projects pin exists, so measure after it.
      refreshPriority: -1,
      onToggle: (self) => setTone(self.isActive ? 'light' : 'dark'),
    });
    setTone(st.isActive ? 'light' : 'dark');

    return () => st.kill();
  }, []);

  return tone;
}
