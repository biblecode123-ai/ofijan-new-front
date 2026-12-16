"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import SearchBar from "@shared/components/SearchBar";

const SLIDES = [
  "/banner/ofijan 1.webp",
  "/banner/ofijan 2.webp",
  "/banner/ofijan 3.webp",
  "/banner/ofijan 4.webp",
];

export default function HeroBanner() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionPreference.matches || isPaused) return;

    const interval = window.setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % SLIDES.length);
    }, 7000);

    return () => window.clearInterval(interval);
  }, [isPaused]);

  const showPrevious = () =>
    setCurrentSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  const showNext = () =>
    setCurrentSlide((prev) => (prev + 1) % SLIDES.length);

  return (
    <section
      aria-label="Ofijan exam preparation"
      aria-roledescription="carousel"
      className="relative z-0 -mt-16 h-[60vh] min-h-[520px] w-full overflow-hidden bg-[#211c46] sm:h-[70vh] md:h-[80vh] lg:h-[90vh]"
    >
      {SLIDES.map((slide, index) => {
        const isVisible = !isMounted ? index === 0 : index === currentSlide;
        return (
          // The slides are decorative photos behind a dark overlay; the
          // heading, text and links on top carry the content, so the images
          // use alt="" and stay hidden from assistive technology.
          <div
            key={slide}
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${isVisible ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            <Image
              src={slide}
              alt=""
              fill
              priority={index === 0}
              loading={index === 0 ? "eager" : "lazy"}
              className="object-cover"
              sizes="100vw"
              quality={75}
              onLoad={() => {
                if (index === 0) {
                  (window as any).__bannerImagesLoaded = true;
                  window.dispatchEvent(new CustomEvent("banner-images-loaded"));
                }
              }}
            />
          </div>
        );
      })}

      <div className="absolute inset-0 bg-gradient-to-t from-[#191530]/90 via-[#191530]/55 to-[#191530]/45" />

      <div className="absolute bottom-5 right-4 z-20 flex items-center gap-2 rounded-2xl border border-white/15 bg-black/35 p-2 text-white shadow-xl backdrop-blur-md sm:bottom-6 sm:right-6">
        <button
          type="button"
          onClick={showPrevious}
          className="rounded-full p-2 transition-colors hover:bg-white/20 focus-visible:outline-white"
          aria-label="Previous banner"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="flex items-center gap-2" aria-label={`Slide ${currentSlide + 1} of ${SLIDES.length}`}>
          {SLIDES.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setCurrentSlide(index)}
              aria-label={`Show banner ${index + 1}`}
              aria-current={index === currentSlide ? "true" : undefined}
              className={`h-2 rounded-full transition-all motion-reduce:transition-none ${index === currentSlide ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIsPaused((paused) => !paused)}
          className="rounded-full px-2 py-1 text-xs font-semibold transition-colors hover:bg-white/20"
          aria-label={isPaused ? "Resume banner rotation" : "Pause banner rotation"}
        >
          {isPaused ? "Play" : "Pause"}
        </button>

        <button
          type="button"
          onClick={showNext}
          className="rounded-full p-2 transition-colors hover:bg-white/20 focus-visible:outline-white"
          aria-label="Next banner"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center text-white sm:px-6 md:px-8">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-white/85 sm:text-sm">
          Ofijan Exams — Your Exam Companion
        </p>
        <h1 className="mb-4 max-w-4xl font-display text-3xl font-bold leading-[1.1] [text-shadow:0_1px_14px_rgba(0,0,0,0.5)] sm:text-4xl md:text-5xl lg:text-6xl">
          Prepare for Ethiopia’s University Exit Exam and GAT
        </h1>
        <p className="mb-7 max-w-2xl text-sm leading-relaxed text-white/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.5)] sm:text-base md:text-lg">
          Practice department-based questions, model exams and detailed explanations. Build confidence with realistic timed practice.
        </p>

        <div className="flex w-full max-w-3xl flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/exams/exit-exam"
            className="w-full rounded-lg bg-white px-7 py-3 text-center text-sm font-bold text-[#211c46] transition-colors hover:bg-[#f0b429] sm:w-auto"
          >
            Start Exit Exam preparation
          </Link>
          <Link
            href="/exams/gat"
            className="w-full rounded-lg border border-white/80 bg-white/10 px-7 py-3 text-center text-sm font-bold text-white transition-colors hover:bg-white/20 sm:w-auto"
          >
            Prepare for GAT
          </Link>
          <div className="w-full rounded-2xl bg-white shadow-sm sm:w-80 md:w-96">
            <SearchBar />
          </div>
        </div>
      </div>
    </section>
  );
}
