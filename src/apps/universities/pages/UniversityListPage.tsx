'use client';

import { useState, useMemo, useEffect } from 'react';
import { Search, SlidersHorizontal, X, GraduationCap, ChevronLeft, ChevronRight, RefreshCw, Building2 } from 'lucide-react';
import UniversityCard from '../components/UniversityCard';
import { useUniversityList } from '../hooks/useUniversity';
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

export default function UniversityListPage() {
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [sort, setSort] = useState<string>('name');
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  const { universities: allData, loading, error, refetch } = useUniversityList();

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
      list = list.filter((u) => Math.round(u.average_rating || 0) >= minRating);
    }

    if (sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'rating') {
      list.sort((a, b) => (b.average_rating || 0) - (a.average_rating || 0));
    } else if (sort === 'distance') {
      list.sort((a, b) => (a.distance_from_addis ?? 9999) - (b.distance_from_addis ?? 9999));
    } else if (sort === 'newest') {
      list.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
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
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#594fb6] via-[#4a409d] to-[#2d2a5e] text-white">
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-16 w-80 h-80 bg-[#7b6fd8]/40 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm text-xs font-semibold tracking-wide">
              <Building2 className="w-3.5 h-3.5" />
              UNIVERSITIES
            </div>
            <button
              onClick={refetch}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
            Ethiopian{" "}
            <span className="bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent">
              Universities
            </span>
          </h1>
          <p className="text-base text-white/80 max-w-xl leading-relaxed">
            Explore Ethiopian universities before choosing where to study. Find information about programs, ratings, and locations.
          </p>
        </div>

        <svg className="relative block w-full text-gray-50" viewBox="0 0 1440 60" fill="currentColor" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,64 1440,24 L1440,60 L0,60 Z" />
        </svg>
      </section>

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
            <p className="text-sm text-gray-500 mb-4">{error}</p>
            <button
              onClick={refetch}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#594fb6] text-white rounded-xl text-sm font-medium hover:bg-[#7c6fd4] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Try Again
            </button>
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
