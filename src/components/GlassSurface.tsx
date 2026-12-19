import React, { useEffect, useRef, useId, useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
//  GlassSurface — glossy "liquid glass" pill used by the nav and Download CV.
//
//  The look is driven by `tone` (what is BEHIND the glass), not by the visitor's
//  OS / browser colour scheme:
//    • dark  — over black sections: near-black glass, silver rim + inner glow.
//    • light — over the cream sections: navy ink glass (Projects card colour)
//              so white text stays readable, with a softer rim.
//  Chromium also gets the SVG displacement "refraction" backdrop; Safari and
//  Firefox (no SVG backdrop filters) get a frosted blur instead. Both tones
//  use the same number of shadows so switching animates smoothly.
// ─────────────────────────────────────────────────────────────────────────────

export type GlassTone = "dark" | "light";

export interface GlassSurfaceProps {
  children?: React.ReactNode;
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  borderWidth?: number;
  brightness?: number;
  opacity?: number;
  blur?: number;
  displace?: number;
  backgroundOpacity?: number;
  saturation?: number;
  distortionScale?: number;
  redOffset?: number;
  greenOffset?: number;
  blueOffset?: number;
  xChannel?: "R" | "G" | "B";
  yChannel?: "R" | "G" | "B";
  mixBlendMode?:
    | "normal"
    | "multiply"
    | "screen"
    | "overlay"
    | "darken"
    | "lighten"
    | "color-dodge"
    | "color-burn"
    | "hard-light"
    | "soft-light"
    | "difference"
    | "exclusion"
    | "hue"
    | "saturation"
    | "color"
    | "luminosity"
    | "plus-darker"
    | "plus-lighter";
  /** What the glass sits on: "dark" (black sections) or "light" (cream sections). */
  tone?: GlassTone;
  className?: string;
  style?: React.CSSProperties;
}

const TONES: Record<GlassTone, { background: string; boxShadow: string }> = {
  // Over black: near-black glass with a silver inner rim and soft inner glow.
  dark: {
    background: "rgba(8, 8, 10, 0.28)",
    boxShadow: [
      "inset 0 0 2px 1px rgba(255, 255, 255, 0.36)", // crisp rim
      "inset 0 0 10px 4px rgba(255, 255, 255, 0.13)", // soft inner glow
      "inset 0 4px 16px rgba(17, 17, 26, 0.05)",
      "0 4px 16px rgba(17, 17, 26, 0.05)",
      "0 8px 24px rgba(17, 17, 26, 0.05)",
      "0 16px 56px rgba(17, 17, 26, 0.05)",
    ].join(", "),
  },
  // Over the cream sections: navy ink glass, the same colour as the Projects
  // cards, so the white labels stay crisp; same rim for a matching gloss.
  light: {
    background: "rgba(26, 29, 41, 0.84)",
    boxShadow: [
      "inset 0 0 2px 1px rgba(255, 255, 255, 0.24)",
      "inset 0 0 10px 4px rgba(255, 255, 255, 0.07)",
      "inset 0 4px 16px rgba(0, 0, 0, 0.12)",
      "0 4px 16px rgba(26, 29, 41, 0.10)",
      "0 8px 24px rgba(26, 29, 41, 0.12)",
      "0 16px 56px rgba(26, 29, 41, 0.18)",
    ].join(", "),
  },
};

const detectSvgBackdrop = (filterId: string) => {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent;
  const isWebkit = /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua);
  const isFirefox = /Firefox/.test(ua);
  if (isWebkit || isFirefox) return false;
  const div = document.createElement("div");
  div.style.backdropFilter = `url(#${filterId})`;
  return div.style.backdropFilter !== "";
};

const GlassSurface: React.FC<GlassSurfaceProps> = ({
  children,
  width = 200,
  height = 60,
  borderRadius = 20,
  borderWidth = 0.07,
  brightness = 50,
  opacity = 0.93,
  blur = 11,
  displace = 0,
  saturation = 1,
  distortionScale = -180,
  redOffset = 0,
  greenOffset = 10,
  blueOffset = 20,
  xChannel = "R",
  yChannel = "G",
  mixBlendMode = "difference",
  tone = "dark",
  className = "",
  style = {},
}) => {
  // React 19's useId() returns ids like «r1»; keep only characters that are
  // safe inside a CSS url(#…) reference.
  const uniqueId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const filterId = `glass-filter-${uniqueId}`;
  const redGradId = `red-grad-${uniqueId}`;
  const blueGradId = `blue-grad-${uniqueId}`;

  const containerRef = useRef<HTMLDivElement>(null);
  const feImageRef = useRef<SVGFEImageElement>(null);
  const redChannelRef = useRef<SVGFEDisplacementMapElement>(null);
  const greenChannelRef = useRef<SVGFEDisplacementMapElement>(null);
  const blueChannelRef = useRef<SVGFEDisplacementMapElement>(null);
  const gaussianBlurRef = useRef<SVGFEGaussianBlurElement>(null);

  // Feature detection runs once, not on every render.
  const [svgBackdrop] = useState(() => detectSvgBackdrop(filterId));

  const generateDisplacementMap = () => {
    const rect = containerRef.current?.getBoundingClientRect();
    const actualWidth = rect?.width || 400;
    const actualHeight = rect?.height || 200;
    const edgeSize = Math.min(actualWidth, actualHeight) * (borderWidth * 0.5);

    const svgContent = `
      <svg viewBox="0 0 ${actualWidth} ${actualHeight}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${redGradId}" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stop-color="#0000"/>
            <stop offset="100%" stop-color="red"/>
          </linearGradient>
          <linearGradient id="${blueGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#0000"/>
            <stop offset="100%" stop-color="blue"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="${actualWidth}" height="${actualHeight}" fill="black"></rect>
        <rect x="0" y="0" width="${actualWidth}" height="${actualHeight}" rx="${borderRadius}" fill="url(#${redGradId})" />
        <rect x="0" y="0" width="${actualWidth}" height="${actualHeight}" rx="${borderRadius}" fill="url(#${blueGradId})" style="mix-blend-mode: ${mixBlendMode}" />
        <rect x="${edgeSize}" y="${edgeSize}" width="${actualWidth - edgeSize * 2}" height="${actualHeight - edgeSize * 2}" rx="${borderRadius}" fill="hsl(0 0% ${brightness}% / ${opacity})" style="filter:blur(${blur}px)" />
      </svg>
    `;

    return `data:image/svg+xml,${encodeURIComponent(svgContent)}`;
  };

  const updateDisplacementMap = () => {
    feImageRef.current?.setAttribute("href", generateDisplacementMap());
  };

  useEffect(() => {
    updateDisplacementMap();
    [
      { ref: redChannelRef, offset: redOffset },
      { ref: greenChannelRef, offset: greenOffset },
      { ref: blueChannelRef, offset: blueOffset },
    ].forEach(({ ref, offset }) => {
      if (ref.current) {
        ref.current.setAttribute("scale", (distortionScale + offset).toString());
        ref.current.setAttribute("xChannelSelector", xChannel);
        ref.current.setAttribute("yChannelSelector", yChannel);
      }
    });

    gaussianBlurRef.current?.setAttribute("stdDeviation", displace.toString());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    width,
    height,
    borderRadius,
    borderWidth,
    brightness,
    opacity,
    blur,
    displace,
    distortionScale,
    redOffset,
    greenOffset,
    blueOffset,
    xChannel,
    yChannel,
    mixBlendMode,
  ]);

  // Keep the displacement map in step with the pill's size.
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver(() => {
      setTimeout(updateDisplacementMap, 0);
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const t = TONES[tone];

  const containerStyle: React.CSSProperties = {
    ...style,
    width: typeof width === "number" ? `${width}px` : width,
    height: typeof height === "number" ? `${height}px` : height,
    borderRadius: `${borderRadius}px`,
    backgroundColor: t.background,
    boxShadow: t.boxShadow,
    transition: "background-color 0.45s ease, box-shadow 0.45s ease",
    ...(svgBackdrop
      ? { backdropFilter: `url(#${filterId}) saturate(${saturation})` }
      : {
          backdropFilter: "blur(14px) saturate(1.6)",
          WebkitBackdropFilter: "blur(14px) saturate(1.6)",
        }),
  };

  return (
    <div
      ref={containerRef}
      data-tone={tone}
      className={`relative flex items-center justify-center overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}
      style={containerStyle}
    >
      <svg
        className="w-full h-full pointer-events-none absolute inset-0 opacity-0 -z-10"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <filter
            id={filterId}
            colorInterpolationFilters="sRGB"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
          >
            <feImage
              ref={feImageRef}
              x="0"
              y="0"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="map"
            />

            <feDisplacementMap
              ref={redChannelRef}
              in="SourceGraphic"
              in2="map"
              result="dispRed"
            />
            <feColorMatrix
              in="dispRed"
              type="matrix"
              values="1 0 0 0 0
                      0 0 0 0 0
                      0 0 0 0 0
                      0 0 0 1 0"
              result="red"
            />

            <feDisplacementMap
              ref={greenChannelRef}
              in="SourceGraphic"
              in2="map"
              result="dispGreen"
            />
            <feColorMatrix
              in="dispGreen"
              type="matrix"
              values="0 0 0 0 0
                      0 1 0 0 0
                      0 0 0 0 0
                      0 0 0 1 0"
              result="green"
            />

            <feDisplacementMap
              ref={blueChannelRef}
              in="SourceGraphic"
              in2="map"
              result="dispBlue"
            />
            <feColorMatrix
              in="dispBlue"
              type="matrix"
              values="0 0 0 0 0
                      0 0 0 0 0
                      0 0 1 0 0
                      0 0 0 1 0"
              result="blue"
            />

            <feBlend in="red" in2="green" mode="screen" result="rg" />
            <feBlend in="rg" in2="blue" mode="screen" result="output" />
            <feGaussianBlur ref={gaussianBlurRef} in="output" stdDeviation="0.7" />
          </filter>
        </defs>
      </svg>

      <div className="w-full h-full flex items-center justify-center p-2 rounded-[inherit] relative z-10">
        {children}
      </div>
    </div>
  );
};

export default GlassSurface;
