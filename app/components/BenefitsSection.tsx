"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* ------------------------------------------------------------------ */
/*  Product facts: edit in one place                                   */
/* ------------------------------------------------------------------ */
const PROTEIN_G = 30; // per carton
const VOLUME_ML = 330; // per carton
const PROTEIN_PER_100ML = (PROTEIN_G / VOLUME_ML) * 100; // ≈ 9.1 g

const CARTON_PATH = "M20,40 L60,10 L100,40 L100,190 Q100,196 94,196 L26,196 Q20,196 20,190 Z";
const WAVE_PATH = "M0,8 Q15,0 30,8 T60,8 T90,8 T120,8 T150,8 T180,8 T210,8 T240,8 V220 H0 Z";

const outline = { color: "transparent", WebkitTextStroke: "2px rgba(206,150,100,0.55)" } as const;
const outlineDark = { color: "transparent", WebkitTextStroke: "2px rgba(33,19,15,0.55)" } as const;

type TopicId = "protein" | "flavor" | "carton";

const SERVE_STYLES = [
  { id: "chilled", label: "Chilled", text: "Shake it, open it, drink it. The quickest way to enjoy it." },
  { id: "ice", label: "Over ice", text: "Pour over ice for a longer, more refreshing drink." },
  { id: "coffee", label: "In coffee", text: "Add a splash to iced coffee for a chocolate mocha-style drink." },
  { id: "oats", label: "On oats", text: "Use it instead of milk on overnight oats. Breakfast is ready by morning." },
];

const MOMENTS = [
  { id: "morning", label: "Breakfast", note: "A quick start when you are short on time." },
  { id: "workout", label: "After training", note: "Easy to drink right after you finish." },
  { id: "afternoon", label: "Afternoon", note: "Something filling between meals." },
  { id: "travel", label: "On the go", note: "Fits in a bag. No mixing, no scooping." },
];

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const cur = useRef(value);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced()) {
      cur.current = value;
      el.textContent = value.toFixed(decimals);
      return;
    }
    const s = { v: cur.current };
    const tw = gsap.to(s, {
      v: value,
      duration: 0.55,
      ease: "power2.out",
      onUpdate: () => {
        cur.current = s.v;
        el.textContent = s.v.toFixed(decimals);
      },
    });
    return () => {
      tw.kill();
    };
  }, [value, decimals]);
  return <span ref={ref}>{value.toFixed(decimals)}</span>;
}

function Carton({ fill, id, className = "" }: { fill: number; id: string; className?: string }) {
  const y = 200 - 140 * Math.min(Math.max(fill, 0), 1);
  return (
    <svg viewBox="0 0 120 200" className={className} aria-hidden="true">
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d={CARTON_PATH} />
        </clipPath>
        <linearGradient id={`${id}-liq`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d9a064" />
          <stop offset="100%" stopColor="#5a2f19" />
        </linearGradient>
      </defs>
      <path d={CARTON_PATH} fill="rgba(248,237,218,0.06)" />
      <g clipPath={`url(#${id}-clip)`}>
        <g style={{ transform: `translateY(${y}px)`, transition: "transform 380ms cubic-bezier(.2,.8,.2,1)" }}>
          <g opacity="0.5" transform="translate(0 -5)">
            <path className="bn-wave-back" d={WAVE_PATH} fill={`url(#${id}-liq)`} />
          </g>
          <path className="bn-wave-front" d={WAVE_PATH} fill={`url(#${id}-liq)`} />
        </g>
        <rect x="30" y="52" width="6" height="120" rx="3" fill="#f8edda" opacity="0.1" />
      </g>
      <path d="M20,40 H100" stroke="#d4a477" strokeOpacity="0.4" />
      <path d={CARTON_PATH} fill="none" stroke="#e8be8c" strokeOpacity="0.85" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0b980]";

/* ------------------------------------------------------------------ */
/*  Hero stage: drag the carton to fill it                             */
/* ------------------------------------------------------------------ */
function Stage({
  fill,
  setFill,
  active,
  setActive,
}: {
  fill: number;
  setFill: (n: number) => void;
  active: TopicId;
  setActive: (t: TopicId) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const cartonRef = useRef<HTMLDivElement>(null);
  const chocoRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [touched, setTouched] = useState(false);

  const setFromPointer = (clientY: number) => {
    const r = cartonRef.current!.getBoundingClientRect();
    const rel = (clientY - r.top) / r.height; // 0 top → 1 bottom
    const f = 1 - (rel - 0.3) / 0.7; // liquid spans 30% → 100% of the svg height
    setFill(Math.min(1, Math.max(0, f)));
    setTouched(true);
  };

  const onStageMove = (e: React.PointerEvent) => {
    if (dragging.current) setFromPointer(e.clientY);
    if (reduced() || e.pointerType !== "mouse") return;
    const r = stageRef.current!.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    gsap.to(chocoRef.current, { x: nx * 26, y: ny * 20, duration: 0.8, ease: "power3.out", overwrite: "auto" });
  };

  const grams = Math.round(fill * PROTEIN_G);

  const spots: { id: TopicId; label: string; style: React.CSSProperties }[] = [
    { id: "protein", label: "Protein", style: { left: "4%", top: "20%" } },
    { id: "flavor", label: "Flavor", style: { right: "2%", top: "48%" } },
    { id: "carton", label: "Carton size", style: { left: "6%", bottom: "12%" } },
  ];

  return (
    <div
      ref={stageRef}
      onPointerMove={onStageMove}
      className="relative mx-auto aspect-square w-full max-w-[560px] select-none"
    >
      {/* Big number behind everything */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center font-black leading-none tracking-tighter"
      >
        <span className="text-[min(46vw,18rem)]" style={outline}>
          {grams}
        </span>
        <span className="mb-[6%] self-end text-[min(14vw,5rem)] text-[#ce9664]">g</span>
      </div>

      {/* Chocolate, floating and reactive */}
      <div
        ref={chocoRef}
        className="pointer-events-none absolute -right-2 bottom-[6%] z-20 w-28 md:w-40"
        style={{ transform: active === "flavor" ? "scale(1.18)" : "scale(1)", transition: "transform 500ms cubic-bezier(.2,.8,.2,1)" }}
      >
        <img
          src="/images/ingredients/chocolate.png"
          alt=""
          className="bn-choc w-full object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.55)]"
        />
      </div>

      {/* Draggable carton */}
      <div
        ref={cartonRef}
        role="presentation"
        onPointerDown={(e) => {
          dragging.current = true;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          setFromPointer(e.clientY);
        }}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        className="absolute left-1/2 top-1/2 z-10 h-[78%] -translate-x-1/2 -translate-y-1/2 cursor-ns-resize touch-none"
        style={{ aspectRatio: "120 / 200" }}
      >
        <Carton id="bn-hero" fill={fill} className="h-full w-full drop-shadow-[0_30px_50px_rgba(0,0,0,0.5)]" />
      </div>

      {/* Hotspots */}
      {spots.map((s) => {
        const on = active === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => setActive(s.id)}
            aria-pressed={on}
            style={s.style}
            className={`absolute z-30 flex items-center gap-2 rounded-full border py-2 pl-2 pr-4 text-sm font-semibold backdrop-blur transition-all duration-300 ${focusRing} ${
              on
                ? "border-[#f0b980] bg-[#ce9664] text-[#21130f]"
                : "border-[#ce9664]/60 bg-[#21130f]/70 text-[#f8edda] hover:border-[#f0b980]"
            }`}
          >
            <span className="relative flex h-3 w-3">
              {!on && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ce9664] opacity-70" />}
              <span className={`relative inline-flex h-3 w-3 rounded-full ${on ? "bg-[#21130f]" : "bg-[#ce9664]"}`} />
            </span>
            {s.label}
          </button>
        );
      })}

      {/* Hint */}
      {!touched && (
        <p className="pointer-events-none absolute inset-x-0 bottom-0 z-30 text-center text-sm font-semibold text-[#f0b980]">
          Drag the carton up and down to fill it
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Topic rows (accordion), reacting to the stage                      */
/* ------------------------------------------------------------------ */
function TopicRows({ active, setActive, fill }: { active: TopicId; setActive: (t: TopicId) => void; fill: number }) {
  const [serve, setServe] = useState(SERVE_STYLES[0].id);
  const serveItem = SERVE_STYLES.find((s) => s.id === serve)!;
  const ml = Math.round(fill * VOLUME_ML);
  const grams = fill * PROTEIN_G;

  const rows: { id: TopicId; title: string; teaser: string; body: React.ReactNode }[] = [
    {
      id: "protein",
      title: `${PROTEIN_G} g of protein`,
      teaser: "In every single carton",
      body: (
        <>
          <p className="max-w-md text-base leading-7 text-[#e3d0ba]">
            Designed for your everyday nutrition routine. The carton on the left is your measuring cup.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:max-w-md">
            <div className="rounded-2xl bg-[#21130f] p-4">
              <p className="text-3xl font-black text-[#f5e4d1]">
                <AnimatedNumber value={grams} decimals={1} /> g
              </p>
              <p className="mt-1 text-xs text-[#bda999]">in the amount shown</p>
            </div>
            <div className="rounded-2xl bg-[#21130f] p-4">
              <p className="text-3xl font-black text-[#f5e4d1]">{PROTEIN_PER_100ML.toFixed(1)} g</p>
              <p className="mt-1 text-xs text-[#bda999]">per 100 ml</p>
            </div>
          </div>
        </>
      ),
    },
    {
      id: "flavor",
      title: "Double chocolate",
      teaser: "Rich, and easy to drink",
      body: (
        <>
          <p className="max-w-md text-base leading-7 text-[#e3d0ba]">
            A rich chocolate-inspired flavor for a satisfying drinking experience. How will you have it?
          </p>
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Ways to enjoy it">
            {SERVE_STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setServe(s.id)}
                aria-pressed={serve === s.id}
                className={`rounded-full border px-4 py-2 text-sm transition-colors ${focusRing} ${
                  serve === s.id
                    ? "border-[#ce9664] bg-[#ce9664] font-semibold text-[#21130f]"
                    : "border-[#755039] text-[#f8edda] hover:border-[#f0b980]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p key={serveItem.id} aria-live="polite" className="bn-fade mt-4 max-w-md rounded-2xl bg-[#21130f] p-4 text-sm leading-7 text-[#f0dfc9]">
            {serveItem.text}
          </p>
        </>
      ),
    },
    {
      id: "carton",
      title: `${VOLUME_ML} ml carton`,
      teaser: "Ready to enjoy anywhere",
      body: (
        <>
          <p className="max-w-md text-base leading-7 text-[#e3d0ba]">
            A convenient carton that fits easily into your everyday routine. Use the slider if you prefer not to drag.
          </p>
          <div className="mt-5 max-w-md rounded-2xl bg-[#21130f] p-4">
            <label htmlFor="bn-fill" className="flex justify-between text-sm font-semibold">
              <span>Amount</span>
              <span className="text-[#ce9664]">{ml} ml</span>
            </label>
            <input
              id="bn-fill"
              type="range"
              min={0}
              max={VOLUME_ML}
              step={10}
              value={ml}
              onChange={(e) => (document.dispatchEvent(new CustomEvent("bn-fill", { detail: Number(e.target.value) / VOLUME_ML })), undefined)}
              className="mt-3 h-2 w-full cursor-pointer accent-[#ce9664]"
            />
          </div>
        </>
      ),
    },
  ];

  return (
    <div className="divide-y divide-[#755039]/50 border-y border-[#755039]/50">
      {rows.map((r) => {
        const on = active === r.id;
        return (
          <div key={r.id}>
            <h3>
              <button
                type="button"
                id={`bn-h-${r.id}`}
                aria-expanded={on}
                aria-controls={`bn-p-${r.id}`}
                onClick={() => setActive(r.id)}
                className={`group flex w-full items-center justify-between gap-4 py-6 text-left ${focusRing}`}
              >
                <span>
                  <span
                    className={`block text-3xl font-black leading-none tracking-tight transition-colors duration-300 md:text-5xl ${
                      on ? "text-[#f5e4d1]" : "text-[#8d6a50] group-hover:text-[#d9b48e]"
                    }`}
                  >
                    {r.title}
                  </span>
                  <span className="mt-2 block text-sm text-[#bda999]">{r.teaser}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-2xl transition-all duration-300 ${
                    on ? "rotate-45 border-[#ce9664] bg-[#ce9664] text-[#21130f]" : "border-[#755039] text-[#ce9664]"
                  }`}
                >
                  +
                </span>
              </button>
            </h3>
            <div
              id={`bn-p-${r.id}`}
              role="region"
              aria-labelledby={`bn-h-${r.id}`}
              className="grid transition-[grid-template-rows] duration-500 ease-out"
              style={{ gridTemplateRows: on ? "1fr" : "0fr" }}
            >
              <div className="overflow-hidden">
                <div className="pb-7">{on && r.body}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Planner (color-blocked, light surface)                             */
/* ------------------------------------------------------------------ */
function Planner() {
  const [goal, setGoal] = useState(90);
  const [cartons, setCartons] = useState(2);
  const [moment, setMoment] = useState(MOMENTS[0].id);

  const grams = cartons * PROTEIN_G;
  const ml = cartons * VOLUME_ML;
  const pct = Math.min(100, Math.round((grams / goal) * 100));
  const remaining = Math.max(0, goal - grams);
  const needed = Math.ceil(goal / PROTEIN_G);
  const mo = MOMENTS.find((m) => m.id === moment)!;

  const dFocus =
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#21130f]";

  return (
    <div className="relative overflow-hidden bg-[#ce9664] px-6 py-20 text-[#21130f] md:px-16 md:py-28">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 -top-10 select-none text-[16rem] font-black leading-none md:text-[26rem]"
        style={outlineDark}
      >
        {cartons}×
      </span>

      <div className="relative mx-auto max-w-6xl">
        <h2 className="max-w-2xl text-4xl font-black leading-[1.02] tracking-[-0.04em] md:text-6xl">
          How many cartons fill your day?
        </h2>
        <p className="mt-4 max-w-lg text-base leading-7 text-[#3b2316]">
          Tap the cartons you plan to drink. Set your own protein goal and watch the total.
        </p>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div className="space-y-9">
            {/* Cartons */}
            <div>
              <p id="bn-c-label" className="text-sm font-bold">Cartons today</p>
              <div className="mt-3 flex gap-3 md:gap-4" role="group" aria-labelledby="bn-c-label">
                {[1, 2, 3, 4].map((n) => {
                  const on = n <= cartons;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCartons(n === cartons ? n - 1 : n)}
                      aria-pressed={on}
                      aria-label={`${n} ${n === 1 ? "carton" : "cartons"}`}
                      className={`flex h-32 w-20 items-end justify-center rounded-2xl border-2 border-[#21130f] pb-2 transition-all duration-300 md:h-40 md:w-24 ${dFocus} ${
                        on ? "-translate-y-2 bg-[#21130f] shadow-[0_10px_0_#21130f33]" : "bg-transparent hover:-translate-y-1"
                      }`}
                    >
                      <Carton id={`bn-plan-${n}`} fill={on ? 1 : 0} className="h-[88%] w-auto" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Goal */}
            <div>
              <p id="bn-g-label" className="text-sm font-bold">Your daily protein goal</p>
              <div className="mt-3 flex items-center gap-3" role="group" aria-labelledby="bn-g-label">
                <button
                  type="button"
                  aria-label="Lower goal by 10 grams"
                  onClick={() => setGoal((g) => Math.max(30, g - 10))}
                  className={`h-12 w-12 rounded-full border-2 border-[#21130f] text-2xl font-bold transition-colors hover:bg-[#21130f] hover:text-[#ce9664] ${dFocus}`}
                >
                  −
                </button>
                <p className="min-w-[7rem] text-center text-5xl font-black tabular-nums">
                  {goal}
                  <span className="ml-1 text-xl font-bold">g</span>
                </p>
                <button
                  type="button"
                  aria-label="Raise goal by 10 grams"
                  onClick={() => setGoal((g) => Math.min(250, g + 10))}
                  className={`h-12 w-12 rounded-full border-2 border-[#21130f] text-2xl font-bold transition-colors hover:bg-[#21130f] hover:text-[#ce9664] ${dFocus}`}
                >
                  +
                </button>
              </div>
            </div>

            {/* Moment */}
            <div>
              <p id="bn-m-label" className="text-sm font-bold">When will you drink it?</p>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-labelledby="bn-m-label">
                {MOMENTS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMoment(m.id)}
                    aria-pressed={moment === m.id}
                    className={`rounded-full border-2 border-[#21130f] px-4 py-2 text-sm font-semibold transition-colors ${dFocus} ${
                      moment === m.id ? "bg-[#21130f] text-[#f8edda]" : "hover:bg-[#21130f]/10"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p aria-live="polite" className="mt-3 text-sm text-[#3b2316]">{mo.note}</p>
            </div>
          </div>

          {/* Result */}
          <div className="self-start rounded-[2rem] bg-[#21130f] p-7 text-[#f8edda] md:p-9">
            <p className="font-black leading-none">
              <span className="text-8xl tracking-tighter text-[#f5e4d1] md:text-9xl">
                <AnimatedNumber value={grams} />
              </span>
              <span className="ml-1 text-4xl text-[#ce9664]">g</span>
            </p>
            <p className="mt-2 text-sm text-[#bda999]">
              protein from cartons, in <span className="font-semibold text-[#f8edda]"><AnimatedNumber value={ml} /> ml</span>
            </p>

            <div className="mt-7 flex justify-between text-sm">
              <span className="font-semibold">Goal covered</span>
              <span className="tabular-nums text-[#ce9664]">{pct}%</span>
            </div>
            <div
              className="mt-2 h-4 overflow-hidden rounded-full bg-[#ce9664]/20"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-label="Share of daily protein goal covered"
            >
              <div className="h-full rounded-full bg-[#ce9664]" style={{ width: `${pct}%`, transition: "width 600ms cubic-bezier(.2,.8,.2,1)" }} />
            </div>

            <p aria-live="polite" className="mt-4 text-base leading-7 text-[#f0dfc9]">
              {cartons === 0
                ? "Tap a carton to start."
                : remaining === 0
                ? "Your goal is covered by cartons alone."
                : `${remaining} g left to get from meals and snacks.`}
            </p>
            <p className="mt-5 border-t border-[#755039]/50 pt-4 text-xs leading-6 text-[#bda999]">
              Reaching {goal} g with cartons alone takes {needed} {needed === 1 ? "carton" : "cartons"}. This is a simple
              calculator, not nutrition advice.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Section                                                            */
/* ------------------------------------------------------------------ */
export default function BenefitsSection() {
  const ref = useRef<HTMLElement>(null);
  const [fill, setFill] = useState(1);
  const [active, setActive] = useState<TopicId>("protein");

  // lets the slider inside the accordion drive the hero carton
  useEffect(() => {
    const h = (e: Event) => setFill((e as CustomEvent<number>).detail);
    document.addEventListener("bn-fill", h);
    return () => document.removeEventListener("bn-fill", h);
  }, []);

  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    const mm = gsap.matchMedia();
    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        // The one orchestrated entrance: headline lines, then the carton rising
        gsap
          .timeline({ defaults: { ease: "power3.out" }, scrollTrigger: { trigger: section, start: "top 65%", once: true } })
          .from(".bn-line", { yPercent: 110, duration: 0.9, stagger: 0.12 })
          .from(".bn-stage", { y: 60, autoAlpha: 0, duration: 0.9 }, "-=0.5")
          .from(".bn-rows", { x: 40, autoAlpha: 0, duration: 0.8 }, "-=0.6");

        gsap.to(".bn-wave-front", { x: -60, duration: 2.2, repeat: -1, ease: "none" });
        gsap.fromTo(".bn-wave-back", { x: -60 }, { x: 0, duration: 3, repeat: -1, ease: "none" });
        gsap.to(".bn-choc", { y: -14, rotation: 9, duration: 2.8, repeat: -1, yoyo: true, ease: "sine.inOut" });
        gsap.to(".bn-marq-1", { xPercent: -50, duration: 26, repeat: -1, ease: "none" });
        gsap.fromTo(".bn-marq-2", { xPercent: -50 }, { xPercent: 0, duration: 30, repeat: -1, ease: "none" });
      },
      section
    );
    return () => mm.revert();
  }, []);

  return (
    <section id="benefits" ref={ref} className="relative overflow-hidden bg-[#21130f] text-[#f8edda]">
      <style>{`
        @keyframes bn-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .bn-fade { animation: bn-fade 300ms ease-out; }
        @media (prefers-reduced-motion: reduce) { .bn-fade { animation: none; } }
      `}</style>

      {/* Part 1: stage */}
      <div className="relative px-6 pb-20 pt-20 md:px-16 md:pb-28 md:pt-32">
        <div className="pointer-events-none absolute right-0 top-20 h-96 w-96 rounded-full bg-[#9a512a]/20 blur-[130px]" />

        <div className="relative mx-auto max-w-6xl">
          <h2 className="text-5xl font-black leading-[0.95] tracking-[-0.05em] md:text-8xl">
            <span className="block overflow-hidden py-[0.05em]"><span className="bn-line block">More than</span></span>
            <span className="block overflow-hidden py-[0.05em] text-[#ce9664]"><span className="bn-line block">just a shake.</span></span>
          </h2>

          <div className="mt-14 grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
            <div className="bn-stage">
              <Stage fill={fill} setFill={setFill} active={active} setActive={setActive} />
            </div>
            <div className="bn-rows">
              <TopicRows active={active} setActive={setActive} fill={fill} />
            </div>
          </div>
        </div>
      </div>

      {/* Marquee band */}
      <div aria-hidden="true" className="relative -my-2 -rotate-2 overflow-hidden bg-[#f8edda] py-4 text-[#21130f]">
        <div className="bn-marq-1 flex w-max whitespace-nowrap">
          {[0, 1].map((k) => (
            <span key={k} className="pr-10 text-5xl font-black tracking-tight md:text-7xl">
              {Array.from({ length: 3 }).map((_, i) => (
                <span key={i}>{PROTEIN_G} g protein ✦ Double chocolate ✦ {VOLUME_ML} ml ✦ Ready to drink ✦ </span>
              ))}
            </span>
          ))}
        </div>
        <div className="bn-marq-2 mt-1 flex w-max whitespace-nowrap">
          {[0, 1].map((k) => (
            <span key={k} className="pr-10 text-5xl font-black tracking-tight md:text-7xl" style={outlineDark}>
              {Array.from({ length: 3 }).map((_, i) => (
                <span key={i}>Protein. Pure energy. ✦ Protein. Pure energy. ✦ </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* Part 2: planner */}
      <Planner />
    </section>
  );
}