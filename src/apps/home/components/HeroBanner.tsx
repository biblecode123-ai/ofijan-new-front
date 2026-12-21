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
      className="relative z-0 -mt-16 h-[640px] min-h-[560px] w-full overflow-hidden bg-[#211c46] sm:h-[80vh] lg:h-[88vh]"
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

      <div className="absolute inset-0 bg-gradient-to-r from-[#191530]/95 via-[#191530]/70 to-[#191530]/35" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#191530]/85 via-transparent to-[#191530]/30" />

      <div className="absolute inset-0 z-10 flex items-center px-4 pb-20 pt-24 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-6xl text-left text-white">
          <div aria-hidden="true" className="mb-6 h-1 w-14 bg-[#f0b429]" />
          <p className="mb-4 text-sm font-semibold text-white/85">
            Ofijan Exams — Your Exam Companion
          </p>
          <h1 className="font-display mb-5 max-w-3xl text-4xl font-bold leading-[1.05] tracking-tight [text-shadow:0_1px_14px_rgba(0,0,0,0.4)] sm:text-5xl lg:text-6xl xl:text-7xl">
            Prepare for Ethiopia&rsquo;s University Exit Exam and GAT
          </h1>
          <p className="mb-8 max-w-xl text-base leading-relaxed text-white/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.4)] sm:text-lg">
            Practice department-based questions, model exams and detailed explanations. Build confidence with realistic timed practice.
          </p>

          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <Link
              href="/exams/exit-exam"
              className="rounded-lg bg-[#f0b429] px-6 py-3.5 text-center text-sm font-bold text-[#211c46] transition-colors hover:bg-white"
            >
              Start Exit Exam preparation
            </Link>
            <Link
              href="/exams/gat"
              className="rounded-lg border border-white/60 px-6 py-3.5 text-center text-sm font-bold text-white transition-colors hover:border-white hover:bg-white/10"
            >
              Prepare for GAT
            </Link>
            <div className="w-full rounded-xl border border-white/20 bg-white shadow-lg shadow-black/20 sm:w-80 md:w-96">
              <SearchBar />
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-5 right-4 z-20 flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/45 p-1.5 text-white backdrop-blur-md sm:bottom-6 sm:right-6">
        <button
          type="button"
          onClick={showPrevious}
          className="rounded-lg p-2 transition-colors hover:bg-white/15 focus-visible:outline-white"
          aria-label="Previous banner"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <div className="flex items-center gap-1.5 px-1" aria-label={`Slide ${currentSlide + 1} of ${SLIDES.length}`}>
          {SLIDES.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setCurrentSlide(index)}
              aria-label={`Show banner ${index + 1}`}
              aria-current={index === currentSlide ? "true" : undefined}
              className="flex h-6 w-6 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span
                aria-hidden="true"
                className={`block h-1.5 rounded-full transition-all motion-reduce:transition-none ${index === currentSlide ? "w-5 bg-[#f0b429]" : "w-1.5 bg-white/70"}`}
              />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIsPaused((paused) => !paused)}
          className="rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-white/15"
          aria-label={isPaused ? "Resume banner rotation" : "Pause banner rotation"}
        >
          {isPaused ? "Play" : "Pause"}
        </button>

        <button
          type="button"
          onClick={showNext}
          className="rounded-lg p-2 transition-colors hover:bg-white/15 focus-visible:outline-white"
          aria-label="Next banner"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </section>
  );
}
