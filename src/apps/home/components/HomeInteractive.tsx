"use client";

import { type ReactNode, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import SearchBar from "@shared/components/SearchBar";
import type { HomepageViewModel } from "../lib/homeTypes";
import HomeMostAttempted from "./HomeMostAttempted";

// Move outside component so it is not re-created on every render
const SLIDES = [
  '/banner/ofijan 1.webp',
  '/banner/ofijan 2.webp', 
  '/banner/ofijan 3.webp',
  '/banner/ofijan 4.webp',
];

interface HomeInteractiveProps {
  data: HomepageViewModel;
  departmentsView: ReactNode;
  modeCards?: ReactNode;
}

export default function HomeInteractive({
  data,
  departmentsView,
  modeCards,
}: HomeInteractiveProps) {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full">
      {/* Container with aspect ratio and background color for perceived performance */}
      <div className="w-full h-[60vh] sm:h-[70vh] md:h-[80vh] lg:h-[90vh] landscape:h-screen -mt-16 relative z-0 bg-[#211c46] overflow-hidden">
        {SLIDES.map((slide, index) => (
          <div
            key={slide}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              index === currentSlide ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <Image
              src={slide}
              alt={`Banner ${index + 1}`}
              fill
              // Priority for the first slide to improve LCP
              priority={index === 0}
              // Use eager for first, lazy for others to save bandwidth
              loading={index === 0 ? "eager" : "lazy"}
              className="object-cover"
              sizes="100vw"
              quality={75}
              onLoad={() => {
                if (index === 0 && typeof window !== 'undefined') {
                  (window as any).__bannerImagesLoaded = true;
                  window.dispatchEvent(new CustomEvent("banner-images-loaded"));
                }
              }}
            />
          </div>
        ))}

        {/* Overlay: deeper at the base so headline and actions stay readable over any slide */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#191530]/85 via-[#191530]/40 to-[#191530]/40" />

        {/* Combined Control Panel */}
        <div className="absolute bottom-6 right-6 flex items-center gap-3 z-20 bg-black/30 backdrop-blur-md rounded-2xl p-3 border border-white/10 shadow-2xl">
          <button
            onClick={() => setCurrentSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
            className="p-2 rounded-full bg-white/10 hover:bg-white/25 text-white transition-all duration-300 group"
            aria-label="Previous slide"
          >
            <svg className="w-5 h-5 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="flex gap-2">
            {SLIDES.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  index === currentSlide
                    ? 'w-6 bg-white'
                    : 'w-2 bg-white/40 hover:bg-white/60 hover:w-3'
                }`}
              />
            ))}
          </div>

          <button
            onClick={() => setCurrentSlide((prev) => (prev + 1) % SLIDES.length)}
            className="p-2 rounded-full bg-white/10 hover:bg-white/25 text-white transition-all duration-300 group"
            aria-label="Next slide"
          >
            <svg className="w-5 h-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Content: one statement, one line of support, two actions */}
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 px-4 sm:px-6 md:px-8 text-center text-white">
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.1] mb-4 max-w-3xl [text-shadow:0_1px_14px_rgba(0,0,0,0.45)] animate-in fade-in slide-in-from-bottom-4 duration-700">
            Practice the exam that decides your next step
          </h1>
          <p className="text-sm sm:text-base md:text-lg mb-6 opacity-90 max-w-xl leading-relaxed [text-shadow:0_1px_10px_rgba(0,0,0,0.45)] animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150">
            Exit exams, GAT, COC and department mocks — timed practice with instant feedback, free to start.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
            <Link
              href="/exams"
              className="w-full sm:w-auto px-7 py-3 bg-white text-[#211c46] rounded-lg font-bold text-sm hover:bg-gold transition-colors"
            >
              Browse exams
            </Link>
            <div className="w-full sm:w-80 md:w-96 rounded-2xl bg-white shadow-sm">
              <SearchBar />
            </div>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="w-full mt-2 sm:mt-4 md:mt-8 px-2 sm:px-4 md:px-6 lg:px-8 relative z-10">
        <div key="most-attempted">
          <HomeMostAttempted exams={data.exams} />
        </div>
        <div key="departments">{departmentsView}</div>
        {modeCards && <div key="modes">{modeCards}</div>}
      </div>
    </div>
  );
}