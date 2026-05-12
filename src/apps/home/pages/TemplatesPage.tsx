import React, { useEffect, useState } from 'react';
import { apiClient } from '@shared/lib/apiClient';
import { Download, Search, FileText, Lock, Layout } from 'lucide-react';
import Loader from '@shared/components/Loader';

interface Template {
  id: number;
  title: string;
  description?: string;
  category?: string;
  preview_images?: string[];
  thumbnail?: string;
  is_premium?: boolean;
  downloads_count?: number;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [categories, setCategories] = useState<string[]>(['All']);

  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log('Fetching templates for page:', currentPage);
        setLoading(true);
        
        const response = await apiClient.templates.list(currentPage);
        console.log('Templates API response:', response);
        
        // Handle both { data: [] } and direct [] formats
        let data: Template[];
        if (Array.isArray(response)) {
          data = response;
        } else if (response && response.data && Array.isArray(response.data)) {
          data = response.data;
        } else {
          console.warn('Unexpected API response format:', response);
          data = [];
        }
        
        console.log('Processed templates data:', data);
        setTemplates(data);
        
        if (response?.pagination && typeof response.pagination === 'object') {
          try {
            setTotalPages(Math.max(1, Number(response.pagination.last_page || 1)));
          } catch (paginationError) {
            console.error('Error setting pagination:', paginationError);
            setTotalPages(1);
          }
        } else {
          console.log('No pagination data in response');
          setTotalPages(1);
        }

        // Extract unique categories
        if (categories.length <= 1 && data.length > 0) {
          try {
            const uniqueCategories = ['All', ...new Set(data.map((t: Template) => t?.category).filter(Boolean) as string[])];
            console.log('Extracted template categories:', uniqueCategories);
            setCategories(uniqueCategories);
          } catch (categoryError) {
            console.error('Error extracting categories:', categoryError);
          }
        }
      } catch (error) {
        console.error('Failed to fetch templates', error);
        setTemplates([]);
        setCategories(['All']);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [currentPage]);

  const filteredTemplates = (templates || []).filter(t => {
    const matchesSearch = (t.title || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                         (t.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || t.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleDownload = async (id: number) => {
    try {
      console.log('Attempting to download template:', id);
      const res = await apiClient.templates.download(id);
      console.log('Download response:', res);
      
      if (res && res.success && res.download_url) {
        console.log('Opening download URL:', res.download_url);
        window.open(res.download_url, '_blank');
      } else {
        console.warn('Invalid download response:', res);
        throw new Error('Invalid download response');
      }
    } catch (error: any) {
      console.error('Download failed:', error);
      alert(error.message || 'Failed to download template. Premium subscription may be required.');
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="min-h-screen bg-gray-50 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Section */}
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Professional PPT Templates</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            High-quality presentation templates designed for students and educators. 
            Download and customize for your next project.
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
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
            />
          </div>
        </div>

        {/* Templates Grid */}
        {filteredTemplates.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredTemplates.map(template => (
              <div key={template.id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                <div className="aspect-video relative overflow-hidden bg-gray-100">
                  {template.preview_images?.[0] || template.thumbnail ? (
                    <img 
                      src={template.preview_images?.[0] || template.thumbnail} 
                      alt={template.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Layout className="w-12 h-12 text-gray-300" />
                    </div>
                  )}
                  {template.is_premium && (
                    <div className="absolute top-4 right-4 bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-lg">
                      <Lock className="w-3 h-3" />
                      PREMIUM
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button 
                      onClick={() => handleDownload(template.id)}
                      className="bg-white text-gray-900 px-6 py-3 rounded-xl font-bold flex items-center gap-2 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 hover:bg-primary hover:text-white"
                    >
                      <Download className="w-5 h-5" />
                      Download Now
                    </button>
                  </div>
                </div>
                
                <div className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-primary uppercase tracking-wider">{template.category || 'General'}</span>
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Download className="w-3 h-3" />
                      {template.downloads_count || 0} downloads
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{template.title}</h3>
                  <p className="text-gray-600 text-sm line-clamp-2">{template.description || 'No description available.'}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No templates found</h2>
            <p className="text-gray-600">Try adjusting your search or category filters.</p>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="mt-12 flex justify-center items-center gap-4">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="px-6 py-2 rounded-xl bg-white border border-gray-200 text-gray-600 font-medium disabled:opacity-50 hover:bg-gray-50 transition-all shadow-sm"
            >
              Previous
            </button>
            <div className="flex gap-2">
              {[...Array(Math.max(0, Math.min(10, totalPages)))].map((_, i) => (
                <button
                  key={i + 1}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`w-10 h-10 rounded-xl font-bold transition-all ${
                    currentPage === i + 1
                      ? 'bg-primary text-white shadow-lg'
                      : 'bg-white text-gray-400 border border-gray-100 hover:border-primary'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="px-6 py-2 rounded-xl bg-white border border-gray-200 text-gray-600 font-medium disabled:opacity-50 hover:bg-gray-50 transition-all shadow-sm"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
