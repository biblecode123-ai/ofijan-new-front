"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { normaliseCode } from "@shared/lib/liveShow";

/** "Enter the code from the stream" — the page viewers type from the stage screen. */
export default function JoinForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const clean = normaliseCode(code);

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#2a1f6b] via-[#1a1442] to-[#0f0b24] text-white flex items-center justify-center p-4">
      <form
        className="w-full max-w-sm text-center"
        onSubmit={(e) => {
          e.preventDefault();
          if (clean.length >= 4) router.push(`/play/${clean}`);
        }}
      >
        <h1 className="text-3xl font-black">Join the live quiz</h1>
        <p className="mt-2 text-white/75">Type the code you see on the stream.</p>
        <label htmlFor="live-code" className="sr-only">Game code</label>
        <input
          id="live-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          autoFocus
          placeholder="K7Q2XM"
          className="mt-6 w-full rounded-2xl bg-white text-[#1a1442] text-center text-3xl font-black tracking-[0.25em] uppercase py-4 placeholder:text-[#1a1442]/25 outline-none focus:ring-4 focus:ring-amber-300"
        />
        <button
          type="submit"
          disabled={clean.length < 4}
          className="mt-4 w-full rounded-2xl bg-amber-400 text-amber-950 text-lg font-black py-4 disabled:opacity-50"
        >
          Join
        </button>
        <p className="mt-4 text-sm text-white/60">You&apos;ll need an Ofijan account so your points count for your league.</p>
      </form>
    </div>
  );
}
