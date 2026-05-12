"use client";

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { 
  Calendar, MapPin, DollarSign, CheckCircle, ExternalLink, Bell, Settings,
  Search, SlidersHorizontal, Bookmark, BookmarkCheck, Clock, TrendingUp, X, Eye,
  Globe, GraduationCap, ArrowUpDown, ChevronDown, Heart, Share2, Award, Info
} from 'lucide-react';
import { scholarshipAPI, apiClient, scholarshipTypeAPI } from '@shared/lib/apiClient';
import type { Scholarship, ScholarshipType } from '@shared/lib/apiTypes';
import Loader from '@shared/components/Loader';
import '../scholarships.css';

type SortOption = 'deadline' | 'amount' | 'newest' | 'relevant';

export default function ScholarshipPage() {
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('deadline');
  const [loading, setLoading] = useState(true);
  const [savedScholarships, setSavedScholarships] = useState<number[]>([]);
  const [selectedScholarship, setSelectedScholarship] = useState<Scholarship | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch scholarships
        const res = await scholarshipAPI.list({ per_page: 50 });
        setScholarships(res.data || []);

        // Fetch categories (types)
        const typesRes = await scholarshipTypeAPI.list();
        if (typesRes.data && Array.isArray(typesRes.data)) {
          const typeNames = typesRes.data
            .map((t: ScholarshipType) => t.name || t.type_name)
            .filter((name): name is string => !!name);
          setCategories(['All', ...typeNames]);
        }

        // Unread count
        try {
          const countRes = await apiClient.notification.getUnreadCount();
          setUnreadCount(countRes.count || 0);
        } catch { /* ignore */ }

      } catch (err) {
        console.error('Failed to fetch scholarships:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Load saved from localStorage
    const saved = localStorage.getItem('saved_scholarships');
    if (saved) setSavedScholarships(JSON.parse(saved));
  }, []);

  const toggleSave = (id: number) => {
    const newSaved = savedScholarships.includes(id)
      ? savedScholarships.filter(s => s !== id)
      : [...savedScholarships, id];
    setSavedScholarships(newSaved);
    localStorage.setItem('saved_scholarships', JSON.stringify(newSaved));
  };

  const filteredScholarships = useMemo(() => {
    return scholarships
      .filter(s => {
        const matchesCategory = selectedCategory === 'All' || 
                               s.type?.type_name === selectedCategory || 
                               s.education_level === selectedCategory;
        const matchesSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                             s.description.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'deadline') return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        if (sortBy === 'amount') return (b.amount || 0) - (a.amount || 0);
        if (sortBy === 'newest') return b.id - a.id;
        return 0;
      });
  }, [scholarships, selectedCategory, searchQuery, sortBy]);

  if (loading) return <Loader />;

  return (
    <div className="scholarship-portal">
      {/* Hero Section */}
      <section className="scholarship-hero">
        <div className="max-w-7xl mx-auto px-4">
          <h1>Find Your Future</h1>
          <p>Explore thousands of verified scholarships and funding opportunities tailored for your academic goals.</p>
          
          <div className="mt-8 flex justify-center gap-4">
            <Link href="/student/scholarship-preferences" className="btn btn-primary flex items-center gap-2">
              <Settings size={18} />
              Customize Matches
            </Link>
            {savedScholarships.length > 0 && (
              <button className="btn flex items-center gap-2 bg-white/20 text-white hover:bg-white/30 backdrop-blur-md">
                <BookmarkCheck size={18} />
                Saved ({savedScholarships.length})
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="scholarship-container">
        {/* Filter Bar */}
        <div className="filter-bar">
          <div className="search-input-wrapper">
            <Search className="search-icon" size={20} />
            <input 
              type="text" 
              className="search-input" 
              placeholder="Search by title, field, or keyword..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-3 ml-auto">
             <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
               <ArrowUpDown size={16} />
               Sort:
             </div>
             <select 
               className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-primary/20"
               value={sortBy}
               onChange={e => setSortBy(e.target.value as SortOption)}
             >
               <option value="deadline">Deadline</option>
               <option value="amount">Amount</option>
               <option value="newest">Newest</option>
             </select>
          </div>
        </div>

        {/* Categories */}
        <div className="mb-10">
          <div className="category-pills">
            {categories.map(cat => (
              <button 
                key={cat} 
                className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="scholarship-grid">
          {filteredScholarships.map(s => (
            <ScholarshipCard 
              key={s.id} 
              scholarship={s} 
              isSaved={savedScholarships.includes(s.id)}
              onToggleSave={() => toggleSave(s.id)}
              onOpen={() => setSelectedScholarship(s)}
            />
          ))}
        </div>

        {filteredScholarships.length === 0 && (
          <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
            <GraduationCap size={64} className="mx-auto text-slate-200 mb-4" />
            <h3 className="text-xl font-bold text-slate-400">No scholarships matching your criteria</h3>
            <button 
              className="mt-4 text-primary font-bold hover:underline"
              onClick={() => { setSelectedCategory('All'); setSearchQuery(''); }}
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Modal */}
      {selectedScholarship && (
        <ScholarshipModal 
          scholarship={selectedScholarship} 
          onClose={() => setSelectedScholarship(null)}
          isSaved={savedScholarships.includes(selectedScholarship.id)}
          onToggleSave={() => toggleSave(selectedScholarship.id)}
        />
      )}
    </div>
  );
}

function ScholarshipCard({ scholarship, isSaved, onToggleSave, onOpen }: { scholarship: Scholarship, isSaved: boolean, onToggleSave: () => void, onOpen: () => void }) {
  const urgency = scholarship.urgency_level || 'low';
  
  return (
    <div className="scholarship-card" onClick={onOpen}>
      <div className="card-image-area">
        <img 
          src={scholarship.image_url || 'https://images.unsplash.com/photo-1523050853063-bd8012fec046?q=80&w=1470&auto=format&fit=crop'} 
          className="card-image" 
          alt={scholarship.title} 
        />
        <div className="card-overlay" />
        
        <div className="badge-container">
          <div className="badge badge-primary">{scholarship.education_level || 'General'}</div>
          {urgency !== 'low' && <div className={`badge ${urgency === 'critical' ? 'badge-urgent' : 'badge-accent'}`}>⏰ {urgency.toUpperCase()}</div>}
        </div>

        <button 
          className="absolute top-4 right-4 p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition"
          onClick={e => { e.stopPropagation(); onToggleSave(); }}
        >
          <Heart size={18} fill={isSaved ? "white" : "none"} />
        </button>
      </div>

      <div className="card-content">
        <h3 className="card-title">{scholarship.title}</h3>
        
        <div className="card-meta">
          <div className="meta-item"><MapPin size={14} /> {scholarship.country || 'Global'}</div>
          <div className="meta-item"><Calendar size={14} /> {new Date(scholarship.deadline).toLocaleDateString()}</div>
        </div>

        <p className="card-description">{scholarship.description}</p>

        <div className="card-footer">
          <div className="card-amount">
            <span className="amount-label">Value</span>
            <span className="amount-value">{scholarship.amount ? `${scholarship.currency || '$'}${scholarship.amount.toLocaleString()}` : 'Full Funding'}</span>
          </div>
          <button className="btn btn-primary">Details</button>
        </div>
      </div>
    </div>
  );
}

function ScholarshipModal({ scholarship, onClose, isSaved, onToggleSave }: any) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header-image">
          <img 
            src={scholarship.image_url || 'https://images.unsplash.com/photo-1523050853063-bd8012fec046?q=80&w=1470&auto=format&fit=crop'} 
            className="w-full h-full object-cover" 
            alt={scholarship.title} 
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/80 to-transparent" />
          <button className="modal-close" onClick={onClose}><X size={24} /></button>
          
          <div className="absolute bottom-8 left-8 right-8 text-white">
            <div className="flex gap-2 mb-4">
              <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-lg text-xs font-bold">{scholarship.education_level}</span>
              <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-lg text-xs font-bold">{scholarship.type?.type_name || 'Scholarship'}</span>
            </div>
            <h2 className="text-3xl font-extrabold">{scholarship.title}</h2>
          </div>
        </div>

        <div className="modal-body">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
               <div className="w-12 h-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center"><DollarSign size={24} /></div>
               <div>
                 <p className="text-xs font-bold text-slate-400 uppercase">Amount</p>
                 <p className="font-extrabold text-slate-900">{scholarship.amount ? `${scholarship.currency || '$'}${scholarship.amount.toLocaleString()}` : 'Fully Funded'}</p>
               </div>
            </div>
            <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
               <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center"><Calendar size={24} /></div>
               <div>
                 <p className="text-xs font-bold text-slate-400 uppercase">Deadline</p>
                 <p className="font-extrabold text-slate-900">{new Date(scholarship.deadline).toLocaleDateString(undefined, { dateStyle: 'long' })}</p>
               </div>
            </div>
            <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
               <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center"><MapPin size={24} /></div>
               <div>
                 <p className="text-xs font-bold text-slate-400 uppercase">Location</p>
                 <p className="font-extrabold text-slate-900">{scholarship.country || 'Global'}</p>
               </div>
            </div>
          </div>

          <div className="prose max-w-none text-slate-600 leading-relaxed">
            <h3 className="section-title"><Info size={20} className="text-primary" /> Overview</h3>
            <p>{scholarship.description}</p>

            {scholarship.requirements && (
              <>
                <h3 className="section-title"><CheckCircle size={20} className="text-primary" /> Requirements</h3>
                <div className="requirement-list">
                  {scholarship.requirements.split('\n').filter((l: string) => l.trim()).map((req: string, i: number) => (
                    <div key={i} className="list-item">
                      <CheckCircle className="item-icon" size={16} />
                      {req.replace(/^[•\-\*]\s*/, '')}
                    </div>
                  ))}
                </div>
              </>
            )}

            {scholarship.benefits && (
              <>
                <h3 className="section-title"><Award size={20} className="text-primary" /> Benefits</h3>
                <div className="benefit-list">
                  {scholarship.benefits.split('\n').filter((l: string) => l.trim()).map((ben: string, i: number) => (
                    <div key={i} className="list-item">
                      <Award className="item-icon text-amber-500" size={16} />
                      {ben.replace(/^[•\-\*]\s*/, '')}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="mt-12 flex gap-4">
            <a 
              href={scholarship.application_link} 
              target="_blank" 
              className="btn btn-primary flex-1 text-center flex items-center justify-center gap-2 py-4"
            >
              Apply Now <ExternalLink size={18} />
            </a>
            <button 
              className="btn bg-slate-100 text-slate-700 hover:bg-slate-200 px-6"
              onClick={onToggleSave}
            >
              <Heart size={20} fill={isSaved ? "currentColor" : "none"} className={isSaved ? "text-red-500" : ""} />
            </button>
            <button className="btn bg-slate-100 text-slate-700 hover:bg-slate-200 px-6">
              <Share2 size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
