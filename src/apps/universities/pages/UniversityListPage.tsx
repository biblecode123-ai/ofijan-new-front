'use client';

import { useState, useMemo } from 'react';
import { Search, X, GraduationCap, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import UniversityCard from '../components/UniversityCard';
import { useUniversityList } from '../hooks/useUniversity';
import { normalizeList } from '../lib/universityApi';
import { cn } from '@shared/components/ui/utils';

const tabs = [
  { key: 'all', label: 'All' },
  { key: 'public', label: 'Public' },
  { key: 'private', label: 'Private' },
] as const;

const generationOptions = [
  { value: '', label: 'Any generation' },
  { value: '1', label: '1st generation' },
  { value: '2', label: '2nd generation' },
  { value: '3', label: '3rd generation' },
  { value: '4', label: '4th generation' },
];

const sortOptions = [
  { value: 'name', label: 'Name (A to Z)' },
  { value: 'reviews', label: 'Most reviewed' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'nearest', label: 'Nearest to Addis Ababa' },
  { value: 'farthest', label: 'Farthest from Addis Ababa' },
];

const PER_PAGE = 24;

interface UniversityListPageProps {
  /**
   * Records fetched on the server, so the cards are in the first HTML.
   * When empty (backend unreachable at render time) the list loads in the
   * browser as before.
   */
  initialRecords?: unknown[];
}

export default function UniversityListPage({ initialRecords }: UniversityListPageProps) {
  const [activeTab, setActiveTabState] = useState<string>('all');
  const [search, setSearchState] = useState('');
  const [generation, setGenerationState] = useState('');
  const [sort, setSortState] = useState<string>('name');
  const [page, setPage] = useState(1);

  // Any change to the filters starts again from the first page.
  const setActiveTab = (value: string) => { setActiveTabState(value); setPage(1); };
  const setSearch = (value: string) => { setSearchState(value); setPage(1); };
  const setGeneration = (value: string) => { setGenerationState(value); setPage(1); };
  const setSort = (value: string) => { setSortState(value); setPage(1); };

  const serverList = useMemo(
    () => (initialRecords && initialRecords.length > 0 ? normalizeList(initialRecords) : []),
    [initialRecords]
  );
  const hasServerData = serverList.length > 0;
  const live = useUniversityList(undefined, { skip: hasServerData });
  const allData = hasServerData ? serverList : live.universities;
  const loading = hasServerData ? false : live.loading;
  const error = hasServerData ? null : live.error;

  const filtered = useMemo(() => {
    let list = [...allData];

    if (activeTab !== 'all') {
      list = list.filter((u) => u.institution_type === activeTab);
    }

    if (generation) {
      list = list.filter(
        (u) => u.institution_type === 'public' && String(u.generation ?? '').replace(/[^0-9]/g, '') === generation
      );
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          (u.name_am && u.name_am.includes(search.trim())) ||
          (u.short_name && u.short_name.toLowerCase().includes(q)) ||
          (u.city && u.city.toLowerCase().includes(q)) ||
          (u.region && u.region.toLowerCase().includes(q))
      );
    }

    if (sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'reviews') {
      list.sort((a, b) => (b.total_reviews || 0) - (a.total_reviews || 0) || a.name.localeCompare(b.name));
    } else if (sort === 'rating') {
      list.sort((a, b) => (b.average_rating || 0) - (a.average_rating || 0) || a.name.localeCompare(b.name));
    } else if (sort === 'nearest' || sort === 'farthest') {
      // Universities with no recorded distance go last either way.
      const km = (u: (typeof list)[number]) => Number(u.distance_from_addis || 0);
      list.sort((a, b) => {
        const da = km(a), db = km(b);
        if (!da !== !db) return da ? -1 : 1;
        return (sort === 'nearest' ? da - db : db - da) || a.name.localeCompare(b.name);
      });
    }

    return list;
  }, [allData, activeTab, generation, search, sort]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);


  const clearFilters = () => {
    setActiveTab('all');
    setSearch('');
    setGeneration('');
    setSort('name');
  };

  const hasActiveFilters = activeTab !== 'all' || !!search || !!generation || sort !== 'name';

  return (
    <section aria-labelledby="browse-universities" className="scroll-mt-24" id="browse">
      <div className="flex flex-col gap-1 mb-5">
        <h2 id="browse-universities" className="font-display text-2xl sm:text-3xl font-bold text-ink">
          Find a university
        </h2>
        <p className="text-ink-soft">Search by name, filter by type or generation, or sort by distance from Addis Ababa.</p>
      </div>

      {/* Search & filters */}
      <div className="rounded-2xl border border-line bg-white p-3 sm:p-4 mb-5 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search universities by name in English or Amharic, city or region"
            placeholder="Search by name, in English or Amharic"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-10 py-3 bg-gray-50 border border-line rounded-xl text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary focus:bg-white transition-colors"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 hover:bg-gray-100 rounded-lg"
            >
              <X className="w-4 h-4 text-gray-500" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2" role="group" aria-label="Type of institution">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={activeTab === tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'min-h-10 px-4 rounded-xl text-sm font-semibold transition-colors',
                  activeTab === tab.key
                    ? 'bg-primary text-white'
                    : 'bg-white text-ink border border-line hover:border-primary/40 hover:text-primary'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <label className="sr-only" htmlFor="uni-generation">Generation</label>
            <select
              id="uni-generation"
              value={generation}
              onChange={(e) => setGeneration(e.target.value)}
              className="min-h-10 px-3 bg-white border border-line rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {generationOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="uni-sort">Sort</label>
            <select
              id="uni-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="min-h-10 px-3 bg-white border border-line rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between mb-4 min-h-6">
        <p className="text-sm text-ink-soft" aria-live="polite">
          {loading ? 'Loading universities…' : `${filtered.length} universit${filtered.length === 1 ? 'y' : 'ies'}`}
        </p>
        {hasActiveFilters && !loading && (
          <button type="button" onClick={clearFilters} className="text-sm font-medium text-primary hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-40 bg-white rounded-2xl border border-line animate-pulse" />
          ))}
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="text-center py-12 bg-white rounded-2xl border border-line">
          <h3 className="text-lg font-semibold text-ink mb-2">Universities could not load</h3>
          <p className="text-sm text-ink-soft mb-4">{error}</p>
          <button
            type="button"
            onClick={live.refetch}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark transition-colors"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Try again
          </button>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && filtered.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl border border-line">
          <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="w-7 h-7 text-gray-400" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-ink mb-2">No universities match</h3>
          <p className="text-sm text-ink-soft mb-4">Try another name or clear the filters.</p>
          <button type="button" onClick={clearFilters} className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-dark transition-colors">
            Clear filters
          </button>
        </div>
      )}

      {/* Grid */}
      {!loading && !error && paginated.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginated.map((uni) => (
            <UniversityCard key={uni.id} university={uni} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <nav className="flex items-center justify-center gap-2 mt-8" aria-label="Pages of universities">
          <button
            type="button"
            aria-label="Previous page"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-2 rounded-lg border border-line bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-ink-soft" aria-hidden="true" />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              aria-current={p === page ? 'page' : undefined}
              onClick={() => setPage(p)}
              className={cn(
                'w-10 h-10 rounded-lg text-sm font-medium transition-colors',
                p === page
                  ? 'bg-primary text-white'
                  : 'border border-line bg-white text-ink hover:bg-gray-50'
              )}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            aria-label="Next page"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="p-2 rounded-lg border border-line bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-ink-soft" aria-hidden="true" />
          </button>
        </nav>
      )}
    </section>
  );
}
