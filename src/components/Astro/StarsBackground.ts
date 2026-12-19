// StarsBackground.ts
import { isHeroOnScreen } from './heroVisibility';

export interface StarOptions {
  starDensity?: number;
}

export interface Star {
  angle: number;
  radius: number;
  size: number;
  baseOpacity: number;
  twinkleSpeed: number;
}

// Desktop stars used to be drawn with Canvas `shadowBlur`, which re-blurs every
// star on every frame (very slow, especially in Safari). Instead, each star size
// gets its glow and core pre-rendered once with the same shadowBlur, and stars
// are stamped with drawImage — the same look for a fraction of the cost.
const SHADOW_BLUR = 8; // device px, like the original (shadowBlur ignores the transform)
const SIZE_STEP = 0.05;

interface StarSprite {
  glow: HTMLCanvasElement;
  core: HTMLCanvasElement;
  /** Half the sprite's size in CSS px (sprites are drawn centred on the star). */
  half: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export class StarsBackground {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stars: Star[] = [];
  private starDensity: number;
  private rotationSpeed: number = 0.00025;
  private time: number = 0;
  private center: { x: number; y: number } = { x: 0, y: 0 };
  // Canvas size in CSS pixels (the drawing space after ctx.scale(dpr)).
  private cssWidth = 0;
  private cssHeight = 0;
  private dpr = 1;
  private sprites = new Map<number, StarSprite>();
  private animationId?: number;

  private isMobile: boolean;

  constructor(canvas: HTMLCanvasElement, options: StarOptions = {}) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas context not available');
    }
    this.ctx = context;
    this.isMobile = window.innerWidth <= 768;
    // Fewer stars on mobile
    this.starDensity = (options.starDensity || 0.000065) * (this.isMobile ? 0.5 : 1);

    this.handleResize = this.handleResize.bind(this);
    this.init();
    window.addEventListener('resize', this.handleResize);
  }

  private init(): void {
    this.handleResize();
    this.animate();
  }

  private handleResize(): void {
    // The canvas is sized by CSS (100% of the hero); read that box. (Writing
    // the size back as inline px, as before, froze it at the first size.)
    const rect = this.canvas.getBoundingClientRect();
    // Cap DPR to 1 on mobile
    const dpr = this.isMobile ? 1 : (window.devicePixelRatio || 1);
    if (dpr !== this.dpr) this.sprites.clear();
    this.dpr = dpr;

    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.cssWidth = rect.width;
    this.cssHeight = rect.height;

    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(dpr, dpr);

    // On mobile the pivot at the very bottom leaves the top of the screen
    // without stars. Use the true center on narrow viewports so stars spread
    // across the full canvas; keep bottom-center for desktop.
    const isMobileViewport = rect.width <= 768;
    this.center = {
      x: rect.width / 2,
      y: isMobileViewport ? rect.height / 2 : rect.height,
    };

    this.generateStars(rect.width, rect.height);
  }

  private generateStars(width: number, height: number): void {
    const maxRadius = Math.sqrt(width ** 2 + height ** 2) / 1.5;
    const area = Math.PI * maxRadius * maxRadius;
    const numStars = Math.floor(area * this.starDensity * 1.5);

    this.stars = [];
    for (let i = 0; i < numStars; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.sqrt(Math.random()) * maxRadius; // fix: even distribution in area
      this.stars.push({
        angle,
        radius,
        size: Math.random() * 1.35 + 0.5,
        baseOpacity: Math.random() * 0.5 + 0.6,
        twinkleSpeed: 0.5 + Math.random() * 0.5
      });
    }
  }

  /** Glow + core sprites for a star size, rendered once at device resolution. */
  private spriteFor(size: number): StarSprite {
    const key = Math.round(size / SIZE_STEP);
    const cached = this.sprites.get(key);
    if (cached) return cached;

    const dpr = this.dpr;
    const r = key * SIZE_STEP * dpr; // radius in device px
    const halfDev = Math.ceil(r + SHADOW_BLUR * 2 + 2);
    const dim = halfDev * 2;

    const make = () => {
      const c = document.createElement('canvas');
      c.width = dim;
      c.height = dim;
      return c;
    };

    // Glow only: draw the disc off-canvas and offset its shadow back in.
    const glow = make();
    const g = glow.getContext('2d')!;
    const OFF = dim * 4;
    g.shadowColor = '#ffffff';
    g.shadowBlur = SHADOW_BLUR;
    g.shadowOffsetX = OFF;
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(halfDev - OFF, halfDev, r, 0, Math.PI * 2);
    g.fill();

    // Core: the crisp disc itself.
    const core = make();
    const c = core.getContext('2d')!;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(halfDev, halfDev, r, 0, Math.PI * 2);
    c.fill();

    const sprite = { glow, core, half: halfDev / dpr };
    this.sprites.set(key, sprite);
    return sprite;
  }

  private animate = (): void => {
    this.animationId = requestAnimationFrame(this.animate);

    // Covered by the About section → nothing to draw.
    if (!isHeroOnScreen()) return;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);
    this.time += 1;

    // Skip stars outside the visible canvas (bounds are in CSS pixels).
    const maxX = this.cssWidth + 10;
    const maxY = this.cssHeight + 10;

    // On mobile: no glow at all, single pass.
    if (this.isMobile) {
      for (const star of this.stars) {
        star.angle += this.rotationSpeed;
        const x = this.center.x + star.radius * Math.cos(star.angle);
        const y = this.center.y + star.radius * Math.sin(star.angle);

        if (x >= -10 && x <= maxX && y >= -10 && y <= maxY) {
          const opacity = star.baseOpacity + Math.sin(this.time * 0.015 / star.twinkleSpeed) * 0.94;
          ctx.beginPath();
          ctx.arc(x, y, star.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
          ctx.fill();
        }
      }
      return;
    }

    for (const star of this.stars) {
      star.angle += this.rotationSpeed;
      const x = this.center.x + star.radius * Math.cos(star.angle);
      const y = this.center.y + star.radius * Math.sin(star.angle);

      if (x >= -10 && x <= maxX && y >= -10 && y <= maxY) {
        const opacity = star.baseOpacity + Math.sin(this.time * 0.015 / star.twinkleSpeed) * 0.94;
        const a = clamp01(opacity);
        if (a <= 0) continue;

        const s = this.spriteFor(star.size);
        const size = s.half * 2;
        // Same compositing as fill + shadowBlur with rgba(255,255,255,a):
        // the shadow comes out at a² and the disc at a, disc on top.
        ctx.globalAlpha = a * a;
        ctx.drawImage(s.glow, x - s.half, y - s.half, size, size);
        ctx.globalAlpha = a;
        ctx.drawImage(s.core, x - s.half, y - s.half, size, size);
      }
    }
    ctx.globalAlpha = 1;
  };

  public addStar(width: number, height: number, offsetX: number = 0, offsetY: number = 0): void {
    const x = Math.random() * width + offsetX;
    const y = Math.random() * height + offsetY;
    const angle = Math.atan2(y - this.center.y, x - this.center.x);
    const radius = Math.sqrt((x - this.center.x) ** 2 + (y - this.center.y) ** 2);
    this.stars.push({
      angle,
      radius,
      size: Math.random() * 1.35 + 0.5,
      baseOpacity: Math.random() * 0.5 + 0.6,
      twinkleSpeed: 0.5 + Math.random() * 0.5
    });
  }

  public destroy(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    window.removeEventListener('resize', this.handleResize);
  }
}
