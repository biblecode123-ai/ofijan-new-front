'use client';

import { useState, useEffect, useCallback } from 'react';
import { universityExplorerAPI, normalizeList } from '../lib/universityApi';
import type {
  University,
  UniversityReview,
  UniversityFilters,
  ReviewsResponse,
} from '../lib/universityTypes';

export function useUniversityList(filters?: UniversityFilters, options?: { skip?: boolean }) {
  const skip = options?.skip ?? false;
  const [universities, setUniversities] = useState<University[]>([]);
  const [loading, setLoading] = useState(!skip);
  const [error, setError] = useState<string | null>(null);

  const fetchUniversities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await universityExplorerAPI.list(filters);
      setUniversities(normalizeList(res));
    } catch (err) {
      console.error('Failed to fetch universities:', err);
      setError('Universities are temporarily unavailable. Please try again later.');
    } finally {
      setLoading(false);
    }
  }, [filters?.search, filters?.institution_type, filters?.rating, filters?.sort, filters?.region, filters?.city]);

  useEffect(() => {
    // The server already rendered the list: no second request from the browser.
    if (skip) return;
    fetchUniversities();
  }, [fetchUniversities, skip]);

  return { universities, loading, error, refetch: fetchUniversities };
}

export function useUniversityDetail(
  universityId: string | undefined,
  initialUniversity?: University | null
) {
  // Verified server data keeps the primary profile content in the first HTML.
  // The request below enriches it with campuses, reviews and other tab data.
  const [university, setUniversity] = useState<University | null>(initialUniversity ?? null);
  const [loading, setLoading] = useState(!initialUniversity);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!universityId) return;
    if (initialUniversity) {
      setUniversity(initialUniversity);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    universityExplorerAPI
      .getById(universityId)
      .then((res) => {
        const raw = res?.data || res;
        if (!raw || !raw.id) {
          if (!initialUniversity) {
            setError('University not found');
            setUniversity(null);
          }
          return;
        }
        setUniversity(normalizeList([raw])[0] || initialUniversity || null);
      })
      .catch((err: any) => {
        if (!initialUniversity) setError(err?.message || 'University not found');
      })
      .finally(() => setLoading(false));
  }, [universityId, initialUniversity]);

  return { university, loading, error };
}

export function useUniversityReviews(universityId: string | undefined, page = 1, sort = 'newest') {
  const [reviews, setReviews] = useState<UniversityReview[]>([]);
  const [meta, setMeta] = useState<any>(null);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [ratingDistribution, setRatingDistribution] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    if (!universityId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await universityExplorerAPI.getReviews(universityId, page, sort);
      const payload: any = res?.data || res;
      const reviewsList = payload?.reviews || (Array.isArray(payload) ? payload : []);
      setReviews(reviewsList);
      setMeta(res?.meta || null);
      const avg = payload?.avg_rating ?? res?.average_rating ?? 0;
      const total = payload?.total_reviews ?? res?.total_reviews ?? 0;
      if (avg !== undefined) setAverageRating(Number(avg));
      if (total !== undefined) setTotalReviews(Number(total));
      if (payload?.rating_distribution || res?.rating_distribution) {
        setRatingDistribution(payload?.rating_distribution || res.rating_distribution);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  }, [universityId, page, sort]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  return { reviews, meta, averageRating, totalReviews, ratingDistribution, loading, error, refetch: fetchReviews };
}

export function useUniversityRelated(universityId: string | undefined) {
  const [related, setRelated] = useState<University[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!universityId) return;
    setLoading(true);
    universityExplorerAPI
      .getRelated(universityId)
      .then((res) => {
        const raw = res?.data || res;
        setRelated(Array.isArray(raw) ? normalizeList(raw) : []);
      })
      .catch(() => setRelated([]))
      .finally(() => setLoading(false));
  }, [universityId]);

  return { related, loading };
}
