"use client";

import Image from "next/image";
import Link from "next/link";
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

  return (
    <section
      aria-labelledby={variant === "compact" ? "ofijan-app-promo-compact" : "ofijan-app-heading"}
      className={variant === "compact" ? "mx-auto my-8 max-w-6xl px-4 sm:px-6 lg:px-8" : "bg-white px-4 py-12 sm:px-6 sm:py-14 lg:px-8"}
    >
      <div className={variant === "compact" ? "flex flex-col gap-5 rounded-2xl border border-[#eceaf3] bg-white p-5 shadow-[0_5px_22px_rgba(31,28,68,0.06)] sm:flex-row sm:items-center sm:justify-between sm:p-6" : "mx-auto grid max-w-7xl gap-6 rounded-2xl border border-[#eceaf3] bg-white p-6 shadow-[0_5px_22px_rgba(31,28,68,0.06)] sm:grid-cols-[1fr_auto] sm:items-center sm:p-8"}>
        <div className="flex items-start gap-4">
          <Image
            src="/images/ofijan_icon.png"
            alt="Ofijan Exams app icon"
            width={variant === "compact" ? 52 : 64}
            height={variant === "compact" ? 52 : 64}
            className={variant === "compact" ? "h-[52px] w-[52px] shrink-0 rounded-lg" : "h-16 w-16 shrink-0 rounded-xl"}
          />
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">Ofijan for Android</p>
            <h2 id={variant === "compact" ? "ofijan-app-promo-compact" : "ofijan-app-heading"} className="mt-1 text-xl font-bold leading-snug text-ink sm:text-2xl">
              Study and practise with Ofijan on your phone.
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft sm:text-base">
              Keep Exit Exam and NGAT/GAT practice close at hand. Use the Android app whenever you have time to study.
            </p>
          </div>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Get Ofijan Exams on Google Play (opens in a new tab)"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Get the Android app <span aria-hidden="true" className="ml-2">↗</span>
          </a>
          <span className="text-xs text-ink-soft">Free to download · Google Play</span>
        </div>
      </div>
      {variant === "compact" ? (
        <p className="mt-2 text-xs text-ink-soft">
          <Link href="/exams/exit-exam" className="underline underline-offset-2 hover:text-primary">Continue practising on the website</Link>
        </p>
      ) : null}
    </section>
  );
}
