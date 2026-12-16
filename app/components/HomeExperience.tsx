
"use client";

import { useState } from "react";
import Preloader from "./Preloader";

import BenefitsSection from "./BenefitsSection";
import CustomCursor from "./CustomCursor";
import Footer from "./Footer";
import Hero from "./Hero";
import IngredientSection from "./IngredientSection";
import Navbar from "./Navbar";
import ProductReveal from "./ProductReveal";
import SmoothScroll from "./SmoothScroll";
import TestimonialsSection from "./TestimonialsSection";

export default function HomeExperience() {
  const [loading, setLoading] = useState(true);
  const [heroReady, setHeroReady] = useState(false);

  return (
    <main>
      <CustomCursor />
      <SmoothScroll />

      <Navbar />
      <Hero ready={heroReady} />
      <IngredientSection />
      <ProductReveal />
      <BenefitsSection />
      <TestimonialsSection />
      <Footer />

      {loading && (
        <Preloader
          onReveal={() => setHeroReady(true)}
          onComplete={() => setLoading(false)}
        />
      )}
    </main>
  );
}
