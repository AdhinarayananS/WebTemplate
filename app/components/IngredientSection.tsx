"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ProductCarton from "./ProductCarton";

gsap.registerPlugin(ScrollTrigger);

const IMG = {
  chocolate: "/images/ingredients/chocolate.png",
  cocoa: "/images/ingredients/cocoa-beans.png",
  oats: "/images/ingredients/oats.png",
  powder: "/images/ingredients/cocoa-powder.png",
};

// Pieces that drift in, then spiral into the centre and blend
const PIECES = [
  { src: IMG.chocolate, className: "left-[6%] top-[16%] w-32 md:w-52 lg:w-64", y: -22, rot: 10, dur: 2.6 },
  { src: IMG.oats, className: "right-[9%] top-[10%] w-24 md:w-36 lg:w-48", y: 18, rot: -8, dur: 3.0 },
  { src: IMG.cocoa, className: "right-[7%] bottom-[14%] w-28 md:w-44 lg:w-56", y: -26, rot: 14, dur: 3.2 },
  { src: IMG.powder, className: "left-[9%] bottom-[12%] w-28 md:w-40 lg:w-52", y: 20, rot: -12, dur: 2.8 },
];

// Labels that appear around the finished product (edit the copy freely)
const CALLOUTS = [
  { title: "Dark chocolate", text: "Deep, rich flavor.", src: IMG.chocolate, side: "left", pos: "top-[24%]" },
  { title: "Cocoa powder", text: "Smooth in every sip.", src: IMG.powder, side: "left", pos: "top-[60%]" },
  { title: "Whole oats", text: "A hearty, wholesome base.", src: IMG.oats, side: "right", pos: "top-[24%]" },
  { title: "Cocoa beans", text: "Roasted for bold taste.", src: IMG.cocoa, side: "right", pos: "top-[60%]" },
] as const;

const PARTICLE_COUNT = 14;

/* ------------------------------------------------------------------ */
/*  LIGHTNING                                                          */
/* ------------------------------------------------------------------ */

/* Bolt colours. Cool white-blue looks like real lightning against the dark
   brown. For a warm/golden look instead, use:
   core "#fff6e0", mid "#ffd9a0", glow "#ff9a3c", halo "#ff9a3c" */
const BOLT = {
  core: "#ffffff",
  mid: "#d6e2ff",
  glow: "#8aa6ff",
  halo: "#6d8cff",
};

const SVG_NS = "http://www.w3.org/2000/svg";

type Pt = [number, number];

type Strike = {
  bolt?: boolean; // false = "sheet lightning" (light only, no visible bolt)
  startX?: number; // where the bolt enters from the top (0 - 1 of width)
  branches?: number; // number of forks
  width?: number; // stroke width multiplier
  rough?: number; // how jagged the main bolt is
  flash?: number; // scene illumination peak (0 - 1)
  dim?: number; // brief darkening just before the strike (0 - 1)
  impact?: number; // glow where the bolt hits the centre (0 - 1)
};

/* Midpoint displacement: the classic way to draw a natural-looking bolt.
   Each pass inserts a randomly offset midpoint into every segment. */
function makeBolt(a: Pt, b: Pt, iterations: number, roughness: number): Pt[] {
  let pts: Pt[] = [a, b];
  let disp = Math.hypot(b[0] - a[0], b[1] - a[1]) * roughness;

  for (let it = 0; it < iterations; it++) {
    const next: Pt[] = [];

    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const off = (Math.random() - 0.5) * 2 * disp;

      next.push(pts[i], [(x1 + x2) / 2 - (dy / len) * off, (y1 + y2) / 2 + (dx / len) * off]);
    }

    next.push(pts[pts.length - 1]);
    pts = next;
    disp *= 0.55;
  }

  return pts;
}

const toPath = (pts: Pt[]) =>
  pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

function SplitLine({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`block overflow-hidden py-[0.06em] ${className}`} aria-hidden="true">
      {text.split("").map((char, i) => (
        <span key={i} className="ing-char inline-block will-change-transform">
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </span>
  );
}

export default function IngredientSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        gsap.set(".progress-bar", { scaleX: 0 });
        gsap.set(".thunder-light, .thunder-impact, .thunder-dim", { autoAlpha: 0 });

        /* ---------------- Lightning engine ---------------- */

        let current: gsap.core.Timeline | null = null;

        const strike = (cfg: Strike) => () => {
          const svg = section.querySelector<SVGSVGElement>(".thunder-bolts");
          const group = section.querySelector<SVGGElement>(".bolt-group");
          if (!svg || !group) return;

          // stop any strike that is still playing
          current?.kill();
          group.replaceChildren();
          gsap.set(".thunder-light, .thunder-impact, .thunder-dim", { autoAlpha: 0 });

          const flash = cfg.flash ?? 0.5;
          const dim = cfg.dim ?? 0.15;
          const hasBolt = cfg.bolt !== false;
          let paths: SVGPathElement[] = [];

          if (hasBolt) {
            const { width: W, height: H } = section.getBoundingClientRect();
            svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

            const start: Pt = [W * (cfg.startX ?? 0.5) + (Math.random() - 0.5) * W * 0.06, -30];
            const end: Pt = [W / 2 + (Math.random() - 0.5) * W * 0.02, H / 2];

            const main = makeBolt(start, end, 7, cfg.rough ?? 0.2);
            const lines: { pts: Pt[]; scale: number; delay: number }[] = [
              { pts: main, scale: 1, delay: 0 },
            ];

            // forks that split off the main bolt
            for (let k = 0; k < (cfg.branches ?? 0); k++) {
              const idx = Math.floor(main.length * (0.2 + Math.random() * 0.5));
              const p = main[idx];
              const prev = main[Math.max(idx - 3, 0)];
              const next = main[Math.min(idx + 3, main.length - 1)];
              const base = Math.atan2(next[1] - prev[1], next[0] - prev[0]);
              const ang = base + (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.55);
              const blen = H * (0.12 + Math.random() * 0.2);
              const q: Pt = [p[0] + Math.cos(ang) * blen, p[1] + Math.sin(ang) * blen];

              lines.push({
                pts: makeBolt(p, q, 5, 0.25),
                scale: 0.45,
                delay: (idx / main.length) * 0.05,
              });
            }

            const w = cfg.width ?? 1;

            // layered strokes: wide soft halo > glow > mid > thin white core
            const layers = [
              { stroke: BOLT.halo, width: 34, op: 0.3, blur: true },
              { stroke: BOLT.glow, width: 12, op: 0.65, blur: true },
              { stroke: BOLT.mid, width: 4.5, op: 0.95, blur: false },
              { stroke: BOLT.core, width: 2, op: 1, blur: false },
            ];

            layers.forEach((layer) => {
              lines.forEach((l) => {
                const p = document.createElementNS(SVG_NS, "path");
                p.setAttribute("d", toPath(l.pts));
                p.setAttribute("fill", "none");
                p.setAttribute("stroke", layer.stroke);
                p.setAttribute("stroke-width", String(Math.max(layer.width * w * l.scale, 0.8)));
                p.setAttribute("stroke-linecap", "round");
                p.setAttribute("stroke-linejoin", "round");
                if (layer.blur) p.setAttribute("filter", "url(#thunder-blur)");
                p.style.opacity = "0";
                p.dataset.op = String(layer.op);
                p.dataset.delay = String(l.delay);
                group.appendChild(p);
                paths.push(p);
              });
            });

            // prepare the "draw on" stroke animation
            paths.forEach((p) => {
              const len = p.getTotalLength();
              p.dataset.len = String(len);
              p.style.strokeDasharray = `${len}`;
              p.style.strokeDashoffset = `${len}`;
            });
          }

          const op = (_i: number, el: Element) => Number((el as SVGElement).dataset.op);
          const opLow = (_i: number, el: Element) => Number((el as SVGElement).dataset.op) * 0.35;

          const s = gsap.timeline({
            onComplete: () => group.replaceChildren(),
          });
          current = s;

          // 1. anticipation: the scene dims for a split second
          s.fromTo(".thunder-dim", { autoAlpha: 0 }, { autoAlpha: dim, duration: 0.16, ease: "power1.out" }, 0).to(
            ".thunder-dim",
            { autoAlpha: 0, duration: 0.5, ease: "power2.out" },
            0.2
          );

          // 2. the bolt shoots down
          if (hasBolt) {
            s.fromTo(
              paths,
              {
                strokeDashoffset: (_i: number, el: Element) => Number((el as SVGElement).dataset.len),
                autoAlpha: 0,
              },
              {
                strokeDashoffset: 0,
                autoAlpha: op,
                duration: 0.1,
                ease: "none",
                delay: (_i: number, el: Element) => Number((el as SVGElement).dataset.delay),
              },
              0.18
            )
              // 3. return stroke flicker, then a slow fade
              .to(paths, { autoAlpha: opLow, duration: 0.05, ease: "none" }, 0.34)
              .to(paths, { autoAlpha: op, duration: 0.04, ease: "none" }, 0.4)
              .to(paths, { autoAlpha: 0, duration: 0.6, ease: "power2.in" }, 0.46);
          }

          // scene illumination: bright, dip, bright, slow fall-off
          s.fromTo(".thunder-light", { autoAlpha: 0 }, { autoAlpha: flash, duration: 0.04, ease: "none" }, 0.2)
            .to(".thunder-light", { autoAlpha: flash * 0.25, duration: 0.07, ease: "none" }, 0.26)
            .to(".thunder-light", { autoAlpha: flash * 0.85, duration: 0.04, ease: "none" }, 0.34)
            .to(".thunder-light", { autoAlpha: 0, duration: 0.9, ease: "power2.out" }, 0.4);

          // glow where the bolt hits the centre
          if (hasBolt) {
            s.fromTo(
              ".thunder-impact",
              { autoAlpha: 0, scale: 0.6 },
              { autoAlpha: cfg.impact ?? 0.5, scale: 1.05, duration: 0.08, ease: "power2.out" },
              0.2
            ).to(".thunder-impact", { autoAlpha: 0, scale: 1.7, duration: 1, ease: "power2.out" }, 0.3);
          }
        };

        /* ---------------- Helpers ---------------- */

        // Distance from an element's centre to the section's centre
        const toCenter = (axis: "x" | "y") => (_i: number, el: Element) => {
          const s = section.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          return axis === "x"
            ? s.left + s.width / 2 - (r.left + r.width / 2)
            : s.top + s.height / 2 - (r.top + r.height / 2);
        };

        /* ---------------- Scroll story (pinned) ---------------- */
        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${window.innerHeight * 3.2}`,
            scrub: 1,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // Scene 1: heading + ingredients arrive
        tl.from(".ing-label", { y: 30, autoAlpha: 0, duration: 0.5 })
          .from(".ing-char", { yPercent: 115, rotate: 7, autoAlpha: 0, stagger: 0.04, duration: 0.7 }, "-=0.2")
          .from(
            ".ing-item",
            { scale: 0, autoAlpha: 0, rotation: -120, stagger: 0.12, duration: 0.9, ease: "back.out(1.6)" },
            "<"
          )

          // Scene 2: everything spirals into the centre (different eases per axis = curved paths)
          .addLabel("converge", "+=0.5")
          .to(".ing-item", { x: toCenter("x"), duration: 1.8, ease: "power2.in" }, "converge")
          .to(".ing-item", { y: toCenter("y"), duration: 1.8, ease: "sine.inOut" }, "converge")
          .to(".ing-item", { rotation: "+=240", scale: 0.25, duration: 1.8, ease: "power2.in" }, "converge")
          .to(".blend-glow", { scale: 1.7, autoAlpha: 1, duration: 1.8, ease: "power2.in" }, "converge")
          // the ingredients take on a cold electric glow as the storm builds
          .to(
            ".ing-img",
            {
              filter: "drop-shadow(0 0 18px rgba(150,180,255,0.6))",
              duration: 1.2,
              ease: "power2.in",
            },
            "converge+=0.4"
          )
          .to(".ing-label", { autoAlpha: 0, y: -20, duration: 0.4 }, "converge")
          .to(
            ".ing-char",
            { yPercent: -115, autoAlpha: 0, stagger: 0.03, duration: 0.6, ease: "power2.in" },
            "converge+=0.5"
          )
          .to(".ing-item", { autoAlpha: 0, duration: 0.3, ease: "none" }, "converge+=1.5")

          // Scene 3: soft bloom + ring, and the product settles in
          .addLabel("burst", "converge+=1.8")
          .fromTo(
            ".fx-bloom",
            { scale: 0.3, autoAlpha: 0 },
            { scale: 1.2, autoAlpha: 0.5, duration: 0.5, ease: "power2.out", immediateRender: false },
            "burst-=0.1"
          )
          .to(".fx-bloom", { scale: 1.9, autoAlpha: 0, duration: 1.3, ease: "power2.out" }, "burst+=0.4")
          .fromTo(
            ".blend-ring",
            { scale: 0, autoAlpha: 0.6 },
            { scale: 5, autoAlpha: 0, duration: 1.4, ease: "power2.out" },
            "burst"
          )
          .from(
            ".shake-product",
            { scale: 0.82, y: 70, autoAlpha: 0, duration: 1.3, ease: "power3.out" },
            "burst"
          )
          .from(".product-ring", { scale: 0.4, rotation: -120, autoAlpha: 0, duration: 1.4 }, "burst+=0.1")
          .from(".product-caption", { autoAlpha: 0, y: 24, duration: 0.6 }, "burst+=0.8")
          .from(
            ".callout",
            {
              autoAlpha: 0,
              x: (_i: number, el: Element) => ((el as HTMLElement).dataset.side === "left" ? -50 : 50),
              stagger: 0.15,
              duration: 0.7,
            },
            "burst+=0.9"
          )
          .from(".callout-line", { scaleX: 0, stagger: 0.15, duration: 0.7 }, "burst+=1.0")
          .to({}, { duration: 0.8 }); // hold the finished scene

        // ===== THUNDER: fired by the scroll position (a fresh random bolt every time) =====
        tl.call(strike({ startX: 0.27, branches: 2, width: 0.7, flash: 0.22, dim: 0.1, impact: 0.25 }), undefined, "converge+=0.55")
          .call(strike({ startX: 0.74, branches: 3, width: 0.85, flash: 0.35, dim: 0.14, impact: 0.4 }), undefined, "converge+=1.15")
          // the big one lands exactly as the product appears
          .call(strike({ startX: 0.5, branches: 5, width: 1.25, rough: 0.22, flash: 0.7, dim: 0.22, impact: 0.8 }), undefined, "burst-=0.12")
          // distant sheet lightning as the section hands off (light only, no bolt)
          .call(strike({ bolt: false, flash: 0.22, dim: 0.06 }), undefined, "burst+=2.4");

        // Progress bar follows the whole story
        tl.to(".progress-bar", { scaleX: 1, ease: "none", duration: tl.duration() }, 0);

        /* ---------------- Ambient loops ---------------- */
        gsap.utils.toArray<HTMLElement>(".ing-img").forEach((el) => {
          gsap.to(el, {
            y: Number(el.dataset.y),
            rotation: Number(el.dataset.rot),
            duration: Number(el.dataset.dur),
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          });
        });

        gsap.to(".ring-spin", { rotation: 360, duration: 28, repeat: -1, ease: "none" });
        gsap.to(".blend-glow-pulse", {
          scale: 1.15,
          opacity: 0.8,
          duration: 3,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        gsap.utils.toArray<HTMLElement>(".ing-particle").forEach((p, i) => {
          const dur = 6 + ((i * 7) % 6);
          const delay = -(i * 0.9);
          gsap.fromTo(
            p,
            { y: 0, x: 0 },
            {
              y: -(200 + ((i * 47) % 260)),
              x: (i % 2 ? 1 : -1) * (12 + ((i * 13) % 40)),
              duration: dur,
              delay,
              repeat: -1,
              ease: "none",
            }
          );
          gsap.fromTo(
            p,
            { opacity: 0 },
            { keyframes: { opacity: [0, 0.7, 0] }, duration: dur, delay, repeat: -1, ease: "none" }
          );
        });

        // cleanup for the lightning timelines created at runtime
        return () => {
          current?.kill();
          section.querySelector(".bolt-group")?.replaceChildren();
        };
      },
      section
    );

    // Reduced motion: no pin, no scroll story, just the finished scene
    mm.add(
      "(prefers-reduced-motion: reduce)",
      () => {
        gsap.set([".ing-item", ".ing-intro"], { autoAlpha: 0 });
      },
      section
    );

    return () => mm.revert();
  }, []);

  return (
    <section
      id="ingredients"
      ref={sectionRef}
      className="relative flex h-[100svh] min-h-[560px] items-center justify-center overflow-hidden bg-[#321d16] text-[#f8edda]"
    >
      {/* Background glow (scroll-scaled wrapper > breathing inner) */}
      <div className="blend-glow pointer-events-none absolute inset-0 flex items-center justify-center opacity-60">
        <div className="blend-glow-pulse h-[600px] w-[600px] rounded-full bg-[#a45d35]/25 blur-[150px]" />
      </div>

      {/* Bloom + shockwave (behind the product, in front of the ingredients) */}
      <div className="pointer-events-none absolute inset-0 z-[25] grid place-items-center" aria-hidden="true">
        <div
          className="fx-bloom [grid-area:1/1] h-[70vmin] w-[70vmin] rounded-full opacity-0"
          style={{
            background:
              "radial-gradient(circle, rgba(214,226,255,0.55) 0%, rgba(150,180,255,0.22) 35%, rgba(150,180,255,0) 70%)",
          }}
        />
        <div className="blend-ring [grid-area:1/1] h-[28vh] w-[28vh] rounded-full border border-[#d4a477]/70 opacity-0" />
      </div>

      {/* Cocoa dust */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
          <span
            key={i}
            className="ing-particle absolute rounded-full bg-[#d4a477]"
            style={{
              left: `${(i * 53) % 100}%`,
              top: `${55 + ((i * 29) % 45)}%`,
              width: 2 + (i % 3),
              height: 2 + (i % 3),
              opacity: 0,
            }}
          />
        ))}
      </div>

      {/* Ingredients */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {PIECES.map((p, i) => (
          <div key={i} className={`ing-item absolute ${p.className}`}>
            <img
              src={p.src}
              alt=""
              data-y={p.y}
              data-rot={p.rot}
              data-dur={p.dur}
              className="ing-img w-full object-contain"
            />
          </div>
        ))}
      </div>

      {/* Introduction */}
      <div className="ing-intro relative z-10 px-6 text-center">
        <p className="ing-label mb-5 text-xs uppercase tracking-[0.4em] text-[#d4a477] md:mb-8">
          Nature meets nutrition
        </p>
        <h2
          aria-label="Powerful ingredients."
          className="font-black leading-[0.95] tracking-[-0.05em]"
          style={{ fontSize: "clamp(2.5rem, min(10vw, 17vh), 8.5rem)" }}
        >
          <SplitLine text="POWERFUL" />
          <SplitLine text="INGREDIENTS." className="text-[#c98b55]" />
        </h2>
      </div>

      {/* Product reveal */}
      <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
        {/* Spinning text ring behind the carton */}
        <div className="product-ring absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <div
            className="ring-spin shrink-0 opacity-60"
            style={{ width: "clamp(340px, 72vh, 820px)", height: "clamp(340px, 72vh, 820px)" }}
          >
            <svg viewBox="0 0 300 300" className="h-full w-full">
              <defs>
                <path id="ing-ring-path" d="M150,150 m-120,0 a120,120 0 1,1 240,0 a120,120 0 1,1 -240,0" />
              </defs>
              <circle cx="150" cy="150" r="104" fill="none" stroke="#d4a477" strokeOpacity="0.25" strokeDasharray="2 6" />
              <text fill="#d4a477" fontSize="13" fontWeight="700" letterSpacing="3">
                <textPath href="#ing-ring-path" textLength="745" lengthAdjust="spacing">
                  REAL COCOA ✦ WHOLE OATS ✦ DARK CHOCOLATE ✦ COCOA POWDER ✦
                </textPath>
              </text>
            </svg>
          </div>
        </div>

        <div className="shake-product relative flex flex-col items-center">
          <div
            className="carton-float"
            style={{ height: "clamp(300px, 58vh, 640px)", aspectRatio: "16 / 25" }}
          >
            <ProductCarton className="h-full w-full" />
          </div>
          <p className="product-caption mt-4 text-center text-sm uppercase tracking-[0.2em] text-[#e5c4a4]">
            Pure taste. Powerful nutrition.
          </p>
        </div>
      </div>

      {/* Ingredient callouts (tablet and up) */}
      <div className="pointer-events-none absolute inset-0 z-30 hidden md:block">
        {CALLOUTS.map((c) => {
          const thumb = (
            <div
              key="thumb"
              className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-[#d4a477]/30 bg-[#f8edda]/5 p-2"
            >
              <img src={c.src} alt="" className="h-full w-full object-contain" />
            </div>
          );
          const text = (
            <div key="text" className="text-left">
              <p className="text-base font-bold">{c.title}</p>
              <p className="text-sm text-[#d6c3b1]">{c.text}</p>
            </div>
          );
          const line = (
            <span
              key="line"
              className="callout-line block h-px w-10 bg-[#d4a477]/60 lg:w-20"
              style={{ transformOrigin: c.side === "left" ? "left center" : "right center" }}
            />
          );

          return (
            <div
              key={c.title}
              data-side={c.side}
              className={`callout absolute flex items-center gap-3 ${c.pos} ${
                c.side === "left" ? "left-[3%] lg:left-[9%]" : "right-[3%] lg:right-[9%] flex-row-reverse"
              }`}
            >
              {/* left: thumb, text, line→   right (reversed): ←line, thumb, text */}
              {c.side === "left" ? [thumb, text, line] : [text, thumb, line]}
            </div>
          );
        })}
      </div>

      {/* ---------- LIGHTNING LAYERS ---------- */}

      {/* Bolts are generated at runtime into .bolt-group (new random shape every strike) */}
      <svg
        className="thunder-bolts pointer-events-none absolute inset-0 z-[36] h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <filter id="thunder-blur" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        <g className="bolt-group" />
      </svg>

      {/* Brief darkening right before a strike (builds anticipation) */}
      <div className="thunder-dim pointer-events-none absolute inset-0 z-[38] bg-[#140a07] opacity-0" aria-hidden="true" />

      {/* Scene illumination (screen blend lights the scene instead of a flat white flash) */}
      <div
        className="pointer-events-none absolute inset-0 z-40 grid place-items-center mix-blend-screen"
        aria-hidden="true"
      >
        <div
          className="thunder-light [grid-area:1/1] h-full w-full opacity-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 18%, rgba(214,226,255,0.75) 0%, rgba(150,180,255,0.3) 45%, rgba(150,180,255,0) 80%)",
          }}
        />
        <div
          className="thunder-impact [grid-area:1/1] h-[70vmin] w-[70vmin] rounded-full opacity-0"
          style={{
            background:
              "radial-gradient(circle, rgba(232,240,255,0.95) 0%, rgba(150,180,255,0.4) 35%, rgba(150,180,255,0) 70%)",
          }}
        />
      </div>

      {/* Progress */}
      <div className="absolute bottom-8 z-[45] flex w-48 flex-col items-center gap-3">
        <p className="text-xs uppercase tracking-[0.3em] text-[#c98b55]">The perfect blend</p>
        <div className="h-px w-full bg-[#c98b55]/25">
          <div className="progress-bar h-full origin-left bg-[#c98b55]" />
        </div>
      </div>
    </section>
  );
}