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
import '../facebook_feed.css';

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
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await scholarshipAPI.list({ per_page: 50 });
        setScholarships(res.data || []);

        const typesRes = await scholarshipTypeAPI.list();
        if (typesRes.data && Array.isArray(typesRes.data)) {
          const typeNames = typesRes.data
            .map((t: ScholarshipType) => t.name || t.type_name)
            .filter((name): name is string => !!name);
          setCategories(['All', ...typeNames]);
        }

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

  const trendingScholarships = useMemo(() => {
    return scholarships.slice(0, 4);
  }, [scholarships]);

  if (loading) return <Loader />;

  return (
    <div className="fb-portal">
      {/* Premium Hero Section */}
      <div className="scholarship-hero-enhanced">
        <div className="hero-content">
          <div className="hero-badge">
            <Award size={14} className="text-amber-400" />
            <span>Opportunities for Excellence</span>
          </div>
          <h1>Discover Your Future <br/><span className="text-gradient">Scholarships & Awards</span></h1>
          <p>Ofijan connects you with thousands of funding opportunities worldwide. Practice, apply, and succeed.</p>
          <div className="hero-stats">
            <div className="hero-stat-item">
              <span className="stat-val">{scholarships.length}+</span>
              <span className="stat-lbl">Active Listings</span>
            </div>
            <div className="stat-divider" />
            <div className="hero-stat-item">
              <span className="stat-val">Global</span>
              <span className="stat-lbl">Reach</span>
            </div>
          </div>
        </div>
        <div className="hero-shapes">
          <div className="shape shape-1" />
          <div className="shape shape-2" />
        </div>
      </div>

      <div className="fb-container">
        {/* Left Sidebar */}
        <aside className="fb-left-sidebar">
          <div className="sidebar-section-card">
            <Link href="/" className="sidebar-item-new">
              <div className="sidebar-icon-box bg-slate-100 text-slate-600"><GraduationCap size={20} /></div>
              <span>Ofijan Home</span>
            </Link>
            <div className={`sidebar-item-new ${selectedCategory === 'All' ? 'active' : ''}`} onClick={() => setSelectedCategory('All')}>
              <div className="sidebar-icon-box bg-blue-100 text-blue-600"><Globe size={20} /></div>
              <span>Global Feed</span>
            </div>
            <div className="sidebar-item-new" onClick={() => setSortBy('relevant')}>
              <div className="sidebar-icon-box bg-purple-100 text-purple-600"><TrendingUp size={20} /></div>
              <span>Smart Match</span>
            </div>
            <div className={`sidebar-item-new ${savedScholarships.length > 0 ? 'active' : ''}`}>
              <div className="sidebar-icon-box bg-pink-100 text-pink-600"><Bookmark size={20} /></div>
              <span>My Collection ({savedScholarships.length})</span>
            </div>
          </div>
          
          <div className="sidebar-section-card mt-6">
            <h3 className="section-subtitle">Academic Levels</h3>
            {categories.slice(1).map(cat => (
              <div 
                key={cat} 
                className={`sidebar-item-new ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                <div className="sidebar-icon-box bg-slate-50 text-slate-500"><Award size={18} /></div>
                <span>{cat}</span>
              </div>
            ))}
          </div>

          <div className="sidebar-section-card mt-6">
            <Link href="/student/scholarship-preferences" className="sidebar-item-new">
              <div className="sidebar-icon-box bg-orange-50 text-orange-600"><Settings size={18} /></div>
              <span>Application Tracker</span>
            </Link>
          </div>
        </aside>

        {/* Main Feed */}
        <main className="fb-main-feed">
          {/* Search Card */}
          <div className="fb-search-card">
            <div className="search-row">
              <div className="user-avatar-circle">
                <Search size={20} />
              </div>
              <div className="search-mock-input" onClick={() => setIsSearchOpen(true)}>
                {searchQuery || "Search scholarships, countries, or fields..."}
              </div>
            </div>
            <div className="action-row">
              <div className="action-button" onClick={() => setSortBy('deadline')}>
                <Clock size={20} className="text-orange-500" />
                <span>Deadline</span>
              </div>
              <div className="action-button" onClick={() => setSortBy('amount')}>
                <DollarSign size={20} className="text-green-500" />
                <span>Amount</span>
              </div>
              <div className="action-button" onClick={() => setIsSearchOpen(true)}>
                <SlidersHorizontal size={20} className="text-blue-500" />
                <span>Filters</span>
              </div>
            </div>
          </div>

          {/* Feed Items */}
          {filteredScholarships.map(s => (
            <ScholarshipPost 
              key={s.id} 
              scholarship={s} 
              isSaved={savedScholarships.includes(s.id)}
              onToggleSave={() => toggleSave(s.id)}
              onOpen={() => setSelectedScholarship(s)}
            />
          ))}

          {filteredScholarships.length === 0 && (
            <div className="fb-post-card p-10 text-center text-slate-500">
              <GraduationCap size={48} className="mx-auto mb-4 opacity-20" />
              <p className="font-semibold">No scholarships found in this feed</p>
              <button 
                className="mt-2 text-blue-500 font-bold hover:underline"
                onClick={() => { setSelectedCategory('All'); setSearchQuery(''); }}
              >
                Reset Feed
              </button>
            </div>
          )}
        </main>

        {/* Right Sidebar */}
        <aside className="fb-right-sidebar">
          <div className="right-card">
            <h3 className="right-card-title">Trending Now</h3>
            {trendingScholarships.map(s => (
              <div key={s.id} className="trending-item" onClick={() => setSelectedScholarship(s)}>
                <img src={s.image_url || 'https://images.unsplash.com/photo-1523050853063-bd8012fec046?q=80&w=1470&auto=format&fit=crop'} alt="" className="trending-thumb" />
                <div className="trending-info">
                  <h4>{s.title}</h4>
                  <p>{s.country || 'Global'} • {new Date(s.deadline).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="right-card">
            <h3 className="right-card-title">Suggested Groups</h3>
            <div className="sidebar-item">
              <div className="sidebar-item-icon bg-blue-100 text-blue-600"><Globe size={18} /></div>
              <span>International Students</span>
            </div>
            <div className="sidebar-item">
              <div className="sidebar-item-icon bg-purple-100 text-purple-600"><Award size={18} /></div>
              <span>STEM Opportunities</span>
            </div>
          </div>

          <div className="px-4 py-2 text-[13px] text-slate-500 flex flex-wrap gap-x-2">
            <span>Privacy</span> · <span>Terms</span> · <span>Advertising</span> · <span>Ad Choices</span> · <span>Cookies</span> · <span>Ofijan © 2026</span>
          </div>
        </aside>
      </div>

      {/* Modal / Search Overlay */}
      {isSearchOpen && (
        <div className="search-overlay" onClick={() => setIsSearchOpen(false)}>
          <div className="search-modal" onClick={e => e.stopPropagation()}>
            <div className="search-modal-header">
              <Search size={20} className="text-slate-400" />
              <input 
                autoFocus
                className="search-modal-input" 
                placeholder="Search scholarships..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              <button onClick={() => setIsSearchOpen(false)}><X size={24} className="text-slate-500" /></button>
            </div>
            <div className="p-4">
              <h4 className="text-sm font-bold text-slate-500 uppercase mb-3">Sort Results</h4>
              <div className="flex gap-2">
                {(['deadline', 'amount', 'newest'] as SortOption[]).map(opt => (
                  <button 
                    key={opt}
                    className={`px-4 py-2 rounded-full text-sm font-semibold border ${sortBy === opt ? 'bg-blue-50 border-blue-500 text-blue-600' : 'border-slate-200 text-slate-600'}`}
                    onClick={() => setSortBy(opt)}
                  >
                    {opt.charAt(0).toUpperCase() + opt.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal */}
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

function ScholarshipPost({ scholarship, isSaved, onToggleSave, onOpen }: any) {
  return (
    <div className="fb-post-card">
      <div className="post-header">
        <div className="provider-avatar">
          {scholarship.type?.type_name?.charAt(0) || 'S'}
        </div>
        <div className="post-header-info">
          <span className="provider-name" onClick={onOpen}>{scholarship.type?.type_name || 'Scholarship'}</span>
          <span className="post-timestamp">
            {scholarship.country || 'Global'} • <Globe size={12} />
          </span>
        </div>
        <div className="ml-auto text-slate-400">
          <Settings size={18} className="cursor-pointer" />
        </div>
      </div>

      <div className="post-content">
        <h3 className="post-title" onClick={onOpen}>{scholarship.title}</h3>
        <p className="post-description">{scholarship.description}</p>
      </div>

      <div className="post-image-container" onClick={onOpen}>
        <img 
          src={scholarship.image_url || 'https://images.unsplash.com/photo-1523050853063-bd8012fec046?q=80&w=1470&auto=format&fit=crop'} 
          className="post-image" 
          alt="" 
        />
      </div>

      <div className="post-engagement-stats">
        <div className="flex items-center gap-1">
          <div className="flex -space-x-1">
             <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-white border-2 border-white scale-90"><DollarSign size={10} /></div>
             <div className="w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center text-white border-2 border-white scale-90"><Clock size={10} /></div>
          </div>
          <span>Deadline: {new Date(scholarship.deadline).toLocaleDateString()}</span>
        </div>
        <div className="flex gap-3">
          <span>{scholarship.amount ? `${scholarship.currency || '$'}${scholarship.amount.toLocaleString()}` : 'Full Funding'}</span>
        </div>
      </div>

      <div className="post-actions">
        <div className={`post-action ${isSaved ? 'active' : ''}`} onClick={onToggleSave}>
          <Heart size={20} fill={isSaved ? "currentColor" : "none"} />
          <span>{isSaved ? 'Saved' : 'Save'}</span>
        </div>
        <div className="post-action" onClick={onOpen}>
          <Info size={20} />
          <span>Details</span>
        </div>
        <a 
          href={scholarship.application_link} 
          target="_blank" 
          className="post-action text-blue-600 no-underline"
          onClick={e => e.stopPropagation()}
        >
          <ExternalLink size={20} />
          <span>Apply</span>
        </a>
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
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
          <button className="modal-close" onClick={onClose}><X size={24} /></button>
          
          <div className="absolute bottom-8 left-8 right-8 text-white">
            <div className="flex gap-2 mb-4">
              <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-lg text-xs font-bold">{scholarship.education_level || 'General'}</span>
              <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-lg text-xs font-bold uppercase">{scholarship.type?.type_name || 'Scholarship'}</span>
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
            <h3 className="section-title text-slate-900"><Info size={20} className="text-blue-500" /> Overview</h3>
            <p className="text-lg">{scholarship.description}</p>

            {scholarship.requirements && (
              <>
                <h3 className="section-title text-slate-900 mt-8"><CheckCircle size={20} className="text-green-500" /> Requirements</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {scholarship.requirements.split('\n').filter((l: string) => l.trim()).map((req: string, i: number) => (
                    <div key={i} className="flex items-start gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <CheckCircle className="text-green-500 shrink-0 mt-1" size={16} />
                      <span className="text-sm font-medium">{req.replace(/^[•\-\*]\s*/, '')}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {scholarship.benefits && (
              <>
                <h3 className="section-title text-slate-900 mt-8"><Award size={20} className="text-amber-500" /> Benefits</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {scholarship.benefits.split('\n').filter((l: string) => l.trim()).map((ben: string, i: number) => (
                    <div key={i} className="flex items-start gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <Award className="text-amber-500 shrink-0 mt-1" size={16} />
                      <span className="text-sm font-medium">{ben.replace(/^[•\-\*]\s*/, '')}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="mt-12 pt-8 border-t border-slate-100 flex gap-4">
            <a 
              href={scholarship.application_link} 
              target="_blank" 
              className="flex-1 bg-blue-600 text-white font-bold py-4 rounded-xl text-center flex items-center justify-center gap-2 hover:bg-blue-700 transition"
            >
              Apply Now <ExternalLink size={18} />
            </a>
            <button 
              className={`px-6 rounded-xl border transition flex items-center gap-2 font-bold ${isSaved ? 'bg-red-50 border-red-200 text-red-500' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'}`}
              onClick={onToggleSave}
            >
              <Heart size={20} fill={isSaved ? "currentColor" : "none"} />
              {isSaved ? 'Saved' : 'Save'}
            </button>
            <button className="px-6 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition">
              <Share2 size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
