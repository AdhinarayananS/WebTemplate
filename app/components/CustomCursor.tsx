
"use client";

import { useEffect } from "react";
import gsap from "gsap";

export default function CustomCursor() {
  useEffect(() => {
    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    );

    if (!finePointer.matches) return;

    const cursor = document.querySelector(
      ".custom-cursor"
    ) as HTMLDivElement | null;

    if (!cursor) return;

    document.body.classList.add("custom-cursor-active");

    gsap.set(cursor, {
      xPercent: -50,
      yPercent: -50,
      scale: 1,
    });

    const moveX = gsap.quickTo(cursor, "x", {
      duration: 0.35,
      ease: "power3.out",
    });

    const moveY = gsap.quickTo(cursor, "y", {
      duration: 0.35,
      ease: "power3.out",
    });

    const handleMove = (event: MouseEvent) => {
      moveX(event.clientX);
      moveY(event.clientY);
    };

    const handleEnter = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      if (target.closest("a, button")) {
        gsap.to(cursor, {
          scale: 1.8,
          duration: 0.25,
          ease: "power2.out",
        });
      }
    };

    const handleLeave = () => {
      gsap.to(cursor, {
        scale: 1,
        duration: 0.25,
        ease: "power2.out",
      });
    };

    window.addEventListener("mousemove", handleMove);
    document.addEventListener("mouseover", handleEnter);
    document.addEventListener("mouseout", handleLeave);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseover", handleEnter);
      document.removeEventListener("mouseout", handleLeave);

      document.body.classList.remove("custom-cursor-active");
      gsap.killTweensOf(cursor);
    };
  }, []);

  return (
    <div
      className="custom-cursor pointer-events-none fixed left-0 top-0 z-[9999]
      h-8 w-8 rounded-full border-2 border-[#d9a66b]
      opacity-0 md:opacity-100"
    />
  );
}
