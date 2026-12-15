"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ProductCarton from "./ProductCarton";

gsap.registerPlugin(ScrollTrigger);

const DROP_COUNT = 24;

const STATS = [
  { target: 30, unit: "g", label: "protein" },
  { target: 330, unit: "ml", label: "per carton" },
];

function SplitLine({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`block overflow-hidden py-[0.05em] ${className}`} aria-hidden="true">
      {text.split("").map((char, i) => (
        <span key={i} className="rv-char inline-block will-change-transform">
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </span>
  );
}

export default function ProductReveal() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        const nums = gsap.utils.toArray<HTMLElement>(".stat-num");
        nums.forEach((el) => (el.textContent = "0"));

        // Chocolate drops fly out on a golden-angle spiral (deterministic, scales with screen height)
        const dropX = (i: number) =>
          Math.cos(i * 2.399) * (150 + ((i * 53) % 240)) * (window.innerHeight / 700);
        const dropY = (i: number) =>
          Math.sin(i * 2.399) * (150 + ((i * 53) % 240)) * (window.innerHeight / 700);

        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${window.innerHeight * 3}`,
            scrub: 1,
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // 1. Title letters rise behind the stage
        tl.from(".rv-top", { autoAlpha: 0, y: -20, duration: 0.5 })
          .from(
            ".rv-char",
            { yPercent: 115, rotate: 7, autoAlpha: 0, stagger: 0.04, duration: 0.8 },
            "-=0.1"
          )

          // 2. Splash explodes, shockwave, drops fly out
          .addLabel("splash", "+=0.2")
          .fromTo(
            ".reveal-splash",
            { scale: 0.2, rotation: -45, autoAlpha: 0 },
            { scale: 1.1, rotation: 0, autoAlpha: 1, duration: 1.6, ease: "power2.out" },
            "splash"
          )
          .fromTo(
            ".rv-ring",
            { scale: 0, autoAlpha: 0.9 },
            { scale: 6, autoAlpha: 0, duration: 1.4, ease: "power2.out" },
            "splash"
          )
          .fromTo(".rv-glow", { scale: 0.5, autoAlpha: 0.2 }, { scale: 1.4, autoAlpha: 1, duration: 1.6 }, "splash")
          .fromTo(
            ".rv-drop",
            { x: 0, y: 0, scale: 0, autoAlpha: 1 },
            {
              x: dropX,
              y: dropY,
              scale: (i: number) => 0.6 + (i % 5) * 0.25,
              duration: 1.6,
              ease: "power3.out",
              stagger: 0.02,
            },
            "splash+=0.15"
          )

          // 3. Carton enters
          .fromTo(
            ".reveal-carton",
            { y: 300, scale: 0.6, rotation: 12, autoAlpha: 0 },
            { y: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: 1.8, ease: "power3.out" },
            "splash+=0.7"
          )

          // 4. Product info + counting stats
          .addLabel("info", "-=0.5")
          .from(".rv-label", { y: 40, autoAlpha: 0, stagger: 0.2, duration: 0.8 }, "info");

        nums.forEach((el) => {
          const counter = { v: 0 };
          tl.to(
            counter,
            {
              v: Number(el.dataset.target),
              duration: 1.2,
              ease: "power1.out",
              onUpdate: () => {
                el.textContent = String(Math.round(counter.v));
              },
            },
            "info"
          );
        });

        // 5. Final emphasis: product pushes forward, title lines slide apart
        tl.to(".reveal-carton", { scale: 1.06, rotation: -2, duration: 0.9 }, "+=0.3")
          .to(".reveal-splash", { scale: 1.25, rotation: 15, duration: 0.9 }, "<")
          .to(".rv-line-1", { xPercent: -10, duration: 0.9, ease: "none" }, "<")
          .to(".rv-line-2", { xPercent: 10, duration: 0.9, ease: "none" }, "<")
          .to(".rv-drop", { y: "-=40", duration: 0.9, ease: "none" }, "<")
          .to({}, { duration: 0.6 }); // hold

        // Ambient: splash breathes (on a wrapper, so it never fights the scroll tween)
        gsap.to(".rv-splash-idle", {
          scale: 1.04,
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      },
      section
    );

    // Reduced motion: no pin, no scroll story, just the finished scene
    mm.add(
      "(prefers-reduced-motion: reduce)",
      () => {
        gsap.set([".rv-ring", ".rv-drop"], { autoAlpha: 0 });
      },
      section
    );

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="product"
      className="relative flex h-[100svh] min-h-[650px] items-center justify-center overflow-hidden bg-[#21130f] text-[#f8edda]"
    >
      {/* Background lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_#65351f_0%,_#21130f_65%)]" />

      {/* Background glow */}
      <div className="rv-glow pointer-events-none absolute h-[500px] w-[500px] rounded-full bg-[#b66a35]/25 blur-[140px] md:h-[640px] md:w-[640px]" />

      {/* Shockwave */}
      <div className="pointer-events-none absolute inset-0 z-[15] flex items-center justify-center" aria-hidden="true">
        <div className="rv-ring h-[22vh] w-[22vh] rounded-full border-2 border-[#d4a477] opacity-0" />
      </div>

      {/* Giant outlined title, behind the product */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center">
        <h2
          aria-label="Double chocolate."
          className="font-black leading-[0.85] tracking-[-0.06em]"
          style={{
            fontSize: "clamp(3rem, min(15vw, 23vh), 12rem)",
            color: "rgba(248,237,218,0.05)",
            WebkitTextStroke: "2px rgba(212,164,119,0.55)",
          }}
        >
          <SplitLine text="DOUBLE" className="rv-line-1" />
          <SplitLine text="CHOCOLATE." className="rv-line-2" />
        </h2>
      </div>

      {/* Chocolate splash */}
      <div className="rv-splash-idle pointer-events-none absolute z-20">
        <img
          src="/images/products/chocolate-splash.png"
          alt=""
          aria-hidden="true"
          className="reveal-splash aspect-square w-[85vw] max-w-[750px] object-contain"
        />
      </div>

      {/* Product carton (tilt, shine, sparkles live inside ProductCarton) */}
      <div
        className="reveal-carton pointer-events-none absolute z-30"
        style={{ height: "clamp(260px, 52vh, 560px)", aspectRatio: "16 / 25" }}
      >
        <ProductCarton className="h-full w-full" />
      </div>

      {/* Chocolate drops thrown by the splash */}
      <div className="pointer-events-none absolute inset-0 z-[35]" aria-hidden="true">
        {Array.from({ length: DROP_COUNT }).map((_, i) => {
          const size = 6 + ((i * 7) % 17);
          return (
            <span
              key={i}
              className="rv-drop absolute rounded-full"
              style={{
                left: "50%",
                top: "50%",
                width: size,
                height: size,
                marginLeft: -size / 2,
                marginTop: -size / 2,
                background: "radial-gradient(circle at 30% 30%, #9a5a36 0%, #5a2c17 60%, #3a1b0e 100%)",
                boxShadow: "0 2px 6px rgba(0,0,0,0.45)",
                opacity: 0,
              }}
            />
          );
        })}
      </div>

      {/* Product information */}
      <div className="absolute bottom-[5%] z-40 flex flex-col items-center gap-4 px-4 text-center">
        <p className="rv-label text-xs uppercase tracking-[0.4em] text-[#d4a477]">
          Introducing our signature flavor
        </p>

        <div className="rv-label flex items-end gap-8">
          {STATS.map((s, i) => (
            <div key={s.label} className="flex items-end gap-8">
              {i > 0 && <span className="h-10 w-px bg-[#d4a477]/30" />}
              <div>
                <p className="font-black leading-none">
                  <span className="stat-num text-3xl md:text-5xl" data-target={s.target}>
                    {s.target}
                  </span>
                  <span className="ml-1 text-lg text-[#c98b55] md:text-2xl">{s.unit}</span>
                </p>
                <p className="mt-1 text-xs uppercase tracking-[0.2em] text-[#d6c3b1]">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section label */}
      <p className="rv-top absolute left-0 top-10 z-40 w-full text-center text-xs uppercase tracking-[0.4em] text-[#c98b55]">
        The ultimate protein experience
      </p>
    </section>
  );
}