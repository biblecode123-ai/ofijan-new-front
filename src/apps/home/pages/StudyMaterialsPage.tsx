"use client";

import { useEffect, useState } from 'react';
import { apiClient } from '@shared/lib/apiClient';
import { Download, Search, BookOpen, FileText, Lock, Layout, FileType } from 'lucide-react';
import Loader from '@shared/components/Loader';
import { StudyMaterial } from '@shared/lib/apiTypes';

export default function StudyMaterialsPage() {
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [categories, setCategories] = useState<string[]>(['All']);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await apiClient.studyMaterials.list();
        
        // Handle paginated format: { success, data: { data: [...], total, ... } }
        let rawList: any[] = [];
        if (Array.isArray(response)) {
          rawList = response;
        } else if (response?.data) {
          if (Array.isArray(response.data)) {
            rawList = response.data;
          } else if (response.data.data && Array.isArray(response.data.data)) {
            rawList = response.data.data;
          }
        }
        
        // Map backend fields to StudyMaterial interface
        const data: StudyMaterial[] = rawList.map((item: any) => ({
          id: item.id,
          title: item.title || 'Untitled',
          description: item.description || '',
          file_path: item.file_path || '',
          material_type: (item.type || item.material_type || 'pdf') as StudyMaterial['material_type'],
          category: item.department?.name || item.category || 'General',
          download_count: item.download_count || 0,
          is_active: Boolean(item.is_active),
          created_at: item.created_at || '',
        }));
        
        setMaterials(data);
        
        const uniqueCategories = ['All', ...new Set(data.map((m: StudyMaterial) => m.category).filter(Boolean) as string[])];
        setCategories(uniqueCategories);
      } catch (err) {
        setError('Unable to load study materials. Please try again later.');
        setMaterials([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredMaterials = (materials || []).filter(m => {
    const matchesSearch = (m.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                         (m.description?.toLowerCase().includes(searchQuery.toLowerCase()) || false);
    const matchesCategory = selectedCategory === 'All' || m.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleDownload = async (id: number | string, title: string) => {
    try {
      const blob = await apiClient.studyMaterials.download(id);
      if (!blob || blob.size === 0) {
        throw new Error('Empty file');
      }
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${title || 'resource'}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to download material. You might need a premium subscription.');
    }
  };

  if (loading) return <Loader />;

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 pt-24 pb-12 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 font-medium">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Section */}
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Study Materials & Notes</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Comprehensive resources, summaries, and guides curated for your academic success.
          </p>
        </div>

        {/* Filters and Search */}
        <div className="flex flex-col md:flex-row gap-6 mb-12 items-center justify-between bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 w-full md:w-auto no-scrollbar">
            {(categories || []).map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                  selectedCategory === cat 
                  ? 'bg-primary text-white shadow-lg shadow-primary/25' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search materials..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
            />
          </div>
        </div>

        {/* Materials Grid */}
        {filteredMaterials.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredMaterials.map(material => (
              <div key={material.id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                <div className="aspect-video relative overflow-hidden bg-gradient-to-br from-primary/5 to-primary/10 flex items-center justify-center">
                   <div className="transform group-hover:scale-110 transition-transform duration-500">
                      <BookOpen className="w-16 h-16 text-primary/30" />
                   </div>
                   
                   <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button 
                      onClick={() => handleDownload(material.id, material.title)}
                      className="bg-white text-gray-900 px-6 py-3 rounded-xl font-bold flex items-center gap-2 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 hover:bg-primary hover:text-white"
                    >
                      <Download className="w-5 h-5" />
                      Download Resource
                    </button>
                  </div>

                  <div className="absolute top-4 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-[10px] font-bold text-primary flex items-center gap-1 shadow-sm">
                    <FileType className="w-3 h-3" />
                    {(material.material_type || 'PDF').toUpperCase()}
                  </div>
                </div>
                
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-primary uppercase tracking-wider">{material.category || 'General'}</span>
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Download className="w-3 h-3" />
                      {material.download_count || 0}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-primary transition-colors">{material.title}</h3>
                  <p className="text-gray-600 text-sm line-clamp-2">{material.description || 'No description available for this study resource.'}</p>
                  
                  <div className="mt-6 pt-6 border-t border-gray-50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                        <FileText className="w-4 h-4 text-gray-400" />
                      </div>
                      <span className="text-xs font-medium text-gray-500">Study Guide</span>
                    </div>
                    <button 
                       onClick={() => handleDownload(material.id, material.title)}
                       className="text-primary font-bold text-sm hover:underline"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No study materials found</h2>
            <p className="text-gray-600">Try adjusting your search or category filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}
