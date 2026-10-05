"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

interface BlueprintProgressProps {
  /** Percentage 0–100 (clamped for rendering). */
  value: number;
  size?: "sm" | "md" | "lg";
  /** Tailwind background class for the fill. */
  color?: string;
  /** Tailwind background class for the track. */
  track?: string;
  label?: ReactNode;
  /** Optional value suffix (e.g. "%", " items"). */
  suffix?: string;
  showValue?: boolean;
  animate?: boolean;
  className?: string;
}

const SIZE_HEIGHTS: Record<NonNullable<BlueprintProgressProps["size"]>, string> = {
  sm: "h-1.5",
  md: "h-2.5",
  lg: "h-3.5",
};

export default function BlueprintProgress({
  value,
  size = "md",
  color = "bg-[#594fb6]",
  track = "bg-gray-100",
  label,
  suffix = "%",
  showValue = true,
  animate = true,
  className = "",
}: BlueprintProgressProps) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (animate) {
      const timer = requestAnimationFrame(() => setMounted(true));
      return () => cancelAnimationFrame(timer);
    }
    setMounted(true);
  }, [animate]);

  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2 mb-1.5">
          {label ? <span className="text-xs font-semibold text-gray-600">{label}</span> : <span />}
          {showValue && (
            <span className="text-xs font-bold text-gray-800 tabular-nums">
              {Math.round(clamped)}
              {suffix}
            </span>
          )}
        </div>
      )}
      <div
        ref={ref}
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={`w-full ${SIZE_HEIGHTS[size]} ${track} rounded-full overflow-hidden`}
      >
        <div
          className={`${color} h-full rounded-full transition-all duration-700 ease-out`}
          style={{ width: `${mounted ? clamped : 0}%` }}
        />
      </div>
    </div>
  );
}
