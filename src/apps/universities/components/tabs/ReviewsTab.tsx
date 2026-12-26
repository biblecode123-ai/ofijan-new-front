'use client';

import { useState, useCallback } from 'react';
import Image from 'next/image';
import {
  Star,
  MessageSquare,
  ChevronDown,
  ThumbsUp,
  Edit3,
  Trash2,
  Send,
  AlertCircle,
} from 'lucide-react';
import { useUniversityReviews } from '../../hooks/useUniversity';
import { universityExplorerAPI } from '../../lib/universityApi';
import { useAuth } from '@shared/contexts/AuthContext';
import type { University, UniversityReview, ReviewFormData } from '../../lib/universityTypes';
import { cn } from '@shared/components/ui/utils';

interface ReviewsTabProps {
  university: University;
}

const sortOptions = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'highest', label: 'Highest Rating' },
  { value: 'lowest', label: 'Lowest Rating' },
  { value: 'helpful', label: 'Most Helpful' },
];

function StarRating({
  rating,
  onChange,
  readonly = false,
  size = 'md',
}: {
  rating: number;
  onChange?: (r: number) => void;
  readonly?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [hovered, setHovered] = useState(0);
  const sizeClass = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          onMouseEnter={() => !readonly && setHovered(star)}
          onMouseLeave={() => !readonly && setHovered(0)}
          className={cn(
            'transition-transform',
            readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'
          )}
        >
          <Star
            className={cn(
              sizeClass,
              (hovered || rating) >= star
                ? 'fill-yellow-400 text-yellow-400'
                : 'fill-gray-200 text-gray-200'
            )}
          />
        </button>
      ))}
    </div>
  );
}

function RatingBar({ star, count, total }: { star: number; count: number; total: number }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-gray-600 w-8">{star}★</span>
      <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-yellow-400 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-sm text-gray-500 w-8 text-right">{count}</span>
    </div>
  );
}

function ReviewCard({
  review,
  universityId,
  onRefresh,
  currentUserId,
}: {
  review: UniversityReview;
  universityId: string;
  onRefresh: () => void;
  currentUserId?: number;
}) {
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState<ReviewFormData>({
    rating: review.rating,
    title: review.title,
    review: review.review,
  });
  const [saving, setSaving] = useState(false);

  const isOwn = currentUserId === review.user_id;

  const handleUpdate = async () => {
    setSaving(true);
    try {
      await universityExplorerAPI.updateReview(universityId, review.id, editData);
      setEditing(false);
      onRefresh();
    } catch (err) {
      // Review update failed - UI will show error state
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this review?')) return;
    try {
      await universityExplorerAPI.deleteReview(universityId, review.id);
      onRefresh();
    } catch (err) {
      // Review delete failed
    }
  };

  const handleHelpful = async () => {
    try {
      await universityExplorerAPI.markHelpful(universityId, review.id);
      onRefresh();
    } catch (err) {
      // Mark helpful failed
    }
  };

  if (editing) {
    return (
      <div className="bg-white rounded-2xl border border-[#594fb6]/30 p-5">
        <div className="mb-3">
          <label className="text-sm font-medium text-gray-700 mb-1 block">Rating</label>
          <StarRating rating={editData.rating} onChange={(r) => setEditData({ ...editData, rating: r })} />
        </div>
        <div className="mb-3">
          <label className="text-sm font-medium text-gray-700 mb-1 block">Title</label>
          <input
            value={editData.title}
            onChange={(e) => setEditData({ ...editData, title: e.target.value })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30"
          />
        </div>
        <div className="mb-3">
          <label className="text-sm font-medium text-gray-700 mb-1 block">Review</label>
          <textarea
            value={editData.review}
            onChange={(e) => setEditData({ ...editData, review: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30 resize-none"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleUpdate}
            disabled={saving || !editData.title || !editData.review || editData.rating === 0}
            className="px-4 py-2 bg-[#594fb6] text-white rounded-lg text-sm font-medium hover:bg-[#7c6fd4] disabled:opacity-50 transition-colors"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            onClick={() => setEditing(false)}
            className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#594fb6]/10 rounded-full flex items-center justify-center text-[#594fb6] font-bold text-sm">
            {review.user?.avatar ? (
              <Image src={review.user.avatar} alt="" width={40} height={40} className="w-10 h-10 rounded-full object-cover" />
            ) : (
              review.user?.name?.charAt(0)?.toUpperCase() || 'S'
            )}
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">{review.user?.name || 'Anonymous'}</p>
            <div className="flex items-center gap-2">
              <StarRating rating={review.rating} readonly size="sm" />
              {review.is_edited && (
                <span className="text-xs text-gray-400 italic">(edited)</span>
              )}
            </div>
          </div>
        </div>
        {isOwn && (
          <div className="flex gap-1">
            <button
              onClick={() => setEditing(true)}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
              title="Edit"
            >
              <Edit3 className="w-4 h-4 text-gray-400" />
            </button>
            <button
              onClick={handleDelete}
              className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
              title="Delete"
            >
              <Trash2 className="w-4 h-4 text-red-400" />
            </button>
          </div>
        )}
      </div>
      <h3 className="font-semibold text-gray-900 mt-3">{review.title}</h3>
      <p className="text-gray-600 text-sm mt-1 leading-relaxed">{review.review}</p>
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
        <span className="text-xs text-gray-400">
          {new Date(review.created_at).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
        </span>
        <button
          onClick={handleHelpful}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-[#594fb6] transition-colors"
        >
          <ThumbsUp className="w-3.5 h-3.5" />
          Helpful {review.helpful_count ? `(${review.helpful_count})` : ''}
        </button>
      </div>
    </div>
  );
}

export default function ReviewsTab({ university }: ReviewsTabProps) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('newest');
  const [showWriteReview, setShowWriteReview] = useState(false);
  const [formData, setFormData] = useState<ReviewFormData>({ rating: 0, title: '', review: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!university?.id) return null;

  const {
    reviews,
    meta,
    averageRating,
    totalReviews,
    ratingDistribution,
    loading,
    refetch,
  } = useUniversityReviews(String(university.id), page, sort);

  const handleSubmit = useCallback(async () => {
    if (!formData.title || !formData.review || formData.rating === 0) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await universityExplorerAPI.submitReview(String(university.id), formData);
      setFormData({ rating: 0, title: '', review: '' });
      setShowWriteReview(false);
      refetch();
    } catch (err: any) {
      setSubmitError(err?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  }, [formData, university.id, refetch]);

  return (
    <div className="space-y-6">\n      <h2 className="sr-only">Student reviews</h2>
      {/* Rating Summary */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex flex-col sm:flex-row gap-6">
          {/* Average Rating */}
          <div className="text-center sm:text-left sm:pr-6 sm:border-r sm:border-gray-200">
            <p className="text-5xl font-bold text-gray-900">
              {averageRating > 0 ? averageRating.toFixed(1) : '—'}
            </p>
            <StarRating rating={Math.round(averageRating)} readonly size="lg" />
            <p className="text-sm text-gray-500 mt-1">
              {totalReviews} review{totalReviews !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Distribution */}
          <div className="flex-1 space-y-2">
            {[5, 4, 3, 2, 1].map((star) => (
              <RatingBar
                key={star}
                star={star}
                count={ratingDistribution[star as keyof typeof ratingDistribution] || 0}
                total={totalReviews}
              />
            ))}
          </div>
        </div>

        {/* Write Review Button */}
        <div className="mt-5 pt-5 border-t border-gray-100 flex justify-end">
          <button
            onClick={() => setShowWriteReview(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#594fb6] text-white rounded-xl text-sm font-medium hover:bg-[#7c6fd4] transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            Write a Review
          </button>
        </div>
      </div>

      {/* Write Review Modal */}
      {showWriteReview && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Write Your Review</h2>
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 mb-2 block">Your Rating</label>
              <StarRating
                rating={formData.rating}
                onChange={(r) => setFormData({ ...formData, rating: r })}
                size="lg"
              />
            </div>
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 mb-1 block">Review Title</label>
              <input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Summarize your experience..."
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30"
              />
            </div>
            <div className="mb-4">
              <label className="text-sm font-medium text-gray-700 mb-1 block">Your Review</label>
              <textarea
                value={formData.review}
                onChange={(e) => setFormData({ ...formData, review: e.target.value })}
                placeholder="Share your experience at this university..."
                rows={4}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30 resize-none"
              />
            </div>
            {submitError && (
              <div className="flex items-center gap-2 p-3 bg-red-50 text-red-600 rounded-lg text-sm mb-4">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {submitError}
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setShowWriteReview(false);
                  setSubmitError(null);
                }}
                className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting || !formData.title || !formData.review || formData.rating === 0}
                className="flex items-center gap-2 px-5 py-2 bg-[#594fb6] text-white rounded-lg text-sm font-medium hover:bg-[#7c6fd4] disabled:opacity-50 transition-colors"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sort Controls */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{reviews.length} review{reviews.length !== 1 ? 's' : ''}</p>
        <div className="relative">
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="appearance-none px-3 py-2 pr-8 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30 cursor-pointer"
          >
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Review List */}
      {loading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-200 p-5 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-200 rounded-full" />
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-24" />
                  <div className="h-3 bg-gray-200 rounded w-16" />
                </div>
              </div>
              <div className="mt-3 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && reviews.length === 0 && (
        <div className="text-center py-12">
          <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No reviews yet. Be the first to share your experience!</p>
        </div>
      )}

      {!loading && reviews.length > 0 && (
        <div className="space-y-4">
          {reviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              universityId={String(university.id)}
              onRefresh={refetch}
              currentUserId={user?.id ? Number(user.id) : undefined}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: meta.last_page }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={cn(
                'w-9 h-9 rounded-lg text-sm font-medium transition-colors',
                p === page
                  ? 'bg-[#594fb6] text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              )}
            >
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
