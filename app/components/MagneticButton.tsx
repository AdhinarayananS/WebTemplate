
"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

type MagneticButtonProps = {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
};

export default function MagneticButton({
  children,
  href,
  onClick,
}: MagneticButtonProps) {
  const buttonRef = useRef<HTMLAnchorElement | HTMLButtonElement>(null);

  useEffect(() => {
    const button = buttonRef.current;

    if (!button) return;

    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    );

    if (!finePointer.matches) return;

    const moveButton = (event: Event) => {
      if (!(event instanceof MouseEvent)) return;

      const rect = button.getBoundingClientRect();

      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;

      gsap.to(button, {
        x: x * 0.2,
        y: y * 0.2,
        duration: 0.35,
        ease: "power3.out",
      });
    };

    const resetButton = () => {
      gsap.to(button, {
        x: 0,
        y: 0,
        duration: 0.6,
        ease: "elastic.out(1, 0.4)",
      });
    };

    button.addEventListener("mousemove", moveButton);
    button.addEventListener("mouseleave", resetButton);

    return () => {
      button.removeEventListener("mousemove", moveButton);
      button.removeEventListener("mouseleave", resetButton);
      gsap.killTweensOf(button);
    };
  }, []);

  const className =
    "inline-flex items-center justify-center rounded-full bg-[#d9a66b] px-8 py-4 font-semibold text-[#21130f] transition-colors duration-300 hover:bg-[#f8edda]";

  if (href) {
    return (
      <a ref={buttonRef as React.RefObject<HTMLAnchorElement>} href={href} className={className}>
        {children}
      </a>
    );
  }

  return (
    <button
      ref={buttonRef as React.RefObject<HTMLButtonElement>}
      onClick={onClick}
      className={className}
    >
      {children}
    </button>
  );
}
