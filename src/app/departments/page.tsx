"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import SearchBar from '@shared/components/SearchBar';
import Loader from '@shared/components/Loader';

const ITEMS_PER_PAGE = 12;

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    apiClient.academic.getDepartments().then(res => {
      if (res.data && Array.isArray(res.data)) setDepartments(res.data);
      else apiClient.index.getDepartments().then(r => {
        if (r.data && Array.isArray(r.data)) setDepartments(r.data);
      });
    }).catch(() => {
      apiClient.index.getDepartments().then(r => {
        if (r.data && Array.isArray(r.data)) setDepartments(r.data);
      });
    }).finally(() => setLoading(false));
  }, []);

  const totalPages = Math.max(1, Math.ceil(departments.length / ITEMS_PER_PAGE));
  const paginated = departments.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => { setCurrentPage(1); }, [departments.length]);

  if (loading) return <Loader />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 mb-4 bg-gradient-to-r from-gray-900 to-primary bg-clip-text text-transparent">
            Departments
          </h1>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Browse exams organized by department. Select your department to find relevant exams.
          </p>
        </div>

        <div className="max-w-2xl mx-auto mb-10">
          <SearchBar />
        </div>

        {departments.length === 0 ? (
          <div className="text-center py-20">
            <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No Departments Found</h2>
            <p className="text-gray-500">There are currently no departments available.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {paginated.map((dept) => (
                <Link
                  key={dept.id}
                  href={`/exams/department/${dept.id}`}
                  className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-primary relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="relative z-10">
                    <div className="w-14 h-14 bg-gradient-to-br from-primary/10 to-primary/20 rounded-2xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                      <Building2 className="w-7 h-7 text-primary" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-primary transition-colors">
                      {dept.name}
                    </h3>
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div>
                        <span className="text-2xl font-bold text-primary">{dept.exams_count || 0}</span>
                        <span className="text-gray-500 text-sm ml-1">exam{(dept.exams_count || 0) !== 1 ? 's' : ''}</span>
                      </div>
                      <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all">
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-12">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="w-10 h-10 rounded-xl border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-primary hover:text-white hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-10 h-10 rounded-xl font-bold text-sm transition-all ${
                      page === currentPage
                        ? 'bg-primary text-white shadow-lg shadow-primary/25'
                        : 'border border-gray-200 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="w-10 h-10 rounded-xl border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-primary hover:text-white hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
