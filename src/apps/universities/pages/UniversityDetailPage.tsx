'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Star,
  MapPin,
  Globe,
  Bookmark,
  Share2,
  MessageSquare,
  ArrowLeft,
  Building2,
  Calendar,
  Users,
  Info,
  Map,
  Bus,
  Home,
  ImageIcon,
  MessageCircle,
  BarChart3,
  ExternalLink,
} from 'lucide-react';
import { useUniversityDetail, useUniversityRelated } from '../hooks/useUniversity';
import OverviewTab from '../components/tabs/OverviewTab';
import CampusesTab from '../components/tabs/CampusesTab';
import TravelTab from '../components/tabs/TravelTab';
import StudentLifeTab from '../components/tabs/StudentLifeTab';
import GalleryTab from '../components/tabs/GalleryTab';
import ReviewsTab from '../components/tabs/ReviewsTab';
import StatisticsTab from '../components/tabs/StatisticsTab';
import SocialMediaSection from '../components/SocialMediaSection';
import RelatedUniversities from '../components/RelatedUniversities';
import { cn } from '@shared/components/ui/utils';
import type { University } from '../lib/universityTypes';
import { universityMonogram } from '../lib/universityDirectory';

interface UniversityDetailPageProps {
  universityId: string;
  /** Server-provided data keeps the profile's primary content in the first HTML. */
  initialUniversity?: University | null;
  /** Verified server-side name keeps a meaningful heading visible during the initial loading state. */
  fallbackName?: string;
}

const tabs = [
  { key: 'overview', label: 'Overview', icon: Info },
  { key: 'campuses', label: 'Campuses', icon: Map },
  { key: 'travel', label: 'Travel', icon: Bus },
  { key: 'student-life', label: 'Student Life', icon: Home },
  { key: 'gallery', label: 'Gallery', icon: ImageIcon },
  { key: 'reviews', label: 'Reviews', icon: MessageCircle },
  { key: 'statistics', label: 'Statistics', icon: BarChart3 },
];

export default function UniversityDetailPage({
  universityId,
  initialUniversity,
  fallbackName,
}: UniversityDetailPageProps) {
  const { university, loading, error } = useUniversityDetail(universityId, initialUniversity);
  const { related, loading: relatedLoading } = useUniversityRelated(universityId);
  const [activeTab, setActiveTab] = useState('overview');
  const [saved, setSaved] = useState(false);
  const [coverImageFailed, setCoverImageFailed] = useState(false);
  const [logoImageFailed, setLogoImageFailed] = useState(false);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: university?.name,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
        {/* Hero Skeleton */}
        <div className="relative flex h-64 items-end bg-gradient-to-br from-[#594fb6] to-[#7c6fd4] px-6 pb-6 sm:h-72 lg:h-80">
          {fallbackName && <h1 className="text-2xl font-bold text-white sm:text-3xl">{fallbackName}</h1>}
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/3 animate-pulse" />
            <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse" />
            <div className="flex gap-4 mt-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-10 bg-gray-200 rounded-xl w-24 animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !university) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-10 h-10 text-red-400" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">University Not Found</h1>
          <p className="text-gray-500 mb-6">{error || 'The university you are looking for does not exist.'}</p>
          <Link
            href="/student/universities"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#594fb6] text-white rounded-xl text-sm font-medium hover:bg-[#7c6fd4] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Universities
          </Link>
        </div>
      </div>
    );
  }

  const rating = university.average_rating || 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      {/* Hero Section */}
      <div className="relative h-64 sm:h-72 lg:h-80 bg-gradient-to-br from-[#594fb6] to-[#7c6fd4] overflow-hidden">
        {university.cover_image && (
          <Image
            src={university.cover_image}
            alt={university.name}
            fill
            className="object-cover"
            priority
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

        {/* Back Button */}
        <div className="absolute top-4 left-4 z-10">
          <Link
            href="/student/universities"
            className="flex items-center gap-2 px-3 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white rounded-xl text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>

        {/* Actions */}
        <div className="absolute top-4 right-4 z-10 flex gap-2">
          <button
            onClick={() => setSaved(!saved)}
            className={cn(
              'p-2.5 backdrop-blur-sm rounded-xl transition-colors',
              saved ? 'bg-yellow-500 text-white' : 'bg-white/20 hover:bg-white/30 text-white'
            )}
          >
            <Bookmark className={cn('w-5 h-5', saved && 'fill-current')} />
          </button>
          <button
            onClick={handleShare}
            className="p-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white rounded-xl transition-colors"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>

        {/* University Info Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-end gap-4">
              {university.logo && !logoImageFailed ? (
                <div className="w-20 h-20 bg-white rounded-2xl shadow-xl overflow-hidden flex-shrink-0 hidden sm:block">
                  <Image
                    src={university.logo}
                    alt={`${university.name} logo`}
                    width={80}
                    height={80}
                    sizes="80px"
                    unoptimized={university.logo.includes('upload.wikimedia.org')}
                    onError={() => setLogoImageFailed(true)}
                    className="w-full h-full object-contain p-1"
                  />
                </div>
              ) : (
                <div aria-label="Institution initials" className="w-20 h-20 rounded-2xl border border-white/30 bg-white/15 backdrop-blur-sm shadow-xl flex-shrink-0 hidden sm:flex items-center justify-center">
                  <span className="font-display text-xl font-bold tracking-wide text-white">{universityMonogram(university.name)}</span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span
                    className={cn(
                      'px-2.5 py-0.5 rounded-full text-xs font-semibold',
                      university.institution_type === 'public'
                        ? 'bg-blue-500 text-white'
                        : 'bg-emerald-500 text-white'
                    )}
                  >
                    {university.institution_type === 'public' ? 'Public' : 'Private'}
                  </span>
                  {university.generation && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-white">
                      {university.generation}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white">{university.name}</h1>
                <div className="flex flex-wrap items-center gap-4 mt-2">
                  <div className="flex items-center gap-1.5">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-white font-semibold">{rating > 0 ? rating.toFixed(1) : 'N/A'}</span>
                    <span className="text-white/60 text-sm">({university.total_reviews || 0} reviews)</span>
                  </div>
                  {university.city && (
                    <div className="flex items-center gap-1 text-white/80 text-sm">
                      <MapPin className="w-4 h-4" />
                      {university.city}{university.region ? `, ${university.region}` : ''}
                    </div>
                  )}
                  {university.website && (
                    <a
                      href={university.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-white/80 text-sm hover:text-white transition-colors"
                    >
                      <Globe className="w-4 h-4" />
                      Website
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main Content */}
          <div className="flex-1 min-w-0">
            {/* Tab Navigation */}
            <div className="bg-white rounded-2xl border border-gray-200 p-1.5 mb-6 overflow-x-auto">
              <div className="flex gap-1 min-w-max">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={cn(
                        'flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap',
                        isActive
                          ? 'bg-[#594fb6] text-white shadow-md shadow-[#594fb6]/20'
                          : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab Content */}
            <div className="animate-in fade-in duration-200">
              {activeTab === 'overview' && <OverviewTab university={university} />}
              {activeTab === 'campuses' && <CampusesTab campuses={university.campuses} />}
              {activeTab === 'travel' && (
                <TravelTab
                  travelRoute={university.travel_route}
                  distanceFromAddis={university.distance_from_addis}
                />
              )}
              {activeTab === 'student-life' && <StudentLifeTab university={university} />}
              {activeTab === 'gallery' && <GalleryTab university={university} />}
              {activeTab === 'reviews' && <ReviewsTab university={university} />}
              {activeTab === 'statistics' && <StatisticsTab university={university} />}
            </div>
          </div>

          {/* Sidebar */}
          <div className="w-full lg:w-80 space-y-6">
            {/* Quick Stats */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h2 className="font-bold text-gray-900 mb-4">Quick Facts</h2>
              <div className="space-y-3">
                {university.institution_type && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Type</span>
                    <span className="font-medium text-gray-900 capitalize">{university.institution_type}</span>
                  </div>
                )}
                {university.generation && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Generation</span>
                    <span className="font-medium text-gray-900">{university.generation}</span>
                  </div>
                )}
                {university.campuses_count !== undefined && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Campuses</span>
                    <span className="font-medium text-gray-900">{university.campuses_count}</span>
                  </div>
                )}
                {university.distance_from_addis !== undefined && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Distance</span>
                    <span className="font-medium text-gray-900">{university.distance_from_addis} km</span>
                  </div>
                )}
              </div>
            </div>

            {/* Social Media */}
            <SocialMediaSection socialMedia={university.social_media} />

            {/* Write Review CTA */}
            <div className="bg-gradient-to-br from-[#594fb6] to-[#7c6fd4] rounded-2xl p-5 text-white">
              <MessageSquare className="w-8 h-8 mb-3 text-white/80" />
              <h2 className="font-bold mb-1">Share Your Experience</h2>
              <p className="text-sm text-white/70 mb-4">
                Help other students by reviewing this university.
              </p>
              <button
                onClick={() => setActiveTab('reviews')}
                className="w-full px-4 py-2.5 bg-white text-[#594fb6] rounded-xl text-sm font-bold hover:bg-gray-100 transition-colors"
              >
                Write a Review
              </button>
            </div>
          </div>
        </div>

        {/* Related Universities */}
        {related.length > 0 && (
          <div className="mt-12">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Similar Universities</h2>
            <RelatedUniversities universities={related} loading={relatedLoading} />
          </div>
        )}
      </div>
    </div>
  );
}
