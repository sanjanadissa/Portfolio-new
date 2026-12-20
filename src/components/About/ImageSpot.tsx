import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

// ─────────────────────────────────────────────────────────────────────────────
//  ImageSpot — an inline square in the About story that opens into a photo
//  card (ported from the para-image-reveal demo).
//
//  • Mouse / pen: opens on hover, the card drifts and tilts toward the
//    pointer, closes on leave.
//  • Touch: tap to open, tap again or anywhere else to close.
//  • Keyboard: opens on focus, Enter / Space toggles, Esc closes.
//  Only one card is open at a time, and an open card is nudged so it never
//  runs off the side of the screen.
// ─────────────────────────────────────────────────────────────────────────────

export interface ImageSpotProps {
  src: string;
  alt: string;
  /** Short name of what the photo shows, used for the button's label. */
  label: string;
}

const TILT_MAX = 25;
const DRIFT_MAX = 25;
const SMOOTHING = 0.075;
// The photo is zoomed a little inside the card (keep in step with the
// `scale()` on `.about-spot__card img` in About.css) and slides the other way
// as the card follows the pointer, so its hidden edges come into view.
const IMG_SCALE = 1.25; // ~80% of the photo visible at rest
const EDGE_GAP = 12;

const openSize = () => {
  const w = window.innerWidth;
  if (w < 480) return { width: 176, height: 136 };
  if (w < 768) return { width: 224, height: 168 };
  if (w < 1000) return { width: 256, height: 192 };
  return { width: 288, height: 224 };
};

const CENTERED = { x: 0, y: 0, rotateX: 0, rotateY: 0, xPercent: -50, yPercent: -50 };

// Close function of the card that is currently open (only one at a time).
let closeOpenSpot: (() => void) | null = null;

export default function ImageSpot({ src, alt, label }: ImageSpotProps) {
  const spotRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLSpanElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const spot = spotRef.current;
    const card = cardRef.current;
    const img = imgRef.current;
    if (!spot || !card || !img) return;

    const live = { x: 0, y: 0, tiltX: 0, tiltY: 0, shift: 0 };
    const aim = { x: 0, y: 0, tiltX: 0, tiltY: 0, shift: 0 };
    let isOpen = false;
    // How the card was opened: a mouse hover keeps it open until the pointer
    // leaves; a tap / click / key press toggles it.
    let openedBy: 'hover' | 'click' | 'focus' | null = null;
    let frame: (() => void) | null = null;
    // Share of the card's drift the photo moves the other way. Set on open
    // from the card size so the slide never goes past the zoomed margin
    // (full strength on desktop cards, a little less on small phone cards).
    let imgDrift = 1;

    gsap.set(card, CENTERED);
    gsap.set(img, { scale: IMG_SCALE });

    const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const stopTracking = () => {
      if (frame) {
        gsap.ticker.remove(frame);
        frame = null;
      }
    };

    const startTracking = () => {
      stopTracking();
      frame = () => {
        live.x += (aim.x - live.x) * SMOOTHING;
        live.y += (aim.y - live.y) * SMOOTHING;
        live.tiltX += (aim.tiltX - live.tiltX) * SMOOTHING;
        live.tiltY += (aim.tiltY - live.tiltY) * SMOOTHING;
        live.shift += (aim.shift - live.shift) * 0.2;
        gsap.set(card, {
          x: live.x + live.shift,
          y: live.y,
          rotateX: live.tiltX,
          rotateY: live.tiltY,
        });
        gsap.set(img, { x: -live.x * imgDrift, y: -live.y * imgDrift });
      };
      gsap.ticker.add(frame);
    };

    const onOutside = (e: PointerEvent) => {
      if (!spot.contains(e.target as Node)) close();
    };

    function open(by: 'hover' | 'click' | 'focus') {
      if (isOpen) return;
      if (closeOpenSpot && closeOpenSpot !== close) closeOpenSpot();
      closeOpenSpot = close;
      isOpen = true;
      openedBy = by;
      spot!.classList.add('is-open', 'is-expanded');
      spot!.setAttribute('aria-expanded', 'true');

      const size = openSize();
      const margin = ((IMG_SCALE - 1) / 2) * Math.min(size.width, size.height);
      imgDrift = Math.min(1, margin / DRIFT_MAX);

      // Keep the opened card inside the viewport horizontally.
      const r = spot!.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const half = size.width / 2;
      const vw = document.documentElement.clientWidth;
      let shift = 0;
      if (cx - half < EDGE_GAP) shift = EDGE_GAP - (cx - half);
      else if (cx + half > vw - EDGE_GAP) shift = vw - EDGE_GAP - (cx + half);

      Object.assign(live, { x: 0, y: 0, tiltX: 0, tiltY: 0, shift: 0 });
      Object.assign(aim, { x: 0, y: 0, tiltX: 0, tiltY: 0, shift });

      gsap.set(card, CENTERED);
      gsap.set(img, { x: 0, y: 0 });

      const reduce = reducedMotion();
      if (!reduce) startTracking();

      gsap.to(card, {
        width: size.width,
        height: size.height,
        borderRadius: 8,
        ...(reduce ? { x: shift } : {}),
        duration: reduce ? 0.2 : 0.75,
        ease: 'power3.out',
        overwrite: 'auto',
      });
      gsap.to(img, { opacity: 1, duration: 0.5, ease: 'power2.out', overwrite: 'auto' });

      document.addEventListener('pointerdown', onOutside, true);
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      openedBy = null;
      if (closeOpenSpot === close) closeOpenSpot = null;
      spot!.classList.remove('is-open');
      spot!.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', onOutside, true);

      stopTracking();
      Object.assign(aim, { x: 0, y: 0, tiltX: 0, tiltY: 0, shift: 0 });

      const dot = spot!.getBoundingClientRect();
      gsap.to(card, {
        width: dot.width,
        height: dot.height,
        borderRadius: 2,
        x: 0,
        y: 0,
        rotateX: 0,
        rotateY: 0,
        duration: 0.5,
        ease: 'power3.out',
        overwrite: 'auto',
        onComplete: () => {
          if (isOpen) return;
          gsap.set(card, { clearProps: 'width,height,borderRadius', ...CENTERED });
          gsap.set(img, { x: 0, y: 0 });
          spot!.classList.remove('is-expanded');
        },
      });
      gsap.to(img, { opacity: 0, duration: 0.25, ease: 'power2.in', overwrite: 'auto' });
    }

    const aimAt = (clientX: number, clientY: number) => {
      if (!isOpen) return;
      const b = spot.getBoundingClientRect();
      const cx = b.left + b.width / 2;
      const cy = b.top + b.height / 2;

      let ox = clientX - cx;
      let oy = clientY - cy;
      const dist = Math.hypot(ox, oy);
      if (dist > DRIFT_MAX) {
        const s = DRIFT_MAX / dist;
        ox *= s;
        oy *= s;
      }
      aim.x = ox;
      aim.y = oy;

      const cardBox = card.getBoundingClientRect();
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      const ratioX = (clientX - (cx + live.shift)) / (cardBox.width / 2 || 1);
      const ratioY = (clientY - cy) / (cardBox.height / 2 || 1);
      aim.tiltY = clamp(ratioX) * -TILT_MAX;
      aim.tiltX = clamp(ratioY) * TILT_MAX;
    };

    // ── Pointer: mouse / pen hover ──
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') open('hover');
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') aimAt(e.clientX, e.clientY);
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') close();
    };

    // ── Click: taps, mouse clicks, Enter / Space ──
    // Opens a closed card; closes it again unless a hover opened it (then the
    // pointer leaving closes it). Works without relying on pointerType, which
    // not every touch browser reports for taps.
    const onClick = () => {
      if (!isOpen) open('click');
      else if (openedBy !== 'hover') close();
    };

    // ── Keyboard ──
    const onFocus = () => {
      if (spot.matches(':focus-visible')) open('focus');
    };
    const onBlur = () => close();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };

    // Layout-dependent sizes are recalculated on the next open.
    const onResize = () => close();

    spot.addEventListener('pointerenter', onEnter);
    spot.addEventListener('pointermove', onMove);
    spot.addEventListener('pointerleave', onLeave);
    spot.addEventListener('click', onClick);
    spot.addEventListener('focus', onFocus);
    spot.addEventListener('blur', onBlur);
    spot.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);

    return () => {
      spot.removeEventListener('pointerenter', onEnter);
      spot.removeEventListener('pointermove', onMove);
      spot.removeEventListener('pointerleave', onLeave);
      spot.removeEventListener('click', onClick);
      spot.removeEventListener('focus', onFocus);
      spot.removeEventListener('blur', onBlur);
      spot.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerdown', onOutside, true);
      stopTracking();
      gsap.killTweensOf([card, img]);
      if (closeOpenSpot === close) closeOpenSpot = null;
    };
  }, []);

  return (
    <button
      ref={spotRef}
      type="button"
      className="about-spot"
      aria-label={`Show photo: ${label}`}
      aria-expanded="false"
    >
      <span ref={cardRef} className="about-spot__card">
        <img ref={imgRef} src={src} alt={alt} loading="lazy" decoding="async" draggable={false} />
      </span>
    </button>
  );
}
