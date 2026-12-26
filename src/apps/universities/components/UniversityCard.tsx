'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star } from 'lucide-react';
import type { University } from '../lib/universityTypes';
import { universityMonogram } from '../lib/universityDirectory';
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
 * Directory card. The whole card is one link to the university's
 * /student/universities/{slug} page. It shows only what is recorded: the
 * Amharic name, type and generation, road distance from Addis Ababa,
 * campuses, students on Ofijan, and a rating only when students have
 * reviewed it (an empty profile never reads as "0 stars").
 */
export default function UniversityCard({ university }: UniversityCardProps) {
  const rating = Number(university.average_rating || 0);
  const reviewCount = Number(university.total_reviews || 0);
  const uniName = university.name || 'University';
  const key = university.slug || (university.id != null ? String(university.id) : '');
  const detailUrl = key ? `/student/universities/${encodeURIComponent(key)}` : '/student/universities';
  const isPrivate = university.institution_type === 'private';
  const generation = !isPrivate
    ? GENERATION_SHORT[String(university.generation ?? '').replace(/[^0-9]/g, '')]
    : undefined;
  const distance = Number(university.distance_from_addis || 0);
  const campuses = Number(university.campuses_count || 0);
  const programs = Number(university.programs_count || 0);
  const students = Number(university.students_on_ofijan || 0);
  const [failedLogo, setFailedLogo] = useState<string | null>(null);

  useEffect(() => {
    setFailedLogo(null);
  }, [university.logo]);

  const monogram = universityMonogram(uniName);
  const facts = [
    distance > 0 ? { label: 'From Addis', value: `${Math.round(distance)} km` } : null,
    campuses > 0 ? { label: campuses === 1 ? 'Campus' : 'Campuses', value: String(campuses) } : null,
    programs > 0 ? { label: programs === 1 ? 'Programme' : 'Programmes', value: String(programs) } : null,
    students > 0 ? { label: 'On Ofijan', value: `${students} student${students === 1 ? '' : 's'}` } : null,
  ].filter((f): f is { label: string; value: string } => f !== null);

  return (
    <Link
      href={detailUrl}
      className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl',
            isPrivate ? 'bg-gold/15 text-gold-deep' : 'bg-accent text-primary-dark'
          )}
        >
          {hasImage(university.logo) && failedLogo !== university.logo ? (
            <Image
              src={university.logo}
              alt=""
              width={48}
              height={48}
              unoptimized={university.logo.includes('upload.wikimedia.org')}
              onError={() => setFailedLogo(university.logo ?? null)}
              className="h-full w-full object-contain p-1"
            />
          ) : (
            <span
              aria-hidden="true"
              className={cn(
                'font-display font-extrabold tracking-tight',
                monogram.length <= 3 ? 'text-sm' : monogram.length === 4 ? 'text-xs' : 'text-[0.625rem]'
              )}
            >
              {monogram}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold leading-snug text-ink group-hover:text-primary-dark">{uniName}</h3>
          {university.name_am && (
            <p lang="am" className="mt-0.5 text-sm leading-snug text-ink-soft">
              {university.name_am}
            </p>
          )}
        </div>
      </div>

      <p className="mt-3 text-sm text-ink-soft">
        <span className={cn('font-medium', isPrivate ? 'text-gold-deep' : 'text-primary')}>
          {isPrivate ? 'Private' : 'Public'}
        </span>
        {generation && <>, {generation}</>}
      </p>

      {facts.length > 0 && (
        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-3">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-xs text-ink-soft">{f.label}</dt>
              <dd className="mt-0.5 whitespace-nowrap text-sm font-semibold tabular-nums text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <p className="mt-auto pt-4 text-sm">
        {reviewCount > 0 && rating > 0 ? (
          <span className="inline-flex items-center gap-1.5">
            <Star className="h-4 w-4 fill-gold text-gold" aria-hidden="true" />
            <span className="font-semibold text-ink">{rating.toFixed(1)}</span>
            <span className="text-ink-soft">
              from {reviewCount} student review{reviewCount === 1 ? '' : 's'}
            </span>
          </span>
        ) : (
          <span className="text-ink-soft">No student reviews yet</span>
        )}
      </p>
    </Link>
  );
}
