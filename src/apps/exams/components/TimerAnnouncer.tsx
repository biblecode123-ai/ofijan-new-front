"use client";

import React from 'react';
import { timeWarningMessage } from '@shared/lib/examAutosave';

/**
 * Visually hidden aria-live region for the exam timer. Its text only changes
 * at the 5-minute, 1-minute and time-up thresholds, so screen readers hear a
 * short warning there instead of every tick of the visible clock.
 */
const TimerAnnouncer: React.FC<{ secondsLeft: number | null }> = ({ secondsLeft }) => (
  <div className="sr-only" aria-live="polite" aria-atomic="true">
    {timeWarningMessage(secondsLeft)}
  </div>
);

export default TimerAnnouncer;
