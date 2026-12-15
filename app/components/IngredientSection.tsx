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

/* Lightning bolts. Coordinates are in a 1000 x 1000 box; every bolt ends at
   the centre (500, 500) where the ingredients blend. Extra "M..." segments are
   small branches/forks.
   groups: a = first zap, b = second zap, c = aftershock */
const BOLTS = [
  { group: "a", d: "M180,-20 L262,118 L214,158 L322,298 L288,330 L402,430 L378,456 L500,500 M262,118 L330,150 L318,196" },
  { group: "a", d: "M820,-20 L738,112 L786,152 L690,292 L722,322 L608,430 L632,456 L500,500 M786,152 L720,205 L735,250" },
  { group: "b", d: "M-20,380 L112,412 L98,442 L242,472 L226,502 L372,490 L358,516 L500,500" },
  { group: "b", d: "M1020,620 L888,592 L902,560 L760,542 L776,514 L640,522 L652,494 L500,500" },
  { group: "b", d: "M500,-20 L468,120 L524,200 L458,322 L512,402 L484,456 L500,500 M524,200 L590,240 L585,290" },
  { group: "c", d: "M300,1020 L362,880 L330,848 L422,720 L394,690 L470,590 L500,500" },
  { group: "c", d: "M720,1020 L660,890 L694,860 L600,730 L628,700 L540,600 L500,500" },
] as const;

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

        /* ---------------- Thunder setup ---------------- */

        // Prepare every bolt path for a "draw on" stroke animation
        gsap.utils.toArray<SVGGeometryElement>(".bolt-path").forEach((p) => {
          const len = p.getTotalLength();
          p.style.strokeDasharray = `${len}`;
          p.style.strokeDashoffset = `${len}`;
          p.dataset.len = String(len);
        });
        gsap.set(".bolt-path", { autoAlpha: 0 });
        gsap.set(".thunder-flash", { autoAlpha: 0 });

        /* One lightning strike = bolts draw in, screen flickers white,
           the content shakes, then everything fades out.
           These are TIME-based mini timelines (not scrubbed), so the flash
           and flicker stay crisp no matter how fast the user scrolls.
           The scroll timeline just triggers them at the right moment. */
        const makeStrike = (selector: string, peak: number, amp: number) => {
          const s = gsap.timeline({ paused: true });

          s.fromTo(
            selector,
            {
              strokeDashoffset: (_i: number, el: Element) => Number((el as SVGElement).dataset.len),
              autoAlpha: 1,
            },
            { strokeDashoffset: 0, duration: 0.14, ease: "none", immediateRender: false },
            0
          )
            // flicker: bright, dim, bright, fade
            .fromTo(
              ".thunder-flash",
              { autoAlpha: 0 },
              { autoAlpha: peak, duration: 0.04, ease: "none", immediateRender: false },
              0.06
            )
            .to(".thunder-flash", { autoAlpha: peak * 0.15, duration: 0.06, ease: "none" }, 0.1)
            .to(".thunder-flash", { autoAlpha: peak * 0.85, duration: 0.04, ease: "none" }, 0.16)
            .to(".thunder-flash", { autoAlpha: 0, duration: 0.5, ease: "power2.out" }, 0.2)
            // jolt the whole scene
            .to(
              ".thunder-shake",
              {
                keyframes: {
                  x: [0, -amp, amp, -amp * 0.7, amp * 0.5, 0],
                  y: [0, amp * 0.5, -amp * 0.8, amp * 0.5, -amp * 0.3, 0],
                },
                duration: 0.4,
                ease: "none",
              },
              0.08
            )
            // bolts fade away
            .to(selector, { autoAlpha: 0, duration: 0.4, ease: "power2.in" }, 0.28);

          return s;
        };

        const zapA = makeStrike(".bolt-a", 0.4, 5); // first crackle
        const zapB = makeStrike(".bolt-b", 0.55, 7); // stronger
        const zapBig = makeStrike(".bolt-path", 0.95, 14); // the big one at the burst
        const zapAfter = makeStrike(".bolt-c", 0.35, 6); // aftershock
        const zapExit = makeStrike(".bolt-b", 0.45, 6); // last flash as we hand off to the next section

        const fire = (s: gsap.core.Timeline) => () => {
          s.restart();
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
          .to(".ing-item", { rotation: "+=300", scale: 0.25, duration: 1.8, ease: "power2.in" }, "converge")
          .to(".blend-glow", { scale: 1.7, autoAlpha: 1, duration: 1.8, ease: "power2.in" }, "converge")
          // ingredients charge up with electricity as they get closer
          .to(
            ".ing-img",
            {
              filter: "drop-shadow(0 0 16px rgba(255,214,140,0.95)) brightness(1.5)",
              duration: 1.1,
              ease: "power2.in",
            },
            "converge+=0.6"
          )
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

        // ===== THUNDER: triggered by the scroll position =====
        tl.call(fire(zapA), undefined, "converge+=0.55")
          .call(fire(zapB), undefined, "converge+=1.05")
          .call(fire(zapBig), undefined, "burst")
          .call(fire(zapAfter), undefined, "burst+=0.55")
          .call(fire(zapExit), undefined, "burst+=2.5");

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

      {/* Shockwave at the moment of blending */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <div className="blend-ring h-[28vh] w-[28vh] rounded-full border-2 border-[#d4a477] opacity-0" />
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

      {/* Everything inside this wrapper shakes when lightning strikes */}
      <div className="thunder-shake absolute inset-0 z-30">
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
        <div className="ing-intro absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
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
      </div>

      {/* Lightning bolts (all converge on the centre) */}
      <svg
        className="thunder-bolts pointer-events-none absolute inset-0 z-[35] h-full w-full"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <filter id="bolt-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>

        {BOLTS.map((b, i) => (
          <g key={i}>
            {/* soft glow */}
            <path
              d={b.d}
              className={`bolt-path bolt-${b.group}`}
              fill="none"
              stroke="#ffb35c"
              strokeWidth="16"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#bolt-blur)"
              style={{ opacity: 0 }}
            />
            {/* bright core */}
            <path
              d={b.d}
              className={`bolt-path bolt-${b.group}`}
              fill="none"
              stroke="#fff6e0"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ opacity: 0 }}
            />
          </g>
        ))}
      </svg>

      {/* Full-screen lightning flash (brightest at the centre) */}
      <div
        className="thunder-flash pointer-events-none absolute inset-0 z-40 opacity-0"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(255,246,224,0.98) 0%, rgba(255,214,150,0.55) 40%, rgba(255,214,150,0.12) 75%, rgba(255,214,150,0) 100%)",
        }}
        aria-hidden="true"
      />

      {/* Progress */}
      <div className="absolute bottom-8 z-40 flex w-48 flex-col items-center gap-3">
        <p className="text-xs uppercase tracking-[0.3em] text-[#c98b55]">The perfect blend</p>
        <div className="h-px w-full bg-[#c98b55]/25">
          <div className="progress-bar h-full origin-left bg-[#c98b55]" />
        </div>
      </div>
    </section>
  );
}