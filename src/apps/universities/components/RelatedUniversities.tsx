'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Star, MapPin, ArrowRight } from 'lucide-react';
import type { University } from '../lib/universityTypes';
import { cn } from '@shared/components/ui/utils';

interface RelatedUniversitiesProps {
  universities: University[];
  loading: boolean;
}

export default function RelatedUniversities({ universities, loading }: RelatedUniversitiesProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-200 p-4 animate-pulse">
            <div className="h-24 bg-gray-200 rounded-xl mb-3" />
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-3 bg-gray-200 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (universities.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {universities.map((uni) => {
        const rating = uni.average_rating || 0;
        return (
          <Link
            key={uni.id}
            href={`/student/universities/${encodeURIComponent(uni.slug || String(uni.id))}`}
            className="group bg-white rounded-2xl border border-gray-200 p-4 hover:shadow-lg hover:border-[#594fb6]/30 transition-all duration-300"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-[#594fb6]/10 rounded-xl flex items-center justify-center flex-shrink-0">
                {uni.logo ? (
                  <Image src={uni.logo} alt="" width={40} height={40} className="w-10 h-10 rounded-xl object-contain" />
                ) : (
                  <span className="text-[#594fb6] font-bold text-sm">
                    {uni.name.charAt(0)}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <h4 className="font-semibold text-gray-900 text-sm leading-tight group-hover:text-[#594fb6] transition-colors line-clamp-2">
                  {uni.name}
                </h4>
                <div className="flex items-center gap-1 mt-0.5">
                  <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                  <span className="text-xs text-gray-500">
                    {rating > 0 ? rating.toFixed(1) : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <MapPin className="w-3 h-3" />
              <span>{uni.city || 'Ethiopia'}</span>
              <span
                className={cn(
                  'ml-auto px-1.5 py-0.5 rounded text-[10px] font-semibold',
                  uni.institution_type === 'public'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-green-100 text-green-700'
                )}
              >
                {uni.institution_type === 'public' ? 'Public' : 'Private'}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1 text-xs text-[#594fb6] font-medium group-hover:gap-2 transition-all">
              View Details <ArrowRight className="w-3 h-3" />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
