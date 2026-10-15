"use client";

import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Star,
  Check,
  X,
  Sparkles,
  RefreshCw,
  Search,
  Filter,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { useAuth } from '@shared/contexts/AuthContext';
import type { TestimonialItem } from '@shared/lib/feedbackService';

export default function FeedbackModerationPanel() {
  const { user } = useAuth();
  const [items, setItems] = useState<TestimonialItem[]>([]);
  const [stats, setStats] = useState<{
    total: number;
    pending: number;
    approved: number;
    featured: number;
    averageRating: string;
  }>({
    total: 0,
    pending: 0,
    approved: 0,
    featured: 0,
    averageRating: '0',
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | number | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const fetchSubmissions = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch('/api/admin/feedback', {
        headers: {
          Authorization: `Bearer ${token || 'admin_token'}`,
        },
      });

      if (!res.ok) {
        if (res.status === 401) {
          setError('Unauthorized. Admin privileges required.');
        } else {
          setError('Failed to fetch feedback submissions.');
        }
        return;
      }

      const data = await res.json();
      if (data.success) {
        setItems(data.data || []);
        if (data.stats) setStats(data.stats);
      }
    } catch {
      setError('Network error while connecting to moderation service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const handleModerate = async (
    id: string | number,
    action: 'approve' | 'reject' | 'feature' | 'unfeature',
    displayName?: string
  ) => {
    setActionLoading(id);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const res = await fetch('/api/admin/feedback', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || 'admin_token'}`,
        },
        body: JSON.stringify({
          id,
          action,
          display_name: displayName,
        }),
      });

      const data = await res.json();
      if (data.success) {
        await fetchSubmissions();
      } else {
        alert(data.message || 'Action failed.');
      }
    } catch {
      alert('Error performing moderation action.');
    } finally {
      setActionLoading(null);
    }
  };

  const filteredItems = items.filter((item) => {
    if (filterStatus === 'pending' && item.is_approved) return false;
    if (filterStatus === 'approved' && !item.is_approved) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = item.student_name?.toLowerCase().includes(q);
      const matchCourse = item.course_or_exam?.toLowerCase().includes(q);
      const matchMsg = item.testimonial?.toLowerCase().includes(q);
      return matchName || matchCourse || matchMsg;
    }
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#594fb6] text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Student Feedback Moderation</h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Review student submissions, manage publication consent, and curate featured testimonials.
          </p>
        </div>

        <button
          onClick={fetchSubmissions}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition shadow-sm self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Aggregate Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Feedback</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-amber-100 shadow-sm bg-amber-50/20">
          <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Pending Review
          </p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{stats.pending}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-green-100 shadow-sm bg-green-50/20">
          <p className="text-xs font-semibold text-green-600 uppercase tracking-wider flex items-center gap-1">
            <Check className="w-3.5 h-3.5" /> Approved
          </p>
          <p className="text-2xl font-bold text-green-700 mt-1">{stats.approved}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-purple-100 shadow-sm bg-purple-50/20">
          <p className="text-xs font-semibold text-[#594fb6] uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> Avg Rating
          </p>
          <p className="text-2xl font-bold text-[#594fb6] mt-1">{stats.averageRating} ★</p>
        </div>
      </div>

      {/* Filters and search */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 mb-6 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-sm">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by student, exam, or text..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-gray-400" />
          <div className="flex gap-1 border border-gray-200 rounded-xl p-1 bg-gray-50 text-xs font-semibold">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterStatus === 'all' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'
              }`}
            >
              All ({items.length})
            </button>
            <button
              onClick={() => setFilterStatus('pending')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterStatus === 'pending' ? 'bg-white shadow-sm text-amber-600' : 'text-gray-500'
              }`}
            >
              Pending ({stats.pending})
            </button>
            <button
              onClick={() => setFilterStatus('approved')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterStatus === 'approved' ? 'bg-white shadow-sm text-green-600' : 'text-gray-500'
              }`}
            >
              Approved ({stats.approved})
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 mb-6 bg-red-50 border border-red-200 text-red-700 rounded-2xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Submissions Table / List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-400">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-3 text-[#594fb6]" />
          <p className="text-sm">Loading feedback submissions...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-500">
          <p className="text-base font-semibold">No submissions found</p>
          <p className="text-xs text-gray-400 mt-1">Try adjusting your filters or search term.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`bg-white rounded-2xl border p-5 transition shadow-sm ${
                item.is_approved
                  ? 'border-green-200 hover:border-green-300'
                  : 'border-amber-200 bg-amber-50/10 hover:border-amber-300'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#594fb6]/10 text-[#594fb6] font-bold flex items-center justify-center text-sm">
                    {item.student_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-gray-900 text-sm">{item.student_name}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-600">
                        {item.course_or_exam}
                      </span>
                      {item.is_featured && (
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-purple-100 text-[#594fb6] flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Featured
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Submitted on {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex text-amber-400" aria-label={`Rating: ${item.rating}`}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < item.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>

                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                      item.is_approved
                        ? 'bg-green-100 text-green-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {item.is_approved ? 'Approved' : 'Pending Review'}
                  </span>
                </div>
              </div>

              {/* Message quote */}
              <div className="bg-gray-50 rounded-xl p-4 my-3 text-sm text-gray-800 leading-relaxed border border-gray-100">
                &ldquo;{item.testimonial}&rdquo;
              </div>

              {/* Consent and student details */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-gray-500">
                <div className="flex items-center gap-3">
                  <span
                    className={
                      item.consent_to_publish
                        ? 'text-green-600 font-medium'
                        : 'text-gray-400 font-medium'
                    }
                  >
                    Consent to publish: {item.consent_to_publish ? 'Yes' : 'No'}
                  </span>
                  {item.student_id && <span>Student ID: #{item.student_id}</span>}
                </div>

                {/* Moderation Actions */}
                <div className="flex items-center gap-2">
                  {!item.is_approved ? (
                    <button
                      onClick={() => handleModerate(item.id, 'approve')}
                      disabled={actionLoading === item.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg text-xs transition disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve & Publish
                    </button>
                  ) : (
                    <button
                      onClick={() => handleModerate(item.id, 'reject')}
                      disabled={actionLoading === item.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-lg text-xs transition disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      Unpublish
                    </button>
                  )}

                  {item.is_approved && (
                    <button
                      onClick={() =>
                        handleModerate(item.id, item.is_featured ? 'unfeature' : 'feature')
                      }
                      disabled={actionLoading === item.id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-lg text-xs transition disabled:opacity-50 ${
                        item.is_featured
                          ? 'bg-purple-100 hover:bg-purple-200 text-[#594fb6]'
                          : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {item.is_featured ? 'Remove Feature' : 'Feature'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
