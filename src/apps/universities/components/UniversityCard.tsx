'use client';

import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Star, Building2, Users } from 'lucide-react';
import type { University } from '../lib/universityTypes';
import { cn } from '@shared/components/ui/utils';

interface UniversityCardProps {
  university: University;
}

export default function UniversityCard({ university }: UniversityCardProps) {
  const rating = university.average_rating || 0;
  const reviewCount = university.total_reviews || 0;
  const uniName = university.name || 'University';
  const detailUrl = university.id ? `/student/universities/${university.id}` : '#';

  return (
    <Link
      href={detailUrl}
      className="group block bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl hover:shadow-[#594fb6]/10 hover:border-[#594fb6]/30 transition-all duration-300 transform hover:-translate-y-1 cursor-pointer"
    >
      {/* Cover Image */}
      <div className="relative h-40 bg-gradient-to-br from-[#594fb6]/10 to-[#7c6fd4]/10 overflow-hidden">
        {university.cover_image && typeof university.cover_image === 'string' && university.cover_image.trim() !== '' ? (
          <Image
            src={university.cover_image}
            alt={uniName}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Building2 className="w-16 h-16 text-[#594fb6]/20" />
          </div>
        )}
        {/* Badge */}
        <div className="absolute top-3 left-3">
          <span
            className={cn(
              'px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-sm',
              university.institution_type === 'private'
                ? 'bg-emerald-500/90 text-white'
                : 'bg-blue-500/90 text-white'
            )}
          >
            {university.institution_type === 'private' ? 'Private' : 'Public'}
          </span>
        </div>
        {/* Logo */}
        <div className="absolute -bottom-6 left-4">
          <div className="w-14 h-14 rounded-xl bg-white shadow-lg border-2 border-white overflow-hidden flex items-center justify-center">
            {university.logo && typeof university.logo === 'string' && university.logo.trim() !== '' ? (
              <Image
                src={university.logo}
                alt={`${uniName} logo`}
                width={56}
                height={56}
                className="w-full h-full object-contain p-1"
              />
            ) : (
              <span className="text-lg font-bold text-[#594fb6]">
                {uniName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 pt-8">
        <h3 className="font-bold text-gray-900 text-base leading-tight group-hover:text-[#594fb6] transition-colors line-clamp-2 min-h-[2.5rem]">
          {uniName}
        </h3>

        <div className="flex items-center gap-2 mt-2 text-sm text-gray-500">
          <MapPin className="w-3.5 h-3.5" />
          <span>{university.city || 'Ethiopia'}</span>
          {university.generation && (
            <>
              <span className="text-gray-300">|</span>
              <span>{university.generation}</span>
            </>
          )}
        </div>

        {/* Rating */}
        <div className="flex items-center gap-2 mt-3">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={cn(
                  'w-4 h-4',
                  star <= Math.round(rating || 0)
                    ? 'fill-yellow-400 text-yellow-400'
                    : 'fill-gray-200 text-gray-200'
                )}
              />
            ))}
          </div>
          <span className="text-sm font-semibold text-gray-700">
            {(rating && rating > 0) ? rating.toFixed(1) : 'N/A'}
          </span>
          <span className="text-xs text-gray-400">({reviewCount})</span>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-100">
          {(university.distance_from_addis != null && university.distance_from_addis !== 0) && (
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <MapPin className="w-3 h-3" />
              <span>{university.distance_from_addis} km</span>
            </div>
          )}
          {(university.campuses_count != null && university.campuses_count > 0) && (
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Building2 className="w-3 h-3" />
              <span>{university.campuses_count} campus{university.campuses_count !== 1 ? 'es' : ''}</span>
            </div>
          )}
        </div>

        {/* View Details Button */}
        <div className="mt-4">
          <span className="w-full inline-flex items-center justify-center px-4 py-2 bg-gray-50 group-hover:bg-[#594fb6] text-gray-600 group-hover:text-white rounded-xl text-sm font-medium transition-all duration-300">
            View Details
          </span>
        </div>
      </div>
    </Link>
  );
}
