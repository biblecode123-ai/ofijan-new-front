'use client';

import {
  Home,
  UtensilsCrossed,
  BookOpen,
  Wifi,
  Droplets,
  Zap,
  Heart,
  Dumbbell,
  TreePine,
} from 'lucide-react';
import type { University } from '../../lib/universityTypes';

interface StudentLifeTabProps {
  university: University;
}

const lifeAspects = [
  { key: 'cost_of_living', label: 'Cost of Living', icon: Home, suffix: 'ETB/month' },
  { key: 'dormitory_quality', label: 'Dormitory Quality', icon: Home },
  { key: 'cafeteria', label: 'Cafeteria', icon: UtensilsCrossed },
  { key: 'library', label: 'Library', icon: BookOpen },
  { key: 'internet', label: 'Internet', icon: Wifi },
  { key: 'water', label: 'Water Supply', icon: Droplets },
  { key: 'electricity', label: 'Electricity', icon: Zap },
  { key: 'healthcare', label: 'Healthcare', icon: Heart },
  { key: 'sports', label: 'Sports & Recreation', icon: Dumbbell },
  { key: 'environment', label: 'Environment', icon: TreePine },
];

export default function StudentLifeTab({ university }: StudentLifeTabProps) {
  const studentLifeData = (university as any).student_life || {};

  const hasData = lifeAspects.some(
    (aspect) => studentLifeData[aspect.key]
  );

  if (!hasData && !university.general_notes) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Home className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No student life data</h3>
        <p className="text-sm text-gray-500">
          Student life information is not available for this university yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Life Aspects Grid */}
      {hasData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {lifeAspects.map((aspect) => {
            const value = studentLifeData[aspect.key];
            if (!value) return null;
            const Icon = aspect.icon;
            return (
              <div
                key={aspect.key}
                className="bg-white rounded-2xl border border-gray-200 p-5 hover:shadow-md transition-shadow"
              >
                <div className="w-10 h-10 bg-[#594fb6]/10 rounded-xl flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5 text-[#594fb6]" />
                </div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                  {aspect.label}
                </p>
                <p className="text-gray-900 font-medium">
                  {value}
                  {aspect.suffix && ` ${aspect.suffix}`}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* General Lifestyle Notes */}
      {university.general_notes && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Lifestyle Notes</h3>
          <p className="text-gray-600 leading-relaxed whitespace-pre-line">
            {university.general_notes}
          </p>
        </div>
      )}
    </div>
  );
}
