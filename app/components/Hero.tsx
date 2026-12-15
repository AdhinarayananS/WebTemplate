"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import MagneticButton from "./MagneticButton";

gsap.registerPlugin(ScrollTrigger);

type Ingredient = {
  src: string;
  className: string;
  depth: number;
  floatY: number;
  floatRot: number;
  floatDur: number;
  layer: "back" | "front";
  spread?: boolean;
};

const INGREDIENTS: Ingredient[] = [
  {
    src: "/images/ingredients/chocolate.png",
    className: "top-[13%] left-[1%] w-44 md:w-64 lg:w-80",
    depth: 35,
    floatY: -25,
    floatRot: 15,
    floatDur: 2.5,
    layer: "back",
  },
  {
    src: "/images/ingredients/cocoa-beans.png",
    className: "bottom-[24%] left-[24%] w-24 md:w-32 lg:w-36",
    depth: 28,
    floatY: 30,
    floatRot: -12,
    floatDur: 3,
    layer: "back",
  },
  {
    src: "/images/ingredients/oats.png",
    className: "top-[10%] right-[2%] w-28 md:w-40 lg:w-52",
    depth: 40,
    floatY: -20,
    floatRot: 10,
    floatDur: 2.8,
    layer: "back",
    spread: true,
  },
];

const MARQUEE_WORDS = [
  "Real cocoa",
  "Whole oats",
  "Dark chocolate",
  "Great taste",
];

const PARTICLE_COUNT = 18;

function SplitLine({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <span
      className={`hero-line block overflow-hidden py-[0.06em] ${className}`}
      aria-hidden="true"
    >
      {text.split("").map((char, i) => (
        <span key={i} className="hero-char inline-block will-change-transform">
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </span>
  );
}

export default function Hero({ ready = true }: { ready?: boolean }) {
  const heroRef = useRef<HTMLElement>(null);
  const burstRef = useRef<HTMLDivElement>(null);
  const splashVideoRef = useRef<HTMLVideoElement>(null);
  const busy = useRef(false);

  useEffect(() => {
    const hero = heroRef.current;

    // Wait until the preloader reveals the page
    if (!hero || !ready) return;

    const mm = gsap.matchMedia();

    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        const ctx = gsap.context(() => {
          /* 1. INTRO ANIMATION */

          const tl = gsap.timeline({
            defaults: { ease: "power4.out" },
          });

          tl.from(".hero-glow", {
            autoAlpha: 0,
            scale: 0.6,
            duration: 2,
            ease: "power2.out",
          })
            .from(
              ".hero-ring",
              {
                scale: 0.3,
                autoAlpha: 0,
                rotation: -180,
                duration: 2,
                ease: "power3.out",
              },
              "<"
            )
            .from(
              ".hero-label",
              {
                y: 30,
                autoAlpha: 0,
                letterSpacing: "0.9em",
                duration: 1.1,
              },
              "-=1.5"
            )
            .from(
              ".hero-char",
              {
                yPercent: 120,
                rotate: 8,
                autoAlpha: 0,
                filter: "blur(10px)",
                stagger: { each: 0.04, from: "center" },
                duration: 1.2,
              },
              "-=1.1"
            )
            .set(".hero-line", { overflow: "visible" })

            // Product drops in from above
            .from(
              ".hero-product",
              {
                yPercent: -60,
                scale: 0.6,
                rotation: 12,
                autoAlpha: 0,
                filter: "blur(18px)",
                duration: 1.4,
                ease: "back.out(1.6)",
              },
              "-=0.8"
            )

            // Landing impact: shockwave ring
            .fromTo(
              ".hero-shock",
              { scale: 0.3, autoAlpha: 0.8 },
              {
                scale: 3,
                autoAlpha: 0,
                duration: 1.1,
                ease: "power2.out",
              },
              ">-0.35"
            )

            // Product landing squash
            .fromTo(
              ".product-tilt",
              { scaleY: 1 },
              {
                scaleY: 0.96,
                duration: 0.12,
                yoyo: true,
                repeat: 1,
                ease: "power2.out",
                transformOrigin: "50% 100%",
              },
              "<"
            )

            // ===== FULL-SCREEN CHOCOLATE VIDEO SPLASH =====

            .addLabel("impact", ">-0.1")

            // Start the video when the product lands
            .call(
              () => {
                const video = splashVideoRef.current;

                if (video) {
                  video.pause();
                  video.currentTime = 0;

                  video.play().catch((error) => {
                    console.warn("Chocolate splash video could not play:", error);
                  });
                }
              },
              undefined,
              "impact"
            )

            // Fade the video in while it settles from slightly zoomed
            .fromTo(
              ".choc-video",
              { autoAlpha: 0, scale: 1.2 },
              {
                autoAlpha: 1,
                scale: 1.02,
                duration: 1.2,
                ease: "power3.out",
              },
              "impact"
            )

            // Ingredients fly in from alternating corners
            .from(
              ".ingredient",
              {
                xPercent: (i: number) => (i % 2 ? 160 : -160),
                yPercent: (i: number) => (i % 2 ? -80 : 80),
                scale: 0.2,
                autoAlpha: 0,
                rotation: (i: number) => (i % 2 ? 200 : -200),
                stagger: 0.12,
                duration: 1.4,
                ease: "expo.out",
              },
              "impact+=0.4"
            )

            // Description reveal
            .from(
              ".hero-description",
              {
                y: 25,
                autoAlpha: 0,
                duration: 0.8,
              },
              "-=1"
            )

            // CTA reveal
            .from(
              ".hero-cta",
              {
                y: 25,
                scale: 0.85,
                autoAlpha: 0,
                duration: 0.9,
                ease: "back.out(2)",
              },
              "-=0.6"
            )

            // Bottom marquee reveal
            .from(
              ".hero-marquee",
              {
                yPercent: 100,
                duration: 0.9,
              },
              "-=0.8"
            );

          /* 2. AMBIENT ANIMATIONS */

          gsap.to(".hero-glow-pulse", {
            scale: 1.2,
            opacity: 0.75,
            duration: 3.2,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          });

          gsap.to(".ring-spin", {
            rotation: 360,
            duration: 28,
            repeat: -1,
            ease: "none",
          });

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

          gsap.set(".product-tilt", {
            transformPerspective: 900,
          });

          gsap.to(".product-tilt", {
            y: -16,
            duration: 2.6,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          });

          gsap.to(".product-shadow", {
            scaleX: 0.75,
            opacity: 0.25,
            duration: 2.6,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          });

          /* 3. COCOA PARTICLES */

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

          /* 4. MARQUEE */

          gsap.to(".marquee-track", {
            xPercent: -50,
            duration: 28,
            repeat: -1,
            ease: "none",
          });

          /* 5. MOUSE PARALLAX AND PRODUCT TILT */

          const cleanups: Array<() => void> = [];

          if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
            const depthEls = gsap.utils
              .toArray<HTMLElement>("[data-depth]", hero)
              .map((el) => ({
                depth: Number(el.dataset.depth),
                qx: gsap.quickTo(el, "x", {
                  duration: 1,
                  ease: "power3",
                }),
                qy: gsap.quickTo(el, "y", {
                  duration: 1,
                  ease: "power3",
                }),
              }));

            const tiltEl = hero.querySelector<HTMLElement>(".product-tilt");
            const glowEl = hero.querySelector<HTMLElement>(".hero-glow-follow");

            if (tiltEl && glowEl) {
              const tiltX = gsap.quickTo(tiltEl, "rotationX", {
                duration: 0.9,
                ease: "power3",
              });

              const tiltY = gsap.quickTo(tiltEl, "rotationY", {
                duration: 0.9,
                ease: "power3",
              });

              const glowX = gsap.quickTo(glowEl, "x", {
                duration: 1.4,
                ease: "power3",
              });

              const glowY = gsap.quickTo(glowEl, "y", {
                duration: 1.4,
                ease: "power3",
              });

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
          }

          /* 6. SCROLL EXIT ANIMATION */

          gsap
            .timeline({
              scrollTrigger: {
                trigger: hero,
                start: "top top",
                end: "bottom top",
                scrub: 0.8,
              },
            })
            .to(
              ".product-scroll",
              {
                yPercent: -14,
                scale: 1.15,
                ease: "none",
              },
              0
            )
            .to(".hero-line-1", { xPercent: -10, ease: "none" }, 0)
            .to(".hero-line-2", { xPercent: 10, ease: "none" }, 0)
            .to(
              ".hero-copy",
              {
                y: -50,
                autoAlpha: 0,
                ease: "none",
              },
              0
            )
            .to(".layer-back", { y: 140, ease: "none" }, 0)
            .to(".choc-video-wrap", { scale: 1.12, ease: "none" }, 0)
            .to(
              ".hero-glow-wrap",
              {
                scale: 1.6,
                autoAlpha: 0,
                ease: "none",
              },
              0
            );

          return () => cleanups.forEach((fn) => fn());
        }, hero);

        return () => ctx.revert();
      },
      hero
    );

    return () => {
      mm.revert();

      // Stop the video when the effect is cleaned up
      const video = splashVideoRef.current;

      if (video) {
        video.pause();
        video.currentTime = 0;
      }

      // Remove any leftover oat flakes
      burstRef.current
        ?.querySelectorAll("[data-drop]")
        .forEach((el) => el.remove());
    };
  }, [ready]);

  /* 7. LETTER HOVER */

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

  /* 8. OAT SCATTER INTERACTION */

  const spreadOats = (e: React.PointerEvent<HTMLDivElement>) => {
    const hero = heroRef.current;
    const layer = burstRef.current;

    if (!hero || !layer) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    if (busy.current) return;

    busy.current = true;

    gsap.delayedCall(1.5, () => {
      busy.current = false;
    });

    const box = e.currentTarget.getBoundingClientRect();
    const base = hero.getBoundingClientRect();

    const cx = box.left - base.left + box.width / 2;
    const top = box.top - base.top;

    const inward = cx > base.width / 2 ? -1 : 1;

    const body = e.currentTarget.querySelector(".ingredient");

    if (body) {
      gsap
        .timeline()
        .to(body, {
          scaleX: 1.2,
          scaleY: 0.9,
          duration: 0.15,
          ease: "power2.out",
          overwrite: "auto",
        })
        .to(body, {
          scaleX: 1,
          scaleY: 1,
          duration: 0.9,
          ease: "back.out(2)",
        });
    }

    for (let i = 0; i < 32; i++) {
      const w = 9 + Math.random() * 10;

      const flake = document.createElement("span");
      flake.setAttribute("data-drop", "");

      Object.assign(flake.style, {
        position: "absolute",
        left: `${cx + (Math.random() - 0.5) * box.width * 0.5}px`,
        top: `${top + box.height * (0.15 + Math.random() * 0.7)}px`,
        width: `${w}px`,
        height: `${w * (0.55 + Math.random() * 0.15)}px`,
        borderRadius: "50%",
        background:
          "radial-gradient(ellipse at 35% 30%, #f6e8c3 0%, #e2c88f 60%, #b99557 100%)",
        boxShadow: "0 1px 2px rgba(0,0,0,0.35)",
        pointerEvents: "none",
      });

      layer.appendChild(flake);

      const dir = Math.random() < 0.72 ? inward : -inward;
      const dx = dir * (60 + Math.random() * 230);
      const rise = 30 + Math.random() * 130;

      gsap.set(flake, {
        rotation: Math.random() * 360,
        scale: 0.4,
      });

      gsap
        .timeline({
          onComplete: () => flake.remove(),
        })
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

  /* 9. INGREDIENT RENDERER */

  const renderIngredient = (item: Ingredient, i: number) => (
    <div
      key={`${item.layer}-${i}`}
      data-depth={item.depth}
      className={`absolute ${item.className} ${
        item.spread ? "pointer-events-auto z-30 cursor-pointer" : ""
      }`}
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

  /* 10. HERO JSX */

  return (
    <section
      ref={heroRef}
      className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-[#21130f] px-6 pb-20 pt-24 text-[#f8edda] lg:h-[100svh] lg:min-h-[600px] lg:pb-14 lg:pt-20"
    >
      {/* FULL-COVER chocolate splash video.
          First child + z-0 => it sits behind every other element. */}

      <div
        className="choc-video-wrap pointer-events-none absolute inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <video
          ref={splashVideoRef}
          className="choc-video absolute inset-0 h-full w-full object-cover opacity-0"
          src="/videos/chocolate-splash.mp4"
          muted
          playsInline
          preload="auto"
          onEnded={(e) => {
            gsap.to(e.currentTarget, {
              autoAlpha: 0,
              duration: 0.8,
              ease: "power2.out",
            });
          }}
        />

        {/* Soft vignette so the video edges melt into the dark background */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(33,19,15,0) 50%, rgba(33,19,15,0.55) 80%, rgba(33,19,15,0.95) 100%)",
          }}
        />
      </div>

      {/* Background glow */}

      <div className="hero-glow-wrap pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="hero-glow-follow">
          <div className="hero-glow">
            <div className="hero-glow-pulse h-[520px] w-[520px] rounded-full bg-[#713d26]/35 blur-[130px] md:h-[680px] md:w-[680px]" />
          </div>
        </div>
      </div>

      {/* Cocoa dust particles */}

      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
      >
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

      {/* Floating ingredients */}

      <div className="layer-back pointer-events-none absolute inset-0">
        {INGREDIENTS.filter((x) => x.layer === "back").map(renderIngredient)}
      </div>

      {/* Central composition */}

      <div className="relative z-10 flex max-w-5xl flex-col items-center text-center">
        <p className="hero-label mb-3 text-[11px] uppercase tracking-[0.4em] text-[#d4a477] md:mb-5 md:text-xs">
          Premium Nutrition · Pure Energy
        </p>

        <div className="product-scroll relative -mt-[3vh] w-[min(95vw,900px)]">
          {/* Circular rotating text ring */}

          <div
            className="hero-ring pointer-events-none absolute inset-0 z-0 flex items-center justify-center"
            aria-hidden="true"
          >
            <div
              className="ring-spin shrink-0 opacity-60"
              style={{
                width: "clamp(340px, 70vh, 820px)",
                height: "clamp(340px, 70vh, 820px)",
              }}
            >
              <svg viewBox="0 0 300 300" className="h-full w-full">
                <defs>
                  <path
                    id="hero-ring-path"
                    d="M150,150 m-120,0 a120,120 0 1,1 240,0 a120,120 0 1,1 -240,0"
                  />
                </defs>

                <circle
                  cx="150"
                  cy="150"
                  r="104"
                  fill="none"
                  stroke="#d4a477"
                  strokeOpacity="0.25"
                  strokeDasharray="2 6"
                />

                <text
                  fill="#d4a477"
                  fontSize="13"
                  fontWeight="700"
                  letterSpacing="3"
                >
                  <textPath
                    href="#hero-ring-path"
                    textLength="745"
                    lengthAdjust="spacing"
                  >
                    PURE ENERGY ✦ REAL COCOA ✦ SLOW OATS ✦ GREAT TASTE ✦
                  </textPath>
                </text>
              </svg>
            </div>
          </div>

          {/* Landing shockwave ring (entrance animation) */}

          <div
            className="hero-shock pointer-events-none absolute left-1/2 top-1/2 z-10 h-[40vh] w-[40vh] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d4a477]/60 opacity-0"
            aria-hidden="true"
          />

          {/* Headline inside the composition */}

          <h1
            aria-label="Fuel your potential."
            onPointerOver={handleTitleHover}
            className="absolute left-1/2 top-[8%] z-[16] w-full -translate-x-1/2 text-center font-black leading-[0.85] tracking-[-0.07em]"
            style={{
              fontSize: "clamp(2.8rem, 8vw, 7rem)",
            }}
          >
            <SplitLine text="FUEL YOUR" className="hero-line-1" />

            <SplitLine
              text="POTENTIAL."
              className="hero-line-2 text-[#c98b55]"
            />
          </h1>

          {/* Center product layered in front of headline */}

          <div className="hero-product relative z-20 flex justify-center">
            <div className="product-tilt relative">
              <img
                src="/images/products/protein-shake.png"
                alt="Chocolate protein shake"
                className="relative z-20 w-auto object-contain drop-shadow-[0_25px_45px_rgba(0,0,0,0.5)]"
                style={{
                  height: "clamp(380px, 72vh, 900px)",
                }}
              />
            </div>

            <div className="product-shadow pointer-events-none absolute -bottom-3 left-1/2 h-5 w-40 -translate-x-1/2 rounded-full bg-black/50 blur-xl md:w-52" />
          </div>
        </div>
      </div>

      {/* Bottom description and CTA */}

      <div className="hero-copy relative z-30 mt-10 flex flex-col items-center gap-6 text-center lg:absolute lg:inset-x-0 lg:bottom-[5.5rem] lg:mt-0 lg:flex-row lg:items-end lg:justify-between lg:px-[6%] lg:text-left">
        <p className="hero-description max-w-xs text-sm text-[#d6c3b1] md:text-base lg:max-w-[260px]">
          Great taste meets powerful nutrition. Discover a better way to fuel
          your everyday performance.
        </p>

        <div className="hero-cta">
          <MagneticButton href="#product">Discover the Shake →</MagneticButton>
        </div>
      </div>

      {/* Oat scattering particles */}

      <div
        ref={burstRef}
        className="pointer-events-none absolute inset-0 z-[25] overflow-hidden"
        aria-hidden="true"
      />

      {/* Bottom scrolling marquee */}

      <div className="hero-marquee absolute inset-x-0 bottom-0 z-20 overflow-hidden border-t border-[#f8edda]/10 bg-[#21130f]/70 py-3 backdrop-blur-sm">
        <div className="marquee-track flex w-max whitespace-nowrap">
          {[0, 1].map((k) => (
            <div
              key={k}
              className="flex shrink-0 items-center"
              aria-hidden={k === 1}
            >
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