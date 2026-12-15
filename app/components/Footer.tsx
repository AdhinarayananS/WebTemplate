"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Chocolate drips melting down from the previous section into the footer
const DRIPS = [
  { x: 6, s: 12, h: 30, drop: false },
  { x: 14, s: 18, h: 64, drop: true },
  { x: 22, s: 12, h: 22, drop: false },
  { x: 33, s: 20, h: 80, drop: true },
  { x: 41, s: 14, h: 40, drop: false },
  { x: 53, s: 18, h: 56, drop: true },
  { x: 61, s: 12, h: 26, drop: false },
  { x: 72, s: 18, h: 70, drop: false },
  { x: 80, s: 14, h: 34, drop: true },
  { x: 91, s: 16, h: 50, drop: false },
];

const PARTICLE_COUNT = 10;

const stroke = { WebkitTextStroke: "2px rgba(217,166,107,0.5)" } as const;

function WordmarkLine({ text }: { text: string }) {
  return (
    <span className="ft-line block overflow-hidden pb-[0.04em]" aria-hidden="true">
      {text.split("").map((char, i) => (
        <span
          key={i}
          style={stroke}
          className={`ft-char inline-block cursor-default transition-colors duration-300 will-change-transform ${
            char === "." ? "text-[#d9a66b]" : "text-transparent hover:text-[#d9a66b]/40"
          }`}
        >
          {char}
        </span>
      ))}
    </span>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="group/link relative inline-flex items-center gap-2 text-[#c5a991] transition-colors hover:text-[#f8edda]">
      <span className="transition-transform duration-300 group-hover/link:translate-x-1">{children}</span>
      <span className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-[#d9a66b] transition-transform duration-300 group-hover/link:scale-x-100" />
    </a>
  );
}

const SOCIALS = [
  {
    label: "Instagram",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "YouTube",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
        <path d="M10 9.5v5l4.5-2.5z" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "Facebook",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M14 8h3V4.5h-3A4.5 4.5 0 0 0 9.5 9v2.5H7V15h2.5v6H13v-6h2.8l.7-3.5H13V9a1 1 0 0 1 1-1z" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export default function Footer() {
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;

    const mm = gsap.matchMedia();

    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        /* ---------------- Intro when the footer comes into view ---------------- */
        gsap
          .timeline({
            defaults: { ease: "power3.out" },
            scrollTrigger: { trigger: footer, start: "top 85%", once: true },
          })
          .from(".footer-drip", {
            scaleY: 0,
            transformOrigin: "top center",
            stagger: { each: 0.07, from: "random" },
            duration: 1.1,
          })
          .from(".ft-tagline", { y: 40, autoAlpha: 0, duration: 0.8 }, "-=0.6")
          .from(".ft-col", { y: 30, autoAlpha: 0, stagger: 0.12, duration: 0.7 }, "-=0.5")
          .from(".ft-char", { yPercent: 115, autoAlpha: 0, rotate: 6, stagger: 0.05, duration: 1 }, "-=0.6")
          .set(".ft-line", { overflow: "visible" }) // so letters can hop above their line on hover
          .from(".ft-bar", { y: 20, autoAlpha: 0, duration: 0.6 }, "-=0.4")
          .add(() => {
            // Drops fall from some of the drips, forever
            gsap.utils.toArray<HTMLElement>(".footer-drop").forEach((d, i) => {
              gsap.fromTo(
                d,
                { y: 0, autoAlpha: 1, scale: 0.6 },
                {
                  y: 70,
                  autoAlpha: 0,
                  scale: 1,
                  duration: 1.6,
                  delay: i * 0.7,
                  repeat: -1,
                  repeatDelay: 2.4,
                  ease: "power2.in",
                }
              );
            });
          });

        /* ---------------- Wordmark slides up as the page ends ---------------- */
        gsap.fromTo(
          ".ft-wordmark",
          { yPercent: 30 },
          {
            yPercent: 0,
            ease: "none",
            scrollTrigger: { trigger: footer, start: "top bottom", end: "bottom bottom", scrub: true },
          }
        );

        /* ---------------- Ambient ---------------- */
        gsap.to(".ft-glow", { x: 80, y: -30, duration: 8, repeat: -1, yoyo: true, ease: "sine.inOut" });
        gsap.to(".ft-top-arrow", { y: -4, duration: 0.8, repeat: -1, yoyo: true, ease: "sine.inOut" });

        gsap.utils.toArray<HTMLElement>(".ft-particle").forEach((p, i) => {
          const dur = 7 + ((i * 7) % 6);
          const delay = -(i * 1.1);
          gsap.fromTo(
            p,
            { y: 0, x: 0 },
            {
              y: -(160 + ((i * 47) % 220)),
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
            { keyframes: { opacity: [0, 0.6, 0] }, duration: dur, delay, repeat: -1, ease: "none" }
          );
        });
      },
      footer
    );

    return () => mm.revert();
  }, []);

  // Letters hop when hovered
  const hop = (e: React.PointerEvent<HTMLHeadingElement>) => {
    const t = e.target as HTMLElement;
    if (!t.classList.contains("ft-char")) return;
    gsap.to(t, {
      y: -24,
      rotation: (Math.random() - 0.5) * 12,
      duration: 0.25,
      ease: "power2.out",
      yoyo: true,
      repeat: 1,
      overwrite: "auto",
    });
  };

  const backToTop = () => {
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <footer ref={footerRef} className="relative overflow-hidden bg-[#170e0b] px-6 pb-8 pt-32 text-[#f8edda] md:px-16">
      {/* Melting chocolate drips from the section above */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-48" aria-hidden="true">
        <div className="absolute inset-x-0 top-0 h-4 bg-[#21130f]" />
        {DRIPS.map((d, i) => {
          const b = d.s + 8;
          return (
            <div key={i}>
              <div
                className="footer-drip absolute top-0 flex flex-col items-center"
                style={{ left: `${d.x}%`, width: b, marginLeft: -b / 2 }}
              >
                <div className="bg-[#21130f]" style={{ width: d.s, height: d.h }} />
                <div className="-mt-1 rounded-full bg-[#21130f]" style={{ width: b, height: b }} />
              </div>
              {d.drop && (
                <span
                  className="footer-drop absolute rounded-full bg-[#21130f] opacity-0"
                  style={{ left: `${d.x}%`, top: d.h + b + 4, width: 8, height: 8, marginLeft: -4 }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Glow */}
      <div className="ft-glow pointer-events-none absolute bottom-0 left-1/4 h-96 w-96 rounded-full bg-[#9a512a]/15 blur-[130px]" />

      {/* Cocoa dust */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
          <span
            key={i}
            className="ft-particle absolute rounded-full bg-[#d4a477]"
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

      <div className="relative z-10 mx-auto max-w-7xl">
        {/* Tagline + links */}
        <div className="grid gap-14 lg:grid-cols-[1.2fr_1.8fr]">
          <div className="ft-tagline">
            <p className="max-w-md text-3xl font-bold leading-tight tracking-tight md:text-4xl">
              Fuel your day. Enjoy every sip.
            </p>
            <p className="mt-5 max-w-md text-lg text-[#c5a991]">
              Real chocolate taste meets powerful protein.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 md:grid-cols-3">
            <div className="ft-col">
              <h3 className="mb-5 text-sm font-bold uppercase tracking-widest text-[#d9a66b]">Explore</h3>
              <ul className="space-y-3">
                <li><FooterLink href="#">Home</FooterLink></li>
                <li><FooterLink href="#ingredients">Ingredients</FooterLink></li>
                <li><FooterLink href="#benefits">Benefits</FooterLink></li>
              </ul>
            </div>

            <div className="ft-col">
              <h3 className="mb-5 text-sm font-bold uppercase tracking-widest text-[#d9a66b]">Follow us</h3>
              <ul className="space-y-3">
                {SOCIALS.map((s) => (
                  <li key={s.label}>
                    <a
                      href="#"
                      className="group/social inline-flex items-center gap-3 text-[#c5a991] transition-colors hover:text-[#f8edda]"
                    >
                      <span className="grid h-9 w-9 place-items-center rounded-full border border-[#72513e]/60 transition-all duration-300 group-hover/social:border-[#d9a66b] group-hover/social:bg-[#d9a66b] group-hover/social:text-[#170e0b]">
                        {s.icon}
                      </span>
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="ft-col col-span-2 md:col-span-1">
              <h3 className="mb-5 text-sm font-bold uppercase tracking-widest text-[#d9a66b]">Our promise</h3>
              <p className="leading-relaxed text-[#c5a991]">
                30g Protein. Rich Chocolate. One delicious everyday choice.
              </p>
            </div>
          </div>
        </div>

        {/* Giant wordmark */}
        <h2
          aria-label="PROTEIN."
          onPointerOver={hop}
          className="ft-wordmark mt-20 select-none whitespace-nowrap text-center font-black leading-[0.85] tracking-[-0.06em]"
          style={{ fontSize: "clamp(4.5rem, 21vw, 21rem)" }}
        >
          <WordmarkLine text="PROTEIN." />
        </h2>

        {/* Bottom bar */}
        <div className="ft-bar mt-8 flex items-center justify-between gap-4 border-t border-[#72513e]/40 pt-6">
          <p className="text-sm text-[#8e7565]">© 2026 PROTEIN. All rights reserved.</p>

          <button
            type="button"
            onClick={backToTop}
            className="group/top inline-flex items-center gap-3 text-sm text-[#c5a991] transition-colors hover:text-[#f8edda]"
          >
            Back to top
            <span className="grid h-10 w-10 place-items-center rounded-full border border-[#d9a66b]/60 text-[#d9a66b] transition-colors group-hover/top:bg-[#d9a66b] group-hover/top:text-[#170e0b]">
              <svg className="ft-top-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 19V5M6 11l6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}