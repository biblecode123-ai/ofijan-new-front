'use client';

import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Star, Building2, ChevronRight } from 'lucide-react';
import type { University } from '../lib/universityTypes';
import { cn } from '@shared/components/ui/utils';

interface UniversityCardProps {
  university: University;
}

const GENERATION_SHORT: Record<string, string> = {
  '1': '1st generation',
  '2': '2nd generation',
  '3': '3rd generation',
  '4': '4th generation',
};

function hasImage(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

/**
 * Compact directory card. The whole card is one link to the university's
 * readable /student/universities/{slug} page. Ratings show only when students
 * have reviewed the university, so an empty profile never reads as "0 stars".
 */
export default function UniversityCard({ university }: UniversityCardProps) {
  const rating = Number(university.average_rating || 0);
  const reviewCount = Number(university.total_reviews || 0);
  const uniName = university.name || 'University';
  const key = university.slug || (university.id != null ? String(university.id) : '');
  const detailUrl = key ? `/student/universities/${encodeURIComponent(key)}` : '/student/universities';
  const generation = university.institution_type === 'public'
    ? GENERATION_SHORT[String(university.generation ?? '').replace(/[^0-9]/g, '')]
    : undefined;
  const place = [university.city, university.region].filter(Boolean).join(', ');
  const campuses = Number(university.campuses_count || 0);

  return (
    <Link
      href={detailUrl}
      className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-4 transition-all duration-200 hover:border-[#594fb6]/40 hover:shadow-lg hover:shadow-[#594fb6]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#594fb6] focus-visible:ring-offset-2 motion-safe:hover:-translate-y-0.5"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#594fb6]/15 bg-[#594fb6]/5">
          {hasImage(university.logo) ? (
            <Image
              src={university.logo}
              alt=""
              width={48}
              height={48}
              className="h-full w-full object-contain p-1"
            />
          ) : (
            <span className="text-lg font-bold text-[#594fb6]" aria-hidden="true">
              {uniName.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold leading-snug text-gray-900 transition-colors group-hover:text-[#594fb6]">
            {uniName}
          </h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-xs font-medium',
                university.institution_type === 'private'
                  ? 'bg-amber-50 text-amber-800'
                  : 'bg-[#594fb6]/10 text-[#463d9a]'
              )}
            >
              {university.institution_type === 'private' ? 'Private' : 'Public'}
            </span>
            {generation && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                {generation}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-1 flex-col justify-end gap-2 text-sm text-gray-600">
        {place && (
          <p className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
            <span className="truncate">{place}</span>
          </p>
        )}
        <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
          <span className="flex items-center gap-1.5">
            {reviewCount > 0 && rating > 0 ? (
              <>
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                <span className="font-semibold text-gray-800">{rating.toFixed(1)}</span>
                <span className="text-xs text-gray-500">
                  ({reviewCount} review{reviewCount === 1 ? '' : 's'})
                </span>
              </>
            ) : (
              <span className="text-xs text-gray-500">No reviews yet</span>
            )}
          </span>
          {campuses > 0 && (
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              {campuses} campus{campuses === 1 ? '' : 'es'}
            </span>
          )}
        </div>
      </div>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-[#594fb6]">
        View profile
        <ChevronRight className="h-4 w-4 transition-transform motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
