"use client";

import React from 'react';
import { AlertCircle, CheckCircle2, CloudOff, Loader2 } from 'lucide-react';
import { syncStatusText, type SyncStatus } from '@shared/lib/answerSync';

/**
 * Small "answers saved" line for the exam header. The words carry the state
 * (the icon and colour only repeat it) and sit in a polite live region, so a
 * screen reader hears changes without being interrupted.
 */
const AnswerSyncStatus: React.FC<{ status: SyncStatus; className?: string; tone?: 'light' | 'dark' }> = ({
  status,
  className = '',
  tone = 'light',
}) => {
  const text = syncStatusText(status);
  const onDark = tone === 'dark';
  const color =
    status === 'saved'
      ? onDark ? 'text-green-200' : 'text-green-700'
      : status === 'offline' || status === 'partial' || status === 'stopped' || status === 'closed'
        ? onDark ? 'text-amber-200' : 'text-amber-700'
        : onDark ? 'text-purple-100' : 'text-gray-500';
  const Icon =
    status === 'saved'
      ? CheckCircle2
      : status === 'saving' || status === 'pending'
        ? Loader2
        : status === 'offline'
          ? CloudOff
          : AlertCircle;
  return (
    <p role="status" aria-live="polite" aria-atomic="true" className={`flex items-center gap-1.5 text-xs ${color} ${className}`}>
      {text && (
        <>
          <Icon className={`w-3.5 h-3.5 shrink-0 ${status === 'saving' ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{text}</span>
        </>
      )}
    </p>
  );
};

export default AnswerSyncStatus;
