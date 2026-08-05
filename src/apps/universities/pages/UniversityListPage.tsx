'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { Search, SlidersHorizontal, X, GraduationCap, ChevronLeft, ChevronRight } from 'lucide-react';
import UniversityCard from '../components/UniversityCard';
import { universityExplorerAPI } from '../lib/universityApi';
import type { University, UniversityFilters } from '../lib/universityTypes';
import { cn } from '@shared/components/ui/utils';

const tabs = [
  { key: 'all', label: 'All Universities' },
  { key: 'public', label: 'Public Universities' },
  { key: 'private', label: 'Private Universities' },
];

const ratingOptions = [
  { value: 0, label: 'All Ratings' },
  { value: 5, label: '5★' },
  { value: 4, label: '4★+' },
  { value: 3, label: '3★+' },
];

const sortOptions = [
  { value: 'name', label: 'Alphabetical' },
  { value: 'rating', label: 'Highest Rating' },
  { value: 'distance', label: 'Distance from Addis' },
  { value: 'newest', label: 'Newest' },
];

const PER_PAGE = 12;

function normalizeUniversity(raw: any): any {
  if (!raw || typeof raw !== 'object') return null;
  const uniName = raw.name_en || raw.name_am || raw.name || raw.college_name || raw.title || 'Unknown University';
  const slug = raw.slug || raw.name_en?.toLowerCase().replace(/\s+/g, '-') || String(raw.id || '');
  const instType = raw.institution_type || raw.type || raw.college_type || '';
  let normalizedType = 'public';
  if (instType) {
    const t = String(instType).toLowerCase();
    if (t === 'private' || t === 'priv' || t === '1' || t === 'true') normalizedType = 'private';
    else if (t === 'public' || t === 'pub' || t === '0' || t === 'false') normalizedType = 'public';
  }
  return {
    id: raw.id,
    name: uniName,
    slug: slug,
    short_name: raw.short_name,
    description: raw.description || raw.about || '',
    history: raw.history || '',
    mission: raw.mission || '',
    vision: raw.vision || '',
    general_notes: raw.general_notes || raw.notes || '',
    institution_type: normalizedType,
    generation: raw.generation || '',
    logo: raw.logo || raw.image || null,
    cover_image: raw.cover_image || raw.banner || raw.image || null,
    city: raw.city || raw.location || '',
    region: raw.region || raw.state || '',
    address: raw.address || '',
    latitude: raw.latitude,
    longitude: raw.longitude,
    website: raw.website || '',
    email: raw.email || '',
    phone: raw.phone || raw.phone_number || '',
    distance_from_addis: raw.distance_from_addis,
    travel_time: raw.travel_time || '',
    average_rating: Number(raw.average_rating || raw.rating || 0),
    total_reviews: Number(raw.total_reviews || raw.reviews_count || 0),
    rating_5_count: raw.rating_5_count,
    rating_4_count: raw.rating_4_count,
    rating_3_count: raw.rating_3_count,
    rating_2_count: raw.rating_2_count,
    rating_1_count: raw.rating_1_count,
    campuses_count: raw.campuses_count || raw.campuses?.length || 0,
    students_on_ofijan: raw.students_on_ofijan || 0,
    study_plans_count: raw.study_plans_count || 0,
    exam_attempts_count: raw.exam_attempts_count || 0,
    is_active: raw.is_active,
    created_at: raw.created_at || '',
    updated_at: raw.updated_at || '',
    campuses: raw.campuses || [],
    travel_route: raw.travel_route || null,
    social_media: raw.social_media || null,
    reviews: raw.reviews || [],
    related_universities: raw.related_universities || [],
  };
}

function extractList(res: any): any[] {
  if (Array.isArray(res)) return res;
  if (res?.data && Array.isArray(res.data)) return res.data;
  if (res?.data?.data && Array.isArray(res.data.data)) return res.data.data;
  if (res?.universities && Array.isArray(res.universities)) return res.universities;
  if (res?.colleges && Array.isArray(res.colleges)) return res.colleges;
  if (res?.data?.colleges && Array.isArray(res.data.colleges)) return res.data.colleges;
  return [];
}

export default function UniversityListPage() {
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [sort, setSort] = useState<string>('name');
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [allData, setAllData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    universityExplorerAPI
      .list()
      .then((res) => {
        if (cancelled) return;
        const raw = extractList(res);
        setAllData(raw.map(normalizeUniversity).filter(Boolean));
      })
      .catch((err: any) => {
        if (cancelled) return;
        setError(err?.message || 'Failed to load universities');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    let list = [...allData];

    if (activeTab !== 'all') {
      list = list.filter((u) => u.institution_type === activeTab);
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          (u.city && u.city.toLowerCase().includes(q)) ||
          (u.region && u.region.toLowerCase().includes(q))
      );
    }

    if (minRating > 0) {
      list = list.filter((u) => Math.round(u.average_rating) >= minRating);
    }

    if (sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'rating') {
      list.sort((a, b) => b.average_rating - a.average_rating);
    } else if (sort === 'distance') {
      list.sort((a, b) => (a.distance_from_addis ?? 9999) - (b.distance_from_addis ?? 9999));
    } else if (sort === 'newest') {
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return list;
  }, [allData, activeTab, search, minRating, sort]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  useEffect(() => {
    setPage(1);
  }, [activeTab, search, minRating, sort]);

  const clearFilters = () => {
    setSearch('');
    setMinRating(0);
    setSort('name');
  };

  const hasActiveFilters = search || minRating > 0 || sort !== 'name';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#594fb6] to-[#7c6fd4] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold">Universities</h1>
              <p className="text-white/70 text-sm sm:text-base mt-1">
                Explore Ethiopian Universities before choosing where to study.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'px-5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-200',
                activeTab === tab.key
                  ? 'bg-[#594fb6] text-white shadow-md shadow-[#594fb6]/20'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-[#594fb6]/30 hover:text-[#594fb6]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Filters Bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by university name, city, or region..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30 focus:border-[#594fb6] transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border transition-all',
              showFilters
                ? 'bg-[#594fb6] text-white border-[#594fb6]'
                : 'bg-white text-gray-700 border-gray-200 hover:border-[#594fb6]/30'
            )}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {hasActiveFilters && <span className="w-2 h-2 bg-yellow-400 rounded-full" />}
          </button>
        </div>

        {/* Expanded Filters */}
        {showFilters && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Minimum Rating
                </label>
                <div className="flex gap-2">
                  {ratingOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setMinRating(opt.value)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                        minRating === opt.value
                          ? 'bg-[#594fb6] text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Sort By
                </label>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30"
                >
                  {sortOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>
            {hasActiveFilters && (
              <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
                <button onClick={clearFilters} className="text-sm text-[#594fb6] hover:text-[#7c6fd4] font-medium transition-colors">
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        )}

        {/* Results Count */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-gray-500">
            {loading ? 'Loading...' : `${filtered.length} universit${filtered.length === 1 ? 'y' : 'ies'} found`}
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-200 overflow-hidden animate-pulse">
                <div className="h-40 bg-gray-200" />
                <div className="p-4 space-y-3">
                  <div className="h-5 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                  <div className="h-4 bg-gray-200 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <X className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load universities</h3>
            <p className="text-sm text-gray-500">{error}</p>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && filtered.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No universities found</h3>
            <p className="text-sm text-gray-500 mb-4">Try adjusting your search or filters.</p>
            <button onClick={clearFilters} className="px-4 py-2 bg-[#594fb6] text-white rounded-xl text-sm font-medium hover:bg-[#7c6fd4] transition-colors">
              Clear Filters
            </button>
          </div>
        )}

        {/* Grid */}
        {!loading && !error && paginated.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {paginated.map((uni) => (
              <UniversityCard key={uni.id} university={uni} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
              .reduce<(number | string)[]>((acc, p, i, arr) => {
                if (i > 0 && (p as number) - (arr[i - 1] as number) > 1) acc.push('...');
                acc.push(p);
                return acc;
              }, [])
              .map((p, i) =>
                typeof p === 'string' ? (
                  <span key={`ellipsis-${i}`} className="px-2 text-gray-400">...</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={cn(
                      'w-10 h-10 rounded-lg text-sm font-medium transition-colors',
                      p === page
                        ? 'bg-[#594fb6] text-white'
                        : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    )}
                  >
                    {p}
                  </button>
                )
              )}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
