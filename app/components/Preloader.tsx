
"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

type PreloaderProps = {
  onComplete: () => void;
};

export default function Preloader({ onComplete }: PreloaderProps) {
  const loaderRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLHeadingElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete,
      });

      tl.fromTo(
        logoRef.current,
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, ease: "power3.out" }
      );

      tl.fromTo(
        progressRef.current,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 1.3,
          ease: "power2.inOut",
          transformOrigin: "left center",
        },
        "-=0.2"
      );

      tl.to(
        loaderRef.current,
        {
          yPercent: -100,
          duration: 1,
          ease: "power3.inOut",
        },
        "+=0.2"
      );
    }, loaderRef);

    return () => ctx.revert();
  }, [onComplete]);

  return (
    <div
      ref={loaderRef}
      className="fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-[#21130f] text-[#f8edda]"
    >
      <h1
        ref={logoRef}
        className="text-6xl font-black tracking-tight"
      >
        PROTEIN<span className="text-[#d9a66b]">.</span>
      </h1>

      <div className="mt-10 h-[2px] w-48 overflow-hidden bg-[#72513e]">
        <div
          ref={progressRef}
          className="h-full w-full bg-[#d9a66b]"
        />
      </div>

      <p className="mt-4 text-xs tracking-[0.4em] text-[#c5a991]">
        PREPARING YOUR EXPERIENCE
      </p>
    </div>
  );
}
