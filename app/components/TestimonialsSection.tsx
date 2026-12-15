"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Avoids the "useLayoutEffect does nothing on the server" warning
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const testimonials = [
  {
    name: "Alex Morgan",
    role: "Fitness Enthusiast",
    quote: "Finally, a protein shake that tastes like an actual chocolate treat.",
  },
  {
    name: "Sarah Wilson",
    role: "Gym Trainer",
    quote: "Great chocolate flavour, convenient after workouts, and easy to enjoy.",
  },
  {
    name: "Daniel Thomas",
    role: "Daily Protein User",
    quote: "My favourite part of the day is enjoying this rich chocolate shake.",
  },
];

const AUTOPLAY_SECONDS = 7;
const GLOW_POSITIONS = [
  { x: -140, y: -30 },
  { x: 160, y: 70 },
  { x: -10, y: 150 },
];
const PARTICLE_COUNT = 10;

const initials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("");

export default function TestimonialsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const [active, setActive] = useState(0); // which card is selected (drives progress bar)
  const [shown, setShown] = useState(0); // which quote is on screen (changes after the exit animation)

  const activeRef = useRef(0);
  const lastShown = useRef(0);
  const reduced = useRef(false);
  const progress = useRef<gsap.core.Tween | null>(null);
  const inView = useRef(false);
  const hovered = useRef(false);
  const swipeStart = useRef<number | null>(null);
  const goRef = useRef<(i: number) => void>(() => {});

  const total = testimonials.length;
  const current = testimonials[shown];

  /* ---------------- Change testimonial ---------------- */
  const go = (raw: number) => {
    const next = (raw + total) % total;
    if (next === activeRef.current) return;
    activeRef.current = next;
    setActive(next);

    const section = sectionRef.current;
    if (reduced.current || !section) {
      setShown(next);
      return;
    }

    // Exit: words slide up out of their masks, then swap the content
    const targets = section.querySelectorAll(".t-word, .t-meta, .t-star, .t-mark");
    gsap.to(targets, {
      yPercent: (_i, el) => (el.classList.contains("t-word") ? -110 : 0),
      autoAlpha: 0,
      scale: (_i, el) => (el.classList.contains("t-star") ? 0 : 1),
      stagger: 0.015,
      duration: 0.35,
      ease: "power2.in",
      overwrite: true,
      onComplete: () => setShown(next),
    });
  };
  goRef.current = go;

  /* ---------------- Enter animation after content swaps ---------------- */
  useIsoLayoutEffect(() => {
    if (shown === lastShown.current) return; // ignore first mount (the scroll intro handles it)
    lastShown.current = shown;
    const section = sectionRef.current;
    if (!section || reduced.current) return;

    gsap.fromTo(
      section.querySelectorAll(".t-word"),
      { yPercent: 110, autoAlpha: 1 },
      { yPercent: 0, stagger: 0.025, duration: 0.7, ease: "power3.out", overwrite: true }
    );
    gsap.fromTo(
      section.querySelectorAll(".t-meta"),
      { y: 16, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.6, delay: 0.15, ease: "power3.out", overwrite: true }
    );
    gsap.fromTo(
      section.querySelectorAll(".t-star"),
      { scale: 0, rotation: -90, autoAlpha: 1 },
      { scale: 1, rotation: 0, stagger: 0.06, duration: 0.5, ease: "back.out(2)", overwrite: true }
    );
    gsap.fromTo(
      section.querySelectorAll(".t-mark"),
      { scale: 0.6, rotation: -12, autoAlpha: 0 },
      { scale: 1, rotation: 0, autoAlpha: 1, duration: 0.8, ease: "back.out(1.6)", overwrite: true }
    );
  }, [shown]);

  /* ---------------- Autoplay progress (one bar per card) ---------------- */
  const syncPlay = () => {
    const t = progress.current;
    if (!t) return;
    if (inView.current && !hovered.current) t.play();
    else t.pause();
  };

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    progress.current?.kill();
    gsap.set(section.querySelectorAll(".t-progress"), { scaleX: 0 });

    // Glow drifts to a new spot for each testimonial
    const pos = GLOW_POSITIONS[active % GLOW_POSITIONS.length];
    if (!reduced.current) gsap.to(".t-glow", { x: pos.x, y: pos.y, duration: 1.6, ease: "power3.out" });

    if (reduced.current) return;
    const bar = section.querySelector(`[data-progress="${active}"]`);
    if (!bar) return;

    progress.current = gsap.fromTo(
      bar,
      { scaleX: 0 },
      {
        scaleX: 1,
        duration: AUTOPLAY_SECONDS,
        ease: "none",
        onComplete: () => goRef.current(activeRef.current + 1),
      }
    );
    syncPlay();

    return () => {
      progress.current?.kill();
    };
  }, [active]);

  /* ---------------- Scroll intro + ambient ---------------- */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Pause autoplay while the section is off-screen
    const st = ScrollTrigger.create({
      trigger: section,
      start: "top 80%",
      end: "bottom 20%",
      onToggle: (self) => {
        inView.current = self.isActive;
        syncPlay();
      },
      onRefresh: (self) => {
        inView.current = self.isActive;
        syncPlay();
      },
    });

    const mm = gsap.matchMedia();
    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        gsap
          .timeline({
            defaults: { ease: "power3.out" },
            scrollTrigger: { trigger: section, start: "top 70%", once: true },
          })
          .from(".t-label", { y: 20, autoAlpha: 0, duration: 0.6 })
          .from(".t-head-word", { yPercent: 110, stagger: 0.08, duration: 0.8 }, "-=0.3")
          .from(".t-controls", { y: 20, autoAlpha: 0, duration: 0.6 }, "<")
          .from(".t-panel", { y: 60, autoAlpha: 0, scale: 0.97, duration: 0.9 }, "-=0.5")
          .from(".t-mark", { scale: 0.6, rotation: -12, autoAlpha: 0, duration: 0.8, ease: "back.out(1.6)" }, "-=0.6")
          .from(".t-star", { scale: 0, rotation: -90, stagger: 0.07, duration: 0.5, ease: "back.out(2)" }, "-=0.5")
          .from(".t-word", { yPercent: 110, stagger: 0.025, duration: 0.8 }, "-=0.4")
          .from(".t-meta", { y: 16, autoAlpha: 0, duration: 0.6 }, "-=0.5")
          .from(".t-card", { x: 60, autoAlpha: 0, stagger: 0.12, duration: 0.7 }, "-=0.9");

        // Cocoa dust
        gsap.utils.toArray<HTMLElement>(".t-particle").forEach((p, i) => {
          const dur = 7 + ((i * 7) % 6);
          const delay = -(i * 1.1);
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
            { keyframes: { opacity: [0, 0.6, 0] }, duration: dur, delay, repeat: -1, ease: "none" }
          );
        });
      },
      section
    );

    return () => {
      st.kill();
      mm.revert();
    };
  }, []);

  /* ---------------- Pointer helpers ---------------- */
  const onPanelMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(activeRef.current + 1);
    if (e.key === "ArrowLeft") go(activeRef.current - 1);
  };

  const words = current.quote.split(" ");

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-[#21130f] px-6 py-24 text-[#f8edda] md:px-16 md:py-36"
    >
      {/* Drifting glow */}
      <div className="pointer-events-none absolute inset-0 flex items-start justify-center pt-24" aria-hidden="true">
        <div className="t-glow h-[520px] w-[520px] rounded-full bg-[#a45d35]/20 blur-[140px]" />
      </div>

      {/* Cocoa dust */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
          <span
            key={i}
            className="t-particle absolute rounded-full bg-[#d4a477]"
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

      <div className="relative mx-auto max-w-6xl">
        {/* Header */}
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="t-label text-sm uppercase tracking-[0.3em] text-[#d9a66b]">Real stories. Real results.</p>
            <h2 aria-label="Loved by chocolate lovers." className="mt-5 text-4xl font-black tracking-tight md:text-6xl">
              {"Loved by chocolate lovers.".split(" ").map((w, i) => (
                <span key={i} className="inline-block overflow-hidden py-[0.08em] align-bottom" aria-hidden="true">
                  <span className="t-head-word inline-block">{w}&nbsp;</span>
                </span>
              ))}
            </h2>
          </div>

          <div className="t-controls flex items-center gap-5">
            <p className="text-sm tabular-nums text-[#c5a991]" aria-live="off">
              {String(active + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </p>
            <button
              type="button"
              onClick={() => go(activeRef.current - 1)}
              aria-label="Previous testimonial"
              className="grid h-12 w-12 place-items-center rounded-full border border-[#d9a66b] text-[#d9a66b] transition hover:bg-[#d9a66b] hover:text-[#21130f]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => go(activeRef.current + 1)}
              aria-label="Next testimonial"
              className="grid h-12 w-12 place-items-center rounded-full bg-[#d9a66b] text-[#21130f] transition hover:bg-[#f8edda]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>

        {/* Stage */}
        <div
          className="mt-14 grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-14"
          onPointerEnter={() => {
            hovered.current = true;
            syncPlay();
          }}
          onPointerLeave={() => {
            hovered.current = false;
            syncPlay();
          }}
          onFocus={() => {
            hovered.current = true;
            syncPlay();
          }}
          onBlur={() => {
            hovered.current = false;
            syncPlay();
          }}
        >
          {/* Quote panel (also swipeable and keyboard-navigable) */}
          <div
            ref={panelRef}
            tabIndex={0}
            onKeyDown={onKeyDown}
            onPointerMove={onPanelMove}
            onPointerDown={(e) => (swipeStart.current = e.clientX)}
            onPointerUp={(e) => {
              if (swipeStart.current === null) return;
              const dx = e.clientX - swipeStart.current;
              swipeStart.current = null;
              if (Math.abs(dx) > 50) go(activeRef.current + (dx < 0 ? 1 : -1));
            }}
            aria-live="polite"
            className="t-panel group relative min-h-[340px] touch-pan-y overflow-hidden rounded-3xl border border-[#8b6347]/40 bg-[#2a1810]/70 p-8 outline-none focus-visible:ring-2 focus-visible:ring-[#d9a66b] md:p-12"
          >
            {/* Cursor spotlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              style={{
                background:
                  "radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), rgba(201,139,85,0.16), transparent 60%)",
              }}
            />

            {/* Giant quote mark */}
            <span
              aria-hidden="true"
              className="t-mark pointer-events-none absolute -top-6 right-6 select-none text-[12rem] font-black leading-none md:text-[16rem]"
              style={{ color: "transparent", WebkitTextStroke: "2px rgba(217,166,107,0.45)" }}
            >
              “
            </span>

            <div className="relative">
              <p className="flex gap-1 text-2xl text-[#d9a66b]" aria-label="5 out of 5 stars">
                {[0, 1, 2, 3, 4].map((s) => (
                  <span key={s} className="t-star inline-block" aria-hidden="true">
                    ★
                  </span>
                ))}
              </p>

              <blockquote className="mt-8 max-w-3xl text-2xl font-semibold leading-snug md:text-4xl">
                <span className="sr-only">{current.quote}</span>
                <span aria-hidden="true">
                  {words.map((w, i) => (
                    <span key={`${shown}-${i}`}>
                      <span className="inline-block overflow-hidden py-[0.1em] align-bottom">
                        <span className="t-word inline-block">{w}</span>
                      </span>{" "}
                    </span>
                  ))}
                </span>
              </blockquote>

              <div className="t-meta mt-10 flex items-center gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-[#d9a66b] to-[#8b4a26] text-sm font-black text-[#21130f]">
                  {initials(current.name)}
                </span>
                <div>
                  <p className="text-lg font-semibold">{current.name}</p>
                  <p className="text-sm text-[#c5a991]">{current.role}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Selector cards with autoplay progress */}
          <div className="flex flex-col gap-4" role="tablist" aria-label="Choose a testimonial">
            {testimonials.map((t, i) => {
              const isActive = i === active;
              return (
                <button
                  key={t.name}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => go(i)}
                  className={`t-card relative flex items-center gap-4 overflow-hidden rounded-2xl border p-5 text-left transition-all duration-500 ${
                    isActive
                      ? "border-[#d9a66b]/70 bg-[#d9a66b]/10 lg:translate-x-2"
                      : "border-[#8b6347]/30 opacity-70 hover:opacity-100"
                  }`}
                >
                  <span
                    className={`grid h-12 w-12 shrink-0 place-items-center rounded-full text-sm font-black transition-colors duration-500 ${
                      isActive
                        ? "bg-gradient-to-br from-[#d9a66b] to-[#8b4a26] text-[#21130f]"
                        : "bg-[#f8edda]/10 text-[#d9a66b]"
                    }`}
                  >
                    {initials(t.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{t.name}</span>
                    <span className="block truncate text-sm text-[#c5a991]">{t.role}</span>
                  </span>

                  <span
                    data-progress={i}
                    aria-hidden="true"
                    className="t-progress absolute bottom-0 left-0 h-[2px] w-full origin-left bg-[#d9a66b]"
                    style={{ transform: "scaleX(0)" }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}