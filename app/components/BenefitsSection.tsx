"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const RING_LENGTH = 2 * Math.PI * 90; // circumference of the progress ring (r = 90)
const CARTON_PATH = "M20,40 L60,10 L100,40 L100,190 Q100,196 94,196 L26,196 Q20,196 20,190 Z";
// One wave period = 60 units, so sliding it by 60 loops seamlessly
const WAVE_PATH =
  "M0,8 Q15,0 30,8 T60,8 T90,8 T120,8 T150,8 T180,8 T210,8 T240,8 V220 H0 Z";

const outline = {
  color: "transparent",
  WebkitTextStroke: "2px rgba(206,150,100,0.6)",
} as const;

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[#c58a58]/40 px-3 py-1 text-[10px] tracking-[0.3em] text-[#c58a58]">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ce9664]" />
      {children}
    </span>
  );
}

function SplitLine({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`block overflow-hidden py-[0.06em] ${className}`} aria-hidden="true">
      {text.split("").map((char, i) => (
        <span key={i} className="bn-char inline-block will-change-transform">
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </span>
  );
}

export default function BenefitsSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        const proteinEl = section.querySelector<HTMLElement>(".bn-protein")!;
        const ringEl = section.querySelector<SVGCircleElement>(".bn-ring")!;
        const mlEl = section.querySelector<HTMLElement>(".bn-ml")!;
        const liquidEl = section.querySelector<SVGGElement>(".bn-liquid")!;

        // Start states for the meters (the markup holds the final values for reduced motion)
        proteinEl.textContent = "0";
        mlEl.textContent = "0";
        gsap.set(ringEl, { strokeDashoffset: RING_LENGTH });
        gsap.set(liquidEl, { y: 200 });

        /* ---------------- Intro ---------------- */
        gsap
          .timeline({
            defaults: { ease: "power3.out" },
            scrollTrigger: { trigger: section, start: "top 70%", once: true },
          })
          .from(".bn-label", { y: 20, autoAlpha: 0, duration: 0.6 })
          .from(".bn-char", { yPercent: 115, rotate: 6, autoAlpha: 0, stagger: 0.035, duration: 0.8 }, "-=0.3")
          .from(".bn-intro", { y: 30, autoAlpha: 0, duration: 0.7 }, "-=0.5");

        /* ---------------- Bento tiles + meters ---------------- */
        const meters = { protein: 0, ml: 0 };

        gsap
          .timeline({
            defaults: { ease: "power3.out" },
            scrollTrigger: { trigger: ".bn-grid", start: "top 80%", once: true },
          })
          .fromTo(
            ".bn-tile",
            { y: 90, scale: 0.92, autoAlpha: 0, clipPath: "inset(12% 12% 12% 12% round 24px)" },
            {
              y: 0,
              scale: 1,
              autoAlpha: 1,
              clipPath: "inset(0% 0% 0% 0% round 24px)",
              stagger: 0.15,
              duration: 1,
              clearProps: "clipPath",
            }
          )
          .to(
            meters,
            {
              protein: 1,
              duration: 2,
              ease: "power2.out",
              onUpdate: () => {
                proteinEl.textContent = String(Math.round(30 * meters.protein));
                gsap.set(ringEl, { strokeDashoffset: RING_LENGTH * (1 - meters.protein) });
              },
            },
            "-=0.6"
          )
          .to(
            meters,
            {
              ml: 1,
              duration: 2.2,
              ease: "power2.out",
              onUpdate: () => {
                mlEl.textContent = String(Math.round(330 * meters.ml));
                gsap.set(liquidEl, { y: gsap.utils.interpolate(200, 60, meters.ml) });
              },
            },
            "<0.2"
          );

        /* ---------------- Ambient loops ---------------- */
        gsap.to(".bn-ticks", { rotation: 360, svgOrigin: "100 100", duration: 40, repeat: -1, ease: "none" });
        gsap.to(".bn-wave-front", { x: -60, duration: 2.2, repeat: -1, ease: "none" });
        gsap.fromTo(".bn-wave-back", { x: -60 }, { x: 0, duration: 3, repeat: -1, ease: "none" });
        gsap.to(".bn-choc", { y: -16, rotation: 10, duration: 2.8, repeat: -1, yoyo: true, ease: "sine.inOut" });
        gsap.to(".bn-glow", { x: 60, y: 40, duration: 8, repeat: -1, yoyo: true, ease: "sine.inOut" });

        gsap.to(".bn-marq-1", { xPercent: -50, duration: 24, repeat: -1, ease: "none" });
        gsap.fromTo(".bn-marq-2", { xPercent: -50 }, { xPercent: 0, duration: 28, repeat: -1, ease: "none" });

        /* ---------------- Tile hover: spotlight, tilt, inner parallax (mouse only) ---------------- */
        const cleanups: Array<() => void> = [];

        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          gsap.utils.toArray<HTMLElement>(".bn-tile").forEach((tile) => {
            gsap.set(tile, { transformPerspective: 1000 });
            const rx = gsap.quickTo(tile, "rotationX", { duration: 0.6, ease: "power3" });
            const ry = gsap.quickTo(tile, "rotationY", { duration: 0.6, ease: "power3" });
            const deps = gsap.utils.toArray<HTMLElement>("[data-depth]", tile).map((el) => ({
              depth: Number(el.dataset.depth),
              qx: gsap.quickTo(el, "x", { duration: 0.8, ease: "power3" }),
              qy: gsap.quickTo(el, "y", { duration: 0.8, ease: "power3" }),
            }));

            const onMove = (e: PointerEvent) => {
              const r = tile.getBoundingClientRect();
              const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
              const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
              tile.style.setProperty("--mx", `${e.clientX - r.left}px`);
              tile.style.setProperty("--my", `${e.clientY - r.top}px`);
              ry(nx * 5);
              rx(-ny * 5);
              deps.forEach(({ depth, qx, qy }) => {
                qx(nx * depth);
                qy(ny * depth);
              });
            };
            const onLeave = () => {
              rx(0);
              ry(0);
              deps.forEach(({ qx, qy }) => {
                qx(0);
                qy(0);
              });
            };

            tile.addEventListener("pointermove", onMove);
            tile.addEventListener("pointerleave", onLeave);
            cleanups.push(() => {
              tile.removeEventListener("pointermove", onMove);
              tile.removeEventListener("pointerleave", onLeave);
            });
          });
        }

        return () => cleanups.forEach((fn) => fn());
      },
      section
    );

    return () => mm.revert();
  }, []);

  const tile =
    "bn-tile group relative overflow-hidden rounded-3xl border border-[#755039]/40 bg-[#2c1b14]/70 transition-colors duration-500 hover:border-[#e0a56d]/70";
  const spotlight = {
    background:
      "radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), rgba(201,139,85,0.16), transparent 60%)",
  };

  return (
    <section
      id="benefits"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#21130f] px-6 py-24 text-[#f8edda] md:px-16 md:py-36"
    >
      {/* Background glows */}
      <div className="bn-glow pointer-events-none absolute right-0 top-20 h-80 w-80 rounded-full bg-[#9a512a]/15 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-10 left-0 h-72 w-72 rounded-full bg-[#9a512a]/10 blur-[120px]" />

      <div className="relative z-10 mx-auto max-w-7xl">
        {/* Header */}
        <div className="grid items-end gap-8 md:grid-cols-[1.5fr_1fr]">
          <div>
            <p className="bn-label mb-6 text-xs uppercase tracking-[0.45em] text-[#ce9664]">
              Designed for your everyday routine
            </p>
            <h2
              aria-label="More than just a shake."
              className="text-5xl font-black leading-[0.95] tracking-[-0.05em] md:text-8xl"
            >
              <SplitLine text="MORE THAN" />
              <SplitLine text="JUST A SHAKE." className="text-[#ce9664]" />
            </h2>
          </div>
          <p className="bn-intro max-w-sm text-sm leading-relaxed text-[#bda999] md:text-base">
            Great flavor meets convenient nutrition. Discover what makes every carton special.
          </p>
        </div>

        {/* Bento grid */}
        <div className="bn-grid mt-16 grid grid-cols-1 gap-5 lg:grid-cols-6">
          {/* 01 Protein (with counter + ring) */}
          <div className={`${tile} flex min-h-[420px] flex-col justify-between p-8 md:p-10 lg:col-span-4`}>
            <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={spotlight} />

            <div className="relative flex items-start justify-between">
              <span className="text-sm tracking-widest text-[#c58a58]">01</span>
              <p className="text-xs uppercase tracking-[0.4em] text-[#c9976d]">Protein in every carton</p>
            </div>

            <div className="relative my-6 flex items-center justify-between">
              <p className="font-black leading-none">
                <span className="bn-protein text-[7rem] tracking-tighter text-[#f5e4d1] md:text-[11rem]">30</span>
                <span className="text-5xl font-bold text-[#ce9664] md:text-7xl">g</span>
              </p>

              <div data-depth="14" className="hidden h-56 w-56 shrink-0 sm:block md:h-72 md:w-72">
                <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
                  <circle cx="100" cy="100" r="98" fill="none" stroke="#ce9664" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="1 9" className="bn-ticks" />
                  <circle cx="100" cy="100" r="90" fill="none" stroke="#c58a58" strokeOpacity="0.18" strokeWidth="6" />
                  <circle
                    className="bn-ring"
                    cx="100"
                    cy="100"
                    r="90"
                    fill="none"
                    stroke="#ce9664"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={RING_LENGTH}
                    strokeDashoffset="0"
                    transform="rotate(-90 100 100)"
                  />
                </svg>
              </div>
            </div>

            <div className="relative">
              <Chip>30G PROTEIN</Chip>
              <h3 className="mb-3 mt-4 text-xl font-bold tracking-tight transition-colors group-hover:text-[#e0ae7c] md:text-2xl">
                POWERFUL PROTEIN
              </h3>
              <p className="max-w-lg text-sm leading-7 text-[#bda999]">
                30 grams of protein in every carton, designed for your everyday nutrition routine.
              </p>
            </div>
          </div>

          {/* 02 Double chocolate */}
          <div className={`${tile} flex min-h-[420px] flex-col justify-between p-8 md:p-10 lg:col-span-2`}>
            <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={spotlight} />

            {/* Giant 2× behind everything */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -right-4 select-none text-[14rem] font-black leading-none"
              style={outline}
            >
              2×
            </span>

            <div className="relative flex items-start justify-between">
              <span className="text-sm tracking-widest text-[#c58a58]">02</span>
            </div>

            <div data-depth="18" className="relative mx-auto w-36 md:w-44">
              <img
                src="/images/ingredients/chocolate.png"
                alt=""
                className="bn-choc w-full object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.5)]"
              />
            </div>

            <div className="relative">
              <Chip>RICH FLAVOR</Chip>
              <h3 className="mb-3 mt-4 text-xl font-bold tracking-tight transition-colors group-hover:text-[#e0ae7c] md:text-2xl">
                DOUBLE CHOCOLATE
              </h3>
              <p className="text-sm leading-7 text-[#bda999]">
                A rich chocolate-inspired flavor for a satisfying drinking experience.
              </p>
            </div>
          </div>

          {/* 03 Ready to enjoy (liquid-filling carton) */}
          <div className={`${tile} flex min-h-[380px] flex-col justify-between gap-6 p-8 md:flex-row md:items-center md:p-10 lg:col-span-3`}>
            <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={spotlight} />

            <div className="relative flex flex-col justify-between self-stretch">
              <span className="text-sm tracking-widest text-[#c58a58]">03</span>
              <div className="mt-10">
                <Chip>330ML CARTON</Chip>
                <h3 className="mb-3 mt-4 text-xl font-bold tracking-tight transition-colors group-hover:text-[#e0ae7c] md:text-2xl">
                  READY TO ENJOY
                </h3>
                <p className="max-w-xs text-sm leading-7 text-[#bda999]">
                  A convenient 330ml carton that fits easily into your everyday routine.
                </p>
              </div>
            </div>

            <div data-depth="10" className="relative mx-auto shrink-0">
              <svg viewBox="0 0 120 200" className="h-56 w-auto md:h-72" aria-hidden="true">
                <defs>
                  <clipPath id="bn-carton-clip">
                    <path d={CARTON_PATH} />
                  </clipPath>
                  <linearGradient id="bn-liquid-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#c98b55" />
                    <stop offset="100%" stopColor="#6b3a1f" />
                  </linearGradient>
                </defs>

                <path d={CARTON_PATH} fill="rgba(248,237,218,0.04)" />
                <g clipPath="url(#bn-carton-clip)">
                  <g className="bn-liquid" transform="translate(0 60)">
                    <g opacity="0.5" transform="translate(0 -5)">
                      <path className="bn-wave-back" d={WAVE_PATH} fill="url(#bn-liquid-fill)" />
                    </g>
                    <path className="bn-wave-front" d={WAVE_PATH} fill="url(#bn-liquid-fill)" />
                  </g>
                  <rect x="30" y="52" width="6" height="120" rx="3" fill="#f8edda" opacity="0.08" />
                </g>
                <path d="M20,40 H100" stroke="#d4a477" strokeOpacity="0.35" />
                <path d={CARTON_PATH} fill="none" stroke="#d4a477" strokeOpacity="0.65" strokeWidth="2" strokeLinejoin="round" />
              </svg>

              <p className="pointer-events-none absolute inset-x-0 top-[62%] text-center font-black text-[#f8edda] drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]">
                <span className="bn-ml text-4xl">330</span>
                <span className="ml-0.5 text-base">ml</span>
              </p>
            </div>
          </div>

          {/* Marquee tile */}
          <div className={`${tile} flex min-h-[380px] flex-col justify-center gap-4 lg:col-span-3`}>
            <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" style={spotlight} />

            <div className="bn-marq-1 relative flex w-max whitespace-nowrap">
              {[0, 1].map((k) => (
                <span
                  key={k}
                  aria-hidden={k === 1}
                  className="pr-10 text-6xl font-black tracking-tight text-[#ce9664] md:text-8xl"
                >
                  PROTEIN. PURE ENERGY.
                </span>
              ))}
            </div>
            <div className="bn-marq-2 relative flex w-max whitespace-nowrap">
              {[0, 1].map((k) => (
                <span
                  key={k}
                  aria-hidden="true"
                  className="pr-10 text-6xl font-black tracking-tight md:text-8xl"
                  style={outline}
                >
                  PROTEIN. PURE ENERGY.
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}