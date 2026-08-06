"use client";

import { type ReactNode, useState, useEffect } from "react";
import Image from "next/image";
import SearchBar from "@shared/components/SearchBar";
import type { HomepageViewModel } from "../lib/homeTypes";
import { TrendingUp, Target, Award, Zap } from "lucide-react";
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
      <div className="w-full h-[60vh] sm:h-[70vh] md:h-[80vh] lg:h-[90vh] landscape:h-screen -mt-16 relative z-0 bg-black overflow-hidden">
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

        {/* Overlays */}
        <div className="absolute inset-0 bg-black/50 z-0" />

        {/* Combined Control Panel */}
        <div className="absolute bottom-6 right-6 flex items-center gap-3 z-20 bg-black/30 backdrop-blur-md rounded-2xl p-3 border border-white/10 shadow-2xl">
          <button
            onClick={() => setCurrentSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
            className="p-2 rounded-full bg-white/10 hover:bg-white/25 text-white transition-all duration-300 hover:scale-110 group"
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
                    ? 'w-6 bg-white shadow-lg shadow-white/50'
                    : 'w-2 bg-white/40 hover:bg-white/60 hover:w-3'
                }`}
              />
            ))}
          </div>

          <button
            onClick={() => setCurrentSlide((prev) => (prev + 1) % SLIDES.length)}
            className="p-2 rounded-full bg-white/10 hover:bg-white/25 text-white transition-all duration-300 hover:scale-110 group"
            aria-label="Next slide"
          >
            <svg className="w-5 h-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 px-2 sm:px-4 md:px-6 text-center text-white">
          <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-5xl font-extrabold mb-1 sm:mb-2 md:mb-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
            Welcome, Ethiopian Students!
          </h1>
          <p className="text-xs sm:text-sm md:text-lg lg:text-xl mb-4 sm:mb-8 md:mb-8 opacity-90 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
            Learn, study and test your limits with OFIJAN!
          </p>

          <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-2 sm:p-6 border border-white/20 shadow-2xl">
              <div className="flex items-center justify-center gap-2 mb-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                <h3 className="text-white font-bold text-sm sm:text-base">Boost Your Success</h3>
              </div>
              <p className="text-white/90 text-xs sm:text-sm text-center mb-2 leading-relaxed">
                Professionalize your study and increase your exam passing rate with our smart learning platform
              </p>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="bg-white/10 rounded-xl p-2 text-center">
                  <Target className="w-5 h-5 text-blue-400 mx-auto mb-1" />
                  <p className="text-white text-[10px] sm:text-xs font-semibold">Targeted Practice</p>
                </div>
                <div className="bg-white/10 rounded-xl p-2 text-center">
                  <Award className="w-5 h-5 text-yellow-400 mx-auto mb-1" />
                  <p className="text-white text-[10px] sm:text-xs font-semibold">Track Progress</p>
                </div>
                <div className="bg-white/10 rounded-xl p-2 text-center">
                  <Zap className="w-5 h-5 text-orange-400 mx-auto mb-1" />
                  <p className="text-white text-[10px] sm:text-xs font-semibold">Fast Results</p>
                </div>
              </div>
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