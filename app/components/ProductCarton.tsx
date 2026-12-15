"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

interface ProductCartonProps {
  className?: string;
}

const SRC = "/images/products/protein-shake-carton.png";

const SPARKLES = [
  { top: "10%", left: "6%", size: 14, delay: 0 },
  { top: "24%", left: "92%", size: 18, delay: 0.7 },
  { top: "58%", left: "0%", size: 12, delay: 1.3 },
  { top: "74%", left: "96%", size: 14, delay: 1.9 },
  { top: "4%", left: "74%", size: 10, delay: 2.4 },
  { top: "88%", left: "14%", size: 12, delay: 2.9 },
];

export default function ProductCarton({ className = "" }: ProductCartonProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        // Idle: carton bobs while its ground shadow shrinks and fades (same rhythm)
        gsap.to(".carton-tilt", { y: -14, duration: 2.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
        gsap.to(".carton-shadow", {
          scaleX: 0.78,
          opacity: 0.25,
          duration: 2.6,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        // Glow breathing
        gsap.to(".carton-glow-pulse", {
          scale: 1.18,
          opacity: 0.85,
          duration: 3,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });

        // Light sweep across the carton (masked to its silhouette)
        gsap.fromTo(
          ".carton-shine",
          { backgroundPosition: "130% 0" },
          { backgroundPosition: "-30% 0", duration: 1.6, ease: "power2.inOut", repeat: -1, repeatDelay: 3.2 }
        );

        // Twinkling sparkles
        gsap.utils.toArray<HTMLElement>(".carton-sparkle").forEach((el, i) => {
          gsap.fromTo(
            el,
            { scale: 0, opacity: 0, rotation: 0 },
            {
              scale: 1,
              opacity: 1,
              rotation: 90,
              duration: 0.9,
              delay: SPARKLES[i].delay,
              repeat: -1,
              repeatDelay: 1.8 + (i % 3) * 0.6,
              yoyo: true,
              ease: "sine.inOut",
            }
          );
        });

        // 3D tilt + glow drift following the pointer anywhere on the page.
        // Listens on window so it also works when a parent has pointer-events: none.
        const cleanups: Array<() => void> = [];

        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
          const tilt = root.querySelector<HTMLElement>(".carton-tilt")!;
          const glow = root.querySelector<HTMLElement>(".carton-glow")!;

          gsap.set(tilt, { transformPerspective: 900 });

          const rotX = gsap.quickTo(tilt, "rotationX", { duration: 0.9, ease: "power3" });
          const rotY = gsap.quickTo(tilt, "rotationY", { duration: 0.9, ease: "power3" });
          const glowX = gsap.quickTo(glow, "x", { duration: 1.2, ease: "power3" });
          const glowY = gsap.quickTo(glow, "y", { duration: 1.2, ease: "power3" });

          const onMove = (e: PointerEvent) => {
            const nx = (e.clientX / window.innerWidth) * 2 - 1;
            const ny = (e.clientY / window.innerHeight) * 2 - 1;
            rotY(nx * 14);
            rotX(-ny * 10);
            glowX(-nx * 40);
            glowY(-ny * 40);
          };

          window.addEventListener("pointermove", onMove);
          cleanups.push(() => window.removeEventListener("pointermove", onMove));
        }

        return () => cleanups.forEach((fn) => fn());
      },
      root
    );

    return () => mm.revert();
  }, []);

  return (
    <div ref={rootRef} className={`relative flex items-center justify-center ${className}`}>
      {/* Background glow (follows the pointer, breathes) */}
      <div className="carton-glow pointer-events-none absolute">
        <div className="carton-glow-pulse h-48 w-48 rounded-full bg-[#c98b55]/25 blur-[90px] md:h-80 md:w-80" />
      </div>

      {/* Ground shadow */}
      <div className="carton-shadow pointer-events-none absolute -bottom-2 left-1/2 h-5 w-3/5 -translate-x-1/2 rounded-full bg-black/50 blur-xl" />

      {/* Product carton: bob + 3D tilt */}
      <div className="carton-tilt relative z-10 h-full w-full">
        <img
          src={SRC}
          alt="Double Chocolate Protein Shake"
          className="h-full w-full object-contain drop-shadow-[0_30px_35px_rgba(0,0,0,0.55)]"
        />

        {/* Shine, clipped to the carton's silhouette */}
        <div
          aria-hidden="true"
          className="carton-shine pointer-events-none absolute inset-0 mix-blend-screen"
          style={{
            WebkitMaskImage: `url(${SRC})`,
            maskImage: `url(${SRC})`,
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
            backgroundImage: "linear-gradient(105deg, transparent 42%, rgba(255,255,255,0.7) 50%, transparent 58%)",
            backgroundSize: "250% 100%",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "130% 0",
          }}
        />
      </div>

      {/* Sparkles */}
      {SPARKLES.map((s, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="carton-sparkle pointer-events-none absolute z-20 select-none leading-none text-[#f8edda] opacity-0"
          style={{
            top: s.top,
            left: s.left,
            fontSize: s.size,
            textShadow: "0 0 10px rgba(212,164,119,0.9)",
          }}
        >
          ✦
        </span>
      ))}
    </div>
  );
}