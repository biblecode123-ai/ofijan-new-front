'use client';

import { MapPin, Building2, Compass, CheckCircle } from 'lucide-react';
import type { Campus } from '../../lib/universityTypes';

interface CampusesTabProps {
  campuses?: Campus[];
}

export default function CampusesTab({ campuses }: CampusesTabProps) {
  if (!campuses || campuses.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Building2 className="w-8 h-8 text-gray-400" />
        </div>
        <h2 className="text-lg font-semibold text-gray-900 mb-2">No campuses listed</h2>
        <p className="text-sm text-gray-500">Campus information is not available for this university yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">\n      <h2 className="sr-only">University campuses</h2>
      <p className="text-sm text-gray-500 mb-4">
        {campuses.length} campus{campuses.length !== 1 ? 'es' : ''} found
      </p>
      {campuses.map((campus) => (
        <div
          key={campus.id}
          className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-md transition-shadow"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-[#594fb6]/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <Building2 className="w-6 h-6 text-[#594fb6]" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-gray-900 text-lg">{campus.name}</h3>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-500">
                {campus.city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {campus.city}
                  </span>
                )}
                {campus.address && (
                  <span className="text-gray-400">|</span>
                )}
                {campus.address && <span>{campus.address}</span>}
              </div>
              {campus.description && (
                <p className="mt-3 text-gray-600 text-sm leading-relaxed">{campus.description}</p>
              )}
              {campus.facilities && (
                <div className="mt-3">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Facilities</p>
                  <div className="flex flex-wrap gap-2">
                    {campus.facilities.split(',').map((facility, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-50 text-green-700 rounded-lg text-xs font-medium"
                      >
                        <CheckCircle className="w-3 h-3" />
                        {facility.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {campus.map_url && (
                <a
                  href={campus.map_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 mt-3 px-3 py-1.5 bg-[#594fb6]/10 text-[#594fb6] rounded-lg text-sm font-medium hover:bg-[#594fb6]/20 transition-colors"
                >
                  <Compass className="w-4 h-4" />
                  View on Map
                </a>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
