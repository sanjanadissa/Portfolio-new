// ─────────────────────────────────────────────────────────────────────────────
//  Hero visibility
//
//  The hero (#home) is pinned with pinSpacing:false for the first screen of
//  scrolling, and the About section slides up over it. Once the page has
//  scrolled past the hero's height, About covers it completely, so the hero's
//  animation loops (stars canvas + two WebGL fluid simulations) can skip all
//  work until the user scrolls back up. Before this, they kept rendering
//  every frame for the whole page, which is what made the ghost section lag.
// ─────────────────────────────────────────────────────────────────────────────

let heroHeight = 0;
let listening = false;

const measure = () => {
  const home = document.getElementById('home');
  heroHeight = home?.offsetHeight || window.innerHeight;
};

/** True while any part of the hero can be seen. Cheap enough to call every frame. */
export function isHeroOnScreen(): boolean {
  if (!listening) {
    listening = true;
    measure();
    // Re-measure after ScrollTrigger has re-laid out the pin on resize.
    window.addEventListener('resize', () => window.setTimeout(measure, 300));
  }
  if (!heroHeight) measure();
  return window.scrollY < heroHeight;
}
