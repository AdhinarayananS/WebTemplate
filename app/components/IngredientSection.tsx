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
          .to(".ing-item", { rotation: "+=300", scale: 0.25, duration: 1.8, ease: "power2.in" }, "converge")
          .to(".blend-glow", { scale: 1.7, autoAlpha: 1, duration: 1.8, ease: "power2.in" }, "converge")
          .to(".ing-label", { autoAlpha: 0, y: -20, duration: 0.4 }, "converge")
          .to(
            ".ing-char",
            { yPercent: -115, autoAlpha: 0, stagger: 0.03, duration: 0.6, ease: "power2.in" },
            "converge+=0.5"
          )
          .to(".ing-item", { autoAlpha: 0, duration: 0.3, ease: "none" }, "converge+=1.5")

          // Scene 3: shockwave, then the product bursts out
          .addLabel("burst", "converge+=1.8")
          .fromTo(".blend-ring", { scale: 0, autoAlpha: 0.9 }, { scale: 5, autoAlpha: 0, duration: 1, ease: "power2.out" }, "burst")
          .fromTo(".blend-flash", { autoAlpha: 0 }, { autoAlpha: 0.5, duration: 0.15, yoyo: true, repeat: 1, ease: "none" }, "burst")
          .from(
            ".shake-product",
            { scale: 0.4, y: 140, rotation: -12, autoAlpha: 0, duration: 1.2, ease: "back.out(1.5)" },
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

      {/* Shockwave + flash at the moment of blending */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <div className="blend-ring h-[28vh] w-[28vh] rounded-full border-2 border-[#d4a477] opacity-0" />
      </div>
      <div className="blend-flash pointer-events-none absolute inset-0 z-[25] bg-[#f8edda] opacity-0" aria-hidden="true" />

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

      {/* Progress */}
      <div className="absolute bottom-8 z-30 flex w-48 flex-col items-center gap-3">
        <p className="text-xs uppercase tracking-[0.3em] text-[#c98b55]">The perfect blend</p>
        <div className="h-px w-full bg-[#c98b55]/25">
          <div className="progress-bar h-full origin-left bg-[#c98b55]" />
        </div>
      </div>
    </section>
  );
}