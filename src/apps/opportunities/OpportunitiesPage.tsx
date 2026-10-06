"use client";

import { useEffect, useState, useMemo, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Search, Filter, GraduationCap, Briefcase, Calendar, BookOpen, Award,
  ChevronRight, Clock, Star, Bookmark, Share2, X, Sparkles, ExternalLink,
  ArrowUpDown, Grid3X3, List, ChevronLeft
} from 'lucide-react';
import { adsAPI } from '@shared/lib/apiClient';
import { useAuth } from '@shared/contexts/AuthContext';
import type { Ad, AdCategory } from '@shared/lib/apiTypes';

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
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set());
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const fetchAds = async () => {
      setLoading(true);
      try {
        const placements = ['header', 'sidebar', 'content', 'footer'];
        const results = await Promise.allSettled(
          placements.map(p => adsAPI.getActiveAds(p))
        );
        const allAds: Ad[] = [];
        results.forEach(r => {
          if (r.status === 'fulfilled' && r.value.data) {
            allAds.push(...(r.value.data as Ad[]));
          }
        });
        const unique = Array.from(new Map(allAds.map(a => [a.id, a])).values());
        setAds(unique);
      } catch (e) {
        // Opportunities fetch failed - UI will show empty state
      } finally {
        setLoading(false);
      }
    };
    fetchAds();
  }, []);

  // Load bookmarks
  useEffect(() => {
    try {
      const saved = localStorage.getItem('opportunity_bookmarks');
      if (saved) setBookmarks(new Set(JSON.parse(saved)));
    } catch { /* ignore */ }
  }, []);

  const toggleBookmark = useCallback((id: number) => {
    setBookmarks(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem('opportunity_bookmarks', JSON.stringify([...next]));
      return next;
    });
  }, []);

  const handleShare = useCallback((ad: Ad) => {
    const url = ad.click_url || window.location.href;
    if (navigator.share) {
      navigator.share({ title: ad.title, text: ad.description, url });
    } else {
      navigator.clipboard.writeText(url);
    }
  }, []);

  const filtered = useMemo(() => {
    let result = ads.filter(a => {
      const now = new Date();
      try {
        const exp = new Date(a.expiration_date);
        if (exp < now) return false;
      } catch { /* include if invalid date */ }

      if (selectedCategory !== 'all' && a.category !== selectedCategory) return false;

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
        result.sort((a, b) => new Date(a.expiration_date).getTime() - new Date(b.expiration_date).getTime());
        break;
      case 'featured':
        result.sort((a, b) => (b.priority || 0) - (a.priority || 0));
        break;
      default:
        result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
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

  if (loading) {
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
                const cat = CATEGORY_CONFIG[ad.category || 'general'] || CATEGORY_CONFIG.general;
                const Icon = cat.icon;
                const mediaUrl = ad.media?.[0]?.url || ad.media_url;
                return (
                  <div key={ad.id} className="relative bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all border border-gray-100 group cursor-pointer" onClick={() => {
                    if (ad.click_url) {
                      adsAPI.trackClick(ad.id);
                      window.open(ad.click_url, '_blank', 'noopener,noreferrer');
                    }
                  }}>
                    {mediaUrl && (
                      <>
                        <div className="h-40 overflow-hidden bg-gray-100">
                          <Image src={mediaUrl} alt={ad.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 768px) 100vw, 33vw" />
                        </div>
                        <h3 className="font-bold text-gray-900 mb-1 group-hover:text-primary transition-colors">{ad.title}</h3>
                        {ad.description && <p className="text-sm text-gray-500 line-clamp-2">{ad.description}</p>}
                      </>
                    )}
                  </div>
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
              const Icon = cat.icon;
              const mediaUrl = ad.media?.[0]?.url || ad.media_url;
              const isBookmarked = bookmarks.has(ad.id);
              return (
                <div key={ad.id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all border border-gray-100 group">
                  {mediaUrl && (
                    <div className="h-40 overflow-hidden bg-gray-100 relative">
                      <Image src={mediaUrl} alt={ad.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
                      <div className="absolute top-2 left-2">
                        <span className={`px-2.5 py-1 bg-gradient-to-r ${cat.color} text-white text-[10px] font-bold rounded-lg uppercase`}>
                          {cat.label}
                        </span>
                      </div>
                      <div className="absolute top-2 right-2 flex gap-1.5">
                        <button onClick={(e) => { e.stopPropagation(); toggleBookmark(ad.id); }} className="w-7 h-7 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full flex items-center justify-center transition">
                          <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-white text-white' : 'text-white'}`} />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleShare(ad); }} className="w-7 h-7 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full flex items-center justify-center transition">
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
                    <h3 className="font-bold text-gray-900 mb-1 group-hover:text-primary transition-colors line-clamp-2">{ad.title}</h3>
                    {ad.description && <p className="text-sm text-gray-500 line-clamp-2 mb-3">{ad.description}</p>}
                    <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Ends {new Date(ad.expiration_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                      {ad.click_url && (
                        <a href={ad.click_url} target="_blank" rel="noopener noreferrer" onClick={() => adsAPI.trackClick(ad.id)} className="text-xs font-semibold text-primary flex items-center gap-1 hover:gap-2 transition-all">
                          Learn More <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map(ad => {
              const cat = CATEGORY_CONFIG[ad.category || 'general'] || CATEGORY_CONFIG.general;
              const mediaUrl = ad.media?.[0]?.url || ad.media_url;
              const isBookmarked = bookmarks.has(ad.id);
              return (
                <div key={ad.id} className="bg-white rounded-xl p-4 sm:p-5 shadow-sm hover:shadow-md transition-all border border-gray-100 group flex items-center gap-4">
                  {mediaUrl && (
                    <div className="w-20 h-16 sm:w-24 sm:h-20 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                      <Image src={mediaUrl} alt={ad.title} width={96} height={80} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 bg-gradient-to-r ${cat.color} text-white text-[9px] font-bold rounded uppercase`}>
                        {cat.label}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        Ends {new Date(ad.expiration_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <h3 className="font-bold text-gray-900 text-sm group-hover:text-primary transition-colors line-clamp-1">{ad.title}</h3>
                    {ad.description && <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{ad.description}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => toggleBookmark(ad.id)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition">
                      <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-primary text-primary' : 'text-gray-400'}`} />
                    </button>
                    <button onClick={() => handleShare(ad)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition">
                      <Share2 className="w-4 h-4 text-gray-400" />
                    </button>
                    {ad.click_url && (
                      <a href={ad.click_url} target="_blank" rel="noopener noreferrer" onClick={() => adsAPI.trackClick(ad.id)} className="px-3 py-1.5 bg-primary/10 text-primary text-xs font-semibold rounded-lg hover:bg-primary/20 transition">
                        View
                      </a>
                    )}
                  </div>
                </div>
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
