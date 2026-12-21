"use client";

import { useEffect, useState, useMemo, useCallback, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Search, Filter, GraduationCap, Briefcase, Calendar, BookOpen, Award,
  ChevronRight, Clock, Star, Bookmark, Share2, X, Sparkles, ExternalLink,
  ArrowUpDown, Grid3X3, List, ChevronLeft
} from 'lucide-react';
import { adsAPI } from '@shared/lib/apiClient';
import { useAuth } from '@shared/contexts/AuthContext';
import { useAdFree } from '@shared/hooks/useAdFree';
import { useAdTracking } from '@shared/hooks/useAdTracking';
import { safeHttpsUrl, slidesOf } from '@shared/lib/ads/adDelivery';
import { AdFillImage, AdLink, adLinkLabel, sponsoredText } from '@shared/components/ads/AdCreative';
import { ViewableAd } from '@shared/components/ads/SponsoredCard';
import { isPremiumUser, readStoredUser, type PremiumLike } from '@shared/lib/adPolicy';
import type { Ad } from '@shared/lib/apiTypes';

/**
 * Placements whose sponsored items this page lists. The popup placement is
 * left out on purpose: serving it here would use up the visitor's daily
 * popup cooldown on the backend.
 */
const LISTING_PLACEMENTS = ['site_footer_banner', 'blog_sidebar', 'site_floating', 'site_sticky_footer'];

const noopSubscribe = () => () => {};

function mediaUrlOf(ad: Ad): string | null {
  return slidesOf(ad).find((s) => s.mediaType === 'image')?.url ?? ad.thumbnail_url ?? null;
}

function endsLabel(ad: Ad, month: 'short' | 'long' = 'short'): string | null {
  if (!ad.expiration_date) return null;
  const d = new Date(ad.expiration_date);
  return Number.isNaN(d.getTime()) ? null : `Ends ${d.toLocaleDateString('en-US', { month, day: 'numeric' })}`;
}

const CATEGORY_CONFIG: Record<string, { icon: any; color: string; label: string }> = {
  scholarship: { icon: GraduationCap, color: 'from-blue-500 to-indigo-500', label: 'Scholarship' },
  internship: { icon: Briefcase, color: 'from-green-500 to-emerald-500', label: 'Internship' },
  job: { icon: Briefcase, color: 'from-amber-500 to-orange-500', label: 'Job' },
  event: { icon: Calendar, color: 'from-purple-500 to-violet-500', label: 'Event' },
  training: { icon: BookOpen, color: 'from-teal-500 to-cyan-500', label: 'Training' },
  workshop: { icon: BookOpen, color: 'from-pink-500 to-rose-500', label: 'Workshop' },
  course: { icon: BookOpen, color: 'from-indigo-500 to-blue-500', label: 'Course' },
  book: { icon: BookOpen, color: 'from-emerald-500 to-green-500', label: 'Book' },
  announcement: { icon: Sparkles, color: 'from-red-500 to-pink-500', label: 'Announcement' },
  promotion: { icon: Award, color: 'from-amber-500 to-yellow-500', label: 'Promotion' },
  general: { icon: Sparkles, color: 'from-primary to-primary-dark', label: 'Opportunity' },
};

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'expiring', label: 'Expiring Soon' },
  { value: 'featured', label: 'Featured' },
];

export default function OpportunitiesPage() {
  const { user } = useAuth();
  const adFree = useAdFree();
  // Each item is tracked under the placement it was served for.
  const tracking = useAdTracking('');
  // Read after hydration only, so server and first client render agree.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const premium =
    mounted &&
    (isPremiumUser(user as PremiumLike | null) || isPremiumUser(readStoredUser(window.localStorage)));
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    // Ad-free (Premium) visitors get no sponsored items; the backend agrees.
    if (adFree) return;
    let cancelled = false;
    const fetchAds = async () => {
      setLoading(true);
      const results = await Promise.allSettled(
        LISTING_PLACEMENTS.map((p) => adsAPI.getActiveAds(p, { limit: 10, path: '/opportunities' }))
      );
      const allAds: Ad[] = [];
      results.forEach((r) => {
        if (r.status === 'fulfilled') allAds.push(...(r.value.data as Ad[]));
      });
      // Which items are eligible (dates, targeting) is the backend's call.
      const unique = Array.from(new Map(allAds.map((a) => [String(a.id), a])).values());
      if (!cancelled) {
        setAds(unique);
        setLoading(false);
      }
    };
    void fetchAds();
    return () => {
      cancelled = true;
    };
  }, [adFree]);

  // Load bookmarks
  useEffect(() => {
    // After mount: localStorage is browser-only.
    const id = setTimeout(() => {
      try {
        const saved = localStorage.getItem('opportunity_bookmarks');
        if (saved) setBookmarks(new Set((JSON.parse(saved) as unknown[]).map(String)));
      } catch { /* ignore */ }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const toggleBookmark = useCallback((id: string) => {
    setBookmarks(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem('opportunity_bookmarks', JSON.stringify([...next]));
      return next;
    });
  }, []);

  const handleShare = useCallback((ad: Ad) => {
    const url = safeHttpsUrl(ad.click_url) || window.location.href;
    if (navigator.share) {
      navigator.share({ title: ad.title, text: ad.description ?? undefined, url }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url).catch(() => {});
    }
  }, []);

  const filtered = useMemo(() => {
    // Only the visitor's own search and category choice filter here.
    const result = ads.filter(a => {
      if (selectedCategory !== 'all' && (a.category || 'general') !== selectedCategory) return false;

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          (a.title || '').toLowerCase().includes(q) ||
          (a.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    switch (sortBy) {
      case 'popular':
        result.sort((a, b) => (b.click_count || 0) - (a.click_count || 0));
        break;
      case 'expiring':
        result.sort((a, b) => (a.expiration_date ? Date.parse(a.expiration_date) : Infinity) - (b.expiration_date ? Date.parse(b.expiration_date) : Infinity));
        break;
      case 'featured':
        result.sort((a, b) => (b.priority || 0) - (a.priority || 0));
        break;
      default:
        result.sort((a, b) => (b.created_at ? Date.parse(b.created_at) : 0) - (a.created_at ? Date.parse(a.created_at) : 0));
    }

    return result;
  }, [ads, searchQuery, selectedCategory, sortBy]);

  const categories = useMemo(() => {
    const cats = new Map<string, number>();
    ads.forEach(a => {
      const cat = a.category || 'general';
      cats.set(cat, (cats.get(cat) || 0) + 1);
    });
    return Array.from(cats.entries()).sort((a, b) => b[1] - a[1]);
  }, [ads]);

  const featured = useMemo(() => ads.filter(a => (a.priority || 0) > 0).slice(0, 3), [ads]);

  if (adFree && premium) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">Education Opportunities</h1>
          <p className="text-gray-500 text-lg">
            Opportunities here come from sponsors, and your account is ad-free, so none are shown.
          </p>
          <Link href="/exams" className="mt-6 inline-flex items-center gap-1 text-primary font-semibold hover:underline">
            Back to practice <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  if (loading || adFree) {
    return (
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-6">
            <div className="h-10 w-64 bg-gray-200 rounded-xl" />
            <div className="h-5 w-96 bg-gray-200 rounded-lg" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="h-64 bg-gray-200 rounded-2xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">Education Opportunities</h1>
          <p className="text-gray-500 text-lg">Discover scholarships, internships, jobs, and more</p>
        </div>

        {/* Featured */}
        {featured.length > 0 && (
          <div className="mb-10">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500" />
              Featured Opportunities
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {featured.map(ad => {
                const mediaUrl = mediaUrlOf(ad);
                return (
                  <ViewableAd key={String(ad.id)} item={ad} tracking={tracking} className="relative bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all border border-gray-100 group">
                    <AdLink item={ad} onAdClick={tracking.click} className="block">
                      {mediaUrl && (
                        <div className="relative h-40 overflow-hidden bg-gray-100">
                          <AdFillImage src={mediaUrl} alt={ad.alt_text || ad.title} className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 768px) 100vw, 33vw" />
                        </div>
                      )}
                      <div className="p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-1">{sponsoredText(ad)}</p>
                        <h3 className="font-bold text-gray-900 mb-1 group-hover:text-primary transition-colors">{ad.title}</h3>
                        {ad.description && <p className="text-sm text-gray-500 line-clamp-2">{ad.description}</p>}
                      </div>
                    </AdLink>
                  </ViewableAd>
                );
              })}
            </div>
          </div>
        )}

        {/* Search + Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search opportunities..."
              className="w-full pl-11 pr-10 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-sm"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-gray-100 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <div className="flex items-center bg-white border border-gray-200 rounded-xl overflow-hidden">
              <button onClick={() => setViewMode('grid')} className={`p-2.5 transition-colors ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-gray-400 hover:text-gray-600'}`}>
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button onClick={() => setViewMode('list')} className={`p-2.5 transition-colors ${viewMode === 'list' ? 'bg-primary text-white' : 'text-gray-400 hover:text-gray-600'}`}>
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap gap-2 mb-8">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${selectedCategory === 'all' ? 'bg-primary text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:border-primary/30'}`}
          >
            All ({ads.length})
          </button>
          {categories.map(([cat, count]) => {
            const config = CATEGORY_CONFIG[cat] || CATEGORY_CONFIG.general;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(selectedCategory === cat ? 'all' : cat)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-1.5 ${selectedCategory === cat ? 'bg-primary text-white shadow-sm' : 'bg-white text-gray-600 border border-gray-200 hover:border-primary/30'}`}
              >
                {config.label}
                <span className="text-xs opacity-70">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Results */}
        {filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
            <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-lg text-gray-500">No opportunities found</p>
            <button onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }} className="mt-3 text-primary hover:underline text-sm font-medium">
              Clear filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(ad => {
              const cat = CATEGORY_CONFIG[ad.category || 'general'] || CATEGORY_CONFIG.general;
              const mediaUrl = mediaUrlOf(ad);
              const isBookmarked = bookmarks.has(String(ad.id));
              const ends = endsLabel(ad);
              const hasLink = !!safeHttpsUrl(ad.click_url);
              return (
                <ViewableAd key={String(ad.id)} item={ad} tracking={tracking} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all border border-gray-100 group">
                  {mediaUrl && (
                    <div className="h-40 overflow-hidden bg-gray-100 relative">
                      <AdFillImage src={mediaUrl} alt={ad.alt_text || ad.title} className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
                      <div className="absolute top-2 left-2">
                        <span className={`px-2.5 py-1 bg-gradient-to-r ${cat.color} text-white text-[10px] font-bold rounded-lg uppercase`}>
                          {cat.label}
                        </span>
                      </div>
                      <div className="absolute top-2 right-2 flex gap-1.5">
                        <button type="button" aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark'} onClick={(e) => { e.stopPropagation(); toggleBookmark(String(ad.id)); }} className="w-7 h-7 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full flex items-center justify-center transition">
                          <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-white text-white' : 'text-white'}`} />
                        </button>
                        <button type="button" aria-label="Share" onClick={(e) => { e.stopPropagation(); handleShare(ad); }} className="w-7 h-7 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full flex items-center justify-center transition">
                          <Share2 className="w-3.5 h-3.5 text-white" />
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="p-5">
                    {!mediaUrl && (
                      <div className="flex items-center gap-2 mb-3">
                        <span className={`px-2.5 py-1 bg-gradient-to-r ${cat.color} text-white text-[10px] font-bold rounded-lg uppercase`}>
                          {cat.label}
                        </span>
                      </div>
                    )}
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-1">{sponsoredText(ad)}</p>
                    <h3 className="font-bold text-gray-900 mb-1 group-hover:text-primary transition-colors line-clamp-2">{ad.title}</h3>
                    {ad.description && <p className="text-sm text-gray-500 line-clamp-2 mb-3">{ad.description}</p>}
                    <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        {ends && <><Clock className="w-3 h-3" />{ends}</>}
                      </span>
                      {hasLink && (
                        <AdLink item={ad} onAdClick={tracking.click} label={adLinkLabel(ad, ad.cta_text || 'Learn more')} className="text-xs font-semibold text-primary flex items-center gap-1 hover:gap-2 transition-all">
                          {ad.cta_text || 'Learn more'} <ExternalLink className="w-3 h-3" />
                        </AdLink>
                      )}
                    </div>
                  </div>
                </ViewableAd>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map(ad => {
              const cat = CATEGORY_CONFIG[ad.category || 'general'] || CATEGORY_CONFIG.general;
              const mediaUrl = mediaUrlOf(ad);
              const isBookmarked = bookmarks.has(String(ad.id));
              const ends = endsLabel(ad);
              const hasLink = !!safeHttpsUrl(ad.click_url);
              return (
                <ViewableAd key={String(ad.id)} item={ad} tracking={tracking} className="bg-white rounded-xl p-4 sm:p-5 shadow-sm hover:shadow-md transition-all border border-gray-100 group flex items-center gap-4">
                  {mediaUrl && (
                    <div className="relative w-20 h-16 sm:w-24 sm:h-20 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                      <AdFillImage src={mediaUrl} alt={ad.alt_text || ad.title} className="object-cover" sizes="96px" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 bg-gradient-to-r ${cat.color} text-white text-[9px] font-bold rounded uppercase`}>
                        {cat.label}
                      </span>
                      <span className="text-[10px] text-gray-400">{sponsoredText(ad)}{ends ? ` · ${ends}` : ''}</span>
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm group-hover:text-primary transition-colors line-clamp-1">{ad.title}</h3>
                    {ad.description && <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{ad.description}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button type="button" aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark'} onClick={() => toggleBookmark(String(ad.id))} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition">
                      <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-primary text-primary' : 'text-gray-400'}`} />
                    </button>
                    <button type="button" aria-label="Share" onClick={() => handleShare(ad)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition">
                      <Share2 className="w-4 h-4 text-gray-400" />
                    </button>
                    {hasLink && (
                      <AdLink item={ad} onAdClick={tracking.click} label={adLinkLabel(ad, ad.cta_text || 'View')} className="px-3 py-1.5 bg-primary/10 text-primary text-xs font-semibold rounded-lg hover:bg-primary/20 transition">
                        {ad.cta_text || 'View'}
                      </AdLink>
                    )}
                  </div>
                </ViewableAd>
              );
            })}
          </div>
        )}

        <div className="mt-8 text-center text-sm text-gray-500">
          Showing {filtered.length} of {ads.length} opportunities
        </div>
      </div>
    </div>
  );
}
