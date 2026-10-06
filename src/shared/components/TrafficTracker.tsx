"use client";

import { useTrafficTracker } from '../hooks/useTraffic';

interface TrafficTrackerProps {
  type: 'exam' | 'blog' | 'scholarship' | 'static';
  slug?: string;
}

/**
 * A lightweight client component to handle traffic tracking
 * without forcing the entire page to be a client component.
 */
export default function TrafficTracker({ type, slug }: TrafficTrackerProps) {
  useTrafficTracker(type, slug);
  return null;
}
