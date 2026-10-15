'use client';

import {
  Star,
  MessageSquare,
  Building2,
  Calendar,
  MapPin,
  Users,
  BookOpen,
  TrendingUp,
} from 'lucide-react';
import type { University } from '../../lib/universityTypes';

interface StatisticsTabProps {
  university: University;
}

export default function StatisticsTab({ university }: StatisticsTabProps) {
  const stats = [
    {
      icon: Star,
      label: 'Average Rating',
      value: university.average_rating ? university.average_rating.toFixed(1) : 'N/A',
      suffix: '/ 5',
      color: 'bg-yellow-50 text-yellow-600',
    },
    {
      icon: MessageSquare,
      label: 'Total Reviews',
      value: university.total_reviews || 0,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      icon: Building2,
      label: 'Institution Type',
      value: university.institution_type === 'public' ? 'Public' : 'Private',
      color: 'bg-purple-50 text-purple-600',
    },
    {
      icon: Calendar,
      label: 'Generation',
      value: university.generation || 'N/A',
      color: 'bg-green-50 text-green-600',
    },
    {
      icon: Building2,
      label: 'Campuses',
      value: university.campuses_count || university.campuses?.length || 0,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      icon: MapPin,
      label: 'Distance from Addis',
      value: university.distance_from_addis !== undefined ? `${university.distance_from_addis} km` : 'N/A',
      color: 'bg-rose-50 text-rose-600',
    },
    {
      icon: Users,
      label: 'Students on Ofijan',
      value: university.students_on_ofijan || 0,
      color: 'bg-cyan-50 text-cyan-600',
    },
    {
      icon: BookOpen,
      label: 'Study Plans',
      value: university.study_plans_count || 0,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      icon: TrendingUp,
      label: 'Exam Attempts',
      value: university.exam_attempts_count || 0,
      color: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {stats.map((stat, i) => {
        const Icon = stat.icon;
        return (
          <div
            key={i}
            className="bg-white rounded-2xl border border-gray-200 p-5 hover:shadow-md transition-shadow"
          >
            <div className={`w-10 h-10 ${stat.color} rounded-xl flex items-center justify-center mb-3`}>
              <Icon className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
              {stat.label}
            </p>
            <p className="text-2xl font-bold text-gray-900">
              {stat.value}
              {stat.suffix && (
                <span className="text-sm font-normal text-gray-400 ml-1">{stat.suffix}</span>
              )}
            </p>
          </div>
        );
      })}
    </div>
  );
}
