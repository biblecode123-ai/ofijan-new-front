"use client";

import Image from "next/image";
import { useAuth } from "@shared/contexts/AuthContext";

const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.eluzay.ofijanexams";

interface AppDownloadPromoProps {
  variant?: "full" | "compact";
  audience?: "guests" | "all";
}

export default function AppDownloadPromo({
  variant = "full",
  audience = "guests",
}: AppDownloadPromoProps) {
  const { isLoggedIn, isLoading } = useAuth();

  // The homepage version is guest-only. Student pages can explicitly request
  // the compact version for both free and Premium users.
  if (isLoading || (audience === "guests" && isLoggedIn)) return null;

  if (variant === "compact") {
    return (
      <section
        aria-labelledby="ofijan-app-promo-compact"
        className="mx-auto my-8 max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="relative isolate flex flex-col gap-5 overflow-hidden rounded-2xl border border-[#e5e0ff] bg-gradient-to-r from-[#f6f4ff] via-white to-[#fffaf0] p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-[#a99ff0]/20 blur-2xl" />
          <div className="relative flex items-start gap-4">
            <Image
              src="/images/ofijan_icon.png"
              alt=""
              width={56}
              height={56}
              className="h-14 w-14 shrink-0 rounded-2xl shadow-sm"
            />
            <div className="max-w-2xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#766bbd]">Ofijan for Android</p>
              <h2 id="ofijan-app-promo-compact" className="mt-1 text-lg font-bold tracking-tight text-[#211c46] sm:text-xl">
                Take your exam preparation with you.
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Practise Exit Exam and GAT questions from your Android phone, wherever you are.
              </p>
            </div>
          </div>
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Download Ofijan Exams for Android from Google Play (opens in a new tab)"
            className="relative inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#211c46] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#594fb6] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#594fb6]/25"
          >
            Get the Android app <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="ofijan-app-heading"
      className="relative isolate overflow-hidden bg-[#f7f6ff] px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-[#594fb6]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-[#a99ff0]/25 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <div className="max-w-xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#594fb6]/15 bg-white/80 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#594fb6] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#eab308]" />
            Ofijan for Android
          </div>

          <h2
            id="ofijan-app-heading"
            className="text-3xl font-bold leading-tight tracking-tight text-[#211c46] sm:text-4xl lg:text-5xl"
          >
            Your exam preparation companion,{" "}
            <span className="text-[#594fb6]">now in your pocket.</span>
          </h2>

          <p className="mt-5 max-w-lg text-base leading-8 text-slate-600 sm:text-lg">
            Prepare for Exit Exams and GAT with Ofijan. Take your exam
            preparation with you and practise whenever it fits your day.
          </p>

          <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <a
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Get Ofijan Exams on Google Play (opens in a new tab)"
              className="group inline-flex min-h-14 items-center gap-3 rounded-xl bg-[#211c46] px-5 py-3 text-white shadow-lg shadow-[#211c46]/20 transition duration-200 hover:-translate-y-0.5 hover:bg-[#594fb6] hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#594fb6]/30"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-7 w-7 shrink-0">
                <path fill="#34A853" d="M3.2 2.7c-.3.3-.5.8-.5 1.4v15.8c0 .6.2 1.1.5 1.4l9-9.3z" />
                <path fill="#4285F4" d="m14.2 13.1-2 2.1 2.9 2.9 5.1-2.9c.8-.5.8-1.3 0-1.8l-4.2-2.4z" />
                <path fill="#FBBC04" d="m3.2 2.7 11 11.3 2.9-2.9-12-6.9c-.7-.4-1.4-.6-1.9-1.5z" />
                <path fill="#EA4335" d="m3.2 21.3 11-11.3 2.9 2.9-12 6.9c-.7.4-1.4.6-1.9 1.5z" />
              </svg>
              <span className="flex flex-col text-left leading-tight">
                <span className="text-[10px] font-medium uppercase tracking-wider text-white/70">Get it on</span>
                <span className="text-base font-bold">Google Play</span>
              </span>
              <span aria-hidden="true" className="ml-1 text-xl transition-transform group-hover:translate-x-1">→</span>
            </a>

            <span className="text-sm font-medium text-slate-500">
              Free to download
            </span>
          </div>

          <p className="mt-5 text-xs leading-5 text-slate-500">
            Android app · Official Ofijan Exams application
          </p>
        </div>

        <div className="relative mx-auto flex w-full max-w-md items-center justify-center py-2">
          <div
            aria-hidden="true"
            className="absolute h-[82%] w-[82%] rounded-full bg-gradient-to-br from-[#dcd7ff] via-[#eeeaff] to-[#fff3c4] blur-2xl"
          />
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Download the Ofijan Exams Android app from Google Play"
            className="group relative block w-[min(74%,280px)] -rotate-3 rounded-[2.7rem] border border-white/80 bg-[#17152b] p-2.5 shadow-[0_28px_70px_-22px_rgba(44,35,105,0.55)] transition duration-300 hover:-translate-y-2 hover:rotate-0 hover:shadow-[0_36px_80px_-22px_rgba(44,35,105,0.65)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#594fb6]/40"
          >
            <div className="relative overflow-hidden rounded-[2.1rem] bg-white">
              <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-[#17152b]" />
              <div className="flex min-h-[390px] flex-col items-center bg-gradient-to-b from-[#f4f1ff] via-white to-white px-5 pb-7 pt-12 text-center sm:min-h-[420px]">
                <Image
                  src="/images/ofijan_icon.png"
                  alt="Ofijan Exams app icon"
                  width={76}
                  height={76}
                  className="h-[76px] w-[76px] rounded-[20px] shadow-lg shadow-[#594fb6]/20"
                />
                <p className="mt-4 text-xl font-extrabold tracking-tight text-[#211c46]">OFIJAN</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#766bbd]">Your Exam Companion</p>
                <div className="mt-7 w-full rounded-2xl border border-[#e8e5f7] bg-white p-4 text-left shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#8b83b9]">Prepare with confidence</p>
                  <p className="mt-2 text-sm font-bold text-[#211c46]">Exit Exam &amp; GAT practice</p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#eeeafb]">
                    <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-[#594fb6] to-[#9b91ed]" />
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-[#f5f3ff] p-3">
                      <span className="block text-[9px] font-semibold text-[#766bbd]">EXIT EXAM</span>
                      <span className="mt-1 block text-xs font-bold text-[#211c46]">Practice</span>
                    </div>
                    <div className="rounded-xl bg-[#fff8e5] p-3">
                      <span className="block text-[9px] font-semibold text-[#a47b16]">GAT</span>
                      <span className="mt-1 block text-xs font-bold text-[#211c46]">Prepare</span>
                    </div>
                  </div>
                </div>
                <span className="mt-auto pt-5 text-[10px] font-semibold text-[#8a86a1]">Tap to get the Android app ↗</span>
              </div>
            </div>
          </a>

          <div aria-hidden="true" className="absolute -right-1 top-12 rounded-2xl border border-white/80 bg-white/95 px-4 py-3 shadow-xl shadow-[#594fb6]/10 sm:right-0">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">Study anywhere</span>
            <span className="mt-0.5 block text-sm font-bold text-[#594fb6]">Ofijan Exams</span>
          </div>
          <div aria-hidden="true" className="absolute -bottom-1 left-0 rounded-xl border border-white/80 bg-white/95 px-3.5 py-2.5 shadow-xl shadow-[#594fb6]/10 sm:left-1">
            <span className="text-xs font-bold text-[#211c46]">Exit Exam + GAT</span>
          </div>
        </div>
      </div>
    </section>
  );
}
