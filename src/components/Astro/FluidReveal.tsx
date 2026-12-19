import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { vertexShader, fluidFragmentShader, displayFragmentShader } from './fluidShaders';
import { isHeroOnScreen } from './heroVisibility';

// Import both images as modules so Vite handles the asset paths correctly
import topImgSrc from '../../assets/withoutcolors.webp';
import bottomImgSrc from '../../assets/withcolors.webp';

interface FluidRevealProps {
  imageScale?: number; // 0.1–1.0, controls how large the images are relative to the viewport
  style?: React.CSSProperties;
  className?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
//  How the hero photo is shown
//
//  A plain <img> of the default (black-and-white) photo is rendered first, in
//  exactly the place the shader draws it (contain-fit, centred). The WebGL
//  canvas stays invisible until BOTH photos have been uploaded as textures and
//  a frame has been drawn; then it takes over in the same frame. So:
//    • slow network → the photo still appears (no black box),
//    • a failed download → retried, and the photo stays visible meanwhile,
//    • no WebGL at all → the photo stays, just without the reveal effect.
// ─────────────────────────────────────────────────────────────────────────────

const MAX_RETRIES = 2;

const FluidReveal: React.FC<FluidRevealProps> = ({
  imageScale = 0.8,
  style,
  className,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const fallback = fallbackRef.current;
    if (!canvas) return;

    const isMobile = window.innerWidth <= 768;
    let disposed = false;

    // ── Renderer ──────────────────────────────────────────────
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isMobile, // Disable AA on mobile
        precision: isMobile ? 'mediump' : 'highp',
        alpha: true,
      });
    } catch (err) {
      console.warn('FluidReveal: WebGL is unavailable, keeping the static hero photo.', err);
      return;
    }

    // Size comes from the canvas's CSS box (100% × 100% of the image stack).
    // Passing `false` to setSize keeps CSS in charge of the displayed size, so
    // the canvas keeps following the layout when the window is resized.
    const cssSize = () => ({
      w: Math.max(1, canvas.clientWidth),
      h: Math.max(1, canvas.clientHeight),
    });
    let dpr = isMobile ? 1 : Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    const initial = cssSize();
    renderer.setSize(initial.w, initial.h, false);

    // ── Scene / Camera ─────────────────────────────────────────
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // ── Mouse tracking ─────────────────────────────────────────
    const mouse = new THREE.Vector2(0.5, 0.5);
    const prevMouse = new THREE.Vector2(0.5, 0.5);
    let isMoving = false;
    let lastMoveTime = 0;

    // ── Ping-pong render targets ───────────────────────────────
    // Half-float targets are filterable and renderable everywhere WebGL2 runs
    // (including Safari / iPad), unlike 32-bit float with linear filtering.
    const simSize = isMobile ? 256 : 512;
    const targetOptions: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: false,
    };
    const pingPongTargets = [
      new THREE.WebGLRenderTarget(simSize, simSize, targetOptions),
      new THREE.WebGLRenderTarget(simSize, simSize, targetOptions),
    ];
    let currentTarget = 0;

    // ── Texture size uniforms ──────────────────────────────────
    const topTextureSize = new THREE.Vector2(1, 1);
    const bottomTextureSize = new THREE.Vector2(1, 1);

    // ── Placeholder textures ───────────────────────────────────
    // Fully transparent (the old placeholder was opaque black, which is what
    // drew the black box whenever the photos were slow or failed to load).
    function createPlaceholderTexture(): THREE.CanvasTexture {
      const c = document.createElement('canvas');
      c.width = 2;
      c.height = 2;
      const tex = new THREE.CanvasTexture(c);
      tex.minFilter = THREE.LinearFilter;
      return tex;
    }
    const placeholders = [createPlaceholderTexture(), createPlaceholderTexture()];

    // ── Fluid simulation material ──────────────────────────────
    const trailsMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uPrevTrails: { value: null },
        uMouse: { value: mouse },
        uPrevMouse: { value: prevMouse },
        uResolution: { value: new THREE.Vector2(simSize, simSize) },
        uDecay: { value: 0.97 },
        uIsMoving: { value: false },
      },
      vertexShader,
      fragmentShader: fluidFragmentShader,
    });

    // ── Display material ───────────────────────────────────────
    const displayMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uFluid: { value: null },
        uTopTexture: { value: placeholders[0] },
        uBottomTexture: { value: placeholders[1] },
        uResolution: { value: new THREE.Vector2(initial.w, initial.h) },
        uDpr: { value: dpr },
        uTopTextureSize: { value: topTextureSize },
        uBottomTextureSize: { value: bottomTextureSize },
        uImageScale: { value: imageScale },
      },
      vertexShader,
      fragmentShader: displayFragmentShader,
      transparent: true,
    });

    // ── Image loader ───────────────────────────────────────────
    const loadedTextures: THREE.Texture[] = [];
    const ready = { top: false, bottom: false };
    let revealPending = false;
    let revealed = false;
    const retryTimers: number[] = [];

    function loadImage(
      url: string,
      position: 'top' | 'bottom',
      textureSizeVector: THREE.Vector2,
      attempt = 0
    ) {
      const img = new Image();
      img.crossOrigin = 'Anonymous';
      img.decoding = 'async';
      img.onload = () => {
        if (disposed) return;
        const ow = img.naturalWidth || img.width;
        const oh = img.naturalHeight || img.height;
        textureSizeVector.set(ow, oh);

        const maxSize = Math.min(4096, renderer.capabilities.maxTextureSize || 4096);
        let nw = ow,
          nh = oh;
        if (ow > maxSize || oh > maxSize) {
          if (ow > oh) {
            nw = maxSize;
            nh = Math.floor(oh * (maxSize / ow));
          } else {
            nh = maxSize;
            nw = Math.floor(ow * (maxSize / oh));
          }
        }

        const c = document.createElement('canvas');
        c.width = nw;
        c.height = nh;
        c.getContext('2d')!.drawImage(img, 0, 0, nw, nh);

        const tex = new THREE.CanvasTexture(c);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        loadedTextures.push(tex);

        if (position === 'top') {
          displayMaterial.uniforms.uTopTexture.value = tex;
          ready.top = true;
        } else {
          displayMaterial.uniforms.uBottomTexture.value = tex;
          ready.bottom = true;
        }
        if (ready.top && ready.bottom) revealPending = true;
      };
      img.onerror = () => {
        if (disposed) return;
        if (attempt < MAX_RETRIES) {
          const retryUrl = `${url}${url.includes('?') ? '&' : '?'}retry=${attempt + 1}`;
          retryTimers.push(
            window.setTimeout(
              () => loadImage(retryUrl, position, textureSizeVector, attempt + 1),
              1200 * (attempt + 1)
            )
          );
        } else {
          console.warn('FluidReveal: could not load', url, '— keeping the static hero photo.');
        }
      };
      img.src = url;
    }

    // "top" = default image (black & white), "bottom" = revealed on hover (colour)
    loadImage(topImgSrc, 'top', topTextureSize);
    loadImage(bottomImgSrc, 'bottom', bottomTextureSize);

    // ── Geometry / Meshes ──────────────────────────────────────
    const planeGeometry = new THREE.PlaneGeometry(2, 2);
    const displayMesh = new THREE.Mesh(planeGeometry, displayMaterial);
    scene.add(displayMesh);

    const simMesh = new THREE.Mesh(planeGeometry, trailsMaterial);
    const simScene = new THREE.Scene();
    simScene.add(simMesh);

    // Clear both targets
    renderer.setRenderTarget(pingPongTargets[0]);
    renderer.clear();
    renderer.setRenderTarget(pingPongTargets[1]);
    renderer.clear();
    renderer.setRenderTarget(null);

    // ── Event handlers ─────────────────────────────────────────
    function onMouseMove(event: MouseEvent) {
      const rect = canvas!.getBoundingClientRect();
      if (
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom
      ) {
        prevMouse.copy(mouse);
        mouse.x = (event.clientX - rect.left) / rect.width;
        mouse.y = 1 - (event.clientY - rect.top) / rect.height;
        isMoving = true;
        lastMoveTime = performance.now();
      } else {
        isMoving = false;
      }
    }

    // Do NOT preventDefault — that blocks touch-scroll site-wide on mobile.
    function onTouchMove(event: TouchEvent) {
      if (event.touches.length > 0) {
        const rect = canvas!.getBoundingClientRect();
        const tx = event.touches[0].clientX;
        const ty = event.touches[0].clientY;
        if (
          tx >= rect.left &&
          tx <= rect.right &&
          ty >= rect.top &&
          ty <= rect.bottom
        ) {
          prevMouse.copy(mouse);
          mouse.x = (tx - rect.left) / rect.width;
          mouse.y = 1 - (ty - rect.top) / rect.height;
          isMoving = true;
          lastMoveTime = performance.now();
        } else {
          isMoving = false;
        }
      }
    }

    // Trails fade by 3% per frame; ~300 frames after the last movement they're
    // far below the reveal threshold, so the last drawn frame (just the photo)
    // stays on screen and the GPU can rest until the mouse moves again.
    const IDLE_AFTER_FRAMES = 300;
    let idleFrames = 0;
    let needsRender = true;

    // Follow the layout (window resizes, orientation changes, zoom).
    const onResize = () => {
      needsRender = true; // resizing clears the canvas; draw it again
      const isMobileResize = window.innerWidth <= 768;
      dpr = isMobileResize ? 1 : Math.min(window.devicePixelRatio, 2);
      const { w, h } = cssSize();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      displayMaterial.uniforms.uResolution.value.set(w, h);
      displayMaterial.uniforms.uDpr.value = dpr;
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(canvas);

    window.addEventListener('mousemove', onMouseMove);
    // passive:true lets the browser scroll natively without waiting for JS
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    // ── Animation loop ─────────────────────────────────────────
    let animFrameId: number;
    let lastRenderTime = 0;
    const mobileFrameInterval = isMobile ? 33 : 0; // throttle to ~30fps on mobile

    function animate(currentTime: number) {
      animFrameId = requestAnimationFrame(animate);

      // Covered by the About section → skip all GPU work.
      if (!isHeroOnScreen()) return;

      // On mobile, skip frames to achieve 30fps
      if (isMobile && currentTime - lastRenderTime < mobileFrameInterval) return;
      lastRenderTime = currentTime;

      if (isMoving && performance.now() - lastMoveTime > 50) isMoving = false;

      if (isMoving) idleFrames = 0;
      else if (idleFrames <= IDLE_AFTER_FRAMES) idleFrames++;
      const mustDraw = needsRender || (revealPending && !revealed);
      if (idleFrames > IDLE_AFTER_FRAMES && !mustDraw) return;
      needsRender = false;

      const prevTarget = pingPongTargets[currentTarget];
      currentTarget = (currentTarget + 1) % 2;
      const curTarget = pingPongTargets[currentTarget];

      trailsMaterial.uniforms.uPrevTrails.value = prevTarget.texture;
      trailsMaterial.uniforms.uMouse.value.copy(mouse);
      trailsMaterial.uniforms.uPrevMouse.value.copy(prevMouse);
      trailsMaterial.uniforms.uIsMoving.value = isMoving;

      renderer.setRenderTarget(curTarget);
      renderer.render(simScene, camera);

      displayMaterial.uniforms.uFluid.value = curTarget.texture;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);

      // First frame with both real photos drawn → hand over from the <img>.
      if (revealPending && !revealed) {
        revealed = true;
        canvas!.style.opacity = '1';
        if (fallback) fallback.style.opacity = '0';
      }
    }

    animFrameId = requestAnimationFrame(animate);

    // ── Cleanup ────────────────────────────────────────────────
    return () => {
      disposed = true;
      cancelAnimationFrame(animFrameId);
      retryTimers.forEach((t) => window.clearTimeout(t));
      resizeObserver.disconnect();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      pingPongTargets[0].dispose();
      pingPongTargets[1].dispose();
      placeholders.forEach((t) => t.dispose());
      loadedTextures.forEach((t) => t.dispose());
      trailsMaterial.dispose();
      displayMaterial.dispose();
      planeGeometry.dispose();
      renderer.dispose();
      // Back to the static photo if this effect is torn down and re-run.
      canvas.style.opacity = '0';
      if (fallback) fallback.style.opacity = '1';
    };
  }, [imageScale]);

  return (
    <>
      <img
        ref={fallbackRef}
        src={topImgSrc}
        alt="Sanjana Dissanayaka"
        className="fluid-hero-img"
        decoding="async"
        fetchPriority="high"
        draggable={false}
        // Never show a broken-image icon / alt text if this request fails;
        // the WebGL loader retries on its own and takes over when it succeeds.
        onError={(e) => {
          e.currentTarget.style.visibility = 'hidden';
        }}
        style={imageScale !== 1 ? { transform: `scale(${imageScale})` } : undefined}
      />
      <canvas
        ref={canvasRef}
        className={className}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'block',
          opacity: 0,
          ...style,
        }}
      />
    </>
  );
};

export default FluidReveal;
