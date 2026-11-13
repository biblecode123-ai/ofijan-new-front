"use client";

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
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
// REMOVED facebook_feed.css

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
        // Scholarships fetch failed - UI will show empty state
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
    <div className="min-h-screen bg-gray-50 pb-20 font-sans">
      {/* Premium Hero Section */}
      <div className="scholarship-hero-enhanced">
        <div className="hero-content">
          <div className="hero-badge shadow-lg shadow-primary/20 border border-primary/30 text-primary-light">
            <Award size={14} className="text-primary-light" />
            <span>Opportunities for Excellence</span>
          </div>
          <h1 className="drop-shadow-lg">Discover Your Future <br/><span className="text-gradient drop-shadow-md">Scholarships & Awards</span></h1>
          <p className="drop-shadow-sm">Ofijan connects you with thousands of funding opportunities worldwide. Practice, apply, and succeed.</p>
          <div className="hero-stats shadow-2xl shadow-primary/10">
            <div className="hero-stat-item">
              <span className="stat-val text-white">{scholarships.length}+</span>
              <span className="stat-lbl text-primary-light">Active Listings</span>
            </div>
            <div className="stat-divider bg-primary/20" />
            <div className="hero-stat-item">
              <span className="stat-val text-white">Global</span>
              <span className="stat-lbl text-primary-light">Reach</span>
            </div>
          </div>
        </div>
        <div className="hero-shapes">
          <div className="shape shape-1" />
          <div className="shape shape-2" />
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 mt-[-60px] relative z-20">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left Sidebar */}
          <aside className="w-full lg:w-72 flex-shrink-0 space-y-6 hidden md:block">
            <div className="bg-white rounded-3xl p-6 shadow-xl shadow-gray-200/50 border border-gray-100">
              <Link href="/" className="sidebar-item-new group">
                <div className="sidebar-icon-box bg-gray-100 text-gray-600 group-hover:bg-primary/10 group-hover:text-primary"><GraduationCap size={20} /></div>
                <span>Ofijan Home</span>
              </Link>
              <div className={`sidebar-item-new group ${selectedCategory === 'All' ? 'active' : ''}`} onClick={() => setSelectedCategory('All')}>
                <div className={`sidebar-icon-box ${selectedCategory === 'All' ? 'bg-primary text-white shadow-md shadow-primary/30' : 'bg-blue-50 text-blue-600 group-hover:bg-primary/10 group-hover:text-primary'}`}>
                  <Globe size={20} />
                </div>
                <span>Global Feed</span>
              </div>
              <div className="sidebar-item-new group" onClick={() => setSortBy('relevant')}>
                <div className="sidebar-icon-box bg-purple-50 text-purple-600 group-hover:bg-primary/10 group-hover:text-primary"><TrendingUp size={20} /></div>
                <span>Smart Match</span>
              </div>
              <div className={`sidebar-item-new group ${savedScholarships.length > 0 ? 'active' : ''}`}>
                <div className="sidebar-icon-box bg-pink-50 text-pink-600 group-hover:bg-primary/10 group-hover:text-primary"><Bookmark size={20} /></div>
                <span>My Collection ({savedScholarships.length})</span>
              </div>
            </div>
            
            <div className="bg-white rounded-3xl p-6 shadow-xl shadow-gray-200/50 border border-gray-100">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 px-2">Academic Levels</h3>
              {categories.slice(1).map(cat => (
                <div 
                  key={cat} 
                  className={`sidebar-item-new group ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  <div className={`sidebar-icon-box ${selectedCategory === cat ? 'bg-primary text-white shadow-md shadow-primary/30' : 'bg-gray-50 text-gray-500 group-hover:bg-primary/10 group-hover:text-primary'}`}>
                    <Award size={18} />
                  </div>
                  <span>{cat}</span>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-xl shadow-gray-200/50 border border-gray-100">
              <Link href="/student/scholarship-preferences" className="sidebar-item-new group">
                <div className="sidebar-icon-box bg-orange-50 text-orange-600 group-hover:bg-primary/10 group-hover:text-primary"><Settings size={18} /></div>
                <span>Application Tracker</span>
              </Link>
            </div>
          </aside>

          {/* Main Feed */}
          <main className="flex-1 max-w-3xl w-full mx-auto space-y-6">
            {/* Search Card */}
            <div className="bg-white rounded-3xl p-4 shadow-xl shadow-gray-200/50 border border-gray-100 backdrop-blur-md">
              <div className="flex gap-4 items-center pb-4 border-b border-gray-100 px-2">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary-dark text-white flex items-center justify-center shadow-md shadow-primary/20 shrink-0">
                  <Search size={20} />
                </div>
                <div 
                  className="flex-1 bg-gray-50 hover:bg-gray-100 transition-colors rounded-2xl py-3 px-5 text-gray-500 cursor-text flex items-center text-sm md:text-base border border-gray-100" 
                  onClick={() => setIsSearchOpen(true)}
                >
                  {searchQuery || "Search scholarships, countries, or fields..."}
                </div>
              </div>
              <div className="flex pt-2">
                <div className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl cursor-pointer transition-all font-semibold text-sm ${sortBy === 'deadline' ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-50'}`} onClick={() => setSortBy('deadline')}>
                  <Clock size={18} className={sortBy === 'deadline' ? 'text-primary' : 'text-orange-500'} />
                  <span>Deadline</span>
                </div>
                <div className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl cursor-pointer transition-all font-semibold text-sm ${sortBy === 'amount' ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-50'}`} onClick={() => setSortBy('amount')}>
                  <DollarSign size={18} className={sortBy === 'amount' ? 'text-primary' : 'text-green-500'} />
                  <span>Amount</span>
                </div>
                <div className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl cursor-pointer transition-all font-semibold text-sm text-gray-500 hover:bg-gray-50" onClick={() => setIsSearchOpen(true)}>
                  <SlidersHorizontal size={18} className="text-blue-500" />
                  <span>Filters</span>
                </div>
              </div>
            </div>

            {/* Feed Items */}
            <div className="space-y-6">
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
                <div className="bg-white rounded-3xl p-12 text-center text-gray-400 border border-dashed border-gray-300 shadow-sm">
                  <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <GraduationCap size={40} className="text-gray-300" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-700 mb-2">No matches found</h3>
                  <p className="text-gray-500 mb-6 max-w-sm mx-auto">We couldn't find any scholarships matching your current filters and search terms.</p>
                  <button 
                    className="px-6 py-3 bg-primary/10 text-primary font-bold rounded-xl hover:bg-primary hover:text-white transition-all shadow-sm"
                    onClick={() => { setSelectedCategory('All'); setSearchQuery(''); }}
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>
          </main>

          {/* Right Sidebar */}
          <aside className="w-full xl:w-80 flex-shrink-0 space-y-6 hidden xl:block">
            <div className="bg-white rounded-3xl p-6 shadow-xl shadow-gray-200/50 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp size={20} className="text-primary" /> Trending Now
              </h3>
              <div className="space-y-4">
                {trendingScholarships.map(s => (
                  <div key={s.id} className="flex gap-4 items-center group cursor-pointer p-2 rounded-xl hover:bg-gray-50 transition-colors" onClick={() => setSelectedScholarship(s)}>
                    <Image src={s.image_url || 'https://images.unsplash.com/photo-1523050853063-bd8012fec046?q=80&w=1470&auto=format&fit=crop'} alt="" width={64} height={64} className="w-16 h-16 rounded-2xl object-cover shadow-sm group-hover:shadow-md transition-shadow" />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-gray-900 line-clamp-2 group-hover:text-primary transition-colors">{s.title}</h4>
                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                        <Globe size={10} className="text-gray-400" /> {s.country || 'Global'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 shadow-xl shadow-gray-200/50 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Globe size={20} className="text-primary" /> Suggested Focus
              </h3>
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 cursor-pointer group transition-colors border border-transparent hover:border-gray-100">
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform"><Globe size={18} /></div>
                  <span className="font-semibold text-sm text-gray-700 group-hover:text-gray-900">International Students</span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 cursor-pointer group transition-colors border border-transparent hover:border-gray-100">
                  <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform"><Award size={18} /></div>
                  <span className="font-semibold text-sm text-gray-700 group-hover:text-gray-900">STEM Opportunities</span>
                </div>
              </div>
            </div>

            <div className="px-4 py-2 text-xs text-gray-400 flex flex-wrap gap-x-3 gap-y-1 justify-center xl:justify-start">
              <span className="hover:text-primary cursor-pointer transition-colors">Privacy</span>
              <span className="hover:text-primary cursor-pointer transition-colors">Terms</span>
              <span className="hover:text-primary cursor-pointer transition-colors">Advertising</span>
              <span className="hover:text-primary cursor-pointer transition-colors">Cookies</span>
              <span>Ofijan © 2026</span>
            </div>
          </aside>
        </div>
      </div>

      {/* Search Modal / Overlay */}
      {isSearchOpen && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-[100] flex justify-center items-start pt-20 px-4 animate-in fade-in duration-200" onClick={() => setIsSearchOpen(false)}>
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-top-10 duration-300" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-4 p-4 border-b border-gray-100 bg-gray-50/50">
              <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center shrink-0">
                <Search size={20} />
              </div>
              <input 
                autoFocus
                className="flex-1 bg-transparent border-none text-xl font-medium text-gray-800 focus:outline-none placeholder:text-gray-400" 
                placeholder="Search scholarships..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              <button 
                onClick={() => setIsSearchOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-200 text-gray-500 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Sort Results By</h4>
              <div className="flex flex-wrap gap-3">
                {(['deadline', 'amount', 'newest'] as SortOption[]).map(opt => (
                  <button 
                    key={opt}
                    className={`px-6 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                      sortBy === opt 
                        ? 'bg-primary text-white border-primary shadow-md shadow-primary/20' 
                        : 'bg-white border-gray-200 text-gray-600 hover:border-primary/50 hover:bg-primary/5'
                    }`}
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
    <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/40 border border-gray-100 overflow-hidden hover:shadow-2xl hover:shadow-primary/5 hover:border-primary/20 transition-all duration-300 group">
      <div className="p-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 text-primary flex items-center justify-center font-bold text-lg shadow-inner">
          {scholarship.type?.type_name?.charAt(0) || 'S'}
        </div>
        <div className="flex-1">
          <div className="font-bold text-gray-900 cursor-pointer hover:text-primary transition-colors text-[15px]" onClick={onOpen}>
            {scholarship.type?.type_name || 'Scholarship'}
          </div>
          <div className="text-xs font-medium text-gray-500 flex items-center gap-1.5 mt-0.5">
            <Globe size={12} className="text-primary/60" /> {scholarship.country || 'Global'}
          </div>
        </div>
        <button className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 transition-colors">
          <Settings size={18} />
        </button>
      </div>

      <div className="px-5 pb-4 cursor-pointer" onClick={onOpen}>
        <h3 className="text-xl font-bold text-gray-900 mb-2 leading-tight group-hover:text-primary transition-colors">{scholarship.title}</h3>
        <p className="text-gray-600 text-[15px] leading-relaxed line-clamp-3">{scholarship.description}</p>
      </div>

      <div className="relative cursor-pointer overflow-hidden" onClick={onOpen}>
        <Image 
          src={scholarship.image_url || 'https://images.unsplash.com/photo-1523050853063-bd8012fec046?q=80&w=1470&auto=format&fit=crop'} 
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-700" 
          sizes="(max-width: 768px) 100vw, 768px"
          alt="" 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 to-transparent opacity-60"></div>
        <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
           <span className="px-3 py-1 bg-white/20 backdrop-blur-md border border-white/30 text-white rounded-lg text-xs font-bold uppercase shadow-sm">
             {scholarship.education_level || 'General'}
           </span>
        </div>
      </div>

      <div className="px-5 py-4 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center shadow-sm"><Clock size={14} /></div>
          <span className="text-sm font-bold text-gray-700">Due {new Date(scholarship.deadline).toLocaleDateString()}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center shadow-sm"><DollarSign size={14} /></div>
          <span className="text-sm font-bold text-gray-700">{scholarship.amount ? `${scholarship.currency || '$'}${scholarship.amount.toLocaleString()}` : 'Full Funding'}</span>
        </div>
      </div>

      <div className="p-2 flex gap-2">
        <button 
          className={`flex-1 flex justify-center items-center gap-2 py-3 rounded-2xl font-semibold text-sm transition-all ${
            isSaved ? 'bg-primary/10 text-primary' : 'hover:bg-gray-100 text-gray-600'
          }`} 
          onClick={onToggleSave}
        >
          <Heart size={18} fill={isSaved ? "currentColor" : "none"} className={isSaved ? "text-primary scale-110 transition-transform" : ""} />
          {isSaved ? 'Saved' : 'Save'}
        </button>
        <button 
          className="flex-1 flex justify-center items-center gap-2 py-3 rounded-2xl font-semibold text-sm hover:bg-gray-100 text-gray-600 transition-all" 
          onClick={onOpen}
        >
          <Info size={18} />
          Details
        </button>
        <a 
          href={scholarship.application_link} 
          target="_blank" 
          className="flex-1 flex justify-center items-center gap-2 py-3 rounded-2xl font-bold text-sm bg-primary text-white hover:bg-primary-dark shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-all"
          onClick={e => e.stopPropagation()}
        >
          <ExternalLink size={18} />
          Apply
        </a>
      </div>
    </div>
  );
}

function ScholarshipModal({ scholarship, onClose, isSaved, onToggleSave }: any) {
  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-md z-[200] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-[2rem] overflow-hidden flex flex-col shadow-2xl relative animate-in zoom-in-95 duration-300" onClick={e => e.stopPropagation()}>
        <div className="h-64 sm:h-80 relative shrink-0">
          <Image 
            src={scholarship.image_url || 'https://images.unsplash.com/photo-1523050853063-bd8012fec046?q=80&w=1470&auto=format&fit=crop'} 
            fill
            className="object-cover" 
            sizes="(max-width: 768px) 100vw, 1024px"
            alt={scholarship.title} 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/40 to-transparent" />
          
          <button 
            className="absolute top-6 right-6 w-10 h-10 bg-black/20 hover:bg-black/40 backdrop-blur-md border border-white/20 text-white rounded-full flex items-center justify-center transition-all hover:rotate-90 z-10" 
            onClick={onClose}
          >
            <X size={20} />
          </button>
          
          <div className="absolute bottom-8 left-8 right-8 text-white">
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="px-3 py-1.5 bg-white/20 backdrop-blur-md border border-white/30 rounded-xl text-xs font-bold shadow-sm">{scholarship.education_level || 'General'}</span>
              <span className="px-3 py-1.5 bg-primary/80 backdrop-blur-md border border-primary/50 rounded-xl text-xs font-bold uppercase shadow-sm">{scholarship.type?.type_name || 'Scholarship'}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight text-white drop-shadow-md">{scholarship.title}</h2>
          </div>
        </div>

        <div className="p-6 sm:p-10 overflow-y-auto flex-1 bg-white">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
            <div className="flex items-center gap-4 bg-gray-50 hover:bg-green-50/50 p-5 rounded-3xl border border-gray-100 transition-colors">
               <div className="w-14 h-14 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center shadow-sm shrink-0"><DollarSign size={28} /></div>
               <div>
                 <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Amount</p>
                 <p className="font-extrabold text-gray-900 text-lg">{scholarship.amount ? `${scholarship.currency || '$'}${scholarship.amount.toLocaleString()}` : 'Fully Funded'}</p>
               </div>
            </div>
            <div className="flex items-center gap-4 bg-gray-50 hover:bg-orange-50/50 p-5 rounded-3xl border border-gray-100 transition-colors">
               <div className="w-14 h-14 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center shadow-sm shrink-0"><Calendar size={28} /></div>
               <div>
                 <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Deadline</p>
                 <p className="font-extrabold text-gray-900 text-lg">{new Date(scholarship.deadline).toLocaleDateString(undefined, { dateStyle: 'medium' })}</p>
               </div>
            </div>
            <div className="flex items-center gap-4 bg-gray-50 hover:bg-blue-50/50 p-5 rounded-3xl border border-gray-100 transition-colors">
               <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shadow-sm shrink-0"><MapPin size={28} /></div>
               <div>
                 <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Location</p>
                 <p className="font-extrabold text-gray-900 text-lg">{scholarship.country || 'Global'}</p>
               </div>
            </div>
          </div>

          <div className="prose prose-lg max-w-none text-gray-600 leading-relaxed">
            <h3 className="text-xl font-extrabold text-gray-900 flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center"><Info size={16} /></div> 
              Overview
            </h3>
            <p className="text-[17px] mb-10">{scholarship.description}</p>

            {scholarship.requirements && (
              <>
                <h3 className="text-xl font-extrabold text-gray-900 flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center"><CheckCircle size={16} /></div>
                  Requirements
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
                  {scholarship.requirements.split('\n').filter((l: string) => l.trim()).map((req: string, i: number) => (
                    <div key={i} className="flex items-start gap-3 bg-gray-50 hover:bg-white p-4 rounded-2xl border border-gray-100 hover:border-gray-200 transition-colors shadow-sm">
                      <div className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center shrink-0 mt-0.5"><CheckCircle size={12} /></div>
                      <span className="text-[15px] font-medium text-gray-700">{req.replace(/^[•\-\*]\s*/, '')}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {scholarship.benefits && (
              <>
                <h3 className="text-xl font-extrabold text-gray-900 flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-500 flex items-center justify-center"><Award size={16} /></div>
                  Benefits
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {scholarship.benefits.split('\n').filter((l: string) => l.trim()).map((ben: string, i: number) => (
                    <div key={i} className="flex items-start gap-3 bg-gray-50 hover:bg-white p-4 rounded-2xl border border-gray-100 hover:border-gray-200 transition-colors shadow-sm">
                      <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-500 flex items-center justify-center shrink-0 mt-0.5"><Award size={12} /></div>
                      <span className="text-[15px] font-medium text-gray-700">{ben.replace(/^[•\-\*]\s*/, '')}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        
        <div className="p-6 bg-white border-t border-gray-100 flex flex-col sm:flex-row gap-4 shrink-0">
          <a 
            href={scholarship.application_link} 
            target="_blank" 
            className="flex-1 bg-gradient-to-r from-primary to-primary-dark text-white font-extrabold py-4 rounded-2xl text-lg text-center flex items-center justify-center gap-2 hover:opacity-90 shadow-lg shadow-primary/30 transition-all hover:-translate-y-0.5"
          >
            Apply Now <ExternalLink size={20} />
          </a>
          <div className="flex gap-4">
            <button 
              className={`flex-1 sm:flex-none px-8 py-4 rounded-2xl border-2 transition-all flex items-center justify-center gap-2 font-bold text-lg ${
                isSaved ? 'bg-primary/5 border-primary text-primary' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300'
              }`}
              onClick={onToggleSave}
            >
              <Heart size={22} fill={isSaved ? "currentColor" : "none"} className={isSaved ? "scale-110 transition-transform" : ""} />
              <span className="sm:hidden lg:inline">{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button className="px-6 py-4 rounded-2xl border-2 border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all flex items-center justify-center">
              <Share2 size={22} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

