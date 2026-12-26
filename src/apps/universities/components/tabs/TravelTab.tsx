'use client';

import { MapPin, Clock, Bus, DollarSign, Star, Lightbulb } from 'lucide-react';
import type { TravelRoute } from '../../lib/universityTypes';

interface TravelTabProps {
  travelRoute?: TravelRoute;
  distanceFromAddis?: number;
}

export default function TravelTab({ travelRoute, distanceFromAddis }: TravelTabProps) {
  const hasData = travelRoute || distanceFromAddis !== undefined;

  if (!hasData) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Bus className="w-8 h-8 text-gray-400" />
        </div>
        <h2 className="text-lg font-semibold text-gray-900 mb-2">No travel information</h2>
        <p className="text-sm text-gray-500">Travel details are not available for this university yet.</p>
      </div>
    );
  }

  const info = travelRoute || {} as TravelRoute;

  const travelInfo = [
    {
      icon: MapPin,
      label: 'Distance from Addis Ababa',
      value: (info as any).distance_from_addis !== undefined ? `${(info as any).distance_from_addis} km` : distanceFromAddis !== undefined ? `${distanceFromAddis} km` : null,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      icon: Clock,
      label: 'Estimated Travel Time',
      value: (info as any).travel_time,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      icon: Bus,
      label: 'Transportation Types',
      value: (info as any).transportation_types,
      color: 'bg-green-50 text-green-600',
    },
    {
      icon: MapPin,
      label: 'Major Transit Cities',
      value: (info as any).major_transit_cities,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      icon: DollarSign,
      label: 'Estimated Cost',
      value: (info as any).estimated_cost !== undefined ? `${(info as any).estimated_cost} ETB` : null,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      icon: Star,
      label: 'Best Travel Option',
      value: (info as any).best_travel_option,
      color: 'bg-rose-50 text-rose-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Travel Info Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {travelInfo
          .filter((item) => item.value)
          .map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={i} className="bg-white rounded-2xl border border-gray-200 p-5">
                <div className={`w-10 h-10 ${item.color} rounded-xl flex items-center justify-center mb-3`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                  {item.label}
                </p>
                <p className="text-lg font-bold text-gray-900">{item.value}</p>
              </div>
            );
          })}
      </div>

      {/* Travel Tips */}
      {info.travel_tips && (
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-200 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900 mb-3">
            <Lightbulb className="w-5 h-5 text-amber-500" />
            Travel Tips
          </h2>
          <p className="text-gray-700 leading-relaxed whitespace-pre-line">{info.travel_tips}</p>
        </div>
      )}
    </div>
  );
}
