"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import MagneticButton from "./MagneticButton";

gsap.registerPlugin(ScrollTrigger);

type Ingredient = {
  src: string;
  className: string;
  depth: number; // mouse parallax strength (px)
  floatY: number;
  floatRot: number;
  floatDur: number;
  layer: "back" | "front";
  spread?: boolean; // hovering this piece scatters flakes
};

const INGREDIENTS: Ingredient[] = [
  {
    src: "/images/ingredients/chocolate.png",
    className: "top-[16%] left-[2%] w-36 md:w-56 lg:w-72",
    depth: 35, floatY: -25, floatRot: 15, floatDur: 2.5, layer: "back",
  },
  {
    src: "/images/ingredients/cocoa-beans.png",
    className: "bottom-[24%] left-[24%] w-24 md:w-32 lg:w-36",
    depth: 28, floatY: 30, floatRot: -12, floatDur: 3, layer: "back",
  },
  {
    src: "/images/ingredients/oats.png",
    className: "top-[10%] right-[2%] w-28 md:w-40 lg:w-52",
    depth: 40, floatY: -20, floatRot: 10, floatDur: 2.8, layer: "back", spread: true,
  },
  // Small blurred pieces for depth of field
  {
    src: "/images/ingredients/chocolate.png",
    className: "bottom-[30%] right-[20%] w-14 lg:w-24 blur-[3px] opacity-70",
    depth: 100, floatY: 20, floatRot: -18, floatDur: 3.4, layer: "front",
  },
  {
    src: "/images/ingredients/oats.png",
    className: "top-[48%] left-[14%] w-10 lg:w-14 blur-[3px] opacity-60",
    depth: 110, floatY: -18, floatRot: 20, floatDur: 3.8, layer: "front",
  },
];

const MARQUEE_WORDS = ["Real cocoa", "Whole oats", "Dark chocolate", "Great taste"];
const PARTICLE_COUNT = 18;

function SplitLine({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`hero-line block overflow-hidden py-[0.06em] ${className}`} aria-hidden="true">
      {text.split("").map((char, i) => (
        <span key={i} className="hero-char inline-block will-change-transform">
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </span>
  );
}

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const burstRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const mm = gsap.matchMedia();

    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        /* ------------------------------------------------------------------
         * 1. Intro timeline
         * ---------------------------------------------------------------- */
        const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

        tl.from(".hero-glow", { autoAlpha: 0, duration: 1.8, ease: "power2.out" })
          .from(".hero-ring", { scale: 0.4, autoAlpha: 0, rotation: -120, duration: 1.8, ease: "power3.out" }, "<")
          .from(".hero-label", { y: 30, autoAlpha: 0, duration: 0.8 }, "-=1.4")
          .from(
            ".hero-char",
            { yPercent: 115, rotate: 7, autoAlpha: 0, stagger: 0.045, duration: 1.1 },
            "-=0.9"
          )
          // Let letters hop above their line later (hover effect) without being clipped
          .set(".hero-line", { overflow: "visible" })
          .from(
            ".hero-product",
            { yPercent: 35, scale: 0.5, rotation: -10, autoAlpha: 0, duration: 1.5, ease: "back.out(1.4)" },
            "-=0.9"
          )
          .from(
            ".ingredient",
            { scale: 0, autoAlpha: 0, rotation: -120, stagger: 0.14, duration: 1.2, ease: "elastic.out(1, 0.6)" },
            "-=1.1"
          )
          .from(".hero-description", { y: 25, autoAlpha: 0, duration: 0.8 }, "-=0.8")
          .from(".hero-cta", { y: 25, scale: 0.9, autoAlpha: 0, duration: 0.8 }, "-=0.6")
          .from(".hero-marquee", { yPercent: 100, duration: 0.9 }, "-=0.8");

        /* ------------------------------------------------------------------
         * 2. Ambient loops
         * ---------------------------------------------------------------- */
        // Glow breathing
        gsap.to(".hero-glow-pulse", {
          scale: 1.2,
          opacity: 0.75,
          duration: 3.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        // Slow spinning text ring
        gsap.to(".ring-spin", { rotation: 360, duration: 28, repeat: -1, ease: "none" });

        // Ingredient float
        gsap.utils.toArray<HTMLElement>(".ingredient-img").forEach((el) => {
          gsap.to(el, {
            y: Number(el.dataset.y),
            rotation: Number(el.dataset.rot),
            duration: Number(el.dataset.dur),
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          });
        });

        // Product bob + shadow breathing (in sync)
        gsap.set(".product-tilt", { transformPerspective: 900 });
        gsap.to(".product-tilt", { y: -16, duration: 2.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
        gsap.to(".product-shadow", {
          scaleX: 0.75,
          opacity: 0.25,
          duration: 2.6,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        // Cocoa dust particles drifting upward
        gsap.utils.toArray<HTMLElement>(".particle").forEach((p, i) => {
          const dur = 6 + ((i * 7) % 6);
          const delay = -(i * 0.9);
          gsap.fromTo(
            p,
            { y: 0, x: 0 },
            {
              y: -(220 + ((i * 47) % 280)),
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
            {
              keyframes: { opacity: [0, 0.7, 0] },
              duration: dur,
              delay,
              repeat: -1,
              ease: "none",
            }
          );
        });

        // Marquee
        gsap.to(".marquee-track", { xPercent: -50, duration: 28, repeat: -1, ease: "none" });

        /* ------------------------------------------------------------------
         * 3. Mouse parallax + product tilt (fine pointers only)
         * ---------------------------------------------------------------- */
        const cleanups: Array<() => void> = [];

        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          const depthEls = gsap.utils.toArray<HTMLElement>("[data-depth]", hero).map((el) => ({
            depth: Number(el.dataset.depth),
            qx: gsap.quickTo(el, "x", { duration: 1, ease: "power3" }),
            qy: gsap.quickTo(el, "y", { duration: 1, ease: "power3" }),
          }));

          const tiltEl = hero.querySelector<HTMLElement>(".product-tilt")!;
          const tiltX = gsap.quickTo(tiltEl, "rotationX", { duration: 0.9, ease: "power3" });
          const tiltY = gsap.quickTo(tiltEl, "rotationY", { duration: 0.9, ease: "power3" });

          const glowEl = hero.querySelector<HTMLElement>(".hero-glow-follow")!;
          const glowX = gsap.quickTo(glowEl, "x", { duration: 1.4, ease: "power3" });
          const glowY = gsap.quickTo(glowEl, "y", { duration: 1.4, ease: "power3" });

          const onMove = (e: PointerEvent) => {
            const r = hero.getBoundingClientRect();
            const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
            const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
            depthEls.forEach(({ depth, qx, qy }) => {
              qx(nx * depth);
              qy(ny * depth);
            });
            tiltY(nx * 14);
            tiltX(-ny * 10);
            glowX(nx * 140);
            glowY(ny * 140);
          };

          const onLeave = () => {
            depthEls.forEach(({ qx, qy }) => {
              qx(0);
              qy(0);
            });
            tiltX(0);
            tiltY(0);
            glowX(0);
            glowY(0);
          };

          hero.addEventListener("pointermove", onMove);
          hero.addEventListener("pointerleave", onLeave);
          cleanups.push(() => {
            hero.removeEventListener("pointermove", onMove);
            hero.removeEventListener("pointerleave", onLeave);
          });
        }

        /* ------------------------------------------------------------------
         * 4. Scroll-scrubbed exit
         * ---------------------------------------------------------------- */
        gsap
          .timeline({
            scrollTrigger: {
              trigger: hero,
              start: "top top",
              end: "bottom top",
              scrub: 0.8,
            },
          })
          .to(".product-scroll", { yPercent: -14, scale: 1.15, ease: "none" }, 0)
          .to(".hero-line-1", { xPercent: -10, ease: "none" }, 0)
          .to(".hero-line-2", { xPercent: 10, ease: "none" }, 0)
          .to(".hero-copy", { y: -50, autoAlpha: 0, ease: "none" }, 0)
          .to(".layer-back", { y: 140, ease: "none" }, 0)
          .to(".layer-front", { y: 340, ease: "none" }, 0)
          .to(".hero-glow-wrap", { scale: 1.6, autoAlpha: 0, ease: "none" }, 0);

        return () => cleanups.forEach((fn) => fn());
      },
      hero
    );

    return () => mm.revert();
  }, []);

  // Letters hop when hovered
  const handleTitleHover = (e: React.PointerEvent<HTMLHeadingElement>) => {
    const target = e.target as HTMLElement;
    if (!target.classList.contains("hero-char")) return;
    gsap.to(target, {
      y: -18,
      rotation: (Math.random() - 0.5) * 14,
      duration: 0.22,
      ease: "power2.out",
      yoyo: true,
      repeat: 1,
      overwrite: "auto",
    });
  };

  // Hovering the oats (once per hover): squash the pile and scatter oat flakes that fly out and fall
  const spreadOats = (e: React.PointerEvent<HTMLDivElement>) => {
    const hero = heroRef.current;
    const layer = burstRef.current;
    if (!hero || !layer) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // One spread per hover: ignore re-entries until the flakes have settled
    if (busy.current) return;
    busy.current = true;
    gsap.delayedCall(2.4, () => {
      busy.current = false;
    });

    const box = e.currentTarget.getBoundingClientRect();
    const base = hero.getBoundingClientRect();
    const cx = box.left - base.left + box.width / 2;
    const top = box.top - base.top;
    const inward = cx > base.width / 2 ? -1 : 1; // fly mostly toward the page centre

    const body = e.currentTarget.querySelector(".ingredient");
    if (body) {
      gsap
        .timeline()
        .to(body, { scaleX: 1.2, scaleY: 0.9, duration: 0.15, ease: "power2.out", overwrite: "auto" })
        .to(body, { scaleX: 1, scaleY: 1, duration: 0.9, ease: "back.out(2)" });
    }

    for (let i = 0; i < 32; i++) {
      const w = 9 + Math.random() * 10;
      const flake = document.createElement("span");
      Object.assign(flake.style, {
        position: "absolute",
        left: `${cx + (Math.random() - 0.5) * box.width * 0.5}px`,
        top: `${top + box.height * (0.15 + Math.random() * 0.7)}px`,
        width: `${w}px`,
        height: `${w * (0.55 + Math.random() * 0.15)}px`,
        borderRadius: "50%",
        background: "radial-gradient(ellipse at 35% 30%, #f6e8c3 0%, #e2c88f 60%, #b99557 100%)",
        boxShadow: "0 1px 2px rgba(0,0,0,0.35)",
        pointerEvents: "none",
      });
      layer.appendChild(flake);

      const dir = Math.random() < 0.72 ? inward : -inward;
      const dx = dir * (60 + Math.random() * 230);
      const rise = 30 + Math.random() * 130;

      gsap.set(flake, { rotation: Math.random() * 360, scale: 0.4 });
      gsap
        .timeline({ onComplete: () => flake.remove() })
        .to(flake, {
          x: dx,
          y: -rise,
          rotation: `+=${dir * (180 + Math.random() * 360)}`,
          scale: 1,
          duration: 0.5 + Math.random() * 0.3,
          ease: "power3.out",
        })
        .to(flake, {
          x: `+=${dir * (20 + Math.random() * 60)}`,
          y: `+=${rise + 160 + Math.random() * 220}`,
          rotation: `+=${dir * (120 + Math.random() * 240)}`,
          opacity: 0,
          duration: 1.1 + Math.random() * 0.8,
          ease: "power1.in",
        });
    }
  };

  const renderIngredient = (item: Ingredient, i: number) => (
    <div
      key={`${item.layer}-${i}`}
      data-depth={item.depth}
      className={`absolute ${item.className}${item.spread ? " pointer-events-auto" : ""}`}
      {...(item.spread ? { onPointerEnter: spreadOats } : {})}
    >
      <div className="ingredient">
        <img
          src={item.src}
          alt=""
          data-y={item.floatY}
          data-rot={item.floatRot}
          data-dur={item.floatDur}
          className="ingredient-img w-full object-contain"
        />
      </div>
    </div>
  );

  return (
    <section
      ref={heroRef}
      className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-[#21130f] px-6 pb-20 pt-24 text-[#f8edda] lg:h-[100svh] lg:min-h-[600px] lg:pb-14 lg:pt-20"
    >
      {/* Background glow: scroll wrapper > mouse follow > fade-in > breathing */}
      <div className="hero-glow-wrap pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="hero-glow-follow">
          <div className="hero-glow">
            <div className="hero-glow-pulse h-[520px] w-[520px] rounded-full bg-[#713d26]/35 blur-[130px] md:h-[680px] md:w-[680px]" />
          </div>
        </div>
      </div>

      {/* Cocoa dust */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
          <span
            key={i}
            className="particle absolute rounded-full bg-[#d4a477]"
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

      {/* Back ingredients */}
      <div className="layer-back pointer-events-none absolute inset-0">
        {INGREDIENTS.filter((x) => x.layer === "back").map(renderIngredient)}
      </div>

      {/* Hero content (sized from viewport height so it always fits one screen) */}
      <div className="relative z-10 flex max-w-5xl flex-col items-center text-center">
        <p className="hero-label mb-3 text-[11px] uppercase tracking-[0.4em] text-[#d4a477] md:mb-5 md:text-xs">
          Premium Nutrition · Pure Energy
        </p>

        <h1
          aria-label="Fuel your potential."
          onPointerOver={handleTitleHover}
          className="relative z-20 font-black leading-[0.9] tracking-[-0.06em]"
          style={{ fontSize: "clamp(2.75rem, min(11vw, 13vh), 8.5rem)" }}
        >
          <SplitLine text="FUEL YOUR" className="hero-line-1" />
          <SplitLine text="POTENTIAL." className="hero-line-2 text-[#c98b55]" />
        </h1>

        {/* Product: only the splash tips tuck behind the headline */}
        <div className="product-scroll relative z-10 -mt-[8vh] w-fit">
          {/* Spinning text ring, larger than the product so the text stays readable */}
          <div
            className="hero-ring pointer-events-none absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            <div
              className="ring-spin shrink-0 opacity-60"
              style={{ width: "clamp(340px, 70vh, 820px)", height: "clamp(340px, 70vh, 820px)" }}
            >
              <svg viewBox="0 0 300 300" className="h-full w-full">
                <defs>
                  <path
                    id="hero-ring-path"
                    d="M150,150 m-120,0 a120,120 0 1,1 240,0 a120,120 0 1,1 -240,0"
                  />
                </defs>
                <circle cx="150" cy="150" r="104" fill="none" stroke="#d4a477" strokeOpacity="0.25" strokeDasharray="2 6" />
                <text fill="#d4a477" fontSize="13" fontWeight="700" letterSpacing="3">
                  <textPath href="#hero-ring-path" textLength="745" lengthAdjust="spacing">
                    PURE ENERGY ✦ REAL COCOA ✦ SLOW OATS ✦ GREAT TASTE ✦
                  </textPath>
                </text>
              </svg>
            </div>
          </div>

          <div className="hero-product relative flex justify-center">
            <div className="product-tilt relative">
              <img
                src="/images/products/protein-shake.png"
                alt="Chocolate protein shake"
                className="w-auto object-contain drop-shadow-[0_25px_45px_rgba(0,0,0,0.5)]"
                style={{ height: "clamp(300px, 56vh, 720px)" }}
              />
            </div>
            <div className="product-shadow pointer-events-none absolute -bottom-3 left-1/2 h-5 w-40 -translate-x-1/2 rounded-full bg-black/50 blur-xl md:w-52" />
          </div>
        </div>
      </div>

      {/* Copy: flanks the product on desktop, stacks below it on mobile */}
      <div className="hero-copy relative z-30 mt-10 flex flex-col items-center gap-6 text-center lg:absolute lg:inset-x-0 lg:bottom-[5.5rem] lg:mt-0 lg:flex-row lg:items-end lg:justify-between lg:px-[6%] lg:text-left">
        <p className="hero-description max-w-xs text-sm text-[#d6c3b1] md:text-base lg:max-w-[260px]">
          Great taste meets powerful nutrition. Discover a better way to fuel your everyday performance.
        </p>
        <div className="hero-cta">
          <MagneticButton href="#product">Discover the Shake →</MagneticButton>
        </div>
      </div>

      {/* Front (blurred) ingredients, drawn over the content */}
      <div className="layer-front pointer-events-none absolute inset-0 z-20">
        {INGREDIENTS.filter((x) => x.layer === "front").map(renderIngredient)}
      </div>

      {/* Oat flakes thrown by hovering the oats */}
      <div ref={burstRef} className="pointer-events-none absolute inset-0 z-[25] overflow-hidden" aria-hidden="true" />

      {/* Marquee */}
      <div className="hero-marquee absolute inset-x-0 bottom-0 z-20 overflow-hidden border-t border-[#f8edda]/10 bg-[#21130f]/70 py-3 backdrop-blur-sm">
        <div className="marquee-track flex w-max whitespace-nowrap">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center" aria-hidden={k === 1}>
              {MARQUEE_WORDS.map((word) => (
                <span
                  key={word}
                  className="flex items-center gap-8 pr-8 text-lg font-black tracking-tight text-[#d6c3b1]/80 md:text-2xl"
                >
                  {word}
                  <span className="block h-1.5 w-1.5 rounded-full bg-[#c98b55]" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}