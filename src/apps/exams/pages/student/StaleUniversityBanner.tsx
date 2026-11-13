"use client";

import { RefObject } from 'react';
import { Building2 } from 'lucide-react';

interface StaleUniversityBannerProps {
  onDismiss: () => void;
  onReselect: () => void;
}

export default function StaleUniversityBanner({ onDismiss, onReselect }: StaleUniversityBannerProps) {
  return (
    <div className="mx-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-amber-300 bg-amber-50">
      <div className="flex items-start gap-3">
        <Building2 className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
        <div>
          <p className="text-sm font-bold text-amber-900">Reselect your university</p>
          <p className="text-xs text-amber-800 mt-1 leading-relaxed">
            Your saved university was recorded under an older college id that no longer matches our current list. Please pick your university again so your exam dashboard stays accurate.
          </p>
        </div>
      </div>
      <div className="flex gap-2 flex-shrink-0">
        <button
          type="button"
          onClick={() => {
            try { localStorage.setItem('univ_reselect_dismissed', '1'); } catch { /* ignore */ }
            onDismiss();
          }}
          className="px-4 py-2 text-xs font-semibold text-amber-800 border border-amber-300 rounded-lg hover:bg-amber-100 transition"
        >
          Later
        </button>
        <button
          type="button"
          onClick={onReselect}
          className="px-4 py-2 text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 rounded-lg shadow transition"
        >
          Reselect now
        </button>
      </div>
    </div>
  );
}
