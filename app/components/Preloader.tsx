"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

type PreloaderProps = {
  onReveal: () => void; // fires while the curtain lifts -> hero starts
  onComplete: () => void; // fires when finished -> unmount preloader
};

export default function Preloader({ onReveal, onComplete }: PreloaderProps) {
  const loaderRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLHeadingElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  // keep latest callbacks without restarting the timeline on re-render
  const revealCb = useRef(onReveal);
  const completeCb = useRef(onComplete);

  useEffect(() => {
    revealCb.current = onReveal;
    completeCb.current = onComplete;
  });

  useEffect(() => {
    const ctx = gsap.context(() => {
      const counter = { v: 0 };

      const tl = gsap.timeline({
        onComplete: () => completeCb.current(),
      });

      tl.from(".pre-char", {
        yPercent: 110,
        rotate: 6,
        autoAlpha: 0,
        stagger: 0.06,
        duration: 0.9,
        ease: "power4.out",
      })
        .from(".pre-meta", { autoAlpha: 0, y: 12, duration: 0.6 }, "-=0.5")
        .fromTo(
          progressRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 1.6,
            ease: "power2.inOut",
            transformOrigin: "left center",
          },
          "<"
        )
        .to(
          counter,
          {
            v: 100,
            duration: 1.6,
            ease: "power2.inOut",
            onUpdate: () => {
              if (countRef.current) {
                countRef.current.textContent = String(
                  Math.round(counter.v)
                ).padStart(3, "0");
              }
            },
          },
          "<"
        )
        // content leaves first
        .to(
          ".pre-content",
          {
            y: -30,
            autoAlpha: 0,
            duration: 0.5,
            ease: "power2.in",
          },
          "+=0.15"
        )
        // curtain lifts
        .to(loaderRef.current, {
          yPercent: -100,
          duration: 1.1,
          ease: "power4.inOut",
        })
        // start the hero while the curtain is still leaving
        .call(() => revealCb.current(), undefined, "<+=0.45");
    }, loaderRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={loaderRef}
      className="fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-[#21130f] text-[#f8edda]"
    >
      <div className="pre-content flex flex-col items-center">
        <h1
          ref={logoRef}
          aria-label="PROTEIN."
          className="flex overflow-hidden text-6xl font-black tracking-tight"
        >
          {"PROTEIN".split("").map((c, i) => (
            <span key={i} className="pre-char inline-block" aria-hidden="true">
              {c}
            </span>
          ))}
          <span
            className="pre-char inline-block text-[#d9a66b]"
            aria-hidden="true"
          >
            .
          </span>
        </h1>

        <div className="pre-meta mt-10 h-[2px] w-48 overflow-hidden bg-[#72513e]">
          <div ref={progressRef} className="h-full w-full bg-[#d9a66b]" />
        </div>

        <div className="pre-meta mt-4 flex w-48 items-center justify-between text-xs tracking-[0.4em] text-[#c5a991]">
          <span>LOADING</span>
          <span ref={countRef}>000</span>
        </div>
      </div>
    </div>
  );
}