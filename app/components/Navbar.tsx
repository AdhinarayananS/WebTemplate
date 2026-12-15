
"use client";

import { ArrowUpRight } from "lucide-react";

export default function Navbar() {
  return (
    <nav className="absolute top-0 left-0 z-50 w-full px-6 md:px-16 py-7 flex items-center justify-between text-[#f8edda]">

      <a href="/" className="text-xl font-black tracking-tight">
        PROTEIN<span className="text-[#c98b55]">.</span>
      </a>

      <div className="hidden md:flex items-center gap-10 text-sm uppercase tracking-widest">
        <a href="#ingredients" className="hover:text-[#c98b55] transition">
          Ingredients
        </a>
        <a href="#benefits" className="hover:text-[#c98b55] transition">
          Benefits
        </a>
        <a href="#product" className="hover:text-[#c98b55] transition">
          Our Product
        </a>
      </div>

      <a
        href="#product"
        className="flex items-center gap-2 rounded-full border border-[#f8edda]/40 px-5 py-3 text-xs uppercase tracking-wider hover:bg-[#f8edda] hover:text-[#21130f] transition"
      >
        Discover More
        <ArrowUpRight size={15} />
      </a>
    </nav>
  );
}
