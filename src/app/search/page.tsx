"use client";

import { Suspense, useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Search, Building2, BookOpen, Hash, ArrowRight, FileQuestion } from 'lucide-react';
import { searchAPI } from '@shared/lib/apiClient';
import Loader from '@shared/components/Loader';

export default function SearchPage() {
  return (
    <Suspense fallback={<Loader />}>
      <SearchContent />
    </Suspense>
  );
}

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<{ exams: any[]; departments: any[]; topics: any[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await searchAPI.search(q.trim());
      setResults(res);
    } catch {
      setResults({ exams: [], departments: [], topics: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery) doSearch(initialQuery);
  }, [initialQuery, doSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    window.history.replaceState(null, '', `/search?q=${encodeURIComponent(query.trim())}`);
    doSearch(query);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 pt-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="mb-8">
          <div className="relative max-w-2xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search exams, departments, topics..."
              className="w-full pl-12 pr-4 py-4 bg-white rounded-2xl border border-gray-200 text-gray-900 placeholder-gray-400 text-lg shadow-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
            />
          </div>
        </form>

        {loading && <Loader />}

        {!loading && searched && results && (
          <div className="space-y-10">
            <Section
              icon={<Building2 className="w-5 h-5" />}
              title="Departments"
              count={results.departments.length}
              items={results.departments}
              renderItem={(dept) => (
                <Link
                  key={dept.id}
                  href={`/exams/department/${dept.id}`}
                  className="group bg-white rounded-xl p-5 shadow-sm hover:shadow-md border border-gray-100 hover:border-primary transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Building2 className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900 group-hover:text-primary transition-colors truncate">{dept.name}</div>
                      {dept.college && <div className="text-xs text-gray-500">{dept.college.name}</div>}
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-primary">{dept.exams_count || 0}</div>
                      <div className="text-xs text-gray-500">exams</div>
                    </div>
                  </div>
                </Link>
              )}
            />

            <Section
              icon={<BookOpen className="w-5 h-5" />}
              title="Exams"
              count={results.exams.length}
              items={results.exams}
              renderItem={(exam) => (
                <Link
                  key={exam.id}
                  href={`/exam/${exam.id}`}
                  className="group bg-white rounded-xl p-5 shadow-sm hover:shadow-md border border-gray-100 hover:border-primary transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                      <FileQuestion className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900 group-hover:text-primary transition-colors truncate">{exam.exam_title || exam.name}</div>
                      {exam.category && <div className="text-xs text-gray-500">{exam.category.name || exam.category.category_name}</div>}
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                </Link>
              )}
            />

            <Section
              icon={<Hash className="w-5 h-5" />}
              title="Topics"
              count={results.topics.length}
              items={results.topics}
              renderItem={(topic) => (
                <Link
                  key={topic.id}
                  href={`/exams?topic=${topic.id}`}
                  className="group bg-white rounded-xl p-5 shadow-sm hover:shadow-md border border-gray-100 hover:border-primary transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Hash className="w-6 h-6 text-amber-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900 group-hover:text-primary transition-colors truncate">{topic.topic_name || topic.name}</div>
                      {topic.category && <div className="text-xs text-gray-500">{topic.category.name}</div>}
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                </Link>
              )}
            />

            {results.exams.length === 0 && results.departments.length === 0 && results.topics.length === 0 && (
              <div className="text-center py-20">
                <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-gray-900 mb-2">No Results</h2>
                <p className="text-gray-500">Nothing found for &quot;{initialQuery}&quot;. Try a different search term.</p>
              </div>
            )}
          </div>
        )}

        {!searched && !loading && (
          <div className="text-center py-20">
            <Search className="w-20 h-20 text-gray-200 mx-auto mb-6" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Search Everything</h2>
            <p className="text-gray-500 text-lg max-w-md mx-auto">
              Find exams by title, browse departments, or explore topics.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Section({ icon, title, count, items, renderItem }: {
  icon: React.ReactNode;
  title: string;
  count: number;
  items: any[];
  renderItem: (item: any) => React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        {icon}
        <h2 className="text-xl font-bold text-gray-900">{title}</h2>
        <span className="text-sm text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full">{count}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map(renderItem)}
      </div>
    </div>
  );
}
